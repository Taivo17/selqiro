'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {loader, U} = require('../helpers/jobs-public-loader.cjs');
const {hookHarness} = require('../discovery-scroll-v1/hook-harness.cjs');
const {React, renderToStaticMarkup} = require('../publication-followup-v1/client-render-runtime.cjs');
const load = loader(), adapter = load('app/components/legacyLocationDiscovery.ts');
const loc = extra => ({country_code: 'EE', country_name: 'Eesti', place_name: 'Türi', region_name: 'Järva maakond', latitude: 58.808,
  longitude: 25.429, precision: 'locality', source: 'geoapify', source_id: 'synthetic-turi', source_kind: 'city', ...extra});
const suggestion = location => ({location, proof: 'opaque.discovery.proof', expires_at: 1800001800});
const walk = node => Array.isArray(node) ? node.flatMap(walk) : node && typeof node === 'object' ? [node, ...walk(node.props?.children)] : [];

test('all existing country dropdown values and canonical ISO codes resolve exactly without prefix guessing', () => {
  const {COUNTRY_OPTIONS} = load('lib/geography/countries.ts');
  const {COUNTRY_CODES} = load('src/entities/location/model/countries.ts');
  for (const country of COUNTRY_OPTIONS) assert.equal(adapter.resolveLegacyLocationCountry(country.name), country.code, country.name);
  for (const code of COUNTRY_CODES) assert.equal(adapter.resolveLegacyLocationCountry(code), code);
  for (const name of ['Eesti', 'Estonia', ' EE ', 'ee', 'EST']) assert.equal(adapter.resolveLegacyLocationCountry(name), 'EE');
  for (const name of ['Soome', 'Finland', 'Suomi', 'FIN']) assert.equal(adapter.resolveLegacyLocationCountry(name), 'FI');
  assert.equal(adapter.resolveLegacyLocationCountry('日本'), 'JP');
  for (const name of ['', 'Esto', 'Finl', 'ZZ', 'Near me', 'x'.repeat(101)]) assert.equal(adapter.resolveLegacyLocationCountry(name), null, name);
});
test('legacy selection preserves the editor country value and coarse preview, stripping all write/search capabilities', () => {
  for (const country of ['Estonia', 'Eesti', 'EE']) {
    const selected = adapter.legacyLocationSelection(country, loc());
    assert.equal(selected.country, country); assert.equal(selected.country_code, 'EE'); assert.equal(selected.city, 'Türi');
    assert.deepEqual(Object.keys(selected).sort(), ['city', 'country', 'country_code', 'display_name', 'lat', 'lng', 'place_type', 'provider', 'provider_place_id', 'region']);
    for (const key of ['proof', 'expires_at', 'center', 'center_id', 'selection_id', 'location_command']) assert.equal(Object.hasOwn(selected, key), false);
  }
  assert.equal(adapter.legacyLocationSelection('EE', loc({latitude: 0, longitude: 0})).lat, 0);
  assert.throws(() => adapter.legacyLocationSelection('Latvia', loc()));
  assert.throws(() => adapter.legacyLocationSelection('Estonia', loc({street: 'private address'})));
  assert.throws(() => adapter.legacyLocationSelection('Esto', loc()));
});
test('legacy autocomplete only invokes bounded suggest, and retains a visible quota/unavailable failure', async () => {
  const calls = [];
  class DiscoveryLocationError extends Error {constructor(kind) {super(kind); this.kind = kind;}}
  let failure = null;
  const a = loader({'src/shared/discovery/discoveryLocationClient.ts': {DiscoveryLocationError,
    suggestDiscoveryLocations: async input => {calls.push(input); if (failure) throw failure; return [suggestion(loc())];},
    selectDiscoveryCenter: async () => assert.fail('legacy preview must not persist center'),
  }})('app/components/legacyLocationDiscovery.ts');
  const input = {countryCode: 'EE', query: 'Türi', language: 'et', signal: new AbortController().signal};
  assert.equal((await a.lookupLegacyLocations(input)).length, 1); assert.equal(calls.length, 1);
  failure = new DiscoveryLocationError('rateLimited'); await assert.rejects(a.lookupLegacyLocations(input), error => error.kind === 'rateLimited');
  failure = Error('private upstream body'); await assert.rejects(a.lookupLegacyLocations(input), error => error.kind === 'unavailable');
});

