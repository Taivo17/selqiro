'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {loader, config, jsonResponse} = require('../helpers/jobs-public-loader.cjs');
const load = loader();
const {createAnnouncementClient} = load('src/features/profile-announcements/api/announcementClient.ts');
const {nextAnnouncementCursors} = load('src/features/profile-announcements/model/pagination.ts');
const U = '11111111-1111-4111-8111-111111111111', I = '22222222-2222-4222-8222-222222222222';
const P = '33333333-3333-4333-8333-333333333333', R = '44444444-4444-4444-8444-444444444444';
const stamp = '2026-12-12T10:00:00Z';
const actor = () => ({expectedUserId: U, expectedIdentityId: I, accessToken: 'captured.synthetic.token', generation: 1, signal: new AbortController().signal});
const post = extra => ({id: P, identityId: I, userId: U, revision: R, text: 'Teade', state: 'draft', firstPublishedAt: null, updatedAt: stamp, photos: [], ...extra});
const attempt = {announcementId: P, expectedRevision: null, nextRevision: R, text: 'Teade', state: 'draft', assetIds: []};

test('owner requests carry the captured bearer and bind returned data to the exact active profile', async () => {
  const calls = [], who = actor();
  const client = createAnnouncementClient({fetcher: async (url, init) => {calls.push({url, init});return jsonResponse({userId: U, identityId: I, post: post()});}});
  const result = await client.read(who, P);
  assert.equal(result.post.id, P);assert.equal(calls.length, 1);
  assert.equal(calls[0].url, '/api/v2/announcements/owner-read');
  assert.equal(new Headers(calls[0].init.headers).get('authorization'), 'Bearer captured.synthetic.token');
  assert.deepEqual(JSON.parse(calls[0].init.body), {expectedUserId: U, expectedIdentityId: I, announcementId: P});
  assert.equal(calls[0].init.credentials, 'omit');assert.equal(calls[0].init.redirect, 'error');
  const wrong = createAnnouncementClient({fetcher: async () => jsonResponse({userId: U, identityId: I, post: post({identityId: P})})});
  await assert.rejects(wrong.read(who, P), error => error.code === 'response');
});

test('an uncertain save or malformed receipt is never automatically retried', async () => {
  for (const response of [() => {throw new Error('network');}, () => jsonResponse({outcome: 'applied', post: post()})]) {
    let calls = 0;const client = createAnnouncementClient({fetcher: async () => {calls++;return response();}});
    await assert.rejects(client.save(actor(), attempt), error => error.code === 'outcome_unknown');assert.equal(calls, 1);
  }
});

test('safe error codes are allowed but remote text is never surfaced', async () => {
  const client = createAnnouncementClient({fetcher: async () => jsonResponse({error: 'image_rejected', detail: 'private remote data'}, 422)});
  await assert.rejects(client.save(actor(), attempt), error => error.code === 'image_rejected' && error.message === 'image_rejected');
});

test('public 10-item multilingual page fits the scoped 128 KiB budget and has no owner fields', async () => {
  const items = Array.from({length: 10}, (_, index) => ({id: String(index + 10).padStart(8, '0') + '-3333-4333-8333-333333333333', identityId: I,
    text: '猫'.repeat(2000), firstPublishedAt: stamp, updatedAt: stamp,
    photos: Array.from({length: 10}, (_, photo) => ({id: String(index * 10 + photo + 10).padStart(8, '0') + '-4444-4444-8444-444444444444', width: 2048, height: 1536}))}));
  const payload = {items, nextCursor: null};assert.ok(Buffer.byteLength(JSON.stringify(payload)) > 65536);
  const calls = [], client = createAnnouncementClient({...config, fetcher: async (url, init) => {calls.push({url, init});return jsonResponse(payload);}});
  const page = await client.publicPage(I, null, 10, 'viewer.test.token', new AbortController().signal);
  assert.equal(page.items.length, 10);assert.ok(!('userId' in page.items[0]));
  assert.deepEqual(JSON.parse(calls[0].init.body), {p_identity_id: I, p_cursor: null, p_limit: 10});
  await assert.rejects(client.publicPage(I, null, 3, null, new AbortController().signal), error => error.code === 'response');
});

test('cursor changes replace pages, permit back-navigation branches and reject loops', () => {
  const a = {at: stamp, id: P}, b = {at: '2026-12-11T09:00:00Z', id: R};
  assert.deepEqual(nextAnnouncementCursors([null], 0, a), [null, a]);
  assert.deepEqual(nextAnnouncementCursors([null, a], 1, b), [null, a, b]);
  assert.deepEqual(nextAnnouncementCursors([null, a, b], 0, b), [null, b]);
  assert.equal(nextAnnouncementCursors([null, a], 1, a), null);
  assert.equal(nextAnnouncementCursors([null], 0, null), null);
});

test('owner photo bytes use an authenticated bounded request and are not given a public URL', async () => {
  let call;const client = createAnnouncementClient({fetcher: async (url, init) => {call = {url, init};return new Response(new Uint8Array([1, 2, 3]), {headers: {'content-type': 'image/webp', 'content-length': '3'}});}});
  const blob = await client.ownerPhoto(actor(), P, R);
  assert.equal(blob.type, 'image/webp');assert.equal(blob.size, 3);assert.equal(call.url, '/api/v2/announcements/owner-photo');
  assert.equal(new Headers(call.init.headers).get('authorization'), 'Bearer captured.synthetic.token');
});
