'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {deferred} = require('../helpers/jobs-public-loader.cjs');
const {hookHarness} = require('./hook-harness.cjs');
const publicServices = 'src/entities/service/api/getPublicService.ts', serviceHook = 'src/features/service-detail/model/usePublicServiceSearch.ts';
const page = offset => ({items: Array.from({length: 30}, (_, i) => ({id: String(offset + i + 1)})), offset, limit: 30, totalCount: '90', hasMore: offset < 60, nextOffset: offset < 60 ? offset + 30 : null});

test('service discovery starts its first page and filter changes without waiting for a typing timer', async () => {
  const calls = []; let category = null;
  const h = hookHarness({[publicServices]: {SERVICE_SEARCH_PAGE_SIZE: 30, searchPublicServices: async (input, offset) => {
    calls.push({input, offset}); return page(offset);
  }}});
  const hook = h.load(serviceHook).usePublicServiceSearch;
  h.mount(() => hook({query: '', category})); await h.flush();
  assert.equal(calls.length, 1); assert.equal(h.current.page.items.length, 30);
  category = 'transport'; h.rerender(); await h.flush();
  assert.equal(calls.length, 2); assert.equal(calls[1].input.category, category);
  h.fireTimers(); await h.flush(); assert.equal(calls.length, 2); h.close();
});
test('service discovery debounces changed text while clearing it starts immediately and retires the queued query', async () => {
  const calls = []; let query = '';
  const h = hookHarness({[publicServices]: {SERVICE_SEARCH_PAGE_SIZE: 30, searchPublicServices: async (input, offset) => {
    calls.push(input.query); return page(offset);
  }}});
  const hook = h.load(serviceHook).usePublicServiceSearch;
  h.mount(() => hook({query, category: null})); await h.flush();
  query = 'v'; h.rerender(); query = 'vedu'; h.rerender(); await h.flush();
  assert.deepEqual(calls, ['']); assert.equal(h.current.page, null);
  h.fireTimers(); await h.flush(); assert.deepEqual(calls, ['', 'vedu']);
  query = 'transport'; h.rerender(); query = ''; h.rerender(); await h.flush();
  assert.deepEqual(calls, ['', 'vedu', '']); h.fireTimers(); await h.flush();
  assert.deepEqual(calls, ['', 'vedu', '']); h.close();
});
test('service discovery retries an initial read failure immediately without a duplicate delayed request', async () => {
  let calls = 0;
  const h = hookHarness({[publicServices]: {SERVICE_SEARCH_PAGE_SIZE: 30, searchPublicServices: async (_, offset) => {
    if (++calls === 1) throw Error('synthetic read failure'); return page(offset);
  }}});
  const hook = h.load(serviceHook).usePublicServiceSearch;
  h.mount(() => hook({query: 'vedu', category: null})); await h.flush();
  assert.equal(h.current.error, true); h.current.retry(); await h.flush();
  assert.equal(calls, 2); assert.equal(h.current.error, false);
  h.fireTimers(); await h.flush(); assert.equal(calls, 2); h.close();
});