function renderAutocomplete(options = {}) {
  const country = options.country ?? 'Estonia', value = options.value ?? 'Türi', scope = options.scope ?? 'all';
  const selected = [], retried = [], suspended = [];
  const input = {countryCode: adapter.resolveLegacyLocationCountry(country), query: value, language: 'et',
    actorKey: `legacy-preview:${country}:${scope}`, enabled: true, composing: options.composing ?? false};
  const {locationLookupKey} = load('src/shared/location/lookupSession.ts');
  const state = {key: locationLookupKey(input), status: 'ready', error: null, suggestions: [suggestion(loc())], ...options.state};
  const session = {subscribe: () => () => {}, getSnapshot: () => state, suspend: () => suspended.push(true),
    retry: next => retried.push(next), update: () => {}};
  const values = [true, true, options.composing ?? false, -1, session];
  const original = React.useState; let index = 0, tree;
  React.useState = () => [values[index++], () => {}];
  try {
    const Component = load('app/components/LocationAutocomplete.tsx').default;
    function Capture() {tree = Component({country, value, searchScope: scope, language: 'et', onTextChange: () => {}, onSelect: choice => selected.push(choice)}); return tree;}
    const html = renderToStaticMarkup(React.createElement(Capture));
    return {html, tree, selected, retried, suspended};
  } finally {React.useState = original;}
}
test('ordinary editor autocomplete renders Unicode suggestions and selects only a legacy preview', () => {
  const f = renderAutocomplete();
  assert.match(f.html, /Türi/); assert.match(f.html, /Geoapify/); assert.match(f.html, /OpenStreetMap/);
  const option = walk(f.tree).find(node => node.props?.role === 'option'); assert.ok(option);
  option.props.onClick(); assert.equal(f.selected.length, 1); assert.equal(f.selected[0].country, 'Estonia');
  assert.equal(f.selected[0].provider, 'geoapify'); assert.equal(Object.hasOwn(f.selected[0], 'proof'), false); assert.equal(f.suspended.length, 1);
});
test('autocomplete exposes an explicit error and retry while preserving the typed text', () => {
  const f = renderAutocomplete({state: {status: 'error', suggestions: [], error: 'rateLimited'}});
  assert.match(f.html, /hetkel hõivatud/); assert.match(f.html, /Proovi uuesti/); assert.match(f.html, /value="Türi"/);
  const retry = walk(f.tree).find(node => node.type === 'button' && node.props.children === 'Proovi uuesti');
  retry.props.onClick(); assert.equal(f.retried.length, 1); assert.equal(f.retried[0].countryCode, 'EE'); assert.equal(f.retried[0].query, 'Türi');
});
test('stale country/query results are hidden at the render boundary and region results do not enter a locality-only preview', () => {
  const stale = renderAutocomplete({country: 'Latvia', state: {key: 'old-Estonia-request'}});
  assert.ok(!walk(stale.tree).some(node => node.props?.role === 'option'));
  const region = renderAutocomplete({scope: 'locality', state: {suggestions: [suggestion(loc({source_kind: 'county', precision: 'region'}))]}});
  assert.ok(!walk(region.tree).some(node => node.props?.role === 'option'));
  const unknown = renderAutocomplete({country: 'Esto', state: {suggestions: []}}); assert.match(unknown.html, /Vali enne asukoha otsimist riik/);
});
test('composition immediately suspends a pending autocomplete and cannot select a previous suggestion', () => {
  const f = renderAutocomplete();
  walk(f.tree).find(node => node.type === 'input').props.onCompositionStart(); assert.equal(f.suspended.length, 1);
  const composing = renderAutocomplete({composing: true});
  walk(composing.tree).find(node => node.props?.role === 'option').props.onClick(); assert.equal(composing.selected.length, 0);
});

