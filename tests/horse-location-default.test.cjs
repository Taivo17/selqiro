'use strict';
// Actual server/client contracts and draft storage; synthetic HTTP only.
const {test} = require('node:test'), assert = require('node:assert/strict');
const {loader, deferred} = require('./helpers/jobs-public-loader.cjs');
const load = loader(), {createOfferLocationService} = load('src/server/offer-location/service.ts');
const {createOfferLocationHandler} = load('src/server/offer-location/handler.ts');
const {parseHorseOfferLocationDefault} = load('src/entities/horse-offer/model/horseOfferLocationDefault.ts');
const {ListingCreateDrafts} = load('src/features/listing-create/model/listingCreateDrafts.ts');
const U = '11111111-1111-4111-8111-111111111111', I = '22222222-2222-4222-8222-222222222222';
const B = '33333333-3333-4333-8333-333333333333', actor = {userId: U, identityId: I};
const config = {projectOrigin: 'https://example.invalid', appOrigin: 'https://app.invalid', publicKey: 'synthetic-public', serviceKey: 'synthetic-service'};
const point = extra => ({country_code: 'EE', country_name: 'Eesti', place_name: 'Paide', region_name: 'Järvamaa',
  latitude: 58.885, longitude: 25.558, precision: 'locality', source: 'geoapify', source_id: 'synthetic-place', source_kind: 'city', ...extra});
const hint = (name = 'Paide') => ({countryCode: 'EE', cityOrMunicipality: name, region: 'Järvamaa'});
const signal = () => new AbortController().signal;
const request = (value, extra = {}) => new Request('https://app.invalid/api/v2/offer-location/horse-default', {
  method: 'POST', headers: {origin: config.appOrigin, host: 'app.invalid', authorization: 'Bearer user-token',
    'content-type': 'application/json', ...extra}, body: JSON.stringify(value)});
const body = {user_id: U, identity_id: I};
const json = (value, status = 200) => Response.json(value, {status});