test('actual service hook keeps rows on append error and retries the failed page without re-reading page zero', async () => {
  const calls = []; let fail = true;
  const h = hookHarness({[publicServices]: {SERVICE_SEARCH_PAGE_SIZE: 30, searchPublicServices: async (_, offset) => {
    calls.push(offset); if (offset > 0 && fail) {fail = false; throw Error('synthetic');} return page(offset);
  }}});
  const hook = h.load(serviceHook).usePublicServiceSearch;
  h.mount(() => hook({query: '', category: null})); h.fireTimers(); await h.flush();
  assert.equal(h.current.page.items.length, 30); await h.current.loadMore(); await h.flush();
  assert.equal(h.current.error, true); assert.equal(h.current.page.items.length, 30);
  h.current.retry(); await h.flush(); assert.deepEqual(calls, [0, 30, 30]);
  assert.equal(h.current.page.items.length, 60); assert.equal(h.current.error, false); h.close();
});
test('actual service hook retires pending append on audience change and ignores its late failure', async () => {
  const pending = deferred(), calls = []; let audience = 'A';
  const h = hookHarness({[publicServices]: {SERVICE_SEARCH_PAGE_SIZE: 30, searchPublicServices: async (_, offset, signal) => {
    calls.push({offset, signal}); return offset ? pending.promise : page(0);
  }}});
  const hook = h.load(serviceHook).usePublicServiceSearch;
  h.mount(() => hook({query: '', category: null}, {audience})); h.fireTimers(); await h.flush();
  h.current.loadMore(); await h.flush(); audience = 'B'; h.rerender();
  assert.equal(h.current.page, null); assert.equal(calls[1].signal.aborted, true);
  h.fireTimers(); await h.flush(); pending.reject(Error('late old response')); await h.flush();
  assert.equal(h.current.error, false); assert.equal(h.current.page.items.length, 30); h.close();
});
test('actual service hook refuses duplicate concurrent append calls', async () => {
  const pending = deferred(), calls = [];
  const h = hookHarness({[publicServices]: {SERVICE_SEARCH_PAGE_SIZE: 30, searchPublicServices: async (_, offset) => {
    calls.push(offset); return offset ? pending.promise : page(0);
  }}});
  const hook = h.load(serviceHook).usePublicServiceSearch;
  h.mount(() => hook({query: '', category: null})); h.fireTimers(); await h.flush();
  h.current.loadMore(); h.current.loadMore(); h.current.loadMore(); assert.deepEqual(calls, [0, 30]);
  pending.resolve(page(30)); await h.flush(); assert.equal(h.current.page.items.length, 60); h.close();
});
test('actual job discovery hook passes 30, survives effect replay and isolates an old-filter cursor', async () => {
  const calls = [], pending = deferred(); let query = '', ready = true;
  const h = hookHarness({
    'src/shared/provider-controls/useViewerReadScope.ts': {useViewerReadScope: () => ({key: 'A', ready, error: false, refresh() {}})},
    'src/entities/job/api/jobClient.ts': {searchPublicJobs: async (input, cursor, signal, limit) => {
      calls.push({input, cursor, signal, limit});
      if (cursor) return pending.promise;
      return {items: page(0).items.map(item => ({content_id: input.query + item.id})), has_more: true, next_cursor: {id: '30', published_at: 'date'}};
    }},
  });
  const hook = h.load('src/features/jobs/model/useJobDiscovery.ts').useJobDiscovery;
  h.mount(() => hook({query})); h.replayEffects(); await h.flush();
  assert.equal(h.current.page.items.length, 30); assert.ok(calls.every(call => call.limit === 30));
  assert.equal(calls[0].signal.aborted, true);
  h.current.loadMore(); await h.flush(); query = 'New'; h.rerender(); assert.equal(h.current.page, null);
  await h.flush(); pending.resolve({items: [{content_id: 'old'}], has_more: false, next_cursor: null}); await h.flush();
  assert.equal(h.current.page.items[0].content_id, 'New1'); assert.equal(h.current.page.items.length, 30);
  ready = false; h.rerender(); assert.equal(h.current.page, null); const before = calls.length;
  h.current.loadMore(); await h.flush(); assert.equal(calls.length, before); h.close();
});
test('actual observer hook watches card 25 then 55, fires once, and cleans up when loading starts', () => {
  const original = global.IntersectionObserver, observers = []; let count = 30, enabled = true, calls = 0;
  global.IntersectionObserver = class {constructor(callback, options) {this.callback = callback; this.options = options; observers.push(this);}
    observe(target) {this.target = target;} disconnect() {this.closed = true;}};
  const h = hookHarness(), children = Array.from({length: 90}, (_, i) => ({index: i}));
  try {
    const hook = h.load('src/shared/discovery/useScrollBatchTrigger.ts').useScrollBatchTrigger;
    h.mount(() => {const ref = hook(count, enabled, () => {calls++;}); ref.current = {children}; return ref;});
    assert.equal(observers[0].target.index, 24); assert.equal(observers[0].options.rootMargin, '0px');
    observers[0].callback([{isIntersecting: false}]); assert.equal(calls, 0);
    observers[0].callback([{isIntersecting: true}]); observers[0].callback([{isIntersecting: true}]); assert.equal(calls, 1);
    enabled = false; h.rerender(); assert.equal(observers[0].closed, true);
    count = 60; enabled = true; h.rerender(); assert.equal(observers[1].target.index, 54);
    h.close(); assert.equal(observers[1].closed, true);
  } finally {if (original === undefined) delete global.IntersectionObserver; else global.IntersectionObserver = original;}
});
test('actual observer hook tolerates unsupported observers; manual paging remains outside the hook', () => {
  const original = global.IntersectionObserver; delete global.IntersectionObserver;
  const h = hookHarness();
  try {const hook = h.load('src/shared/discovery/useScrollBatchTrigger.ts').useScrollBatchTrigger; h.mount(() => hook(30, true, () => assert.fail('Unexpected automatic read'))); h.close();}
  finally {if (original !== undefined) global.IntersectionObserver = original;}
});
