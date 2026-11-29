'use strict';
// Real TypeScript, Supabase request construction and React SSR with synthetic data.
const {test, after} = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), {createHash} = require('node:crypto');
const React = require('react'), {renderToStaticMarkup} = require('react-dom/server');
const {createClient} = require('@supabase/supabase-js');
const {loader, root, I, J} = require('../helpers/jobs-public-loader.cjs');
const sha = bytes => createHash('sha256').update(bytes).digest('hex'), inputs = new Map();
const proof = {format: 'selqiro-business-address-public-tests-v1', started_at: new Date().toISOString(), cases: [],
  limits: ['Synthetic RPC responses; server eligibility is checked by the native SQL fixture.',
    'React SSR does not prove external map tiles, live geocoding or production deployment.']};
function remember(load) {for (const [name, hash] of load.inputs) {assert.ok(!inputs.has(name) || inputs.get(name) === hash); inputs.set(name, hash);}}
function scenario(name, run) {test(name, async context => {
  try {await run(context); proof.cases.push({name, status: 'PASS'});}
  catch (error) {proof.cases.push({name, status: 'FAIL', message: error.message}); throw error;}
});}
const load = loader(), domain = load('src/entities/profile/model/publicProfileMap.ts');
const maps = load('src/features/public-profile/model/publicProfileMap.ts');
const urls = load('src/entities/location/model/mapUrls.ts');
const place = extra => ({country_code: 'EE', country_name: 'Eesti', place_name: 'Paide', region_name: 'Järvamaa',
  latitude: 58.885, longitude: 25.557, precision: 'locality', ...extra});
const point = extra => ({country_code: 'EE', address_text: 'Näidistänav 7', formatted_address: 'Näidistänav 7, Paide, Eesti',
  latitude: 58.8777, longitude: 25.5501, ...extra});
const envelope = extra => ({identity_id: I, location: place(), address_point: point(), ...extra});
const profile = extra => ({identityId: I, identityType: 'business', legacyUserId: null, displayName: 'Näidisettevõte', slug: 'naidis',
  bio: null, avatarUrl: null, bannerUrl: null, bannerDominantColor: null, country: 'Eesti', city: 'Paide',
  locationLabel: 'Paide, Eesti', websiteUrl: null, businessAddress: 'Näidistänav 7', locationVisibility: 'exact',
  mapLocation: place(), businessMapPoint: point(), ...extra});

scenario('public v2 projection preserves unavailable versus readable-without-location semantics', () => {
  assert.equal(domain.parsePublicProfileMap(null, I), null);
  assert.deepEqual(domain.parsePublicProfileMap(envelope({location: null, address_point: null}), I),
    {identity_id: I, location: null, address_point: null});
  const parsed = domain.parsePublicProfileMap(envelope(), I);
  assert.ok(Object.isFrozen(parsed)); assert.ok(Object.isFrozen(parsed.address_point));
  assert.deepEqual(parsed.address_point, point());
});

scenario('public address parser excludes provenance, selection identifiers, malformed text and invalid coordinates', () => {
  for (const change of [{source_id: 'private'}, {source: 'geoapify'}, {selection_id: J}, {latitude: NaN},
    {latitude: Infinity}, {latitude: '58'}, {latitude: 91}, {longitude: -181}, {country_code: 'ee'},
    {country_code: 'ZZ'}, {address_text: ''}, {address_text: ' leading'}, {address_text: 'a'.repeat(241)},
    {formatted_address: 'a'.repeat(401)}, {formatted_address: 'Private\naddress'}])
    assert.equal(domain.parsePublicBusinessAddressPoint(point(change)), null, JSON.stringify(change));
  assert.deepEqual(domain.parsePublicBusinessAddressPoint(point({latitude: 0, longitude: 0})), point({latitude: 0, longitude: 0}));
});

scenario('public map envelope rejects wrong identity, legacy shape, missing locality and mismatched country', () => {
  for (const value of [undefined, {}, [], envelope({identity_id: J}), {identity_id: I, location: place()},
    envelope({location: null}), envelope({address_point: point({country_code: 'FI'})}),
    {...envelope(), selection_id: J}, envelope({address_point: undefined})])
    assert.throws(() => domain.parsePublicProfileMap(value, I), /public_profile_location_response_invalid/);
  assert.throws(() => domain.parsePublicProfileMap(null, 'invalid'), /profile_location_identity_invalid/);
});

scenario('only an exact business with a matching current address and locality displays the confirmed point', () => {
  assert.deepEqual(maps.visibleProfileBusinessPoint(profile()), point());
  for (const change of [{identityType: 'private'}, {identityType: null}, {locationVisibility: 'city'},
    {locationVisibility: 'hidden'}, {locationVisibility: null}, {businessAddress: 'Another street 9'},
    {country: 'Soome'}, {city: 'Tartu'}, {mapLocation: null},
    {businessMapPoint: point({country_code: 'FI'})}, {businessMapPoint: {...point(), source_id: 'private'}}])
    assert.equal(maps.visibleProfileBusinessPoint(profile(change)), null, JSON.stringify(change));
});