function serviceFixture(options = {}) {
  const calls = [], service = createOfferLocationService(config, null, {fetcher: async (url, init) => {
    calls.push({url, init, body: init.body ? JSON.parse(init.body) : null});
    if (url.endsWith('/auth/v1/user')) return json({id: options.authUser ?? U});
    assert.ok(url.endsWith('/rest/v1/rpc/get_my_offer_location_default_v1'));
    if (options.refuse) return json({code: '42501', message: options.refuse}, 403);
    return json({location: Object.hasOwn(options, 'location') ? options.location : point()});
  }});
  return {calls, service};
}
test('horse default authenticates the exact actor and reads only the existing profile default RPC with the user token', async () => {
  const f = serviceFixture(), result = await f.service['horse-default']('user-token', body, signal());
  assert.deepEqual(result, {location: hint()});
  assert.equal(f.calls.length, 2);
  assert.deepEqual(f.calls[1].body, {p_expected_user_id: U, p_expected_identity_id: I});
  for (const call of f.calls) {
    assert.equal(call.init.headers.authorization, 'Bearer user-token');
    assert.equal(call.init.headers.apikey, 'synthetic-public');
  }
  assert.doesNotMatch(JSON.stringify(result), /latitude|longitude|source|proof|address|selection/);
});
test('horse default gives null for no saved point or a foreign profile and retains the EE country contract', async () => {
  for (const location of [null, point({country_code: 'FI', country_name: 'Suomi', place_name: 'Helsinki'})]) {
    const f = serviceFixture({location});
    assert.deepEqual(await f.service['horse-default']('user-token', body, signal()), {location: null});
    assert.equal(f.calls.length, 2);
  }
});
test('a region-only default fills only the horse region and never pretends that a county is a city', async () => {
  const f = serviceFixture({location: point({precision: 'region', source_kind: 'county', place_name: 'Järvamaa', region_name: ''})});
  assert.deepEqual(await f.service['horse-default']('user-token', body, signal()),
    {location: {countryCode: 'EE', cityOrMunicipality: '', region: 'Järvamaa'}});
});
test('unexpected profile fields and non-coarse points cannot be copied to the horse form', async () => {
  for (const location of [point({address_text: 'private address'}), point({precision: 'exact', source_kind: 'building'})])
    await assert.rejects(serviceFixture({location}).service['horse-default']('user-token', body, signal()), error => error.code === 'unknown');
  for (const value of [{...hint(), latitude: 58}, {...hint(), countryCode: 'FI'}, {...hint(), cityOrMunicipality: 'a'.repeat(161)},
    {...hint(), region: 'x\ny'}, {countryCode: 'EE', cityOrMunicipality: '', region: ''}])
    assert.throws(() => parseHorseOfferLocationDefault(value));
});
test('horse default rejects malformed actor/body and account mismatch before the owner RPC', async () => {
  for (const invalid of [{...body, offer_kind: 'listing'}, {...body, identity_id: 'invalid'}, {user_id: U}]) {
    const f = serviceFixture(); await assert.rejects(f.service['horse-default']('user-token', invalid, signal()), error => error.code === 'invalid');
    assert.equal(f.calls.length, 0);
  }
  const f = serviceFixture({authUser: B});
  await assert.rejects(f.service['horse-default']('user-token', body, signal()), error => error.code === 'authChanged');
  assert.equal(f.calls.length, 1);
});
test('existing database identity and permission refusals propagate through the horse-default handler', async () => {
  for (const [refuse, expected] of [['PROFILE_EDITOR_ACTOR_CHANGED', 'actorChanged'], ['PROFILE_EDITOR_FORBIDDEN', 'forbidden']]) {
    const f = serviceFixture({refuse}), handler = createOfferLocationHandler(config, null, {service: f.service, environmentGuard: async () => {}});
    const result = await handler(request(body), 'horse-default');
    assert.equal(result.status, 403); assert.deepEqual(await result.json(), {error: expected});
    assert.equal(f.calls.length, 2);
  }
});
test('horse-default uses existing same-origin/method/body/deadline guards and remains no-store', async () => {
  const f = serviceFixture(), handler = createOfferLocationHandler(config, null, {service: f.service, environmentGuard: async () => {}});
  const result = await handler(request(body), 'horse-default');
  assert.equal(result.status, 200); assert.equal(result.headers.get('cache-control'), 'private, no-store');
  assert.deepEqual(await result.json(), {location: hint()});
  f.calls.length = 0;
  assert.equal((await handler(request(body, {origin: 'https://other.invalid'}), 'horse-default')).status, 403);
  assert.equal((await handler(request(body, {authorization: ''}), 'horse-default')).status, 401);
  assert.equal((await handler(new Request('https://app.invalid/api/v2/offer-location/horse-default'), 'horse-default')).status, 405);
  assert.equal((await handler(request({...body, extra: 'x'.repeat(33000)}), 'horse-default')).status, 400);
  assert.equal(f.calls.length, 0);
  const gate = deferred(), bounded = createOfferLocationHandler(config, null, {service: {...f.service, 'horse-default': () => gate.promise},
    environmentGuard: async () => {}, deadlineMs: 5});
  try {assert.equal((await bounded(request(body), 'horse-default')).status, 503);} finally {gate.resolve({location: null});}
});

function clientFixture(sessionUser = U) {
  const calls = [], auth = {user: {id: sessionUser}, access_token: 'user-token'};
  const api = loader({'src/shared/supabase/browserClient.ts': {supabaseBrowserClient: {
    auth: {getSession: async () => ({data: {session: auth}, error: null})}}}})('src/shared/location/offerLocationClient.ts');
  return {api, calls, auth};
}
test('horse default client sends only actor fields to its dedicated action and validates the strict text envelope', async () => {
  const f = clientFixture(), previous = globalThis.fetch;
  globalThis.fetch = async (url, init) => {f.calls.push({url, init}); return json({location: hint()});};
  try {
    assert.deepEqual(await f.api.readHorseOfferLocationDefault(actor, signal()), hint());
    assert.equal(f.calls[0].url, '/api/v2/offer-location/horse-default');
    assert.deepEqual(JSON.parse(f.calls[0].init.body), body);
    assert.equal(f.calls[0].init.cache, 'no-store'); assert.equal(f.calls[0].init.redirect, 'error');
    for (const value of [{selection: hint()}, {location: hint(), extra: true}, {location: {...hint(), longitude: 25}},
      {location: {...hint(), countryCode: 'FI'}}]) {
      globalThis.fetch = async () => json(value);
      await assert.rejects(f.api.readHorseOfferLocationDefault(actor, signal()), error => error.kind === 'unknown');
    }
  } finally {globalThis.fetch = previous;}
});
test('horse default client stops before HTTP for a changed account or already-aborted read', async () => {
  const previous = globalThis.fetch; let calls = 0; globalThis.fetch = async () => {calls++; return json({location: hint()});};
  try {
    await assert.rejects(clientFixture(B).api.readHorseOfferLocationDefault(actor, signal()), error => error.kind === 'authChanged');
    const controller = new AbortController(); controller.abort();
    await assert.rejects(clientFixture().api.readHorseOfferLocationDefault(actor, controller.signal));
    assert.equal(calls, 0);
  } finally {globalThis.fetch = previous;}
});
test('horse default client rejects a late response after abort and preserves typed current-identity failures', async () => {
  const f = clientFixture(), gate = deferred(), controller = new AbortController(), previous = globalThis.fetch;
  globalThis.fetch = async () => {await gate.promise; return json({location: hint()});};
  try {
    const work = f.api.readHorseOfferLocationDefault(actor, controller.signal), checked = assert.rejects(work);
    await new Promise(resolve => setImmediate(resolve)); controller.abort(); gate.resolve(); await checked;
    globalThis.fetch = async () => json({error: 'actorChanged'}, 403);
    await assert.rejects(f.api.readHorseOfferLocationDefault(actor, signal()), error => error.kind === 'actorChanged');
  } finally {gate.resolve(); globalThis.fetch = previous;}
});

