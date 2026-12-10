'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {loader} = require('../helpers/jobs-public-loader.cjs');
const {hookHarness} = require('../discovery-location-v1/frontend-hook-harness.cjs');

const locations = loader()('src/shared/discovery/discoveryLocation.ts');
const CENTER = '11111111-1111-4111-8111-111111111111';
const origin = 'https://test.invalid';
const domains = ['products', 'services', 'jobs'];

test('homepage choice accepts one supported tab and defaults other values to listings', () => {
  for (const tab of domains) {
    assert.equal(locations.readHomeDiscoveryTab(new URLSearchParams({tab})), tab);
  }
  for (const query of ['', 'tab=', 'tab=news', 'tab=JOBS', 'tab=jobs&tab=services', 'tab=jobs&tab=jobs']) {
    assert.equal(locations.readHomeDiscoveryTab(new URLSearchParams(query)), 'products', query);
  }
});

test('homepage handoff keeps the exact common search and omits domain filters and paging', () => {
  const params = new URLSearchParams({country: 'FI', center: CENTER, q: 'Türi õmblus + remont', tab: 'services',
    category: 'vehicles', subcategory: 'cars', condition: 'used', transaction_kind: 'sell', view: 'remote',
    workplace: 'remote', employment: 'task', hours: 'full_time', cursor: 'old', offset: '60', sort: 'newest'});
  for (const tab of domains) {
    const url = new URL(locations.discoveryNavigationUrl('/v2', '/v2/' + tab, params), origin);
    assert.equal(url.pathname, '/v2/' + tab);
    assert.deepEqual([...url.searchParams], [['country', 'FI'], ['center', CENTER], ['q', 'Türi õmblus + remont']]);
    assert.equal(locations.readDiscoveryLocation(url.searchParams).error, null);
  }
});

test('new home navigation opens listings with the common search instead of another landing page', () => {
  const params = new URLSearchParams({country: 'EE', center: CENTER, q: 'Parandus', tab: 'products', category: 'tools'});
  for (const tab of domains) {
    const home = new URL(locations.discoveryNavigationUrl('/v2/' + tab, '/v2', params), origin);
    assert.equal(home.pathname, '/v2/products');
    assert.deepEqual([...home.searchParams], [['country', 'EE'], ['center', CENTER], ['q', 'Parandus']]);
    const homeAgain = new URL(locations.discoveryNavigationUrl('/v2', '/v2', home.searchParams), origin);
    assert.equal(homeAgain.pathname, '/v2/products');
    assert.equal(homeAgain.search, home.search);
  }
  const empty = new URL(locations.discoveryNavigationUrl('/v2', '/v2', new URLSearchParams()), origin);
  assert.equal(empty.pathname, '/v2/products');
  assert.deepEqual([...empty.searchParams], [['country', 'EE']]);
});

test('malformed common locations and duplicate keywords remain malformed across home and domain links', () => {
  const cases = [
    'country=EE&country=LV', 'country=XX', 'country=', 'center=' + CENTER,
    'country=EE&center=' + CENTER + '&center=' + CENTER, 'country=EE&center=invalid',
    'country=EE&city=T%C3%BCri', 'country=EE&location=Valga',
    'country=EE&city=T%C3%BCri&city=Tallinn',
    'country=EE&lat=58&lat=59&lon=25&lng=26&latitude=58&longitude=25&center_lat=58&center_lng=25&radius=20',
  ];
  for (const query of cases) {
    const params = new URLSearchParams(query + '&q=repair&q=remont&category=tools&cursor=old');
    const initialError = locations.readDiscoveryLocation(params).error;
    assert.ok(initialError, query);
    for (const [from, to] of [['/v2', '/v2/services'], ['/v2/jobs', '/v2'], ['/v2', '/v2']]) {
      const url = new URL(locations.discoveryNavigationUrl(from, to, params), origin);
      for (const key of new Set(params.keys())) {
        if (key === 'category' || key === 'cursor') assert.equal(url.searchParams.has(key), false);
        else assert.deepEqual(url.searchParams.getAll(key), params.getAll(key), query + ':' + key);
      }
      assert.equal(locations.readDiscoveryLocation(url.searchParams).error, initialError, query);
    }
  }
});

