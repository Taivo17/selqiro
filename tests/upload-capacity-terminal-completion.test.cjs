'use strict';
// Real account orchestrator and one-object transport; synthetic external I/O only.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {createAccountUploadCompletion} = require('../src/server/listing-publication/journey/completeAccountUpload.ts');
const API = 'https://abcdefghijklmnopqrst.supabase.co', TOKEN = 'synthetic-user-token';
const id = n => `71000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const USER = id(1), IDENTITY = id(2), BUCKET = 'listing-publication-private';
const CONFIG = {projectOrigin: API, publicKey: 'synthetic-public', serviceKey: 'synthetic-service'};
const scope = () => ({expectedUserId: USER, expectedIdentityId: IDENTITY});
const args = () => ({p_expected_user_id: USER, p_expected_identity_id: IDENTITY});
const json = (v, status = 200) => Response.json(v, {status});
const claimName = stage => `claim_listing_account_${stage}_cleanup_v1`;
const recordName = stage => `record_listing_account_${stage}_cleanup_v1`;
function task(stage, n) {
  return {schema_version: 1, object_id: id(100 + n), work_key: id(200 + n), bucket_id: BUCKET,
    object_path: `v1/${id(300 + n)}/${id(400 + n)}/${stage === 'source' || n % 2 === 0 ? 'source.upload' : 'web-v1.webp'}`,
    try_count: 1, lease_until_epoch: Math.floor(Date.now() / 1000) + 60};
}
function fixture(options = {}) {
  const calls = [], errors = [], claims = {source: 0, terminal: 0};
  let current = null, stage = null, serial = 0;
  const fetcher = async (url, init) => {
    const u = new URL(url), name = u.pathname.split('/').pop(), headers = new Headers(init.headers);
    const call = {name, path: u.pathname, method: init.method, body: init.body ? JSON.parse(init.body) : null, init};
    calls.push(call);
    try {
      assert.equal(u.origin, API); assert.equal(init.redirect, 'error'); assert.equal(init.cache, 'no-store');
      assert.equal(init.credentials, 'omit');
      const auth = u.pathname === '/auth/v1/user';
      assert.equal(headers.get('apikey'), auth ? CONFIG.publicKey : CONFIG.serviceKey);
      assert.equal(headers.get('authorization'), 'Bearer ' + (auth ? TOKEN : CONFIG.serviceKey));
      if (auth) return options.auth ? options.auth(call) : json({id: USER});
      for (const candidate of ['source', 'terminal']) {
        if (name === claimName(candidate)) {
          assert.equal(init.method, 'POST'); assert.deepEqual(call.body, args());
          stage = candidate; claims[stage] += 1;
          const next = () => {
            if (claims[stage] > (options[stage] ?? 1)) return json(null);
            current = task(stage, ++serial); return json(current);
          };
          return options.claim ? options.claim(stage, claims[stage], next, call) : next();
        }
        if (name === recordName(candidate)) {
          assert.equal(candidate, stage); assert.equal(init.method, 'POST');
          assert.deepEqual(call.body, {...args(), p_object_id: current.object_id,
            p_work_key: current.work_key, p_result: call.body.p_result});
          const next = () => json({object_id: current.object_id, work_key: current.work_key,
            state: call.body.p_result === 'deleted' ? 'deleted' : 'retry_wait'});
          return options.record ? options.record(stage, current, next, call) : next();
        }
      }
      if (init.method === 'DELETE') {
        assert.equal(u.pathname, `/storage/v1/object/${BUCKET}`);
        assert.deepEqual(call.body, {prefixes: [current.object_path]});
        return options.remove ? options.remove(stage, current) : json([{name: current.object_path}]);
      }
      assert.equal(init.method, 'GET');
      assert.equal(u.pathname, `/storage/v1/object/authenticated/${BUCKET}/${current.object_path}`);
      assert.deepEqual([...u.searchParams.keys()], ['cacheNonce']);
      assert.equal(calls.at(-2).method, 'DELETE');
      assert.match(u.searchParams.get('cacheNonce'), /^[0-9a-f-]{36}$/);
      return options.readback ? options.readback(stage) : json({}, 404);
    } catch (e) { errors.push(e.message); throw e; }
  };
  const complete = createAccountUploadCompletion(CONFIG, fetcher);
  return {calls, claims, async run(input = scope(), signal) {
    try { return await complete(TOKEN, input, signal); }
    finally { assert.deepEqual(errors, [], 'No swallowed fixture assertions'); }
  }};
}
const deletes = f => f.calls.filter(c => c.method === 'DELETE');

test('one authentication runs SOURCE then terminal SOURCE/WEB with separate bound recorders', async () => {
  const f = fixture({terminal: 2});
  assert.equal(await f.run(), 3);
  assert.equal(f.calls.filter(c => c.path === '/auth/v1/user').length, 1);
  assert.deepEqual(f.calls.filter(c => c.name.startsWith('record_')).map(c => c.name),
    [recordName('source'), recordName('terminal'), recordName('terminal')]);
  assert.equal(deletes(f).length, 3);
  const sourceIdle = f.calls.map(c => c.name).lastIndexOf(claimName('source'));
  const firstTerminal = f.calls.findIndex(c => c.name === claimName('terminal'));
  assert.ok(firstTerminal > sourceIdle);
});

test('literal null SOURCE claim allows the terminal capability; two null claims mean no work', async () => {
  const f = fixture({source: 0}); assert.equal(await f.run(), 1);
  const empty = fixture({source: 0, terminal: 0}); assert.equal(await empty.run(), 0);
  assert.deepEqual(empty.calls.map(c => c.name), ['user', claimName('source'), claimName('terminal')]);
});

test('twenty confirmed objects is one shared budget across both capabilities', async () => {
  const f = fixture({source: 12, terminal: 30});
  assert.equal(await f.run(), 20); assert.equal(deletes(f).length, 20);
  assert.deepEqual(f.claims, {source: 13, terminal: 8});
});

test('twenty SOURCE completions exhaust the budget without a terminal request', async () => {
  const f = fixture({source: 21, terminal: 1});
  assert.equal(await f.run(), 20); assert.equal(f.claims.terminal, 0);
});

for (const [label, response] of [
  ['refused', () => json({code: '42501'}, 403)],
  ['missing capability', () => json({code: 'PGRST202'}, 404)],
  ['unknown server error', () => json({code: 'XX000'}, 500)],
  ['malformed object', () => json({})],
  ['non-null array', () => json([])],
  ['WEB from SOURCE capability', () => json({...task('source', 1), object_path: task('terminal', 1).object_path})],
]) test(label + ' SOURCE claim stops without terminal fallback or deletion', async () => {
  const f = fixture({claim: () => response()});
  assert.equal(await f.run(), 0); assert.equal(f.claims.source, 1);
  assert.equal(f.claims.terminal, 0); assert.equal(deletes(f).length, 0);
});

test('an uncertain SOURCE durable record stops before terminal work', async () => {
  const f = fixture({record: (stage, current) => json({object_id: current.object_id, work_key: id(999), state: 'deleted'})});
  assert.equal(await f.run(), 0); assert.equal(f.claims.terminal, 0); assert.equal(deletes(f).length, 1);
});

test('earlier SOURCE progress survives terminal record uncertainty without crediting its DELETE', async () => {
  const f = fixture({terminal: 10, record: (stage, current, next) => stage === 'source' ? next()
    : json({object_id: current.object_id, work_key: id(999), state: 'deleted'})});
  assert.equal(await f.run(), 1); assert.equal(f.claims.terminal, 1); assert.equal(deletes(f).length, 2);
});

test('a malformed terminal claim cannot delete or select another class', async () => {
  const f = fixture({source: 0, claim: (stage, n, next) => stage === 'source' ? next()
    : json({...task('terminal', 1), object_path: 'v1/foreign/path/web-v1.webp'})});
  assert.equal(await f.run(), 0); assert.equal(f.claims.terminal, 1); assert.equal(deletes(f).length, 0);
});

test('a still-present terminal object records a non-deleted outcome and stops the pass', async () => {
  const f = fixture({source: 0, terminal: 5, readback: () => new Response('still present')});
  assert.equal(await f.run(), 0); assert.equal(f.claims.terminal, 1);
  assert.notEqual(f.calls.find(c => c.name === recordName('terminal')).body.p_result, 'deleted');
});

test('the copied current actor scope also binds terminal work after caller mutation', async () => {
  const input = scope();
  const f = fixture({source: 0, auth: () => { input.expectedUserId = id(888); input.expectedIdentityId = id(999); return json({id: USER}); }});
  assert.equal(await f.run(input), 1);
  assert.deepEqual(f.calls.find(c => c.name === claimName('terminal')).body, args());
});

test('wrong authenticated account prevents both capabilities', async () => {
  const f = fixture({auth: () => json({id: id(999)})});
  assert.equal(await f.run(), 0); assert.equal(f.calls.length, 1);
});

test('one 25-second deadline spans SOURCE and terminal work and retains only confirmed progress', async () => {
  const original = global.setTimeout; let expire, passTimers = 0;
  global.setTimeout = (callback, delay, ...rest) => {
    if (delay === 25_000) { passTimers++; expire = callback; }
    return original(callback, delay, ...rest);
  };
  try {
    const f = fixture({claim: (stage, n, next) => {
      if (stage === 'source') return next();
      queueMicrotask(expire); return new Promise(() => {});
    }});
    assert.equal(await f.run(), 1); assert.equal(passTimers, 1); assert.equal(f.claims.terminal, 1);
    assert.equal(f.calls.at(-1).init.signal.aborted, true);
  } finally { global.setTimeout = original; }
});
