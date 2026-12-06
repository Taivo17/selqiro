// Actual transport, HTTP reader, restore deadline and finite recovery model.
// Auth/fetch/clock/actor lock are synthetic; no production requests or SDK resets.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), ts = require('typescript');
const root = path.resolve(__dirname, '../..');
const actor = {userId: '87000000-0000-4000-8000-000000000001', identityId: '87000000-0000-4000-8000-000000000002'};
const deferred = () => {let resolve, reject; const promise = new Promise((a, b) => {resolve = a; reject = b;}); return {promise, resolve, reject};};
const flush = async () => {for (let n = 0; n < 80; n++) await Promise.resolve();};

function fixture() {
  const cache = new Map(), timers = new Map(); let now = 0, timerId = 0;
  const f = {authCalls: 0, requests: [], httpOptions: [], resets: 0, status: 200, body: {ok: true}, networkError: false};
  f.session = {data: {session: {user: {id: actor.userId}, access_token: 'synthetic-only'}}, error: null};
  f.auth = async () => f.session;
  // Keep Object and JSON in one VM realm, as they are in the browser. Mixing
  // host prototypes with VM object literals would invalidate plain-object checks.
  const runtime = vm.createContext({console, AbortController, Blob, Uint8Array, TextEncoder, TextDecoder, Headers,
    URL, URLSearchParams, Map, Set, Promise, Error, Number, String, Array, RegExp, Date, Reflect,
    setTimeout: (callback, ms) => {const id = ++timerId; timers.set(id, {callback, at: now + ms}); return id;},
    clearTimeout: id => timers.delete(id), window: {location: {origin: 'https://test.invalid'}},
    fetch: async (url, init) => {
      f.requests.push({url, init});
      if (f.networkError) throw Error('private upstream text and token must not escape');
      return f.response ? f.response() : Response.json(f.body, {status: f.status});
    },
  });
  const overrides = {
    'src/shared/supabase/browserClient.ts': {supabaseBrowserClient: {auth: {
      getSession: () => {f.authCalls++; return f.auth();},
      signOut: () => {f.resets++; assert.fail('Auth reset');},
      setSession: () => {f.resets++; assert.fail('Auth session replacement');},
      refreshSession: () => {f.resets++; assert.fail('Unrequested auth refresh');},
    }}},
    'src/shared/config/v2Integration.ts': {v2IntegrationEnabled: () => true, localPublicationOrigin: () => false},
  };
  function load(name) {
    const file = path.resolve(root, name), relative = path.relative(root, file).split(path.sep).join('/');
    assert(file.startsWith(root + path.sep));
    if (Object.hasOwn(overrides, relative)) return overrides[relative];
    if (cache.has(file)) return cache.get(file).exports;
    if (file.endsWith('.json')) return JSON.parse(fs.readFileSync(file, 'utf8'));
    const module = {exports: {}}; cache.set(file, module);
    const localRequire = spec => {
      assert(spec.startsWith('.'), 'No runtime service dependency: ' + spec);
      let next = path.resolve(path.dirname(file), spec);
      if (!fs.existsSync(next)) next += fs.existsSync(next + '.ts') ? '.ts' : '.tsx';
      return load(next);
    };
    const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), {fileName: file,
      compilerOptions: {target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.CommonJS, esModuleInterop: true}});
    vm.runInContext('(function(module,exports,require){' + compiled.outputText + '\n})', runtime,
      {filename: file})(module, module.exports, localRequire);
    return module.exports;
  }
  const http = load('src/entities/listing/api/privateUploadHttp.ts');
  overrides['src/entities/listing/api/privateUploadHttp.ts'] = {...http, privateUploadHttp: (...args) => {
    f.httpOptions.push(args[3]); return http.privateUploadHttp(...args);
  }};
  f.api = load('src/entities/listing/api/publicationJourneyClient.ts');
  f.recovery = load('src/entities/listing/model/publicationRecovery.ts');
  f.readResult = load('src/features/listing-create/model/ordinaryPublicationResult.ts').readOrdinaryPublicationResult;
  f.request = (action = 'status', signal = new AbortController().signal) => f.api.publicationJourneyRequest(actor, action, {}, signal);
  f.advance = async ms => {
    now += ms;
    for (const [id, timer] of [...timers]) if (timer.at <= now && timers.has(id)) {timers.delete(id); timer.callback();}
    await flush();
  };
  f.timerCount = () => timers.size;
  return f;
}
// VM objects have a different prototype; compare their exact serialized fields.
function detail(f, error, stage = 'status') {return structuredClone(f.recovery.publicationRecoveryDetail(error, stage));}