test('only exact home and discovery routes transfer search context', () => {
  const params = new URLSearchParams({country: 'FI', center: CENTER, q: 'Paide', tab: 'jobs'});
  for (const from of [null, '/v2/', '/v2/my-area/profile', '/v2/service/one', '/v2/services/new', '/v2/job/one']) {
    for (const to of ['/v2', '/v2/products']) assert.equal(locations.discoveryNavigationUrl(from, to, params), to);
  }
  for (const to of ['/v2/', '/v2?tab=jobs', '/v2/messages', '/v2/sell', '/v2/jobs?category=logistics', 'https://other.invalid']) {
    assert.equal(locations.discoveryNavigationUrl('/v2', to, params), to);
  }
});

test('homepage URL edits and country clearing stay on home, and browser Back restores the actual context', t => {
  let routerSearch = 'tab=jobs&center=' + CENTER + '&q=T%C3%BCri';
  const written = [];
  const window = {
    location: {pathname: '/v2', search: '?' + routerSearch},
    history: {replaceState(_state, _title, href) {
      const url = new URL(href, origin);
      written.push(href);
      window.location.pathname = url.pathname;
      window.location.search = url.search;
    }},
  };
  const h = hookHarness({'next/navigation': {useSearchParams: () => new URLSearchParams(routerSearch)}}, {window});
  t.after(() => h.close());
  const useUrl = h.load('src/shared/discovery/useDiscoveryUrl.ts').useDiscoveryUrl;
  h.mount(() => useUrl('home'));
  assert.equal(h.current.location.error, 'invalid');
  h.current.change({tab: 'services', q: 'Õmblus'});
  h.rerender();
  assert.equal(window.location.pathname, '/v2');
  assert.equal(h.current.params.has('country'), false);
  assert.equal(h.current.location.error, 'invalid');
  h.current.changeLocation({countryCode: 'FI', centerId: null});
  h.rerender();
  assert.deepEqual(h.current.location.value, {countryCode: 'FI', centerId: null});
  assert.equal(h.current.params.get('tab'), 'services');
  assert.equal(h.current.params.get('q'), 'Õmblus');
  assert.equal(h.current.location.error, null);

  window.location.search = '?tab=jobs&country=EE&center=' + CENTER + '&q=T%C3%BCri';
  h.emit('popstate');
  assert.deepEqual(h.current.location.value, {countryCode: 'EE', centerId: CENTER});
  assert.equal(locations.readHomeDiscoveryTab(h.current.params), 'jobs');
  assert.equal(h.current.params.get('q'), 'Türi');
  routerSearch = 'country=LV';
  h.rerender();
  assert.equal(h.current.params.get('country'), 'EE', 'Late router snapshots must not replace the browser history entry');
  assert.ok(written.every(href => new URL(href, origin).pathname === '/v2'));
});

test('legacy home navigation stays a native listings link with common context and accessible props', t => {
  let pathname = '/v2/services';
  const search = new URLSearchParams({country: 'FI', center: CENTER, q: 'korjaus', category: 'repair'});
  const Link = () => null;
  const h = hookHarness({'next/link': {__esModule: true, default: Link}, 'next/navigation': {
    usePathname: () => pathname, useSearchParams: () => search,
  }});
  t.after(() => h.close());
  const Navigation = h.load('src/shared/discovery/DiscoveryNavigationLink.tsx').default;
  const props = {href: '/v2', children: 'Avaleht', 'aria-label': 'Avaleht', target: '_blank', className: 'kept'};
  const boundary = Navigation(props);
  assert.equal(boundary.props.fallback.props.href, '/v2');
  h.mount(() => boundary.props.children.type(boundary.props.children.props));
  const home = new URL(h.current.props.href, origin);
  assert.equal(h.current.type, Link);
  assert.equal(home.pathname, '/v2/products');
  assert.equal(home.searchParams.has('tab'), false);
  assert.equal(home.searchParams.get('center'), CENTER);
  assert.equal(home.searchParams.has('category'), false);
  for (const key of ['children', 'aria-label', 'target', 'className']) assert.equal(h.current.props[key], props[key]);
  assert.equal(h.current.props.onClick, undefined);
  pathname = '/v2/my-area/profile';
  h.rerender();
  assert.equal(h.current.props.href, '/v2');
  assert.equal(Navigation({...props, href: '/v2/messages'}).props.href, '/v2/messages');
});