function draftFixture(identityId = I) {
  const drafts = new ListingCreateDrafts(U, {actor: async () => ({userId: U, identityId}),
    create: async () => {throw Error('unexpected write');}, update: async () => {throw Error('unexpected write');}});
  const entry = drafts.forActor({userId: U, identityId}); entry.change(0, 'contentType', 'horse_offer'); entry.change(0, 'horseOfferType', 'sale');
  return {drafts, entry};
}
test('horse branch defaults are once-only and preserve deliberate text edits and an explicit empty clear', () => {
  for (const value of ['Tartu', '']) {
    const {entry, drafts} = draftFixture();
    entry.change(0, 'horseOfferLocationFields', fields => ({...fields, specific: {...fields.specific, cityOrMunicipality: value}}));
    entry.prefillHorseLocation(0, 'specific', hint());
    assert.equal(entry.getSnapshot().value.horseOfferLocationFields.specific.cityOrMunicipality, value); drafts.close();
  }
  const {entry, drafts} = draftFixture(); entry.prefillHorseLocation(0, 'specific', hint()); entry.prefillHorseLocation(0, 'specific', hint('Tartu'));
  assert.equal(entry.getSnapshot().value.horseOfferLocationFields.specific.cityOrMunicipality, 'Paide'); drafts.close();
});
test('horse wanted and specific keep independent places and never change ordinary fields', () => {
  const {entry, drafts} = draftFixture(), ordinary = entry.getSnapshot().value.ordinaryFields;
  entry.prefillHorseLocation(0, 'specific', hint()); entry.change(0, 'horseOfferType', 'wanted');
  entry.prefillHorseLocation(0, 'wanted', hint('Tartu')); entry.change(0, 'horseOfferType', 'lease');
  assert.equal(entry.getSnapshot().value.horseOfferLocationFields.specific.cityOrMunicipality, 'Paide');
  assert.equal(entry.getSnapshot().value.horseOfferLocationFields.wanted.cityOrMunicipality, 'Tartu');
  assert.strictEqual(entry.getSnapshot().value.ordinaryFields, ordinary); drafts.close();
});
test('horse submitted/closed/stale-generation defaults cannot overwrite form content; owned fresh reset can prefill again', () => {
  const {entry, drafts} = draftFixture(); entry.captureSubmission()('published');
  entry.prefillHorseLocation(0, 'specific', hint()); assert.equal(entry.getSnapshot().value.horseOfferLocationFields.specific.cityOrMunicipality, '');
  assert.equal(entry.finishHorse('published', true), true);
  entry.prefillHorseLocation(0, 'specific', hint('Old')); entry.prefillHorseLocation(1, 'specific', hint('Tartu'));
  assert.equal(entry.getSnapshot().value.horseOfferLocationFields.specific.cityOrMunicipality, 'Tartu');
  drafts.close(); const snapshot = entry.getSnapshot(); entry.prefillHorseLocation(1, 'specific', hint('Old')); assert.strictEqual(entry.getSnapshot(), snapshot);
});
test('an unrelated older horse completion preserves the newer location and clearing the form cannot restore its default', () => {
  const {entry, drafts} = draftFixture(); entry.prefillHorseLocation(0, 'specific', hint()); entry.captureSubmission()('published');
  entry.change(0, 'horseOfferLocationFields', fields => ({...fields, specific: {...fields.specific, cityOrMunicipality: '', region: ''}}));
  entry.finishHorse('published', true); entry.prefillHorseLocation(1, 'specific', hint());
  assert.equal(entry.getSnapshot().value.horseOfferLocationFields.specific.cityOrMunicipality, ''); drafts.close();
});