test('the whole status budget preserves a slow auth and server read beyond eight seconds', async () => {
  const f = fixture(), auth = deferred(), response = deferred(); f.auth = () => auth.promise; f.response = () => response.promise;
  let held = false;
  const lock = async work => {if (held) throw Error('busy_elsewhere'); held = true; try {return await work();} finally {held = false;}};
  const outer = f.readResult(signal => lock(() => f.request('status', signal)), new AbortController().signal);
  await flush(); assert.equal(held, true); assert.equal(f.authCalls, 1); assert.equal(f.requests.length, 0);
  await f.advance(8000); assert.equal(held, true); auth.resolve(f.session); await flush();
  assert.equal(f.httpOptions[0].timeoutMs, 35000); assert.equal(f.requests.length, 1);
  await f.advance(8000); assert.equal(held, true); assert.equal(f.requests[0].init.signal.aborted, false);
  response.resolve(Response.json({ok: true})); assert.deepEqual(structuredClone(await outer), {ok: true});
  assert.equal(held, false); assert.equal(f.timerCount(), 0); assert.equal(f.resets, 0);
});

test('a caller abort settles the auth wait and consumes a later auth rejection without a request', async () => {
  const f = fixture(), auth = deferred(), controller = new AbortController(); f.auth = () => auth.promise;
  const request = f.request('status', controller.signal);
  const rejected = assert.rejects(request, error => error.message === 'outcome_unknown' && detail(f, error).code === 'unknown');
  await flush(); controller.abort(); await rejected;
  auth.reject(Error('late secret auth failure')); await flush();
  assert.equal(f.authCalls, 1); assert.equal(f.requests.length, 0); assert.equal(f.timerCount(), 0); assert.equal(f.resets, 0);
});

test('an already-aborted read never invokes auth or fetch', async () => {
  const f = fixture(), controller = new AbortController(); controller.abort();
  await assert.rejects(f.request('status', controller.signal), error => error.message === 'outcome_unknown');
  assert.equal(f.authCalls, 0); assert.equal(f.requests.length, 0); assert.equal(f.timerCount(), 0);
});

test('manual auth waits have one fifteen-second maximum and timeout never means identity change', async () => {
  const f = fixture(), auth = deferred(); f.auth = () => auth.promise;
  let settled = false;
  const request = f.request().finally(() => {settled = true;});
  const rejected = assert.rejects(request, error => error.message === 'outcome_unknown'
    && assert.deepEqual(detail(f, error), {code: 'auth_timeout', stage: 'auth'}) === undefined);
  await flush(); await f.advance(14999); assert.equal(settled, false);
  await f.advance(1); await rejected;
  auth.resolve(f.session); await flush();
  assert.equal(f.requests.length, 0); assert.equal(f.authCalls, 1); assert.equal(f.timerCount(), 0); assert.equal(f.resets, 0);
});

test('aborting in the auth completion turn suppresses later HTTP', async () => {
  const f = fixture(), auth = deferred(), controller = new AbortController(); f.auth = () => auth.promise;
  const request = f.request('status', controller.signal), rejected = assert.rejects(request, /outcome_unknown/);
  await flush(); auth.resolve(f.session); controller.abort(); await rejected;
  assert.equal(f.requests.length, 0); assert.equal(f.timerCount(), 0);
});

