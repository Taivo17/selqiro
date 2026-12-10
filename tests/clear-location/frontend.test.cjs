'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {hookHarness, nodes} = require('../discovery-location-v1/frontend-hook-harness.cjs');
const {deferred} = require('../helpers/jobs-public-loader.cjs');

const EE = '11111111-1111-4111-8111-111111111111';
const FI = '22222222-2222-4222-8222-222222222222';
const place = (country = 'EE', name = 'Türisalu') => ({country_code: country,
  country_name: country === 'EE' ? 'Eesti' : 'Soome', place_name: name, region_name: null,
  latitude: 59.4, longitude: 24.3, precision: 'locality', source: 'geoapify', source_id: name, source_kind: 'city'});
const suggestion = (country = 'EE', name = 'Türi') => ({location: place(country, name), proof: 'signed-' + name, expires_at: 4102444800});
class Failure extends Error {constructor(kind) {super(kind); this.kind = kind;}}

// Compose the actual URL hook and actual picker; only place transports and the
// Next/browser surfaces are controlled. These tests are not a DOM/network test.
function pickerHarness({country = 'EE', tab = 'products', search, unresolved = false} = {}) {
  const initialId = country === 'FI' ? FI : EE;
  const routerSearch = search ?? new URLSearchParams({country, center: initialId, q: 'Türi remont + õmblus'}).toString();
  const changes = [], editing = [], lookups = [], selections = [];
  const window = {location: {pathname: '/v2/' + tab, search: '?' + routerSearch}, history: {
    replaceState(_state, _title, url) {const parsed = new URL(url, 'https://test.invalid');
      window.location.pathname = parsed.pathname; window.location.search = parsed.search;},
  }};
  const h = hookHarness({
    'next/navigation': {useSearchParams: () => new URLSearchParams(routerSearch)},
    'src/shared/i18n/V2LanguageProvider.tsx': {useV2Translation: () => ({language: 'et', t: key => key})},
    'src/shared/discovery/discoveryLocationClient.ts': {
      DiscoveryLocationError: Failure,
      suggestDiscoveryLocations(input) {const work = deferred(); lookups.push({...input, ...work}); return work.promise;},
      selectDiscoveryCenter(code, item, signal) {const work = deferred(); selections.push({country: code, item, signal, ...work}); return work.promise;},
    },
  }, {window});
  const Picker = h.load('src/shared/discovery/DiscoveryLocationPicker.tsx').default;
  const useUrl = h.load('src/shared/discovery/useDiscoveryUrl.ts').useDiscoveryUrl;
  const onEditing = value => editing.push(value);
  h.mount(() => {
    const url = useUrl(tab), read = url.location;
    const center = !unresolved && !read.error && read.value.centerId
      ? {id: read.value.centerId, location: place(read.value.countryCode, read.value.countryCode === 'FI' ? 'Turku' : 'Türisalu')} : null;
    const tree = Picker({read, center, pending: unresolved && !!read.value.centerId, error: read.error,
      onChange(value) {changes.push(value); url.changeLocation(value);}, onEditing, onRetry() {}});
    return {url, tree};
  });
  const input = () => nodes(h.current.tree, node => node.type === 'input')[0];
  return {h, changes, editing, lookups, selections, input,
    options: () => nodes(h.current.tree, node => node.props?.role === 'option'),
    country: () => nodes(h.current.tree, node => node.type === 'select')[0],
    edit(value) {input().props.onChange({target: {value}}); h.rerender();}};
}

function assertCountryView(fixture, country) {
  assert.deepEqual(fixture.h.current.url.location.value, {countryCode: country, centerId: null});
  assert.equal(fixture.h.current.url.location.error, null);
  assert.equal(fixture.country().props.value, country);
  assert.equal(fixture.input().props.value, '');
  assert.equal(fixture.input().props['aria-expanded'], false);
  assert.equal(fixture.editing.at(-1), false);
  assert.equal(fixture.h.current.url.params.has('center'), false);
}

for (const country of ['EE', 'FI']) test('clearing a confirmed place automatically returns to the selected ' + country + ' country view', t => {
  const fixture = pickerHarness({country}); t.after(() => fixture.h.close());
  assert.equal(fixture.input().props.value, country === 'FI' ? 'Turku' : 'Türisalu');
  fixture.edit('');
  assertCountryView(fixture, country);
  assert.deepEqual(fixture.changes, [{countryCode: country, centerId: null}]);
  assert.equal(fixture.h.current.url.params.get('q'), 'Türi remont + õmblus');
  assert.equal(fixture.lookups.length, 0); assert.equal(fixture.selections.length, 0);
});

test('a whitespace-only place is a committed clear and never changes the selected country', t => {
  for (const value of ['   ', '\u00a0\u3000']) {
    const fixture = pickerHarness({country: 'FI'}); t.after(() => fixture.h.close());
    fixture.edit(value); assertCountryView(fixture, 'FI');
    fixture.h.advance(1000); assert.equal(fixture.lookups.length, 0);
  }
});

test('partial and unconfirmed nonempty place edits stay blocked without a broader URL', t => {
  const fixture = pickerHarness(); t.after(() => fixture.h.close());
  for (const value of ['T', 'Türi uus']) {
    fixture.edit(value);
    assert.equal(fixture.editing.at(-1), true);
    assert.equal(fixture.input().props.value, value);
    assert.equal(fixture.h.current.url.params.get('center'), EE);
    assert.deepEqual(fixture.changes, []);
  }
});

