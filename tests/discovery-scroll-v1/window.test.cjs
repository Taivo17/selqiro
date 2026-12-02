'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {loader} = require('../helpers/jobs-public-loader.cjs');
const base = 'src/features/public-listing-search/model/';
const input = {query: 'Audi', category: '', subcategory: '', detailCategory: '', condition: '', location: 'Paide', offset: 0};
function setup(saved) {
  const calls = [];
  const load = loader({[base + 'searchReturnWindow.ts']: {readSearchReturnWindow: () => saved},
    'src/entities/listing/api/searchPublicListings.ts': {searchPublicListings: async (value, signal) => {
      calls.push({input: value, signal});
      return {offset: value.offset, totalCount: '900', hasMore: true, nextOffset: value.offset + 30,
        items: Array.from({length: 30}, (_, i) => ({id: String(value.offset + i + 1), contentType: 'listing'}))};
    }}});
  return {calls, read: load(base + 'readPublicListingWindow.ts').readPublicListingWindow};
}
test('new listing search reads only its requested bounded page', async () => {
  const {calls, read} = setup(null), signal = new AbortController().signal;
  const result = await read(input, signal); assert.equal(result.items.length, 30);
  assert.deepEqual(calls.map(call => call.input.offset), [0]); assert.equal(calls[0].input.query, 'Audi');
  assert.equal(calls[0].input.location, 'Paide'); assert.equal(calls[0].signal, signal);
});
test('listing Back restores two visited batches and maps each card to its own page', async () => {
  const {calls, read} = setup({firstOffset: 0, loadedOffset: 30, targetOffset: 30});
  const result = await read(input, new AbortController().signal);
  assert.deepEqual(calls.map(call => call.input.offset), [0, 30]); assert.equal(result.items.length, 60);
  assert.equal(result.origins['listing:35'], 30); assert.equal(result.origins['listing:5'], 0); assert.equal(result.nextOffset, 60);
});
test('deep Back resumes around the clicked card with at most eight requests', async () => {
  const {calls, read} = setup({firstOffset: 0, loadedOffset: 870, targetOffset: 300});
  const result = await read(input, new AbortController().signal);
  assert.equal(calls.length, 8); assert.equal(calls[0].input.offset, 300);
  assert.equal(calls.at(-1).input.offset, 510); assert.equal(result.firstOffset, 300); assert.equal(result.items[0].id, '301');
});
test('saved URL offset remains the initial boundary when revisiting a shallow window', async () => {
  const {calls, read} = setup({firstOffset: 90, loadedOffset: 150, targetOffset: 120});
  const result = await read({...input, offset: 90}, new AbortController().signal);
  assert.deepEqual(calls.map(call => call.input.offset), [90, 120, 150]); assert.equal(result.firstOffset, 90);
});
test('aborted Back restoration issues no subsequent page read', async () => {
  const abort = new AbortController(), {calls, read} = setup({firstOffset: 0, loadedOffset: 60, targetOffset: 30});
  abort.abort(); await assert.rejects(read(input, abort.signal), /cancelled/); assert.equal(calls.length, 1);
});