test('failed auth reads are finite safe auth_failed metadata, including synchronous and late errors', async () => {
  for (const read of [() => {throw Error('secret token and account');}, async () => {throw {message: 'private upstream text'};},
    async () => ({data: {session: null}, error: {message: 'unrestricted server error'}})]) {
    const f = fixture(); f.auth = read;
    await assert.rejects(f.request(), error => {
      assert.equal(error.message, 'outcome_unknown'); assert.deepEqual(detail(f, error), {code: 'auth_failed', stage: 'auth'});
      assert.doesNotMatch(JSON.stringify(error), /secret|token|account|upstream|server error/); return true;
    });
    assert.equal(f.requests.length, 0); assert.equal(f.resets, 0); assert.equal(f.timerCount(), 0);
  }
});

test('absent and different-account sessions retain definite context_changed without sending a request', async () => {
  for (const session of [null, {user: {id: '87000000-0000-4000-8000-000000000099'}, access_token: 'synthetic'},
    {user: {id: actor.userId}, access_token: ''}]) {
    const f = fixture(); f.auth = async () => ({data: {session}, error: null});
    await assert.rejects(f.request(), error => error.message === 'context_changed'
      && assert.deepEqual(detail(f, error), {code: 'context_refused', stage: 'auth'}) === undefined);
    assert.equal(f.requests.length, 0);
  }
});

for (const status of [401, 403]) test(`status HTTP ${status} remains a definite safe context refusal`, async () => {
  const f = fixture(); f.status = status; f.body = {message: 'private account details', token: 'do not retain'};
  await assert.rejects(f.request(), error => {
    assert.equal(error.message, 'context_changed');
    assert.deepEqual(detail(f, error), {code: 'context_refused', stage: 'status', httpStatus: status});
    assert.doesNotMatch(JSON.stringify(error), /private|token|retain/); return true;
  });
  assert.equal(f.requests.length, 1);
});

for (const [message, code] of [
  ['publication_open_attempt_limit', 'capacity_open'],
  ['publication_daily_attempt_limit', 'capacity_daily'],
  ['publication_retained_bytes_limit', 'capacity_bytes'],
]) test(`prepare and existing owner actions preserve exact capacity refusal ${message}`, async () => {
  for (const action of ['prepare-with-terms', 'owner-images-add-prepare']) {
    const f = fixture(); f.status = 409; f.body = {error: 'owner_contract', code: '54000', message, token: 'must not retain'};
    await assert.rejects(f.request(action), error => {
      assert.deepEqual(structuredClone(error), {code: '54000', message});
      assert.deepEqual(detail(f, error, 'prepare'), {code, stage: 'prepare'}); return true;
    });
    assert.equal(f.requests.length, 1);
  }
});

test('existing owner contract code and message stay unchanged', async () => {
  const f = fixture(); f.status = 403; f.body = {error: 'owner_contract', code: '42501', message: 'listing_price_identity_changed'};
  await assert.rejects(f.request('owner-edit-details-read'), error => {
    assert.deepEqual(structuredClone(error), {code: '42501', message: 'listing_price_identity_changed'}); return true;
  });
  assert.deepEqual(structuredClone(f.httpOptions[0].readErrorStatuses), [403, 409]);
});

test('a prepare HTTP 403 cannot be converted into a capacity rejection by its body', async () => {
  const f = fixture(); f.status = 403;
  f.body = {error: 'owner_contract', code: '54000', message: 'publication_open_attempt_limit'};
  await assert.rejects(f.request('prepare-with-terms'), error => error.message === 'context_changed'
    && assert.deepEqual(detail(f, error), {code: 'context_refused', stage: 'prepare', httpStatus: 403}) === undefined);
  assert.deepEqual(structuredClone(f.httpOptions[0].readErrorStatuses), [409, 503]);
});

