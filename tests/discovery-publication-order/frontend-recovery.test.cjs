'use strict';
// Actual result component, location hook and pager with deterministic scheduling.
// This is a hook/element regression test, not a browser, DOM or database test.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {hookHarness, nodes} = require('../discovery-location-v1/frontend-hook-harness.cjs');

const translations = {
  'src/shared/i18n/V2LanguageProvider.tsx': {
    useV2Translation: catalog => ({language: 'et', t: key => catalog.et[key]}),
  },
};
const page = (ids, nextCursor = null) => ({
  items: ids.map(id => ({card: {id}, distanceM: null, precision: null})),
  hasMore: nextCursor !== null, nextCursor, sort: 'newest', readAt: '2026-12-10T14:00:00Z',
});
const oldCursor = {version: 1, context: 'a'.repeat(64), chord: null,
  sort_at: '2026-12-10T09:00:00Z', kind: 'horse_offer', id: '11111111-1111-4111-8111-111111111111'};
const newCursor = {...oldCursor, context: 'b'.repeat(64), sort_at: '2026-12-10T13:00:00Z'};
const baseProps = {kind: 'listing', countryCode: 'EE', nearest: false, page: null,
  loading: false, loadingMore: false, error: false, resumed: false,
  id: card => card.id, render: card => card.id,
  retry() {}, loadMore() {}, countryView() {}, clearFilters() {}, fromBeginning() {}};
const buttons = (tree, label) => nodes(tree, node => node.type === 'button' && node.props.children === label);
function button(tree, label) {
  const found = buttons(tree, label);
  assert.equal(found.length, 1, `Expected one ${label} button`);
  return found[0];
}
const shownIds = tree => nodes(tree, node => node.props?.['data-discovery-id'])
  .map(node => node.props['data-discovery-id']);
function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => {resolve = yes; reject = no;});
  return {promise, resolve, reject};
}

test('old cursor append failure offers explicit null-cursor restart without merging old pages', async t => {
  const calls = [], cleared = [];
  const h = hookHarness({...translations,
    'src/shared/discovery/locationSearchReturn.ts': {
      readLocationReturn: () => null, saveLocationReturn() {}, clearLocationReturn: () => cleared.push(true),
    },
  });
  t.after(() => h.close());
  const useResults = h.load('src/shared/discovery/useLocationResults.ts').useLocationResults;
  const Results = h.load('src/shared/discovery/LocationResults.tsx').default;
  const read = (cursor, signal) => {
    const work = deferred(); calls.push({cursor, signal, ...work}); return work.promise;
  };
  h.mount(() => {
    const state = useResults({tab: 'products', key: 'marketplace:EE', ready: true, read, id: card => card.id});
    return {state, view: Results({...baseProps, ...state})};
  });
  h.advance(300); await h.flush();
  assert.equal(calls.length, 1); assert.equal(calls[0].cursor, null);
  calls[0].resolve(page(['old-a', 'old-b'], oldCursor)); await h.flush();
  assert.equal(h.current.state.resumed, false);
  assert.deepEqual(shownIds(h.current.view), ['old-a', 'old-b']);
  assert.equal(buttons(h.current.view, 'Näita algusest').length, 0);

  button(h.current.view, 'Näita rohkem').props.onClick(); await h.flush();
  assert.deepEqual(calls[1].cursor, oldCursor);
  calls[1].reject(new Error('DISCOVERY_CURSOR_INVALID')); await h.flush();
  assert.equal(h.current.state.error, true);
  assert.deepEqual(shownIds(h.current.view), ['old-a', 'old-b']);
  assert.equal(button(h.current.view, 'Näita algusest').props.disabled, false);
  assert.equal(JSON.stringify(h.current.view).includes('DISCOVERY_CURSOR_INVALID'), false);

  // Ordinary retry remains available and retries the failed page unchanged.
  button(h.current.view, 'Proovi uuesti').props.onClick(); await h.flush();
  assert.equal(calls.length, 3); assert.deepEqual(calls[2].cursor, oldCursor);
  calls[2].reject(new Error('DISCOVERY_CURSOR_INVALID')); await h.flush();
  button(h.current.view, 'Näita algusest').props.onClick(); h.rerender();
  assert.equal(h.current.state.page, null);
  assert.deepEqual(shownIds(h.current.view), []);
  assert.equal(cleared.length, 1);
  h.advance(300); await h.flush();
  assert.equal(calls.length, 4); assert.equal(calls[3].cursor, null);

  calls[3].resolve(page(['new-a', 'new-b'], newCursor)); await h.flush();
  assert.equal(h.current.state.error, false);
  assert.deepEqual(shownIds(h.current.view), ['new-a', 'new-b']);
  button(h.current.view, 'Näita rohkem').props.onClick(); await h.flush();
  assert.deepEqual(calls[4].cursor, newCursor);
  calls[4].resolve(page(['new-c'])); await h.flush();
  assert.deepEqual(shownIds(h.current.view), ['new-a', 'new-b', 'new-c']);
  assert.equal(buttons(h.current.view, 'Näita algusest').length, 0);
});

test('restart escape is absent for initial failures and invalid filters', t => {
  const h = hookHarness(translations); t.after(() => h.close());
  const Results = h.load('src/shared/discovery/LocationResults.tsx').default;
  let props = {...baseProps, error: true};
  h.mount(() => Results(props));
  assert.equal(buttons(h.current, 'Näita algusest').length, 0);
  button(h.current, 'Proovi uuesti');
  props = {...props, page: page(['old-a'], oldCursor), resumed: true, invalidFilters: true}; h.rerender();
  assert.equal(buttons(h.current, 'Näita algusest').length, 0);
  assert.equal(buttons(h.current, 'Proovi uuesti').length, 0);
  button(h.current, 'Tühjenda filtrid');
});

test('existing resumed navigation and retained-page restart remain disabled while busy', t => {
  const h = hookHarness(translations); t.after(() => h.close());
  const Results = h.load('src/shared/discovery/LocationResults.tsx').default;
  let props = {...baseProps, resumed: true};
  h.mount(() => Results(props));
  assert.equal(button(h.current, 'Näita algusest').props.disabled, false);
  for (const phase of ['loading', 'loadingMore']) {
    props = {...baseProps, resumed: true, [phase]: true}; h.rerender();
    assert.equal(button(h.current, 'Näita algusest').props.disabled, true);
    props = {...baseProps, page: page(['old-a'], oldCursor), error: true, [phase]: true}; h.rerender();
    assert.equal(button(h.current, 'Näita algusest').props.disabled, true);
  }
});
