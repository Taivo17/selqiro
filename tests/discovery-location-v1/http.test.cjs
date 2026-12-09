'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {loader, deferred, J, P} = require('../helpers/jobs-public-loader.cjs');
const load = loader();
const {createDiscoveryLocationHandler} = load('src/server/discovery-location/handler.ts');
const {createDiscoveryLocationService} = load('src/server/discovery-location/service.ts');
const {createDiscoveryLocationProofs} = load('src/server/discovery-location/proof.ts');
const {DiscoveryLocationError} = load('src/server/discovery-location/errors.ts');
const config = {projectOrigin: 'https://exampleproject.supabase.co', appOrigin: 'https://app.example.test',
  publicKey: 'synthetic-public-key', serviceKey: 'synthetic-private-server-key'};
const loc = {country_code: 'EE', country_name: 'Eesti', place_name: 'Türi', region_name: 'Järva maakond', latitude: 58.808,
  longitude: 25.429, precision: 'locality', source: 'geoapify', source_id: 'synthetic-turi', source_kind: 'city'};
const suggest = {action: 'suggest', country_code: 'EE', query: 'Türi', language: 'et'};
const proof = createDiscoveryLocationProofs(config.serviceKey, config.projectOrigin, config.appOrigin).issue(loc).proof;
const select = {action: 'select', country_code: 'EE', proof};
function post(value = suggest, options = {}) {
  const {headers, query = '', ...extra} = options;
  return new Request(config.appOrigin + '/api/discovery/locations' + query, {method: 'POST', headers: {
    origin: config.appOrigin, host: new URL(config.appOrigin).host, 'content-type': 'application/json', ...headers},
    body: JSON.stringify(value), ...extra});
}
function get(query = `?center=${P}&country=EE`, options = {}) {
  const {headers, ...extra} = options;
  return new Request(config.appOrigin + '/api/discovery/locations' + query, {headers: {host: new URL(config.appOrigin).host, ...headers}, ...extra});
}
function fixture(options = {}) {
  const calls = [], guards = [];
  const service = {suggest: async (...args) => {calls.push(['suggest', ...args]); return {suggestions: []};},
    select: async (...args) => {calls.push(['select', ...args]); return {center: {id: P, location: loc}};},
    resolve: async (...args) => {calls.push(['resolve', ...args]); return {center: {id: P, location: loc}};}, ...options.service};
  const guard = async (...args) => {guards.push(args); if (options.guard) return options.guard(...args);};
  return {calls, guards, run: createDiscoveryLocationHandler(config, null, {service, environmentGuard: guard,
    ...(options.deadlineMs ? {deadlineMs: options.deadlineMs} : {})})};
}

