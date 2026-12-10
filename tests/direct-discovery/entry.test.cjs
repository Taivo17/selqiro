'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {loader, deferred} = require('../helpers/jobs-public-loader.cjs');
const {getURLFromRedirectError, getRedirectTypeFromError, getRedirectStatusCodeFromError} =
  require('next/dist/client/components/redirect');

const load = loader();
const {discoveryEntryHref} = load('src/shared/discovery/discoveryEntry.ts');
const {readDiscoveryLocation} = load('src/shared/discovery/discoveryLocation.ts');
const {readMarketplaceDiscoveryFilters, readServiceDiscoveryFilters, readJobDiscoveryFilters} =
  load('src/shared/discovery/discoveryFilters.ts');
const CENTER = '11111111-1111-4111-8111-111111111111';
const origin = 'https://test.invalid';
const destination = params => new URL(discoveryEntryHref(params), origin);

test('empty entry aliases open canonical listings without requiring a keyword or location choice', () => {
  for (const params of [{}, {q: undefined}, {tab: undefined, country: undefined}, {tab: []}]) {
    assert.equal(discoveryEntryHref(params), '/v2/products');
    assert.deepEqual(readDiscoveryLocation(destination(params).searchParams).value, {countryCode: 'EE', centerId: null});
  }
});

test('one valid legacy tab opens its actual result route and is removed from the destination query', () => {
  for (const tab of ['products', 'services', 'jobs']) {
    for (const value of [tab, [tab]]) {
      const url = destination({tab: value, country: 'FI', q: 'korjaus'});
      assert.equal(url.pathname, '/v2/' + tab);
      assert.deepEqual([...url.searchParams], [['country', 'FI'], ['q', 'korjaus']]);
    }
  }
});

test('unknown, empty and duplicate legacy tabs default to listings while retaining the supplied search', () => {
  for (const tab of ['', 'news', 'JOBS', ' services ', ['jobs', 'services'], ['jobs', 'jobs']]) {
    const url = destination({tab, country: 'EE', center: CENTER, q: 'Türi töö'});
    assert.equal(url.pathname, '/v2/products');
    assert.deepEqual([...url.searchParams], [['country', 'EE'], ['center', CENTER], ['q', 'Türi töö']]);
  }
});

test('Unicode, spaces and URL punctuation survive as query data rather than changing the destination', () => {
  const query = '  Türi õmblus + 仕事 & key=value #frag ?next=/ ; 100% 🐎  ';
  const url = destination({tab: 'services', q: query, country: 'ee', 'custom&key': 'a+b=c&d#e'});
  assert.equal(url.origin, origin);
  assert.equal(url.pathname, '/v2/services');
  assert.equal(url.hash, '');
  assert.equal(url.searchParams.get('q'), query);
  assert.equal(url.searchParams.get('country'), 'ee', 'The entry does not normalize supplied search values');
  assert.equal(url.searchParams.get('custom&key'), 'a+b=c&d#e');
});

test('entry redirects preserve explicit domain filters, paging and repeated values without mutating their input', () => {
  const params = Object.freeze({
    tab: 'jobs', country: 'FI', center: CENTER, q: Object.freeze(['driver', 'mechanic']),
    category: Object.freeze(['transport', 'logistics']), subcategory: 'local', detail: 'special',
    condition: 'used', transaction_kind: 'rent', employment: 'task', hours: 'part_time',
    workplace: 'remote', view: 'remote', min_price: '10', currency: 'EUR', offset: '60', cursor: 'old',
    sort: 'nearest', custom: Object.freeze(['', 'second', '']), omitted: undefined,
  });
  const before = JSON.stringify(params), url = destination(params);
  assert.equal(url.pathname, '/v2/jobs');
  assert.equal(url.searchParams.has('tab'), false);
  assert.equal(url.searchParams.has('omitted'), false);
  for (const [key, value] of Object.entries(params)) {
    if (key === 'tab' || value === undefined) continue;
    assert.deepEqual(url.searchParams.getAll(key), Array.isArray(value) ? value : [value], key);
  }
  assert.equal(JSON.stringify(params), before);
});