function editorFixture(initial = {}) {
  const calls = [], listing = {id: '1001', category: 'general', subcategory: '', country: 'Estonia', city: 'Türi',
    listingLat: null, listingLng: null, details: {}, ...initial};
  const h = hookHarness({'src/entities/listing/api/updateListingClassificationLocation.ts': {
    updateListingClassificationLocation: async input => {calls.push(input); return {...input, listingId: input.listingId, location: null, changed: true};},
  }});
  const {useListingClassificationLocation} = h.load('src/features/listing-edit/model/useListingClassificationLocation.ts');
  h.mount(() => useListingClassificationLocation(listing));
  return {h, calls};
}
test('manual unselected city saves with null coordinates and never geocodes a guessed first result', async () => {
  const f = editorFixture({listingLat: 58.8, listingLng: 25.4}), previous = global.fetch;
  global.fetch = () => assert.fail('save must not geocode free text');
  try {
    f.h.current.setCity('Käsitsi sisestatud koht'); await f.h.flush();
    await f.h.current.save(); await f.h.flush(); assert.equal(f.calls.length, 1);
    assert.equal(f.calls[0].city, 'Käsitsi sisestatud koht'); assert.equal(f.calls[0].listingLat, null); assert.equal(f.calls[0].listingLng, null);
  } finally {global.fetch = previous; f.h.close();}
});
test('an unrelated category edit preserves location labels and both null or existing preview coordinates', async () => {
  for (const coords of [{listingLat: null, listingLng: null}, {listingLat: 58.808, listingLng: 25.429}]) {
    const f = editorFixture(coords); f.h.current.setCategory('vehicles'); await f.h.flush();
    await f.h.current.save(); await f.h.flush();
    assert.equal(f.calls.length, 1); assert.equal(f.calls[0].country, 'Estonia'); assert.equal(f.calls[0].city, 'Türi');
    assert.equal(f.calls[0].listingLat, coords.listingLat); assert.equal(f.calls[0].listingLng, coords.listingLng);
    assert.equal(Object.hasOwn(f.calls[0], 'locationCommand'), false); f.h.close();
  }
});
test('explicit coarse preview remains editable and zero coordinates are not converted to missing data', async () => {
  const f = editorFixture();
  f.h.current.selectLocation({displayName: 'Valitud koht', country: 'Estonia', city: 'Valitud koht', lat: 0, lng: 0}); await f.h.flush();
  await f.h.current.save(); assert.equal(f.calls[0].listingLat, 0); assert.equal(f.calls[0].listingLng, 0); f.h.close();
});
test('retired public endpoints return410 without reading malicious bodies, importing DB access or requesting a provider', async () => {
  const previous = global.fetch; global.fetch = () => assert.fail('retired route network');
  try {
    for (const path of ['app/api/location/search/route.ts', 'app/api/location/geocode/route.ts']) {
      const request = new Proxy({}, {get() {throw Error('retired route read request');}});
      const response = load(path).POST(request); assert.equal(response.status, 410);
      assert.deepEqual(await response.json(), {error: 'retired'}); assert.equal(response.headers.get('cache-control'), 'no-store');
    }
  } finally {global.fetch = previous;}
});
test('retired legacy free-text near-search refuses to substitute another center and preserves context guards', async () => {
  const l = loader({'src/shared/supabase/browserClient.ts': {supabaseBrowserClient: {
    from() {assert.fail('unexpected legacy read');}, rpc() {assert.fail('unexpected legacy RPC');},
  }}});
  const {loadLegacyMarketplacePage} = l('src/entities/listing/api/legacyDiscoveryMarketplace.ts');
  const context = {actor: null, signal: new AbortController().signal, isCurrent: () => true};
  await assert.rejects(loadLegacyMarketplacePage(context, {nearOnly: true, searchNearCity: 'Valga'}, 0, null), /selected public center/);
  await assert.rejects(loadLegacyMarketplacePage({...context, isCurrent: () => false}, {nearOnly: true, searchNearCity: 'Valga'}, 0, null), /context changed/);
});
test('retired my-page hook no longer geocodes manual text while keeping an explicit zero preview', async () => {
  const calls = [], h = hookHarness({'lib/supabase.ts': {supabase: {rpc: async (name, args) => {calls.push({name, args}); return {error: null};}}}});
  const {useLocation} = h.load('app/my-page/hooks/useLocation.ts'); h.mount(() => useLocation(U));
  const previous = global.fetch; global.fetch = () => assert.fail('retired geocode was called');
  try {
    h.current.setHomeCity('Manual city'); await h.flush(); await h.current.saveHomeLocation(); await h.flush();
    assert.equal(calls[0].args.p_lat, null); assert.equal(calls[0].args.p_lng, null);
    h.current.setSelectedHomeLocation({country: 'Estonia', city: 'Chosen place', lat: 0, lng: 0}); await h.flush();
    await h.current.saveHomeLocation(); assert.equal(calls[1].args.p_lat, 0); assert.equal(calls[1].args.p_lng, 0);
  } finally {global.fetch = previous; h.close();}
});
