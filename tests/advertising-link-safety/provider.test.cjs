'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {loader, deferred} = require('../helpers/jobs-public-loader.cjs');
const load = loader();
const {adLinkSafetyConfig} = load('src/server/advertising-link-safety/config.ts');
const {createAdLinkSafetyProvider, AdLinkSafetyProviderError} = load('src/server/advertising-link-safety/provider.ts');
const {parseAdLinkSafetyResult} = load('src/entities/advertising-link-safety/model/protocol.ts');
const now = Date.parse('2026-12-21T18:00:00Z');
const config = Object.freeze({apiKey: 'synthetic-server-api-key-0000000000', timeoutMs: 5000});
const url = 'https://example.com/public-offer?country=EE&category=car%20repair';
const json = (value, options = {}) => new Response(JSON.stringify(value), {...options,
  headers: {'content-type': 'application/json', ...options.headers}});
function fixture(value = {}, options = {}) {
  const calls = [];
  const provider = createAdLinkSafetyProvider({...config, ...options.config}, {now: options.now ?? (() => now),
    fetcher: async (...args) => {calls.push(args); return typeof value === 'function' ? value(...args) : json(value);}});
  return {calls, provider};
}
const invalid = error => error instanceof AdLinkSafetyProviderError && error.code === 'invalid_result' && error.uncertain === true;
const tick = () => new Promise(resolve => setImmediate(resolve));

test('configuration requires explicit private enablement and a bounded server key', () => {
  for (const environment of [{}, {GOOGLE_WEB_RISK_API_KEY: config.apiKey}, {SELQIRO_AD_LINK_CHECK_ENABLED: '1'},
    {SELQIRO_AD_LINK_CHECK_ENABLED: 'true', GOOGLE_WEB_RISK_API_KEY: config.apiKey},
    {SELQIRO_AD_LINK_CHECK_ENABLED: '1', NEXT_PUBLIC_GOOGLE_WEB_RISK_API_KEY: config.apiKey}])
    assert.equal(adLinkSafetyConfig(environment), null);
  for (const apiKey of ['', 'short', 'x'.repeat(257), 'a'.repeat(16) + '\n', 'x xxxxxxxxxxxxxxxx', 'https://example.com/private'])
    assert.equal(adLinkSafetyConfig({SELQIRO_AD_LINK_CHECK_ENABLED: '1', GOOGLE_WEB_RISK_API_KEY: apiKey}), null);
  const result = adLinkSafetyConfig({SELQIRO_AD_LINK_CHECK_ENABLED: '1', GOOGLE_WEB_RISK_API_KEY: config.apiKey,
    SELQIRO_AD_LINK_CHECK_TIMEOUT_MS: '999999', GOOGLE_WEB_RISK_ENDPOINT: 'https://other.example.com/'});
  assert.deepEqual(result, config); assert.equal(Object.isFrozen(result), true);
  for (const timeoutMs of [0, -1, 5001, Infinity, NaN, 1.5])
    assert.throws(() => createAdLinkSafetyProvider({...config, timeoutMs}), error => error.code === 'invalid_result' && !error.uncertain);
});

