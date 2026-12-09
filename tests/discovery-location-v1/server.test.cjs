'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {loader, deferred, U, I, J, P} = require('../helpers/jobs-public-loader.cjs');
const load = loader();
const {createDiscoveryLocationProofs} = load('src/server/discovery-location/proof.ts');
const {createLocationProofs} = load('src/server/profile-location/proof.ts');
const {createOfferLocationProofs} = load('src/server/offer-location/proof.ts');
const {createDiscoveryLocationService} = load('src/server/discovery-location/service.ts');
const {createDiscoveryLocationTransport} = load('src/server/discovery-location/transport.ts');
const {DiscoveryLocationError} = load('src/server/discovery-location/errors.ts');
const config = {projectOrigin: 'https://exampleproject.supabase.co', appOrigin: 'https://app.example.test',
  publicKey: 'synthetic-public-key', serviceKey: 'synthetic-private-server-key'};
const NOW = 1800000000000, signal = () => new AbortController().signal;
const loc = extra => ({country_code: 'EE', country_name: 'Eesti', place_name: 'Türi', region_name: 'Järva maakond',
  latitude: 58.808, longitude: 25.429, precision: 'locality', source: 'geoapify', source_id: 'synthetic-turi', source_kind: 'city', ...extra});
const suggest = extra => ({action: 'suggest', country_code: 'EE', query: 'Türi', language: 'et', ...extra});
const proofFactory = (now = () => NOW, overrides = {}) => createDiscoveryLocationProofs(overrides.serviceKey ?? config.serviceKey,
  overrides.projectOrigin ?? config.projectOrigin, overrides.appOrigin ?? config.appOrigin, now);
const selection = extra => ({action: 'select', country_code: 'EE', proof: proofFactory().issue(loc()).proof, ...extra});
const resolve = extra => ({center_id: P, country_code: 'EE', ...extra});
const json = (value, status = 200) => new Response(JSON.stringify(value), {status, headers: {'content-type': 'application/json'}});
const names = calls => calls.map(row => row.name);
function fixture(options = {}) {
  const calls = [], providers = [];
  const transport = {rpc: async (name, args, requestSignal) => {
    calls.push({name, args, signal: requestSignal});
    if (options.rpc) return options.rpc(name, args, requestSignal);
    if (name === 'reserve_discovery_location_lookup_v1') return options.reservation ?? {state: 'claimed', lease_id: J};
    if (name === 'complete_discovery_location_lookup_v1') return options.completed ?? {stored: true};
    if (name === 'select_discovery_location_center_v1') return options.selected ?? {center: {id: P, location: args.p_location}};
    if (name === 'get_public_discovery_center_v1') return Object.hasOwn(options, 'resolved') ? options.resolved : {center: {id: P, location: loc()}};
    throw Error('unexpected RPC');
  }};
  const provider = {configured: options.configured ?? true, suggest: async (...args) => {
    providers.push(args);
    if (options.providerCall) return options.providerCall(...args);
    return options.locations ?? [loc()];
  }};
  const service = createDiscoveryLocationService(config, null, {transport, provider, now: options.now ?? (() => NOW)});
  return {service, calls, providers};
}