test('prepare HTTP 403 bypasses malformed and oversized bodies before bounded parsing', async () => {
  for (const [body, headers] of [
    ['not valid JSON: private upstream text', {'content-type': 'application/json'}],
    [JSON.stringify({private: 'x'.repeat(65537)}), {'content-type': 'application/json', 'content-length': '65551'}],
    ['{}', {'content-type': 'application/json', 'content-length': 'invalid'}],
  ]) {
    const f = fixture(), response = new Response(body, {status: 403, headers});
    let reads = 0, cancellations = 0;
    const getReader = response.body.getReader.bind(response.body), cancel = response.body.cancel.bind(response.body);
    response.body.getReader = (...args) => {reads++; return getReader(...args);};
    response.body.cancel = (...args) => {cancellations++; return cancel(...args);};
    f.response = () => response;
    await assert.rejects(f.request('prepare-with-terms'), error => {
      assert.equal(error.message, 'context_changed');
      assert.deepEqual(detail(f, error), {code: 'context_refused', stage: 'prepare', httpStatus: 403});
      assert.doesNotMatch(JSON.stringify(error), /private|upstream|JSON|invalid/); return true;
    });
    assert.deepEqual(structuredClone(f.httpOptions[0].readErrorStatuses), [409, 503]);
    assert.equal(reads, 0); assert.equal(cancellations, 1); assert.equal(f.requests.length, 1);
  }
});

test('arbitrary or almost-matching prepare server errors are never accepted as capacity evidence', async () => {
  for (const body of [
    {error: 'owner_contract', code: '54000', message: 'publication_open_attempt_limit\n'},
    {error: 'owner_contract', code: '54000', message: 'private_internal_failure'},
    {error: 'owner_contract', code: '55000', message: 'publication_open_attempt_limit'},
    {error: 'private_error', code: '54000', message: 'publication_open_attempt_limit'},
    {error: 'owner_contract', code: 54000, message: 'publication_daily_attempt_limit'},
    ['owner_contract', '54000', 'publication_retained_bytes_limit'],
  ]) {
    const f = fixture(); f.status = 409; f.body = body;
    await assert.rejects(f.request('prepare-with-terms'), error => {
      assert.equal(error.message, 'outcome_unknown');
      assert.deepEqual(detail(f, error), {code: 'request_refused', stage: 'prepare', httpStatus: 409});
      assert.doesNotMatch(JSON.stringify(error), /publication_|private_internal|54000|55000/); return true;
    });
  }
});

test('service and request refusals preserve finite status and exact action stage without remote text', async () => {
  for (const [action, stage, status, code] of [
    ['prepare-with-terms', 'prepare', 503, 'service_unavailable'], ['status', 'status', 500, 'service_unavailable'],
    ['publish', 'publish', 409, 'request_refused'], ['cancel', 'cancel', 400, 'request_refused'],
    ['image-verify', 'image', 502, 'service_unavailable'],
  ]) {
    const f = fixture(); f.status = status; f.body = {private: 'never expose this'};
    await assert.rejects(f.request(action), error => {
      assert.equal(error.message, 'outcome_unknown'); assert.deepEqual(detail(f, error), {code, stage, httpStatus: status});
      assert.doesNotMatch(JSON.stringify(error), /private|expose/); return true;
    });
  }
});

test('network and malformed oversized replies keep the bounded reader behavior and safe classification', async () => {
  const failed = fixture(); failed.networkError = true;
  await assert.rejects(failed.request(), error => {
    assert.equal(error.code, 'outcome_unknown');
    assert.deepEqual(detail(failed, error), {code: 'network_failure', stage: 'status'}); return true;
  });
  const oversized = fixture(); oversized.body = {data: 'x'.repeat(65537)};
  await assert.rejects(oversized.request(), error => {
    assert.equal(error.code, 'invalid_response');
    assert.deepEqual(detail(oversized, error), {code: 'invalid_response', stage: 'status'}); return true;
  });
});

