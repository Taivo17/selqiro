'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {hookHarness} = require('../discovery-location-v1/frontend-hook-harness.cjs');
const {deferred} = require('../helpers/jobs-public-loader.cjs');

const CENTER = '11111111-1111-4111-8111-111111111111';
const origin = 'https://test.invalid';
const center = (country = 'EE') => ({id: CENTER, location: {
  country_code: country, country_name: country === 'EE' ? 'Eesti' : 'Soome',
  place_name: country === 'EE' ? 'Paide' : 'Helsinki', region_name: null,
  latitude: country === 'EE' ? 58.885 : 60.169, longitude: country === 'EE' ? 25.557 : 24.938,
  precision: 'locality', source: 'geoapify', source_id: 'synthetic-home-center', source_kind: 'city',
}});
class LocationFailure extends Error {
  constructor(kind) {super(kind); this.kind = kind;}
}

// Run the actual home, URL and center hooks. Center transport, router navigation
// and transition completion are controlled boundaries; no DOM or live requests.
function fixture(t, search = 'country=EE') {
  const navigations = [], centerReads = [], forbidden = [];
  let transitionPending = false;
  const window = {
    location: {pathname: '/v2', search: search ? '?' + search : ''},
    history: {replaceState(_state, _title, href) {
      const url = new URL(href, origin);
      window.location.pathname = url.pathname;
      window.location.search = url.search;
    }},
  };
  const rejectBoundary = (kind, args) => {
    forbidden.push({kind, args});
    throw new Error('Homepage search must not call ' + kind);
  };
  t.mock.method(global, 'fetch', (...args) => rejectBoundary('fetch', args));
  const h = hookHarness({
    react: {useTransition: () => [transitionPending, action => {transitionPending = true; action();}]},
    'next/navigation': {
      useSearchParams: () => new URLSearchParams(window.location.search),
      useRouter: () => ({push: href => navigations.push(href)}),
    },
    'src/shared/discovery/discoveryLocationClient.ts': {
      DiscoveryLocationError: LocationFailure,
      resolveDiscoveryCenter(country, id, signal) {
        const request = deferred();
        centerReads.push({country, id, signal, ...request});
        return request.promise;
      },
    },
    'src/shared/supabase/browserClient.ts': {supabaseBrowserClient: {
      rpc: (...args) => rejectBoundary('rpc', args),
      from: (...args) => rejectBoundary('table access', args),
    }},
  }, {window});
  t.after(() => h.close());
  const useHomeSearch = h.load('src/features/home-search/model/useHomeSearch.ts').useHomeSearch;
  h.mount(useHomeSearch);
  function submit() {
    let prevented = false;
    h.current.submit({preventDefault() {prevented = true;}});
    assert.equal(prevented, true, 'Submission always stays under the navigation handler');
    h.rerender();
  }
  return {h, navigations, centerReads, forbidden, submit,
    completeTransition() {transitionPending = false; h.rerender();},
  };
}

function keyEvent(key = 'Enter', isComposing = false) {
  return {key, nativeEvent: {isComposing}, prevented: false, preventDefault() {this.prevented = true;}};
}

test('empty keyword searches all three real domains within the chosen country without profile RPCs', t => {
  const f = fixture(t, 'country=FI');
  for (const tab of ['products', 'services', 'jobs']) {
    f.h.current.changeTab(tab);
    f.h.rerender();
    assert.equal(f.h.current.query, '');
    assert.equal(f.h.current.canSearch, true);
    f.submit();
    const url = new URL(f.navigations.at(-1), origin);
    assert.equal(url.pathname, '/v2/' + tab);
    assert.deepEqual([...url.searchParams], [['country', 'FI']]);
    f.completeTransition();
  }
  assert.equal(f.navigations.length, 3);
  assert.deepEqual(f.centerReads, []);
  assert.deepEqual(f.forbidden, []);
});

test('center resolution, place editing and navigation pending each block submit until their gate clears', async t => {
  const f = fixture(t, 'country=EE&center=' + CENTER + '&tab=services&q=remont');
  assert.equal(f.h.current.center.pending, true);
  assert.equal(f.h.current.canSearch, false);
  f.submit();
  assert.deepEqual(f.navigations, []);
  assert.equal(f.centerReads.length, 1);
  assert.deepEqual([f.centerReads[0].country, f.centerReads[0].id], ['EE', CENTER]);

  f.centerReads[0].resolve(center());
  await f.h.flush();
  assert.equal(f.h.current.center.ready, true);
  assert.equal(f.h.current.canSearch, true);
  f.h.current.setEditingLocation(true);
  f.h.rerender();
  assert.equal(f.h.current.canSearch, false);
  f.submit();
  assert.deepEqual(f.navigations, []);

  f.h.current.setEditingLocation(false);
  f.h.rerender();
  f.submit();
  assert.equal(f.h.current.searchPending, true);
  assert.equal(f.h.current.canSearch, false);
  f.submit();
  assert.equal(f.navigations.length, 1);
  const url = new URL(f.navigations[0], origin);
  assert.equal(url.pathname, '/v2/services');
  assert.deepEqual([...url.searchParams], [['country', 'EE'], ['center', CENTER], ['q', 'remont']]);
  assert.deepEqual(f.forbidden, []);
});

