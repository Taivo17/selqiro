'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {loader, deferred, language} = require('../helpers/jobs-public-loader.cjs');
const {clientHookHarness} = require('../publication-followup-v1/client-hook-harness.cjs');
const {React, renderToStaticMarkup} = require('../publication-followup-v1/client-render-runtime.cjs');
const load = loader();
const {AnnouncementListDeletion} = load('src/features/profile-announcements/model/announcementListDeletion.ts');
const {AnnouncementOwnerLease} = load('src/features/profile-announcements/model/ownerLease.ts');
const {AnnouncementError} = load('src/entities/profile-announcement/model/protocol.ts');
const U = '11111111-1111-4111-8111-111111111111', I = '22222222-2222-4222-8222-222222222222';
const OTHER = '99999999-9999-4999-8999-999999999999', P = '33333333-3333-4333-8333-333333333333';
const R = '44444444-4444-4444-8444-444444444444', N = '55555555-5555-4555-8555-555555555555';
const stamp = '2026-12-13T10:00:00Z';
const post = (extra = {}) => ({id: P, userId: U, identityId: I, revision: R, text: 'Minu teade', state: 'published',
  firstPublishedAt: stamp, updatedAt: stamp, photos: [{id: N, width: 120, height: 90}], ...extra});
const applied = (attempt, extra = {}) => ({userId: U, identityId: I, outcome: 'applied',
  post: post({state: attempt.state, text: attempt.text, revision: attempt.nextRevision, photos: [], ...extra})});

function deletionFixture(options = {}) {
  const lease = new AnnouncementOwnerLease(), calls = [];
  let abort = new AbortController(), refreshes = 0;
  let actor = {expectedUserId: U, expectedIdentityId: I, accessToken: 'captured.token', generation: 1, signal: abort.signal};
  const owner = lease.bind(actor);
  let saved = post();
  const session = new AnnouncementListDeletion({getActor: lease.getActor, current: () => lease.current(owner), newId: () => N,
    refresh: () => {refreshes += 1;}, client: {
      async save(who, attempt) {calls.push({kind: 'save', who, attempt});
        if (options.save) return options.save(who, attempt);
        const result = applied(attempt); saved = result.post; return result;
      },
      async read(who, id) {calls.push({kind: 'read', who, id}); return options.read ? options.read(who, id) : {userId: U, identityId: I, post: saved};},
    }});
  return {session, calls, lease, owner, get refreshes() {return refreshes;}, setSaved(value) {saved = value;},
    suspend() {abort.abort(); lease.suspend();},
    resume() {abort = new AbortController(); actor = {...actor, accessToken: 'new.token', generation: actor.generation + 1, signal: abort.signal}; lease.bind(actor);},
    revoke() {abort.abort(); lease.revoke();}};
}

test('announcement row deletion needs a confirmation and captures revision, text and profile without separate photo deletes', async () => {
  const f = deletionFixture(), row = post();
  await f.session.confirm(); assert.equal(f.calls.length, 0);
  f.session.request(row); assert.equal(f.session.getSnapshot().phase, 'confirming');
  row.text = 'Changed locally'; row.revision = OTHER; row.photos.length = 0;
  assert.equal(f.calls.length, 0); await f.session.confirm();
  assert.deepEqual(f.calls.map(x => x.kind), ['save']);
  assert.deepEqual(f.calls[0].attempt, {announcementId: P, expectedRevision: R, nextRevision: N, text: 'Minu teade', state: 'removed', assetIds: []});
  assert.equal(f.calls[0].who.expectedIdentityId, I);
  assert.equal(f.session.getSnapshot().message, 'removedSaved'); assert.equal(f.session.getSnapshot().visible, false);
  assert.equal(f.refreshes, 1);
});

test('cancelled, foreign-owner, removed and revoked confirmations cannot delete', async () => {
  const f = deletionFixture();
  f.session.request(post({identityId: OTHER})); await f.session.confirm();
  f.session.request(post({state: 'removed'})); await f.session.confirm();
  f.session.request(post()); f.session.close(); await f.session.confirm();
  f.session.request(post()); f.revoke(); await f.session.confirm();
  assert.equal(f.calls.length, 0);
});

test('rapid double confirm performs one write and late results after a profile switch never refresh the new profile', async () => {
  const wait = deferred(), f = deletionFixture({save: () => wait.promise});
  f.session.request(post()); const saving = f.session.confirm(); await f.session.confirm();
  f.session.close(); assert.equal(f.session.getSnapshot().visible, true);
  assert.equal(f.calls.length, 1); f.revoke();
  wait.resolve(applied(f.calls[0].attempt)); await saving;
  assert.equal(f.refreshes, 0); assert.notEqual(f.session.getSnapshot().message, 'removedSaved');
});