test('finite recovery metadata strips all extra fields and invalid codes, stages and HTTP values', () => {
  const f = fixture(), {PublicationRecoveryError, publicationRecoveryDetail} = f.recovery;
  const error = new PublicationRecoveryError('outcome_unknown', {code: 'attempt_not_found', stage: 'status',
    httpStatus: 200, token: 'secret', url: 'https://private.invalid', userId: actor.userId});
  assert.deepEqual(structuredClone(publicationRecoveryDetail(error)), {code: 'attempt_not_found', stage: 'status', httpStatus: 200});
  assert.deepEqual(Object.keys(error.detail).sort(), ['code', 'httpStatus', 'stage']); assert.equal(Object.isFrozen(error.detail), true);
  for (const status of [-1, 0, 99, 600, 200.5, '403', NaN, Infinity]) {
    const invalid = new PublicationRecoveryError('private raw message', {code: 'private raw code', stage: 'private raw stage', httpStatus: status});
    assert.equal(invalid.message, 'outcome_unknown');
    assert.deepEqual(structuredClone(publicationRecoveryDetail(invalid)), {code: 'unknown', stage: 'unknown'});
  }
  assert.deepEqual(structuredClone(publicationRecoveryDetail({detail: {code: 'auth_timeout', stage: 'auth'}, token: 'secret'}, 'status')),
    {code: 'unknown', stage: 'status'});
  const hostile = {}; Object.defineProperty(hostile, 'message', {get: () => assert.fail('Read arbitrary error getter')});
  assert.deepEqual(structuredClone(publicationRecoveryDetail(hostile, 'status')), {code: 'unknown', stage: 'status'});
});

for (const [sqlstate, code] of [['57014', 'query_canceled'], ['55P03', 'lock_not_available']]) {
  test(`actual status client retains finite RPC ${sqlstate} evidence from a 503 without remote text`, async () => {
    const f = fixture(); f.status = 503;
    const statusReport = {format: 'selqiro-publication-status-failure-v1', code, upstreamHttpStatus: 500, sqlstate};
    f.body = {error: 'outcome_unknown', statusReport, message: 'private server text', token: 'private token'};
    await assert.rejects(f.request(), error => {
      assert.deepEqual(detail(f, error), {code: 'service_unavailable', stage: 'status', httpStatus: 503, statusReport});
      assert.doesNotMatch(JSON.stringify(error), /private server|private token/); return true;
    });
    assert.deepEqual(Array.from(f.httpOptions[0].readErrorStatuses), [409, 429, 500, 502, 503, 504]);
    assert.equal(f.requests.length, 1);
  });
}

test('actual status transport has one 35 s bound and no automatic second HTTP request', async () => {
  const f = fixture(), response = deferred(); f.response = () => response.promise;
  const outer = f.readResult(signal => f.request('status', signal), new AbortController().signal);
  const rejected = assert.rejects(outer, error => detail(f, error).code === 'network_failure'); await flush();
  await f.advance(34999); assert.equal(f.requests[0].init.signal.aborted, false);
  await f.advance(1); await rejected; assert.equal(f.requests[0].init.signal.aborted, true);
  assert.equal(f.requests.length, 1); assert.equal(f.timerCount(), 0);
  response.resolve(Response.json({private: 'late ignored'})); await flush(); assert.equal(f.requests.length, 1);
});

test('status-only finite error parsing leaves non-status upload and publication budgets unchanged', async () => {
  const f = fixture(); await f.request('publish'); assert.equal(f.httpOptions[0].timeoutMs, 120000);
  await f.request('status'); assert.equal(f.httpOptions[1].timeoutMs, 35000);
  f.status = 503; f.body = {error: 'outcome_unknown', statusReport: {format: 'selqiro-publication-status-failure-v1',
    code: 'query_canceled', upstreamHttpStatus: 500, sqlstate: '57014', token: 'private'}};
  await assert.rejects(f.request(), error => {
    assert.deepEqual(detail(f, error), {code: 'service_unavailable', stage: 'status', httpStatus: 503}); return true;
  });
});