test('clearing cancels a pending suggestion lookup and its late response cannot reopen suggestions', async t => {
  const fixture = pickerHarness(); t.after(() => fixture.h.close());
  fixture.edit('Tü'); fixture.h.advance(400); await fixture.h.flush();
  assert.equal(fixture.lookups.length, 1);
  fixture.edit(''); assert.equal(fixture.lookups[0].signal.aborted, true);
  fixture.lookups[0].resolve([suggestion()]); await fixture.h.flush();
  assertCountryView(fixture, 'EE'); assert.equal(fixture.options().length, 0);
  fixture.h.advance(1000); await fixture.h.flush();
  assert.equal(fixture.lookups.length, 1); assert.equal(fixture.changes.length, 1);
});

test('clearing cancels pending center confirmation and late success cannot restore that center', async t => {
  const fixture = pickerHarness(); t.after(() => fixture.h.close());
  fixture.edit('Tü'); fixture.h.advance(400); await fixture.h.flush();
  fixture.lookups[0].resolve([suggestion()]); await fixture.h.flush();
  fixture.options()[0].props.onClick(); fixture.h.rerender(); await fixture.h.flush();
  assert.equal(fixture.selections.length, 1);
  fixture.edit(''); assert.equal(fixture.selections[0].signal.aborted, true);
  fixture.selections[0].resolve({id: FI, location: place('EE', 'Türi')}); await fixture.h.flush();
  assertCountryView(fixture, 'EE');
  assert.deepEqual(fixture.changes, [{countryCode: 'EE', centerId: null}]);
});

test('an empty value during IME composition stays unfinished until empty composition is committed', t => {
  const fixture = pickerHarness({country: 'FI'}); t.after(() => fixture.h.close());
  fixture.input().props.onCompositionStart(); fixture.h.rerender(); fixture.edit('');
  assert.equal(fixture.editing.at(-1), true); assert.deepEqual(fixture.changes, []);
  assert.equal(fixture.h.current.url.params.get('center'), FI);
  fixture.input().props.onCompositionEnd({currentTarget: {value: ''}}); fixture.h.rerender();
  assertCountryView(fixture, 'FI');
  assert.deepEqual(fixture.changes, [{countryCode: 'FI', centerId: null}]);
});

test('a nonempty IME result keeps place confirmation required and does not broaden search', t => {
  const fixture = pickerHarness(); t.after(() => fixture.h.close());
  fixture.input().props.onCompositionStart(); fixture.h.rerender(); fixture.edit('');
  fixture.edit('東京'); fixture.input().props.onCompositionEnd({currentTarget: {value: '東京'}}); fixture.h.rerender();
  assert.equal(fixture.input().props.value, '東京'); assert.equal(fixture.editing.at(-1), true);
  assert.equal(fixture.h.current.url.params.get('center'), EE); assert.deepEqual(fixture.changes, []);
});

test('blank initial inputs from malformed or unresolved URLs never clear location on mount or focus', t => {
  for (const search of ['center=' + EE, 'country=EE&country=FI&center=' + EE, 'country=EE&center=' + EE + '&lat=59']) {
    const fixture = pickerHarness({search}); t.after(() => fixture.h.close());
    assert.equal(fixture.input().props.value, ''); assert.equal(fixture.h.current.url.location.error, 'invalid');
    fixture.input().props.onFocus(); fixture.h.rerender(); fixture.h.advance(1000);
    assert.equal(fixture.h.current.url.serialized, search); assert.deepEqual(fixture.changes, []);
    assert.equal(fixture.lookups.length, 0); assert.equal(fixture.selections.length, 0);
  }
  const fixture = pickerHarness({unresolved: true}); t.after(() => fixture.h.close());
  assert.equal(fixture.input().props.value, ''); fixture.h.advance(1000);
  assert.equal(fixture.h.current.url.params.get('center'), EE); assert.deepEqual(fixture.changes, []);
});

test('clear preserves keyword and each domain filter while retiring center, sort and pagination metadata', t => {
  const perDomain = {
    products: {category: 'vehicles', subcategory: 'parts', detail: 'engines', condition: 'used', transaction_kind: 'sale'},
    services: {category: 'repair', subcategory: 'vehicles'},
    jobs: {view: 'remote', workplace: 'remote', category: 'information_technology', employment: 'permanent', hours: 'full_time'},
  };
  for (const [tab, filters] of Object.entries(perDomain)) {
    const query = new URLSearchParams({country: 'FI', center: FI, q: 'Türi remont + õmblus', ...filters,
      sort: 'newest', cursor: 'old-page', offset: '60'});
    const fixture = pickerHarness({country: 'FI', tab, search: query.toString()}); t.after(() => fixture.h.close());
    fixture.edit(''); assertCountryView(fixture, 'FI');
    assert.equal(fixture.h.current.url.params.get('q'), 'Türi remont + õmblus');
    for (const [key, value] of Object.entries(filters)) assert.equal(fixture.h.current.url.params.get(key), value);
    for (const key of ['center', 'sort', 'cursor', 'offset']) assert.equal(fixture.h.current.url.params.has(key), false);
    assert.equal(fixture.h.window.location.pathname, '/v2/' + tab);
    assert.equal(fixture.h.window.location.search, '?' + fixture.h.current.url.serialized);
  }
});