test('one lookup uses only fixed Google endpoint, core three threats and header credential', async () => {
  const x = fixture(); const result = await x.provider.lookup(url);
  assert.equal(x.calls.length, 1);
  const [request, init] = x.calls[0], parsed = new URL(request);
  assert.equal(parsed.origin, 'https://webrisk.googleapis.com'); assert.equal(parsed.pathname, '/v1/uris:search');
  assert.equal(parsed.searchParams.get('uri'), url);
  assert.deepEqual(parsed.searchParams.getAll('threatTypes'), ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE']);
  assert.deepEqual([...new Set(parsed.searchParams.keys())], ['uri', 'threatTypes']);
  assert.equal(request.includes(config.apiKey), false);
  assert.deepEqual(init.headers, {accept: 'application/json', 'x-goog-api-key': config.apiKey});
  assert.equal(init.method, 'GET'); assert.equal(init.body, undefined); assert.equal(init.credentials, 'omit');
  assert.equal(init.redirect, 'error'); assert.equal(init.cache, 'no-store'); assert.ok(init.signal instanceof AbortSignal);
  assert.deepEqual(result, {verdict: 'no_known_threats', threatTypes: [], checkedAt: now, expiresAt: now + 3600000});
  assert.deepEqual(parseAdLinkSafetyResult(result), result); assert.equal(Object.isFrozen(result), true);
});

test('no-match only means HTTP200 empty JSON object and uses explicit Selqiro freshness', async () => {
  const x = fixture(() => new Response(' \n { } \n ', {headers: {'content-type': 'Application/JSON; charset=utf-8'}}));
  assert.equal((await x.provider.lookup(url)).expiresAt, now + 3600000);
  for (const value of [null, [], false, '', 0, {threat: null}, {threat: {}}, {safe: true}, {threatTypes: []}, {error: null}])
    await assert.rejects(fixture(value).provider.lookup(url), invalid);
});

test('positive result preserves distinct supported threats and exact future expiry in epoch milliseconds', async () => {
  const x = fixture({threat: {threatTypes: ['UNWANTED_SOFTWARE', 'MALWARE'], expireTime: '2026-12-21T19:23:45.123456789Z'}});
  const result = await x.provider.lookup(url);
  assert.deepEqual(result, {verdict: 'threat_detected', threatTypes: ['MALWARE', 'UNWANTED_SOFTWARE'], checkedAt: now,
    expiresAt: Date.parse('2026-12-21T19:23:45.123Z')});
  assert.equal(Object.isFrozen(result.threatTypes), true);
  // The provider expiry is not replaced with the one-hour no-match policy.
  const long = fixture({threat: {threatTypes: ['SOCIAL_ENGINEERING'], expireTime: '2027-01-21T19:23:45Z'}});
  assert.equal((await long.provider.lookup(url)).expiresAt, Date.parse('2027-01-21T19:23:45Z'));
});

test('validated saved URI spelling is preserved exactly in the provider request', async () => {
  for (const saved of ['https://EXAMPLE.com/', 'https://example.com', 'https://example.com:443/',
    'https://example.com/pakkumine/õlivahetus', 'https://EXAMPLE.com:443/õli?teenus=pesu%20ja%20vaha#üksikasjad']) {
    const x = fixture();
    assert.equal((await x.provider.lookup(saved)).verdict, 'no_known_threats');
    assert.equal(x.calls.length, 1);
    assert.equal(new URL(x.calls[0][0]).searchParams.get('uri'), saved);
  }
});

test('invalid, private or whitespace-padded destinations are rejected before any external request', async () => {
  const x = fixture();
  for (const value of ['', undefined, null, 1, 'http://example.com/', ' https://example.com/', 'https://example.com/ ',
    '//example.com/', 'https://exa mple.com/', 'https://user:password@example.com/', 'https://localhost/',
    'https://127.0.0.1/', 'https://[::1]/', 'https://internal.local/', 'https://example.com:8443/',
    'https://example.com/\n', 'https://example.com/' + 'a'.repeat(2048)])
    await assert.rejects(x.provider.lookup(value), error => error.code === 'invalid_result' && error.uncertain === false);
  assert.equal(x.calls.length, 0);
});

test('malformed, expanded, duplicate, unsupported or expired threat results fail closed', async () => {
  const valid = {threatTypes: ['MALWARE'], expireTime: '2026-12-21T19:00:00Z'};
  const values = [
    {threat: valid, metadata: {}}, {threat: {...valid, safe: true}}, {threat: {...valid, threatTypes: []}},
    {threat: {...valid, threatTypes: ['MALWARE', 'MALWARE']}}, {threat: {...valid, threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING_EXTENDED_COVERAGE']}},
    {threat: {...valid, threatTypes: ['UNKNOWN']}}, {threat: {...valid, threatTypes: 'MALWARE'}},
    {threat: {expireTime: valid.expireTime}}, {threat: {threatTypes: ['MALWARE']}},
    ...['', 'tomorrow', '2026-12-21T18:00:00Z', '2026-12-21T17:59:59Z', '2026-12-21',
      '2027-02-30T12:00:00Z', '2027-01-01T24:00:00Z', '2027-01-01T12:00:00.1234567890Z', '2027-01-01T12:00:00+00:00']
      .map(expireTime => ({threat: {...valid, expireTime}})),
  ];
  for (const value of values) await assert.rejects(fixture(value).provider.lookup(url), invalid);
});

test('all non200 responses fail closed without retries and Retry-After is bounded', async () => {
  for (const status of [204, 301, 302, 400, 401, 403, 408, 429, 500, 503, 504]) {
    const x = fixture(() => new Response(null, {status}));
    await assert.rejects(x.provider.lookup(url), error => error.code === 'provider_failed' && error.uncertain === true && error.retryAfterMs === 60000);
    assert.equal(x.calls.length, 1);
  }
  for (const [retryAfter, expected] of [['1', 60000], ['900', 900000], ['999999999999999999999999999', 3600000],
    ['-1', 60000], ['not-a-delay', 60000], ['Mon, 21 Dec 2026 18:02:00 GMT', 120000]]) {
    const x = fixture(() => new Response(null, {status: 429, headers: {'retry-after': retryAfter}}));
    await assert.rejects(x.provider.lookup(url), error => error.retryAfterMs === expected);
  }
});

test('followed redirects, non-JSON, missing bodies, invalid UTF8 and malformed JSON cannot become no-match', async () => {
  const redirected = json({}); Object.defineProperty(redirected, 'redirected', {value: true});
  const responses = [redirected, new Response('{}'), new Response('{}', {headers: {'content-type': 'text/html'}}),
    new Response(null, {headers: {'content-type': 'application/json'}}),
    new Response(new Uint8Array([0xff, 0xfe, 0x7b, 0x7d]), {headers: {'content-type': 'application/json'}}),
    ...['', '{', '{}trailing', '{"threat":'].map(body => new Response(body, {headers: {'content-type': 'application/json'}}))];
  for (const response of responses) await assert.rejects(fixture(() => response).provider.lookup(url), invalid);
});

test('both declared and streamed body size are bounded at 64KiB and failed streams are cancelled', async () => {
  let declaredCancelled = 0;
  const declared = new ReadableStream({cancel() {declaredCancelled++;}});
  const x = fixture(() => new Response(declared, {headers: {'content-type': 'application/json', 'content-length': '65537'}}));
  await assert.rejects(x.provider.lookup(url), invalid); assert.equal(declaredCancelled, 1); assert.equal(declared.locked, false);
  let cancelled = 0;
  const stream = new ReadableStream({start(controller) {controller.enqueue(new Uint8Array(32768)); controller.enqueue(new Uint8Array(32769));},
    cancel() {cancelled++;}});
  await assert.rejects(fixture(() => new Response(stream, {headers: {'content-type': 'application/json'}})).provider.lookup(url), invalid);
  assert.equal(cancelled, 1); assert.equal(stream.locked, false);
  const exact = fixture(() => new Response('{}' + ' '.repeat(65534), {headers: {'content-type': 'application/json'}}));
  assert.equal((await exact.provider.lookup(url)).verdict, 'no_known_threats');
});

test('a chunked response is read fully and validity is assessed at completion', async () => {
  let checkedAt = now;
  const stream = new ReadableStream({start(controller) {
    controller.enqueue(new TextEncoder().encode('{"threat":'));
    controller.enqueue(new TextEncoder().encode('{"threatTypes":["MALWARE"],"expireTime":"2026-12-21T18:00:01Z"}}'));
    checkedAt = now + 2000; controller.close();
  }});
  const x = fixture(() => new Response(stream, {headers: {'content-type': 'application/json'}}), {now: () => checkedAt});
  await assert.rejects(x.provider.lookup(url), invalid); assert.equal(stream.locked, false);
});

test('transport failures expose only stable codes, never URLs, key or remote error body', async () => {
  const secret = 'private remote ' + url + ' ' + config.apiKey;
  const x = fixture(() => {throw new Error(secret);});
  await assert.rejects(x.provider.lookup(url), error => error.code === 'provider_failed' && error.uncertain === true
    && error.message === 'provider_failed' && !error.stack.includes(secret));
  assert.equal(x.calls.length, 1);
  const remote = fixture(() => new Response(secret, {status: 503}));
  await assert.rejects(remote.provider.lookup(url), error => error.message === 'provider_failed');
});

test('the total deadline ends a fetch even if an injected transport ignores abort', async () => {
  const pending = deferred(), x = fixture(() => pending.promise, {config: {timeoutMs: 20}});
  await assert.rejects(x.provider.lookup(url), error => error.code === 'timeout' && error.uncertain === true);
  assert.equal(x.calls.length, 1); assert.equal(x.calls[0][1].signal.aborted, true);
  let cancelled = 0;
  const lateBody = new ReadableStream({cancel() {cancelled++;}});
  pending.resolve(new Response(lateBody, {headers: {'content-type': 'application/json'}}));
  await tick(); assert.equal(cancelled, 1); assert.equal(lateBody.locked, false);
});

test('the deadline covers a stalled body, cancels and releases it without waiting for cancellation', async () => {
  let cancelled = 0;
  const body = new ReadableStream({start(controller) {controller.enqueue(new TextEncoder().encode('{}'));},
    cancel() {cancelled++; return new Promise(() => {});}});
  const x = fixture(() => new Response(body, {headers: {'content-type': 'application/json'}}), {config: {timeoutMs: 20}});
  await assert.rejects(x.provider.lookup(url), error => error.code === 'timeout' && error.uncertain === true);
  assert.equal(cancelled, 1); assert.equal(body.locked, false); assert.equal(x.calls[0][1].signal.aborted, true);
});

test('immediately available zero-byte stream chunks cannot evade the deadline', async () => {
  let cancelled = 0;
  const body = new ReadableStream({pull(controller) {controller.enqueue(new Uint8Array());}, cancel() {cancelled++;}});
  const x = fixture(() => new Response(body, {headers: {'content-type': 'application/json'}}), {config: {timeoutMs: 20}});
  await assert.rejects(x.provider.lookup(url), error => error.code === 'timeout' && error.uncertain === true);
  assert.equal(cancelled, 1); assert.equal(body.locked, false);
});

test('caller cancellation before dispatch sends nothing; cancellation during body reading stays unknown', async () => {
  const already = new AbortController(); already.abort(); const unused = fixture();
  await assert.rejects(unused.provider.lookup(url, already.signal), error => error.code === 'provider_failed' && error.uncertain === false);
  assert.equal(unused.calls.length, 0);
  const controller = new AbortController(); let cancelled = 0;
  const body = new ReadableStream({cancel() {cancelled++;}});
  const x = fixture(() => new Response(body, {headers: {'content-type': 'application/json'}}));
  const lookup = x.provider.lookup(url, controller.signal); await tick(); controller.abort('private reason');
  await assert.rejects(lookup, error => error.code === 'provider_failed' && error.uncertain === true && !error.message.includes('private'));
  assert.equal(cancelled, 1); assert.equal(body.locked, false);
});

test('a rejected body read fails closed and leaves no locked response body', async () => {
  const body = new ReadableStream({pull(controller) {controller.error(new Error('private stream failure'));}});
  const x = fixture(() => new Response(body, {headers: {'content-type': 'application/json'}}));
  await assert.rejects(x.provider.lookup(url), error => error.code === 'provider_failed' && error.message === 'provider_failed');
  await tick(); assert.equal(body.locked, false);
});

test('provider rejects nested links and private or malformed targets before network activity',async()=>{
  const {provider,calls}=fixture();
  for(const suffix of ['?next=//other.example.com', '?destination=https%3A%2F%2Fother.example.com',
    '?next=javascript%3Avoid(0)', '#access_token=secret', '?Authorization=secret', '/%25ff']){
    await assert.rejects(provider.lookup('https://shop.example.com/'+suffix),
      error=>error.code==='invalid_result' && !error.uncertain);
  }
  assert.equal(calls.length,0);
});