test('discovery proof binds coarse location, selected country, version, application and project', () => {
  const proofs = proofFactory(), issued = proofs.issue(loc());
  assert.deepEqual(proofs.verify(issued.proof, 'EE'), loc());
  const payload = JSON.parse(Buffer.from(issued.proof.split('.')[0], 'base64url'));
  assert.equal(payload.purpose, 'selqiro.discovery-location.selection.v1'); assert.equal(payload.version, 1);
  assert.equal(payload.expires_at - payload.issued_at, 1800);
  for (const country of ['LV', 'ee', 'ZZ']) assert.throws(() => proofs.verify(issued.proof, country), error => error.code === 'invalid');
  for (const overrides of [{appOrigin: 'https://other.example.test'}, {projectOrigin: 'https://otherproject.supabase.co'}, {serviceKey: 'different-key'}])
    assert.throws(() => proofFactory(() => NOW, overrides).verify(issued.proof, 'EE'), error => error.code === 'invalid');
  for (const changes of [{latitude: 1}, {country_code: 'LV'}, {source_id: 'forged'}, {precision: 'exact'}]) {
    const forged = {...payload, location: {...payload.location, ...changes}};
    assert.throws(() => proofs.verify(Buffer.from(JSON.stringify(forged)).toString('base64url') + '.' + issued.proof.split('.')[1], 'EE'), error => error.code === 'invalid');
  }
});
test('discovery selection proof cannot grant a profile or offer write and actor proofs cannot create a public center', () => {
  const discovery = proofFactory(), profile = createLocationProofs(config.serviceKey, config.projectOrigin, config.appOrigin, () => NOW);
  const offer = createOfferLocationProofs(config.serviceKey, config.projectOrigin, config.appOrigin, () => NOW);
  const actor = {user_id: U, identity_id: I}, offerActor = {userId: U, identityId: I};
  const publicProof = discovery.issue(loc()).proof;
  assert.throws(() => profile.verify(publicProof, actor), error => error.code === 'invalid');
  for (const kind of ['listing', 'service', 'job', 'horse_offer']) {
    assert.throws(() => offer.verify(publicProof, offerActor, kind), error => error.code === 'invalid');
    assert.throws(() => discovery.verify(offer.issue(loc(), offerActor, kind).proof, 'EE'), error => error.code === 'invalid');
  }
  assert.throws(() => discovery.verify(profile.issue(loc(), actor).proof, 'EE'), error => error.code === 'invalid');
});
test('expired, future, noncanonical and oversized proofs fail closed', () => {
  const issued = proofFactory().issue(loc()).proof;
  assert.throws(() => proofFactory(() => NOW + 1800000).verify(issued, 'EE'), error => error.code === 'selectionExpired');
  assert.throws(() => proofFactory(() => NOW - 31000).verify(issued, 'EE'), error => error.code === 'invalid');
  for (const value of [null, '', issued + '=', issued + '.extra', 'a'.repeat(16385) + '.b', 'ab.cd'])
    assert.throws(() => proofFactory().verify(value, 'EE'), error => error.code === 'invalid');
});
test('one cache miss takes a single shared lease and caches one normalized result set without creating centers', async () => {
  const points = [loc(), loc({source_id: 'synthetic-region', place_name: 'Järva maakond', region_name: '', precision: 'region', source_kind: 'county'})];
  const f = fixture({locations: points}), result = await f.service.suggest(suggest(), signal());
  assert.deepEqual(names(f.calls), ['reserve_discovery_location_lookup_v1', 'complete_discovery_location_lookup_v1']);
  assert.match(f.calls[0].args.p_query_hash, /^[a-f0-9]{64}$/);
  assert.deepEqual(Object.keys(f.calls[0].args).sort(), ['p_country_code', 'p_language', 'p_query_hash']);
  assert.deepEqual(f.calls[1].args, {p_lease_id: J, p_locations: points});
  assert.equal(f.providers.length, 1); assert.equal(f.providers[0][0], 'EE'); assert.equal(f.providers[0][1], 'Türi');
  assert.deepEqual(result.suggestions.map(row => proofFactory().verify(row.proof, 'EE')), points);
  assert.ok(!JSON.stringify(result).includes(config.serviceKey));
  assert.ok(!JSON.stringify(f.calls[0].args).includes('Türi'));
});
test('Unicode query normalization shares the same cache key but country and language stay separate', async () => {
  const f = fixture({reservation: {state: 'cached', locations: []}});
  for (const input of [suggest({query: ' Tu\u0308ri '}), suggest(), suggest({country_code: 'LV'}), suggest({language: 'en'})])
    await f.service.suggest(input, signal());
  assert.equal(f.calls[0].args.p_query_hash, f.calls[1].args.p_query_hash);
  assert.notEqual(f.calls[1].args.p_query_hash, f.calls[2].args.p_query_hash);
  assert.notEqual(f.calls[1].args.p_query_hash, f.calls[3].args.p_query_hash);
});
test('cache hit including a cached empty result does not call Geoapify or complete another lease', async () => {
  for (const locations of [[loc()], []]) {
    const f = fixture({reservation: {state: 'cached', locations}}), result = await f.service.suggest(suggest(), signal());
    assert.deepEqual(names(f.calls), ['reserve_discovery_location_lookup_v1']); assert.equal(f.providers.length, 0);
    assert.equal(result.suggestions.length, locations.length);
  }
});
test('public quota refusal or active lease does not trigger a retry or upstream call', async () => {
  const f = fixture({reservation: {state: 'limited', retry_after_seconds: 30}});
  await assert.rejects(f.service.suggest(suggest(), signal()), error => error.code === 'rateLimited' && error.retryAfterSeconds === 30);
  assert.deepEqual(names(f.calls), ['reserve_discovery_location_lookup_v1']); assert.equal(f.providers.length, 0);
});
test('invalid inputs never consume anonymous admission, provider quota or persistent center writes', async () => {
  const f = fixture();
  for (const changes of [{country_code: 'ZZ'}, {country_code: 'ee'}, {query: ''}, {query: 'a'}, {query: 'a'.repeat(121)},
    {query: 'Türi\n'}, {query: 12}, {language: 'auto'}, {latitude: 58}, {identity_id: I}, {action: 'save'}])
    await assert.rejects(f.service.suggest(suggest(changes), signal()), error => error.code === 'invalid');
  assert.equal(f.calls.length, 0); assert.equal(f.providers.length, 0);
});
test('malformed reserve acknowledgement or a cache containing foreign/private/duplicate points cannot be signed', async () => {
  const bad = [{state: 'claimed', lease_id: 'arbitrary'}, {state: 'claimed', lease_id: J, extra: true},
    {state: 'limited', retry_after_seconds: 0}, {state: 'limited', retry_after_seconds: 86401}, {state: 'cached', locations: null},
    {state: 'cached', locations: [loc({country_code: 'LV'})]}, {state: 'cached', locations: [loc({country_name: 'Latvia'})]},
    {state: 'cached', locations: [loc({street: 'Secret street'})]}, {state: 'cached', locations: [loc({source_kind: 'street'})]},
    {state: 'cached', locations: [loc({latitude: null})]}, {state: 'cached', locations: [loc({place_name: 'Tu\u0308ri'})]},
    {state: 'cached', locations: [loc(), loc()]}, {state: 'cached', locations: Array.from({length: 9}, (_, i) => loc({source_id: String(i)}))}];
  for (const reservation of bad) {
    const f = fixture({reservation});
    await assert.rejects(f.service.suggest(suggest(), signal()), error => error.code === 'unavailable');
    assert.equal(f.providers.length, 0); assert.equal(f.calls.length, 1);
  }
});
test('provider failure or unconfirmed cache completion leaves the lease to expire without false suggestions or automatic repeats', async () => {
  const f = fixture({providerCall: async () => {throw Error('private upstream diagnostics');}});
  await assert.rejects(f.service.suggest(suggest(), signal()));
  assert.deepEqual(names(f.calls), ['reserve_discovery_location_lookup_v1']); assert.equal(f.providers.length, 1);
  for (const completed of [{stored: false}, {}, {stored: true, extra: true}]) {
    const g = fixture({completed}); await assert.rejects(g.service.suggest(suggest(), signal()), error => error.code === 'unavailable');
    assert.equal(g.calls.length, 2); assert.equal(g.providers.length, 1);
  }
});
test('missing geocoder key does not consume quota but issued proofs and existing public centers still work', async () => {
  const f = fixture({configured: false});
  await assert.rejects(f.service.suggest(suggest(), signal()), error => error.code === 'unavailable'); assert.equal(f.calls.length, 0);
  assert.equal((await f.service.select(selection(), signal())).center.id, P);
  assert.equal((await f.service.resolve(resolve(), signal())).center.id, P);
  assert.deepEqual(names(f.calls), ['select_discovery_location_center_v1', 'get_public_discovery_center_v1']);
  assert.equal(f.providers.length, 0);
});
test('selection passes only verified normalized location to one idempotent center registration call', async () => {
  const f = fixture(); const result = await f.service.select(selection(), signal());
  assert.deepEqual(names(f.calls), ['select_discovery_location_center_v1']);
  assert.deepEqual(f.calls[0].args, {p_location: loc()}); assert.deepEqual(result, {center: {id: P, location: loc()}});
  assert.equal(f.providers.length, 0);
});
test('forged country, coordinates, actor proof and expired proof cannot reach center registration', async () => {
  const f = fixture(), actorProof = createLocationProofs(config.serviceKey, config.projectOrigin, config.appOrigin, () => NOW).issue(loc(), {user_id: U, identity_id: I}).proof;
  for (const changes of [{proof: 'forged.proof'}, {country_code: 'LV'}, {latitude: 58}, {location: loc()}, {proof: actorProof}])
    await assert.rejects(f.service.select(selection(changes), signal()), error => error.code === 'invalid');
  assert.equal(f.calls.length, 0);
  const g = fixture({now: () => NOW + 1800000});
  await assert.rejects(g.service.select(selection(), signal()), error => error.code === 'selectionExpired'); assert.equal(g.calls.length, 0);
});
test('changed or malformed persistence acknowledgements cannot substitute a different center location', async () => {
  for (const selected of [{center: {id: P, location: loc({latitude: 1})}}, {center: {id: P, location: loc({place_name: 'Other'})}},
    {center: {id: P, location: loc({country_code: 'LV'})}}, {center: {id: 'bad', location: loc()}},
    {center: {id: P, location: loc()}, extra: true}]) {
    const f = fixture({selected}); await assert.rejects(f.service.select(selection(), signal()), error => error.code === 'unavailable');
    assert.equal(f.calls.length, 1);
  }
});
test('a lost center registration acknowledgement is not retried and cannot invent a usable UUID', async () => {
  const f = fixture({rpc: async () => {throw Error('lost response after commit');}});
  await assert.rejects(f.service.select(selection(), signal())); assert.equal(f.calls.length, 1); assert.equal(f.providers.length, 0);
});
test('shared/reloaded UUIDs resolve with expected country without geocoding or profile mutations', async () => {
  const f = fixture(); assert.deepEqual(await f.service.resolve(resolve(), signal()), {center: {id: P, location: loc()}});
  assert.deepEqual(f.calls[0].args, {p_center_id: P, p_country_code: 'EE'});
  assert.deepEqual(names(f.calls), ['get_public_discovery_center_v1']); assert.equal(f.providers.length, 0);
  const absent = fixture({resolved: null});
  await assert.rejects(absent.service.resolve(resolve(), signal()), error => error.code === 'not_found');
  for (const resolved of [{center: {id: J, location: loc()}}, {center: {id: P, location: loc({country_code: 'LV'})}}]) {
    const g = fixture({resolved}); await assert.rejects(g.service.resolve(resolve(), signal()), error => error.code === 'unavailable');
  }
});
test('invalid center URL context cannot silently fall back to another country or coordinate', async () => {
  const f = fixture();
  for (const changes of [{center_id: 'bad'}, {center_id: '00000000-0000-0000-0000-000000000000'}, {country_code: 'ee'},
    {country_code: 'XX'}, {latitude: 58}, {center_id: undefined}, {country_code: null}])
    await assert.rejects(f.service.resolve(resolve(changes), signal()), error => error.code === 'invalid');
  assert.equal(f.calls.length, 0);
});
test('abort before or between stages prevents later provider, cache and center writes', async () => {
  const already = new AbortController(); already.abort(); const f = fixture();
  await assert.rejects(f.service.suggest(suggest(), already.signal));
  await assert.rejects(f.service.select(selection(), already.signal));
  await assert.rejects(f.service.resolve(resolve(), already.signal)); assert.equal(f.calls.length, 0);
  const c = new AbortController(), g = fixture({rpc: async () => {c.abort(); return {state: 'claimed', lease_id: J};}});
  await assert.rejects(g.service.suggest(suggest(), c.signal)); assert.equal(g.providers.length, 0);
  const d = new AbortController(), h = fixture({providerCall: async () => {d.abort(); return [loc()];}});
  await assert.rejects(h.service.suggest(suggest(), d.signal)); assert.deepEqual(names(h.calls), ['reserve_discovery_location_lookup_v1']);
});
test('real provider reuse applies selected-country locality filtering before any public proof is issued', async () => {
  const requests = [], calls = [];
  const service = createDiscoveryLocationService(config, 'synthetic-geoapify-api-key', {now: () => NOW,
    transport: {rpc: async (name, args) => {calls.push({name, args}); return name === 'reserve_discovery_location_lookup_v1' ? {state: 'claimed', lease_id: J} : {stored: true};}},
    fetcher: async (url, init) => {requests.push({url: new URL(url), init}); return json({results: [
      {country_code: 'ee', city: 'Türi', county: 'Järva maakond', lat: 58.808, lon: 25.429, result_type: 'city', place_id: 'synthetic-turi'},
      {country_code: 'lv', city: 'Valka', lat: 57.77, lon: 26.01, result_type: 'city', place_id: 'lv'},
      {country_code: 'ee', city: 'Türi', street: 'Private street', lat: 58.8, lon: 25.4, result_type: 'city', place_id: 'address'},
    ]});}});
  const result = await service.suggest(suggest(), signal());
  assert.equal(requests.length, 1); assert.equal(requests[0].url.origin, 'https://api.geoapify.com');
  assert.equal(requests[0].url.searchParams.get('filter'), 'countrycode:ee'); assert.equal(requests[0].url.searchParams.get('type'), 'locality');
  assert.equal(requests[0].init.headers.authorization, undefined);
  assert.deepEqual(result.suggestions.map(row => row.location), [loc()]); assert.deepEqual(calls[1].args.p_locations, [loc()]);
});
test('real RPC transport pins service-only helpers, anonymous getter, project origin and no-referrer bounds', async () => {
  const requests = [], t = createDiscoveryLocationTransport(config, async (url, init) => {requests.push({url, init}); return json({ok: true});});
  for (const name of ['reserve_discovery_location_lookup_v1', 'complete_discovery_location_lookup_v1', 'select_discovery_location_center_v1', 'get_public_discovery_center_v1'])
    await t.rpc(name, {}, signal());
  for (let i = 0; i < requests.length; i++) {
    const row = requests[i], key = i === 3 ? config.publicKey : config.serviceKey;
    assert.ok(row.url.startsWith(config.projectOrigin + '/rest/v1/rpc/'));
    assert.equal(row.init.headers.apikey, key); assert.equal(row.init.headers.authorization, 'Bearer ' + key);
    assert.equal(row.init.redirect, 'error'); assert.equal(row.init.cache, 'no-store');
    assert.equal(row.init.credentials, 'omit'); assert.equal(row.init.referrerPolicy, 'no-referrer');
  }
  await assert.rejects(t.rpc('save_my_profile_editor_v3', {}, signal()), error => error.code === 'unavailable');
  await assert.rejects(t.rpc('../arbitrary', {}, signal()), error => error.code === 'unavailable'); assert.equal(requests.length, 4);
});
test('RPC error diagnostics are redacted; input rejection, admission and capacity are distinguished without retry', async () => {
  for (const [body, expected] of [
    [{code: '22023', message: 'DISCOVERY_LOCATION_INVALID', details: 'private SQL'}, 'invalid'],
    [{code: '54000', message: 'DISCOVERY_LOCATION_RATE_LIMITED', details: 'private SQL'}, 'rateLimited'],
    [{code: '54000', message: 'DISCOVERY_LOCATION_CAPACITY', details: 'private SQL'}, 'unavailable'],
    [{code: '42501', message: 'private SQL'}, 'unavailable']]) {
    let count = 0; const t = createDiscoveryLocationTransport(config, async () => {count++; return json(body, 400);});
    await assert.rejects(t.rpc('select_discovery_location_center_v1', {}, signal()), error => error.code === expected && error.message === expected);
    assert.equal(count, 1);
  }
});
test('RPC request/response size bounds, malformed JSON and early abort fail without leaking provider credentials', async () => {
  let count = 0; const t = createDiscoveryLocationTransport(config, async () => {count++; return json({ok: true});});
  await assert.rejects(t.rpc('complete_discovery_location_lookup_v1', {payload: 'x'.repeat(131073)}, signal()), error => error.code === 'unavailable');
  const c = new AbortController(); c.abort();
  await assert.rejects(t.rpc('get_public_discovery_center_v1', {}, c.signal), error => error.code === 'unavailable'); assert.equal(count, 0);
  for (const response of [new Response('private key contents'), new Response('{}', {headers: {'content-length': '262145'}}),
    new Response('x'.repeat(262145))]) {
    const bad = createDiscoveryLocationTransport(config, async () => response);
    await assert.rejects(bad.rpc('get_public_discovery_center_v1', {}, signal()), error => error.code === 'unavailable' && error.message === 'unavailable');
  }
});
test('RPC cancellation releases the caller even when the underlying fetch ignores abort', async () => {
  const pending = deferred(), c = new AbortController();
  const t = createDiscoveryLocationTransport(config, async () => pending.promise);
  const result = t.rpc('get_public_discovery_center_v1', {}, c.signal); c.abort();
  await assert.rejects(result, error => error.code === 'unavailable');
  pending.resolve(json({center: {id: P, location: loc()}}));
});