test('invalid and legacy common location context remains invalid after an entry redirect', () => {
  const cases = [
    {center: CENTER},
    {country: '', center: CENTER},
    {country: 'XX'},
    {country: ['EE', 'FI'], center: CENTER},
    {country: 'EE', center: [CENTER, CENTER]},
    {country: 'EE', center: 'bad-center'},
    {country: 'EE', city: 'Paide'},
    {country: 'EE', location: 'Türi', city: ['Paide', 'Tallinn']},
    {country: 'EE', lat: ['58', '59'], lon: '25', lng: '25', latitude: '58', longitude: '25',
      center_lat: '58', center_lng: '25', radius: '20'},
  ];
  for (const common of cases) {
    const source = new URLSearchParams();
    for (const [key, value] of Object.entries(common)) {
      for (const item of Array.isArray(value) ? value : [value]) source.append(key, item);
    }
    const initialError = readDiscoveryLocation(source).error;
    assert.ok(initialError, JSON.stringify(common));
    const url = destination({...common, tab: 'services', q: 'hoitud'});
    assert.equal(readDiscoveryLocation(url.searchParams).error, initialError);
    for (const key of source.keys()) assert.deepEqual(url.searchParams.getAll(key), source.getAll(key));
    if (!source.has('country')) assert.equal(url.searchParams.has('country'), false, 'A center without a country must not gain the EE default');
    assert.equal(url.searchParams.get('q'), 'hoitud');
  }
});

test('unsupported filters and duplicate keywords reach the existing validators without silent widening', () => {
  const cases = [
    ['products', {q: ['one', 'two']}, readMarketplaceDiscoveryFilters],
    ['products', {offset: '30'}, readMarketplaceDiscoveryFilters],
    ['products', {condition: 'unsupported'}, readMarketplaceDiscoveryFilters],
    ['services', {subcategory: 'missing-parent'}, readServiceDiscoveryFilters],
    ['services', {cursor: 'old'}, readServiceDiscoveryFilters],
    ['jobs', {view: 'local', workplace: 'remote'}, readJobDiscoveryFilters],
    ['jobs', {employment: 'task', hours: 'full_time'}, readJobDiscoveryFilters],
  ];
  for (const [tab, fields, parse] of cases) {
    const url = destination({country: 'EE', tab, ...fields});
    assert.equal(url.pathname, '/v2/' + tab);
    assert.equal(parse(url.searchParams).error, true, JSON.stringify({tab, ...fields}));
  }
});

test('query-supplied paths and schemes cannot turn an entry alias into an external redirect', () => {
  for (const attempted of ['https://other.invalid/private', '//other.invalid/private', 'javascript:alert(1)', '../../auth']) {
    const url = destination({tab: attempted, next: attempted, redirect: attempted, returnTo: attempted, q: attempted});
    assert.equal(url.origin, origin);
    assert.equal(url.pathname, '/v2/products');
    assert.equal(url.hash, '');
    assert.equal(url.searchParams.get('next'), attempted);
    assert.equal(url.searchParams.get('redirect'), attempted);
    assert.equal(url.searchParams.get('returnTo'), attempted);
    assert.equal(url.searchParams.get('q'), attempted);
    assert.equal(url.searchParams.has('tab'), false);
  }
});

for (const name of ['app/page.tsx', 'app/v2/page.tsx']) {
  test(name + ' awaits promised query values and emits the real Next redirect to the canonical result route', async () => {
    const Page = load(name).default, request = deferred();
    let settled = false;
    const result = Page({searchParams: request.promise});
    assert.equal(typeof result.then, 'function');
    const inspected = result.then(value => {settled = true; return {value};}, error => {settled = true; return {error};});
    await Promise.resolve();
    assert.equal(settled, false, 'The entry must wait for the real query before selecting a destination');

    request.resolve({tab: 'jobs', country: ['EE', 'FI'], q: ['Türi + töö', 'retained'], view: 'remote'});
    const {error} = await inspected;
    assert.ok(error, 'An entry emits a redirect instead of rendering a separate landing view');
    assert.equal(error.message, 'NEXT_REDIRECT');
    assert.equal(getRedirectTypeFromError(error), 'replace');
    assert.equal(getRedirectStatusCodeFromError(error), 307);
    const href = getURLFromRedirectError(error), url = new URL(href, origin);
    assert.equal(url.pathname, '/v2/jobs');
    assert.deepEqual(url.searchParams.getAll('country'), ['EE', 'FI']);
    assert.deepEqual(url.searchParams.getAll('q'), ['Türi + töö', 'retained']);
    assert.equal(url.searchParams.get('view'), 'remote');
    assert.equal(url.searchParams.has('tab'), false);
    assert.equal(readDiscoveryLocation(url.searchParams).error, 'invalid');
  });
}