test('unknown deletion stays locked when the dialog closes and read-only recovery confirms the exact receipt', async () => {
  const f = deletionFixture({save: async () => {throw new AnnouncementError('outcome_unknown');}});
  f.session.request(post()); await f.session.confirm();
  assert.equal(f.session.getSnapshot().phase, 'uncertain'); f.session.close();
  assert.equal(f.session.getSnapshot().visible, false);
  f.session.request(post({id: OTHER})); await f.session.confirm();
  assert.equal(f.calls.length, 1); assert.equal(f.session.getSnapshot().target.id, P);
  f.setSaved(applied(f.calls[0].attempt).post); await f.session.check();
  assert.deepEqual(f.calls.map(x => x.kind), ['save', 'read']);
  assert.equal(f.session.getSnapshot().phase, 'idle'); assert.equal(f.session.getSnapshot().message, 'removedSaved');
  assert.equal(f.refreshes, 1);
});

test('same-profile token refresh can reconcile a deletion, but never repeats its write automatically', async () => {
  const wait = deferred(), f = deletionFixture({save: () => wait.promise});
  f.session.request(post()); const saving = f.session.confirm(); f.suspend(); f.resume();
  f.setSaved(applied(f.calls[0].attempt).post); wait.resolve(applied(f.calls[0].attempt)); await saving;
  assert.equal(f.session.getSnapshot().phase, 'uncertain'); assert.equal(f.calls.length, 1);
  await f.session.confirm(); await f.session.check();
  assert.deepEqual(f.calls.map(x => x.kind), ['save', 'read']);
  assert.equal(f.calls[1].who.accessToken, 'new.token'); assert.equal(f.session.getSnapshot().message, 'removedSaved');
});

test('a revision conflict requires closing and reviewing the new row before another deletion confirmation', async () => {
  const f = deletionFixture({save: async () => ({...applied({state: 'published', text: 'Changed elsewhere', nextRevision: OTHER}), outcome: 'conflict'})});
  f.session.request(post()); await f.session.confirm(); await f.session.confirm();
  assert.equal(f.calls.length, 1); assert.equal(f.session.getSnapshot().phase, 'conflict');
  f.session.close(); f.session.request(post({text: 'Changed elsewhere', revision: OTHER}));
  assert.equal(f.session.getSnapshot().target.revision, OTHER);
  assert.equal(f.session.getSnapshot().phase, 'confirming');
});

test('a stale or failed read does not claim deletion or repeat the pending mutation', async () => {
  let reads = 0;
  const f = deletionFixture({save: async () => {throw new AnnouncementError('outcome_unknown');},
    read: async () => {if (++reads === 1) throw new Error('offline'); return {userId: U, identityId: I, post: post()};}});
  f.session.request(post()); await f.session.confirm(); await f.session.check();
  assert.equal(f.session.getSnapshot().phase, 'uncertain'); assert.equal(f.refreshes, 0);
  await f.session.check(); await f.session.confirm();
  assert.equal(f.session.getSnapshot().phase, 'conflict'); assert.equal(f.session.getSnapshot().visible, true);
  assert.notEqual(f.session.getSnapshot().message, 'removedSaved');
  assert.deepEqual(f.calls.map(x => x.kind), ['save', 'read', 'read']);
});

async function listFixture(work, options = {}) {
  let identity = I;
  const callbacks = new Set(), calls = [];
  const browser = {auth: {
    getSession: async () => ({data: {session: {user: {id: U}, access_token: 'captured.test.token'}}, error: null}),
    getUser: async () => ({data: {user: {id: U}}, error: null}),
    onAuthStateChange(fn) {callbacks.add(fn); return {data: {subscription: {unsubscribe() {callbacks.delete(fn);}}}};},
  }, from() {return {select() {return {eq() {return {maybeSingle: async () => ({data: {active_identity_id: identity}, error: null})};}};}};}};
  const first = Array.from({length: 10}, (_, n) => post({id: String(n + 10).padStart(8, '0') + '-3333-4333-8333-333333333333', text: 'Teade ' + (n + 1)}));
  const second = [post({id: OTHER, text: 'Teade 11'})], cursor = {at: stamp, id: first[9].id};
  const client = {
    async list(actor, after) {calls.push({kind: 'list', actor, cursor: after});
      if (options.list) return options.list(actor, after, {first, second, cursor});
      return {userId: U, identityId: actor.expectedIdentityId, items: (after ? second : first).map(item => ({...item, identityId: actor.expectedIdentityId})), nextCursor: after ? null : cursor};
    },
    async save(actor, attempt) {calls.push({kind: 'save', actor, attempt}); return applied(attempt);},
    async read() {throw new Error('unexpected_read');},
  };
  const h = clientHookHarness({'src/shared/supabase/browserClient.ts': {supabaseBrowserClient: browser},
    'src/features/profile-announcements/api/announcementClient.ts': {announcementClient: client}});
  const {useMyAreaAnnouncements} = h.load('src/features/profile-announcements/model/useMyAreaAnnouncements.ts');
  try {h.mount(useMyAreaAnnouncements); await h.flush(); await work({h, calls, first, second, cursor,
    switchProfile(value) {h.event('selqiro:active-identity-changing'); identity = value; h.event('selqiro:active-identity-changed');}});
  } finally {h.close(); assert.equal(callbacks.size, 0);}
}

