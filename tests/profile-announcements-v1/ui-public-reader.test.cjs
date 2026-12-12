'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {clientHookHarness} = require('../publication-followup-v1/client-hook-harness.cjs');
const {deferred} = require('../helpers/jobs-public-loader.cjs');
const I = '22222222-2222-4222-8222-222222222222', OTHER = '33333333-3333-4333-8333-333333333333';
const A = '44444444-4444-4444-8444-444444444444', B = '55555555-5555-4555-8555-555555555555';
const cursor = {at: '2026-12-12T10:00:00Z', id: A};
const page = (id, nextCursor = null) => ({items: [{id}], nextCursor});

function fixture() {
  let audienceKey = 'viewer:0', reply = async (_identity, after) => after ? page(B) : page(A, cursor);
  const calls = [];
  const audience = () => ({key: audienceKey, ready: true, error: false, actor: null, isCurrent: () => true, refresh() {}});
  // Keep the account observer's isCurrent function referentially stable.
  const isCurrent = () => true;
  const h = clientHookHarness({
    'src/shared/provider-controls/useViewerReadScope.ts': {useViewerReadScope: scope => {assert.equal(scope, 'visibility');return {...audience(), isCurrent};}},
    'src/features/profile-announcements/api/announcementClient.ts': {announcementClient: {async publicPage(identity, after, limit, token, signal) {
      calls.push({identity, after, limit, token, signal});return reply(identity, after, limit);
    }}},
  });
  const {usePublicAnnouncements} = h.load('src/features/profile-announcements/model/usePublicAnnouncements.ts');
  return {h, calls, mount: expanded => h.mount(() => usePublicAnnouncements(I, expanded)),
    beforeEffects: identity => h.renderWithoutEffects(() => usePublicAnnouncements(identity, true)),
    visibility() {audienceKey = 'viewer:1';}, setReply(value) {reply = value;}};
}

test('expanded reader replaces bounded 10-item pages and uses the returned cursor exactly', async () => {
  const f = fixture();
  try {
    f.mount(true);await f.h.flush();assert.deepEqual(f.h.current.page.items.map(item => item.id), [A]);
    f.h.current.next();await f.h.flush();assert.deepEqual(f.h.current.page.items.map(item => item.id), [B]);
    assert.equal(f.h.current.index, 1);assert.deepEqual(f.calls[1].after, cursor);
    assert.ok(f.calls.every(call => call.limit === 10));
    f.h.current.previous();await f.h.flush();assert.equal(f.h.current.index, 0);assert.deepEqual(f.calls.at(-1).after, null);
  } finally {f.h.close();}
});

test('preview reader requests only three items and a new target render cannot expose the previous profile page', async () => {
  const f = fixture();
  try {
    f.mount(false);await f.h.flush();assert.equal(f.calls[0].limit, 3);
    const changed = f.beforeEffects(OTHER);assert.equal(changed.page, null);assert.equal(changed.loading, true);assert.equal(changed.index, 0);
  } finally {f.h.close();}
});

test('visibility invalidation retires an in-flight public response and resets its page cursor', async () => {
  const f = fixture(), late = deferred();
  try {
    f.mount(true);await f.h.flush();f.setReply(() => late.promise);f.h.current.next();await f.h.flush();
    const old = f.calls.at(-1);f.visibility();f.setReply(async () => page(B));f.h.current.retry();await f.h.flush();
    assert.equal(old.signal.aborted, true);assert.equal(f.h.current.index, 0);assert.equal(f.calls.at(-1).after, null);
    late.resolve(page(A));await f.h.flush();assert.deepEqual(f.h.current.page.items.map(item => item.id), [B]);
  } finally {f.h.close();}
});
