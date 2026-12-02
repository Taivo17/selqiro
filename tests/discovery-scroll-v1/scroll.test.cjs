'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {loader, deferred} = require('../helpers/jobs-public-loader.cjs');
const shared = 'src/shared/discovery/';
const {createScrollPages, appendUnique} = loader()(`${shared}scrollPages.ts`);
const {DISCOVERY_BATCH_SIZE, DISCOVERY_PREFETCH_REMAINING} = loader()(`${shared}discoveryConstants.ts`);
const tick = () => new Promise(resolve => setImmediate(resolve));
const page = (offset, more = true, count = 30) => ({items: Array.from({length: count}, (_, i) => ({id: String(offset + i + 1)})), next: more ? offset + 30 : null});
function start(read, extras = {}) {
  const store = createScrollPages();
  const options = {key: 'public:all', ready: true, initialCursor: 0, isCurrent: () => true,
    read, nextCursor: value => value.next, merge: (a, b) => ({...b, items: appendUnique(a.items, b.items, item => item.id)}), ...extras};
  store.reset(options); return {store, options};
}

test('discovery batch is 30 and preload target is the 25th card', () => {
  assert.equal(DISCOVERY_BATCH_SIZE, 30); assert.equal(DISCOVERY_PREFETCH_REMAINING, 5);
  assert.equal(DISCOVERY_BATCH_SIZE - DISCOVERY_PREFETCH_REMAINING, 25);
});
test('ordered pages append 30, 30, final short page; end issues no more read', async () => {
  const calls = [];
  const {store} = start(async offset => {calls.push(offset); return page(offset, offset < 60, offset === 60 ? 7 : 30);});
  await tick(); assert.equal(store.getSnapshot().page.items.length, 30);
  await store.loadMore(); await store.loadMore(); await store.loadMore();
  assert.deepEqual(calls, [0, 30, 60]); assert.equal(store.getSnapshot().page.items.length, 67);
  assert.equal(store.getSnapshot().page.items.at(-1).id, '67'); store.retire();
});
test('overlapping pages append each ID once and retain existing order', async () => {
  const {store} = start(async offset => offset ? {...page(29, false), next: null} : page(0));
  await tick(); await store.loadMore();
  const ids = store.getSnapshot().page.items.map(item => item.id);
  assert.equal(ids.length, 59); assert.equal(new Set(ids).size, 59);
  assert.deepEqual(ids.slice(27, 33), ['28', '29', '30', '31', '32', '33']); store.retire();
});
test('duplicate observer/manual events share one in-flight append request', async () => {
  const pending = deferred(), calls = [];
  const {store} = start(offset => {calls.push(offset); return offset ? pending.promise : Promise.resolve(page(0));});
  await tick(); const first = store.loadMore(); store.loadMore(); store.retry();
  assert.deepEqual(calls, [0, 30]); assert.equal(store.getSnapshot().loadingMore, true);
  assert.equal(store.getSnapshot().page.items.length, 30);
  pending.resolve(page(30)); await first;
  assert.equal(store.getSnapshot().page.items.length, 60); store.retire();
});
test('append failure keeps 30 visible rows; explicit retry reads only the failed cursor', async () => {
  const calls = []; let fail = true;
  const {store} = start(async offset => {calls.push(offset); if (offset && fail) {fail = false; throw Error('synthetic');} return page(offset);});
  await tick(); await store.loadMore();
  assert.equal(store.getSnapshot().error, true); assert.equal(store.getSnapshot().page.items.length, 30);
  await store.retry(); assert.deepEqual(calls, [0, 30, 30]);
  assert.equal(store.getSnapshot().page.items.length, 60); assert.equal(store.getSnapshot().error, false); store.retire();
});
test('first-page error has an explicit first-page retry', async () => {
  let calls = 0;
  const {store} = start(async () => {if (++calls === 1) throw Error('synthetic'); return page(0, false);});
  await tick(); assert.equal(store.getSnapshot().page, null); assert.equal(store.getSnapshot().error, true);
  await store.retry(); assert.equal(calls, 2); assert.equal(store.getSnapshot().page.items.length, 30); store.retire();
});
test('filter/identity reset aborts old request and ignores its deliberately late result', async () => {
  const pending = deferred(), signals = [];
  const {store, options} = start((offset, signal) => {signals.push(signal); return pending.promise;});
  store.reset({...options, key: 'other-identity:new-query', read: async () => page(500, false)});
  assert.equal(signals[0].aborted, true); assert.equal(store.getSnapshot().page, null);
  await tick(); pending.resolve(page(0)); await tick();
  assert.equal(store.getSnapshot().key, 'other-identity:new-query'); assert.equal(store.getSnapshot().page.items[0].id, '501');
  store.retire();
});
test('changing audience during append hides old rows immediately and retires a late error', async () => {
  const pending = deferred(); let allowed = true;
  const {store, options} = start(offset => offset ? pending.promise : Promise.resolve(page(0)), {isCurrent: () => allowed});
  await tick(); store.loadMore(); allowed = false;
  store.reset({...options, key: 'signed-out', ready: false});
  assert.equal(store.getSnapshot().page, null); assert.equal(store.getSnapshot().loading, false);
  pending.reject(Error('old transport')); await tick();
  assert.equal(store.getSnapshot().error, false); store.retire();
});
test('unmount aborts transport and makes late completion inert', async () => {
  const pending = deferred(); let signal;
  const {store} = start((_, value) => {signal = value; return pending.promise;});
  let notifications = 0; const off = store.subscribe(() => notifications++);
  store.retire(); pending.resolve(page(0)); await tick();
  assert.equal(signal.aborted, true); assert.equal(notifications, 0); off();
});
test('debounce resets issue only the latest filter read', async () => {
  const calls = [];
  const {store, options} = start(async () => {calls.push('old'); return page(0);}, {debounceMs: 20});
  store.reset({...options, key: 'new', read: async () => {calls.push('new'); return page(0);}});
  await new Promise(resolve => setTimeout(resolve, 35)); assert.deepEqual(calls, ['new']); store.retire();
});
test('a non-advancing next cursor becomes a recoverable error without appending', async () => {
  const {store} = start(async offset => offset ? {...page(offset), next: offset} : page(0));
  await tick(); await store.loadMore(); assert.equal(store.getSnapshot().error, true);
  assert.equal(store.getSnapshot().page.items.length, 30); assert.equal(store.getSnapshot().page.next, 30); store.retire();
});
test('timeout releases a hung request for explicit retry and aborts its transport', async () => {
  const load = loader({[`${shared}discoveryConstants.ts`]: {DISCOVERY_READ_TIMEOUT_MS: 15}});
  const store = load(`${shared}scrollPages.ts`).createScrollPages(); let signal, calls = 0;
  store.reset({key: 'timeout', ready: true, initialCursor: 0, isCurrent: () => true,
    read: (_, value) => {signal = value; return ++calls === 1 ? new Promise(() => {}) : Promise.resolve(page(0, false));},
    nextCursor: value => value.next, merge: (_, value) => value});
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.equal(store.getSnapshot().error, true); assert.equal(store.getSnapshot().loading, false); assert.equal(signal.aborted, true);
  await store.retry(); assert.equal(calls, 2); assert.equal(store.getSnapshot().page.items.length, 30); store.retire();
});