test('announcement preview shows five, expands the current bounded page, preserves cursor pages and collapses back to page one', async () => {
  await listFixture(async f => {
    assert.equal(f.h.current.items.length, 5); assert.equal(f.h.current.expanded, false);
    assert.equal(f.h.current.canExpand, true); assert.equal(f.h.current.showPagination, false);
    f.h.current.toggleExpanded(); await f.h.flush();
    assert.equal(f.h.current.items.length, 10); assert.equal(f.h.current.showPagination, true);
    assert.equal(f.calls.filter(x => x.kind === 'list').length, 1, 'opening preview does not refetch the already loaded page');
    f.h.current.next(); await f.h.flush();
    assert.equal(f.h.current.items[0].text, 'Teade 11'); assert.equal(f.h.current.canPrevious, true);
    assert.deepEqual(f.calls.at(-1).cursor, f.cursor);
    f.h.current.toggleExpanded(); await f.h.flush();
    assert.equal(f.h.current.items.length, 5); assert.equal(f.h.current.items[0].text, 'Teade 1');
    assert.equal(f.h.current.canPrevious, false); assert.equal(f.h.current.showPagination, false);
    assert.equal(f.calls.at(-1).cursor, null);
  });
});

test('profile switching collapses the announcement preview and removes old confirmations before the next owner can write', async () => {
  await listFixture(async f => {
    f.h.current.toggleExpanded(); await f.h.flush(); f.h.current.requestDelete(f.h.current.items[0]); await f.h.flush();
    const staleConfirm = f.h.current.confirmDelete;
    assert.equal(f.h.current.removal.visible, true);
    f.switchProfile(OTHER); await f.h.flush(); staleConfirm(); await f.h.flush();
    assert.equal(f.h.current.expanded, false); assert.equal(f.h.current.items.length, 5);
    assert.equal(f.h.current.items[0].identityId, OTHER); assert.equal(f.h.current.removal.visible, false);
    assert.equal(f.calls.filter(x => x.kind === 'save').length, 0);
    f.switchProfile(I); await f.h.flush(); assert.equal(f.h.current.expanded, false);
  });
});

test('a late old-profile announcement page is discarded and cannot leak its items into the current profile', async () => {
  const old = deferred();
  await listFixture(async f => {
    assert.equal(f.h.current.loading, true); f.switchProfile(OTHER); await f.h.flush();
    assert.equal(f.h.current.items[0].identityId, OTHER);
    old.resolve({userId: U, identityId: I, items: [post({text: 'Old profile secret'})], nextCursor: null});
    await f.h.flush(); assert.equal(f.h.current.items[0].identityId, OTHER);
    assert.ok(f.h.current.items.every(item => item.text !== 'Old profile secret'));
  }, {list: async (actor, _cursor, pages) => actor.expectedIdentityId === I ? old.promise
    : {userId: U, identityId: OTHER, items: pages.first.map(item => ({...item, identityId: OTHER})), nextCursor: null}});
});

test('shared profile preview masks expansion on the render boundary and does not reopen it when returning to the earlier scope', async () => {
  const h = clientHookHarness(), {useScopedListPreview} = h.load('src/features/my-area-management/model/useScopedListPreview.ts');
  let scope = 'profile-a:1';
  try {
    h.mount(() => useScopedListPreview(scope)); h.current.expand(); await h.flush(); assert.equal(h.current.expanded, true);
    scope = 'profile-b:1'; const changed = h.renderWithoutEffects(() => useScopedListPreview(scope));
    assert.equal(changed.expanded, false); await h.flush();
    scope = 'profile-a:1'; assert.equal(h.renderWithoutEffects(() => useScopedListPreview(scope)).expanded, false);
    await h.flush(); assert.equal(h.current.limit, 5);
  } finally {h.close();}
});

test('shared delete confirmation escapes titles, labels its native dialog and keeps uncertain confirmation disabled in both languages', () => {
  for (const locale of ['et', 'en']) {
    const Dialog = loader({'src/shared/i18n/V2LanguageProvider.tsx': language(locale)})
      ('src/features/my-area-management/components/OwnerDeleteConfirmation.tsx').default;
    const html = renderToStaticMarkup(React.createElement(Dialog, {title: '<b>Personal content</b>', busy: false,
      onCancel() {}, onConfirm() {}, confirmDisabled: true, problem: 'Needs a read', onCheckOutcome() {}}));
    assert.match(html, /<dialog[^>]+aria-labelledby=/); assert.match(html, /aria-describedby=/);
    assert.match(html, /&lt;b&gt;Personal content&lt;\/b&gt;/); assert.doesNotMatch(html, /<b>Personal content/);
    assert.match(html, /min-h-11/); assert.match(html, locale === 'et' ? /Kontrolli tulemust/ : /Check result/);
    assert.match(html, /disabled=""[^>]*>[^<]*(?:Kustuta|Delete)/);
  }
});
