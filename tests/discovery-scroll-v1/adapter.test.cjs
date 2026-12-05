'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {loader} = require('../helpers/jobs-public-loader.cjs');
const services = require('../account-service-read-v1/fixtures.cjs');
function transport(reply) {
  const calls = [];
  const load = loader({'src/shared/config/v2Integration.ts': {v2IntegrationEnabled: () => true},
    'src/shared/supabase/browserClient.ts': {supabaseBrowserClient: {rpc(name, args) {
      return {abortSignal: async signal => {calls.push({name, args, signal}); return {data: reply(name, args), error: null};}};
    }}}});
  return {calls, load};
}
const listing = index => ({content_type: 'listing', content_id: String(index + 1), offer_type: null, terms: null, title: 'Car ' + index,
  description_preview: 'Description', price: {version: 1, kind: 'fixed', amount: '100', currency: 'EUR', legacy_text: null, legacy_amount: null},
  category: 'vehicles', subcategory: 'cars', detail_category: 'passenger_cars', condition: 'used', country: 'Eesti', city: 'Paide',
  image_url: null, seller_name: 'Seller', seller_slug: 'seller', seller_avatar_url: null, seller_type: 'private', created_at: '2026-11-23T08:00:00Z'});
test('current hosted marketplace sends 30-result pages and identical server filters at offset 0 and 30', async () => {
  const {calls, load} = transport((_, args) => ({schema_version: 2, content_scope: 'marketplace', sort: 'newest',
    items: Array.from({length: 30}, (_, index) => listing(args.p_result_offset + index)), total_count: '90',
    result_limit: args.p_result_limit, result_offset: args.p_result_offset, has_more: true, next_offset: args.p_result_offset + args.p_result_limit,
    window_limit_reached: false}));
  const api = load('src/entities/listing/api/searchPublicListings.ts'), signal = new AbortController().signal;
  const input = {query: ' Audi ', category: 'vehicles', subcategory: 'cars', detailCategory: 'passenger_cars', condition: 'used', location: ' Paide ', transactionKind: '', offset: 0};
  const first = await api.searchPublicListings(input, signal), next = await api.searchPublicListings({...input, offset: first.nextOffset}, signal);
  assert.equal(first.items.length, 30); assert.equal(next.items[0].id, '31'); assert.equal(next.nextOffset, 60);
  assert.deepEqual(calls.map(call => ({...call.args, p_result_offset: 0})), Array.from({length: 2}, () => ({p_search_query: 'Audi',
    p_category: 'vehicles', p_subcategory: 'cars', p_detail_category: 'passenger_cars', p_condition: 'used', p_location_query: 'Paide', p_result_limit: 30, p_result_offset: 0, p_identity_id: null, p_transaction_kind: null})));
  assert.deepEqual(calls.map(call => call.name), ['search_public_marketplace_v2', 'search_public_marketplace_v2']);
});
test('service discovery default is 30 and preserves server category/location filters for each page', async () => {
  const {calls, load} = transport((_, args) => services.searchPage(Array.from({length: 30}, (_, index) => services.uniqueService(args.p_result_offset + index)),
    {offset: args.p_result_offset, limit: args.p_result_limit, total: 90}));
  const {searchPublicServices} = load('src/entities/service/api/getPublicService.ts'), signal = new AbortController().signal;
  const input = {query: ' repair ', category: 'vehicle_machinery', subcategory: null, country: 'Estonia', city: ' Paide '};
  const first = await searchPublicServices(input, 0, signal), next = await searchPublicServices(input, first.nextOffset, signal);
  assert.equal(first.items.length, 30); assert.equal(next.offset, 30); assert.equal(next.nextOffset, 60);
  assert.deepEqual(calls.map(call => call.args.p_result_limit), [30, 30]);
  assert.deepEqual(calls.map(call => call.args.p_result_offset), [0, 30]);
  assert.ok(calls.every(call => call.args.p_query === 'repair' && call.args.p_city === 'Paide' && call.args.p_country === 'Estonia'
    && call.args.p_category === 'vehicle_machinery' && call.name === 'search_public_services_v1'));
});
test('job discovery supports explicit 30 with the existing ordered cursor and search-purpose filters', async () => {
  const {calls, load} = transport((_, args) => ({schema_version: 1, items: [], result_limit: args.p_result_limit,
    has_more: false, next_cursor: null, read_at: '2026-12-01T10:00:00Z'}));
  const {searchPublicJobs} = load('src/entities/job/api/jobClient.ts'), {EMPTY_JOB_SEARCH} = load('src/entities/job/model/types.ts');
  const cursor = {published_at: '2026-11-23T08:00:00Z', id: '55555555-5555-4555-8555-555555555555'};
  await searchPublicJobs({...EMPTY_JOB_SEARCH, query: ' Snow ', city: 'Paide', employmentType: 'task'}, cursor, new AbortController().signal, 30);
  assert.equal(calls.length, 1); assert.equal(calls[0].name, 'search_public_jobs_v1'); assert.equal(calls[0].args.p_result_limit, 30);
  assert.equal(calls[0].args.p_employment_type, 'task'); assert.equal(calls[0].args.p_city, 'Paide'); assert.deepEqual(calls[0].args.p_cursor, cursor);
});