test('anonymous suggest and select work without authentication; arbitrary browser auth never becomes an upstream credential', async () => {
  const f = fixture();
  assert.equal((await f.run(post())).status, 200);
  assert.equal((await f.run(post(select, {headers: {authorization: 'Bearer untrusted-browser-token', cookie: 'private=never-forward'}}))).status, 200);
  assert.deepEqual(f.calls.map(row => row[0]), ['suggest', 'select']);
  assert.deepEqual(f.calls[0][1], suggest); assert.deepEqual(f.calls[1][1], select);
  assert.equal(f.calls[0].length, 3); assert.ok(f.calls[0][2] instanceof AbortSignal);
  assert.ok(!JSON.stringify(f.calls).includes('untrusted-browser-token'));
});
test('public UUID resolve accepts a normal same-site GET with no Origin header or geocoder key', async () => {
  const f = fixture(), response = await f.run(get());
  assert.equal(response.status, 200); assert.deepEqual(await response.json(), {center: {id: P, location: loc}});
  assert.deepEqual(f.calls[0].slice(0, 2), ['resolve', {center_id: P, country_code: 'EE'}]);
});
test('missing/foreign origin or wrong host rejects quota-consuming POSTs before body, guard or service execution', async () => {
  const f = fixture();
  for (const headers of [{origin: ''}, {origin: 'https://foreign.example'}, {host: 'foreign.example'},
    {origin: 'null'}, {host: 'app.example.test.evil'}]) assert.equal((await f.run(post(suggest, {headers}))).status, 403);
  assert.equal((await f.run(get(undefined, {headers: {origin: 'https://foreign.example'}}))).status, 403);
  assert.equal((await f.run(get(undefined, {headers: {host: 'foreign.example'}}))).status, 403);
  assert.equal(f.calls.length, 0); assert.equal(f.guards.length, 0);
});
test('all response envelopes are no-store, same-origin and nosniff, including failures', async () => {
  const f = fixture();
  for (const response of [await f.run(post()), await f.run(get()), await f.run(post({action: 'unknown'}))]) {
    assert.equal(response.headers.get('cache-control'), 'private, no-store');
    assert.equal(response.headers.get('cross-origin-resource-policy'), 'same-origin');
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
    assert.equal(response.headers.get('access-control-allow-origin'), null);
  }
});
test('GET has exactly country and center; malformed sharing links cannot silently widen to another search', async () => {
  const f = fixture();
  for (const query of ['', `?center=${P}`, '?country=EE', `?center=${P}&country=ee`, `?center=${P}&country=ZZ`,
    '?center=bad&country=EE', `?center=${P}&country=EE&country=LV`, `?center=${P}&country=EE&center=${J}`,
    `?center=${P}&country=EE&latitude=58`, `?center=${P}&country=EE&proof=abc`, '?country=EE&center=' + 'x'.repeat(300)])
    assert.equal((await f.run(get(query))).status, 400, query);
  assert.equal(f.calls.length, 0); assert.equal(f.guards.length, 0);
});
test('POST action-specific exact keys reject coordinates, actor payloads, duplicate action shapes and query-string input', async () => {
  const f = fixture();
  for (const value of [{...suggest, latitude: 58}, {...suggest, user_id: J}, {...select, location: loc},
    {...select, identity_id: J}, {...suggest, proof}, {action: 'resolve', country_code: 'EE', center_id: P}, [], null,
    {...suggest, language: 'auto'}, {...suggest, query: 'Türi\n'}, {...suggest, query: 'a'}])
    assert.equal((await f.run(post(value))).status, 400);
  assert.equal((await f.run(post(suggest, {query: '?country=EE'}))).status, 400);
  assert.equal(f.calls.length, 0); assert.equal(f.guards.length, 0);
});
test('oversized, misdeclared, encoded, malformed or non-UTF8 JSON is rejected before the database guard', async () => {
  const f = fixture();
  const cases = [post({query: 'x'.repeat(33000)}), post(suggest, {headers: {'content-length': '32769'}}),
    post(suggest, {headers: {'content-length': '1'}}), post(suggest, {headers: {'content-length': '-1'}}),
    post(suggest, {headers: {'content-type': 'text/plain'}}), post(suggest, {headers: {'content-encoding': 'gzip'}}),
    post(suggest, {body: '{invalid'}), post(suggest, {body: Uint8Array.from([0xff, 0xfe])})];
  for (const request of cases) assert.equal((await f.run(request)).status, 400);
  assert.equal(f.calls.length, 0); assert.equal(f.guards.length, 0);
});
test('unsupported methods are refused without performing a read or a write', async () => {
  const f = fixture(); assert.equal((await f.run(get('', {method: 'DELETE'}))).status, 405);
  assert.equal(f.calls.length, 0); assert.equal(f.guards.length, 0);
});
test('expired selection, missing center, quota limits and unknown failures remain distinct and redacted', async () => {
  for (const [failure, status, code] of [[new DiscoveryLocationError('selectionExpired'), 400, 'selectionExpired'],
    [new DiscoveryLocationError('not_found'), 404, 'not_found'], [new DiscoveryLocationError('rateLimited', 30), 429, 'rateLimited'],
    [Error('private database and provider credentials'), 503, 'unavailable']]) {
    const f = fixture({service: {select: async () => {throw failure;}}});
    const response = await f.run(post(select)); assert.equal(response.status, status);
    assert.deepEqual(await response.json(), {error: code});
    assert.equal(response.headers.get('retry-after'), status === 429 ? '30' : null);
  }
});
test('handler deadline covers a stalled request body and cancels its reader without invoking the database', async () => {
  let cancelled = false;
  const stream = new ReadableStream({cancel() {cancelled = true;}});
  const f = fixture({deadlineMs: 10}), request = post(suggest, {body: stream, duplex: 'half'});
  const response = await f.run(request); assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {error: 'unavailable'});
  assert.equal(cancelled, true); assert.equal(f.calls.length, 0); assert.equal(f.guards.length, 0);
});
test('handler deadline bounds a stalled environment check and does not start the later service', async () => {
  const pending = deferred(), f = fixture({deadlineMs: 10, guard: async () => pending.promise});
  const response = await f.run(post()); assert.equal(response.status, 503); assert.equal(f.calls.length, 0);
  pending.resolve(); await new Promise(resolve => setImmediate(resolve)); assert.equal(f.calls.length, 0);
});
test('handler deadline returns no false center even when a registration service ignores abort', async () => {
  const pending = deferred(), f = fixture({deadlineMs: 10, service: {select: async () => pending.promise}});
  const response = await f.run(post(select)); assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {error: 'unavailable'});
  pending.resolve({center: {id: P, location: loc}});
});
test('late reserve response after deadline cannot start a provider request or cache mutation', async () => {
  const pending = deferred(), calls = [], providers = [];
  const service = createDiscoveryLocationService(config, null, {
    transport: {rpc: async name => {calls.push(name); return pending.promise;}},
    provider: {configured: true, suggest: async () => {providers.push(true); return [loc];}},
  });
  const run = createDiscoveryLocationHandler(config, null, {service, environmentGuard: async () => {}, deadlineMs: 10});
  assert.equal((await run(post())).status, 503);
  pending.resolve({state: 'claimed', lease_id: J}); await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(calls, ['reserve_discovery_location_lookup_v1']); assert.equal(providers.length, 0);
});
test('request cancellation wins a pending operation and signals cancellation to the service', async () => {
  let capturedSignal; const entered = deferred(), c = new AbortController();
  const f = fixture({service: {resolve: async (_input, signal) => {capturedSignal = signal; entered.resolve(); return new Promise(() => {});}}});
  const result = f.run(get(undefined, {signal: c.signal})); await entered.promise; c.abort();
  assert.equal((await result).status, 503); assert.equal(capturedSignal.aborted, true);
});
test('response bound rejects excessive data without returning partial suggestions', async () => {
  const f = fixture({service: {suggest: async () => ({suggestions: [{payload: 'x'.repeat(262145)}]})}});
  const response = await f.run(post()); assert.equal(response.status, 503); assert.deepEqual(await response.json(), {error: 'unavailable'});
});
test('actual Next route exports only bounded GET/POST center handlers and returns unavailable for missing server configuration', async () => {
  const calls = [];
  const route = loader({'src/server/discovery-location/handler.ts': {
    discoveryLocationHandler: () => async request => {calls.push(request.method); return new Response('{}');},
    discoveryLocationUnavailableResponse: () => new Response('{"error":"unavailable"}', {status: 503}),
  }})('app/api/discovery/locations/route.ts');
  assert.equal(route.runtime, 'nodejs'); assert.equal(route.dynamic, 'force-dynamic'); assert.equal(route.maxDuration, 30);
  assert.equal((await route.GET(get())).status, 200); assert.equal((await route.POST(post())).status, 200);
  assert.deepEqual(calls, ['GET', 'POST']);
  const missing = loader({'src/server/discovery-location/handler.ts': {
    discoveryLocationHandler: () => null, discoveryLocationUnavailableResponse: () => new Response('{"error":"unavailable"}', {status: 503}),
  }})('app/api/discovery/locations/route.ts');
  assert.equal((await missing.GET(get())).status, 503); assert.equal((await missing.POST(post())).status, 503);
});