test('a missing center blocks navigation until a deliberate whole-country choice repairs the location', async t => {
  const f = fixture(t, 'country=EE&center=' + CENTER + '&tab=jobs&q=autojuht');
  f.centerReads[0].reject(new LocationFailure('missing'));
  await f.h.flush();
  assert.equal(f.h.current.center.error, 'missing');
  assert.equal(f.h.current.center.pending, false);
  f.submit();
  f.h.current.changeQuery('mehaanik');
  f.h.current.changeTab('services');
  f.h.rerender();
  assert.equal(f.h.current.canSearch, false);
  f.submit();
  assert.deepEqual(f.navigations, []);

  f.h.current.url.changeLocation({countryCode: 'EE', centerId: null});
  f.h.rerender();
  assert.equal(f.h.current.canSearch, true);
  f.submit();
  const url = new URL(f.navigations[0], origin);
  assert.equal(url.pathname, '/v2/services');
  assert.equal(url.searchParams.get('country'), 'EE');
  assert.equal(url.searchParams.get('q'), 'mehaanik');
  assert.equal(url.searchParams.has('center'), false);
  assert.equal(f.centerReads.length, 1);
  assert.deepEqual(f.forbidden, []);
});

test('malformed or legacy location context cannot submit or become valid through keyword and domain edits', t => {
  for (const search of ['center=' + CENTER, 'country=EE&country=FI', 'country=XX',
    'country=EE&center=invalid', 'country=EE&city=Paide', 'country=EE&lat=58']) {
    const f = fixture(t, search);
    assert.ok(f.h.current.center.error, search);
    f.submit();
    f.h.current.changeTab('jobs');
    f.h.current.changeQuery('Türi töö');
    f.h.rerender();
    assert.equal(f.h.current.canSearch, false, search);
    f.submit();
    assert.deepEqual(f.navigations, [], search);
    assert.deepEqual(f.centerReads, [], search);
    f.h.current.url.changeLocation({countryCode: 'FI', centerId: null});
    f.h.rerender();
    f.submit();
    const url = new URL(f.navigations[0], origin);
    assert.equal(url.pathname, '/v2/jobs');
    assert.deepEqual([...url.searchParams], [['country', 'FI'], ['q', 'Türi töö']]);
    assert.deepEqual(f.forbidden, []);
  }
});

test('duplicate, oversized and control-character keywords block submit until explicit keyword repair', t => {
  const malformed = ['q=first&q=second', new URLSearchParams({q: 'õ'.repeat(161)}).toString(),
    new URLSearchParams({q: 'bad\u0000query'}).toString()];
  for (const query of malformed) {
    const f = fixture(t, 'country=EE&tab=products&' + query);
    assert.equal(f.h.current.queryInvalid, true);
    assert.equal(f.h.current.canSearch, false);
    f.submit();
    assert.deepEqual(f.navigations, []);
    f.h.current.changeQuery('õ'.repeat(160));
    f.h.rerender();
    assert.equal(f.h.current.queryInvalid, false);
    assert.equal(f.h.current.canSearch, true);
    f.submit();
    assert.equal(f.navigations.length, 1);
    const url = new URL(f.navigations[0], origin);
    assert.equal(url.pathname, '/v2/products');
    assert.equal(url.searchParams.get('country'), 'EE');
    assert.deepEqual(url.searchParams.getAll('q'), ['õ'.repeat(160)]);
    assert.deepEqual(f.forbidden, []);
  }
});

test('keyword composition blocks Enter and submit; ordinary Enter then navigates exactly once', t => {
  const f = fixture(t, 'country=EE&tab=jobs');
  f.h.current.setQueryComposing(true);
  f.h.current.changeQuery('仕事');
  f.h.rerender();
  assert.equal(f.h.current.canSearch, false);
  const compositionEnter = keyEvent();
  f.h.current.queryKeyDown(compositionEnter);
  assert.equal(compositionEnter.prevented, true, 'Tracked composition also covers native events without isComposing');
  f.submit();
  assert.deepEqual(f.navigations, []);

  f.h.current.setQueryComposing(false);
  f.h.rerender();
  const nativeCompositionEnter = keyEvent('Enter', true);
  f.h.current.queryKeyDown(nativeCompositionEnter);
  assert.equal(nativeCompositionEnter.prevented, true);
  const ordinaryEnter = keyEvent();
  f.h.current.queryKeyDown(ordinaryEnter);
  assert.equal(ordinaryEnter.prevented, false, 'The browser can perform normal implicit form submission');
  f.submit();
  f.submit();
  assert.equal(f.navigations.length, 1);
  const url = new URL(f.navigations[0], origin);
  assert.equal(url.pathname, '/v2/jobs');
  assert.equal(url.searchParams.get('q'), '仕事');
  assert.equal(url.searchParams.get('country'), 'EE');
  assert.deepEqual(f.forbidden, []);
});