scenario('exact map and larger-map link mark the same confirmed coordinates without sending an address or identity', () => {
  const displayed = maps.publicProfileDisplayMap(profile()); assert.equal(displayed.exact, true);
  const embed = new URL(displayed.embedUrl), larger = new URL(displayed.mapUrl);
  assert.equal(embed.origin, 'https://www.openstreetmap.org'); assert.equal(larger.origin, embed.origin);
  assert.equal(embed.searchParams.get('marker'), '58.8777,25.5501');
  assert.equal(larger.searchParams.get('mlat'), '58.8777'); assert.equal(larger.searchParams.get('mlon'), '25.5501');
  assert.match(larger.hash, /^#map=17\//);
  assert.deepEqual([...embed.searchParams.keys()].sort(), ['bbox', 'layer', 'marker']);
  assert.doesNotMatch(displayed.embedUrl + displayed.mapUrl, /Näidis|Paide|identity|apiKey|source_id/i);
  const google = new URL(maps.publicBusinessMapUrl(profile()));
  assert.equal(google.searchParams.get('query'), '58.8777,25.5501');
});

scenario('an unconfirmed or stale business point falls back to the unmarked locality rather than a fabricated building', () => {
  for (const change of [{businessMapPoint: null}, {businessMapPoint: undefined}, {businessAddress: 'Changed address 8'},
    {businessMapPoint: point({country_code: 'FI'})}]) {
    const displayed = maps.publicProfileDisplayMap(profile(change)); assert.equal(displayed.exact, false);
    assert.equal(new URL(displayed.embedUrl).searchParams.has('marker'), false);
    assert.match(displayed.mapUrl, /#map=12\//);
  }
  assert.equal(maps.publicProfileDisplayMap(profile({locationVisibility: 'hidden'})), null);
  assert.equal(maps.publicProfileDisplayMap(profile({identityType: 'private'})), null);
});

scenario('shared map URL renderer validates coordinates and zoom and preserves a real zero point', () => {
  for (const [latitude, longitude] of [[0, 0], [90, 180], [-90, -180]]) {
    const value = urls.pointMapUrls({latitude, longitude}); assert.ok(value);
    const bounds = new URL(value.embed).searchParams.get('bbox').split(',').map(Number);
    assert.ok(bounds.every(Number.isFinite)); assert.ok(bounds[0] < bounds[2]); assert.ok(bounds[1] < bounds[3]);
    assert.equal(new URL(value.embed).searchParams.get('marker'), `${latitude},${longitude}`);
  }
  for (const candidate of [null, {latitude: '0', longitude: 0}, {latitude: 0, longitude: Infinity}, {latitude: -91, longitude: 1}])
    assert.equal(urls.pointMapUrls(candidate), null);
  for (const zoom of [0, 20, NaN, 12.5]) assert.equal(urls.pointMapUrls(point(), zoom), null);
});

function transport(value) {
  const requests = [];
  const client = createClient('https://syntheticproject.supabase.co', 'synthetic-public-key', {accessToken: async () => 'synthetic',
    global: {fetch: async (url, init) => {
      requests.push({url: String(url), method: init.method, body: JSON.parse(init.body), signal: init.signal});
      return value instanceof Response ? value : new Response(JSON.stringify(value), {status: 200, headers: {'content-type': 'application/json'}});
    }}});
  const local = loader({'src/shared/supabase/browserClient.ts': {supabaseBrowserClient: client}});
  const api = local('src/entities/profile/api/getPublicProfileMap.ts');
  return {requests, async read(identity = I, signal) {try {return await api.getPublicProfileMap(identity, signal);} finally {remember(local);}}};
}
scenario('actual Supabase request uses only public location v2 with the expected identity and abort signal', async () => {
  for (const value of [envelope(), envelope({location: null, address_point: null}), null]) {
    const f = transport(value); assert.deepEqual(await f.read(), value); assert.equal(f.requests.length, 1);
    assert.equal(f.requests[0].url, 'https://syntheticproject.supabase.co/rest/v1/rpc/get_public_profile_location_v2');
    assert.deepEqual(f.requests[0].body, {p_identity_id: I}); assert.equal(f.requests[0].method, 'POST');
    assert.ok(f.requests[0].signal instanceof AbortSignal);
  }
});
scenario('public v2 read rejects invalid identity and cancelled caller before a request and never leaks backend errors', async () => {
  const f = transport(envelope()), controller = new AbortController(); controller.abort();
  await assert.rejects(f.read('invalid')); await assert.rejects(f.read(I, controller.signal)); assert.equal(f.requests.length, 0);
  const failed = transport(new Response(JSON.stringify({message: 'private database detail'}), {status: 403}));
  await assert.rejects(failed.read(), error => error.message === 'public_profile_location_read_failed');
  assert.equal(failed.requests.length, 1);
  const wrong = transport(envelope({identity_id: J})); await assert.rejects(wrong.read()); assert.equal(wrong.requests.length, 1);
});

function profileReader({card = {}, map = envelope(), error = null} = {}) {
  const rpcCard = {identity_id: I, identity_type: 'business', display_name: 'Näidisettevõte', slug: 'naidis',
    country: 'Eesti', city: 'Paide', location_visibility: 'exact', address_text: 'Näidistänav 7', ...card};
  const media = {identity_id: I, slug: 'naidis', avatar_url: null, banner_url: null,
    banner_width: null, banner_height: null, focus_x: 500, focus_y: 500, zoom: 1000};
  const calls = [], local = loader({'src/shared/supabase/browserClient.ts': {supabaseBrowserClient: {rpc(name, args) {
    calls.push({name, args});
    if (name === 'get_store_by_slug') return Promise.resolve({data: [rpcCard], error: null});
    assert.ok(['get_public_profile_media_v1', 'get_public_profile_location_v2'].includes(name));
    return {abortSignal: () => Promise.resolve(name === 'get_public_profile_media_v1'
      ? {data: media, error: null} : {data: map, error})};
  }}}});
  const api = local('src/entities/profile/api/getPublicProfileBySlug.ts');
  return {calls, async read() {try {return await api.getPublicProfileBySlug('naidis');} finally {remember(local);}}};
}
scenario('public profile attaches a matching business point after bounded media and location reads', async () => {
  const f = profileReader(), result = await f.read(); assert.deepEqual(result.businessMapPoint, point());
  assert.deepEqual(result.mapLocation, place()); assert.equal(f.calls.length, 3);
});
scenario('a concurrent address, locality or visibility change cannot attach an earlier exact point', async () => {
  for (const card of [{address_text: 'New street 6'}, {city: 'Tartu'}, {country: 'Soome'}, {location_visibility: 'hidden'},
    {location_visibility: 'city'}, {identity_type: 'private'}]) {
    const result = await profileReader({card}).read(); assert.equal(result.businessMapPoint, null);
  }
});
scenario('public read loses an unavailable profile, but a technical map failure preserves the profile without coordinates', async () => {
  assert.equal(await profileReader({map: null}).read(), null);
  const result = await profileReader({error: {message: 'unavailable'}}).read();
  assert.equal(result.displayName, 'Näidisettevõte'); assert.equal(result.mapLocation, null); assert.equal(result.businessMapPoint, null);
});

function renderCard(value, lang = 'et') {
  const local = loader({'src/shared/i18n/V2LanguageProvider.tsx': {useV2Translation: catalog => ({language: lang,
    t: (key, params = {}) => Object.entries(params).reduce((s, [k, v]) => s.replaceAll('{'+k+'}', String(v)), catalog[lang]?.[key] ?? catalog.en[key])})}});
  const Card = local('src/features/public-profile/components/PublicProfileLocationCard.tsx').default;
  const html = renderToStaticMarkup(React.createElement(Card, {profile: value})); remember(local); return html;
}
scenario('real business card renders a labelled exact marker and honest confirmation caption in Estonian and English', () => {
  const et = renderCard(profile()), en = renderCard(profile(), 'en');
  for (const html of [et, en]) {
    assert.equal((html.match(/<iframe\b/g) || []).length, 1); assert.match(html, /marker=58\.8777%2C25\.5501/);
    assert.match(html, /loading="lazy"/); assert.match(html, /noopener noreferrer/); assert.match(html, /Geoapify/);
    assert.doesNotMatch(html, /source_id|selection_id|apiKey/);
  }
  assert.match(et, /Ettevõtte aadressi kaart: Näidistänav 7/); assert.match(et, /ettevõtte kinnitatud aadressipunkti/);
  assert.match(en, /Business address map: Näidistänav 7/); assert.match(en, /confirmed by the business/);
});
scenario('hidden and private cards never render exact coordinates or a stale business street', () => {
  assert.equal(renderCard(profile({locationVisibility: 'hidden'})), '');
  const privateHtml = renderCard(profile({identityType: 'private', locationVisibility: 'city'}));
  assert.doesNotMatch(privateHtml, /58\.8777|25\.5501|Näidistänav|marker=|google\.com/);
  assert.match(privateHtml, /valitud linna või piirkonda/);
});

after(() => {
  remember(load);
  const drift = [...inputs].filter(([name, hash]) => sha(fs.readFileSync(path.join(root, name))) !== hash).map(([name]) => name);
  assert.deepEqual(drift, []); proof.finished_at = new Date().toISOString(); proof.source_drift = drift;
  proof.status = proof.cases.every(c => c.status === 'PASS') ? 'PASS' : 'FAIL';
  proof.runtime = {node: process.version, typescript: require('typescript').version, react: React.version};
  proof.input_sha256 = Object.fromEntries([...inputs].sort());
  proof.test_file = {path: 'tests/business-address-point-v1/public.test.cjs', sha256: sha(fs.readFileSync(__filename))};
  if (process.env.SELQIRO_BUSINESS_ADDRESS_PUBLIC_PROOF)
    fs.writeFileSync(process.env.SELQIRO_BUSINESS_ADDRESS_PUBLIC_PROOF, JSON.stringify(proof, null, 2) + '\n');
});
