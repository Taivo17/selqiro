'use strict';
// Actual hooks with deterministic render/effect scheduling and controlled Auth,
// local preparation and HTTP replies. No production identity or message writes.
const test = require('node:test'), assert = require('node:assert/strict');
const {clientHookHarness} = require('./helpers/horse-publication-timing-hook-harness.cjs');
const {deferred, U, I, J, P} = require('./helpers/jobs-public-loader.cjs');
const tick = () => new Promise(setImmediate);
const actorPath = 'src/features/listing-conversation/model/useConversationActor.ts';
const photoPath = 'src/features/listing-conversation/model/useMessagePhoto.ts';
const token = 'synthetic.test.token', context = (identityId = I) => ({expectedUserId: U, expectedIdentityId: identityId,
  accessToken: token, generation: 1, signal: new AbortController().signal});
function install(t, name, value) {const prior = Object.getOwnPropertyDescriptor(globalThis, name);
  Object.defineProperty(globalThis, name, {configurable: true, writable: true, value});
  t.after(() => prior ? Object.defineProperty(globalThis, name, prior) : delete globalThis[name]);}
function actorFixture(t) {
  const f = {calls: [], identityId: I, session: null, user: null, profile: null, callback: null, unsubscribed: 0};
  const client = {auth: {
    async getSession() {f.calls.push('session'); return f.session ? await f.session() : {data: {session: {user: {id: U}, access_token: token}}, error: null};},
    async getUser() {f.calls.push('user'); return f.user ? await f.user() : {data: {user: {id: U}}, error: null};},
    onAuthStateChange(callback) {f.callback = callback; return {data: {subscription: {unsubscribe() {f.unsubscribed++;}}}};},
  }, from(name) {assert.equal(name, 'profiles'); return {select(columns) {assert.equal(columns, 'active_identity_id'); return {eq(key, uid) {
    assert.equal(key, 'id'); assert.equal(uid, U); return {async maybeSingle() {f.calls.push('profile');
      return f.profile ? await f.profile() : {data: {active_identity_id: f.identityId}, error: null};}};}};}};}};
  const h = clientHookHarness({'src/shared/supabase/browserClient.ts': {supabaseBrowserClient: client},
    'src/features/v2-shell/model/identityEvents.ts': {ACTIVE_IDENTITY_CHANGED_EVENT: 'changed', ACTIVE_IDENTITY_CHANGING_EVENT: 'changing',
      ACTIVE_IDENTITY_STORAGE_KEY: 'identity', retireIdentityChangeForAccount() {}, identityChangePending: () => false}});
  const {useConversationActor} = h.load(actorPath); f.h = h; f.mount = () => h.mount(() => useConversationActor());
  t.after(() => h.close()); return f;
}
for (const stage of ['session', 'user', 'profile']) test('stalled actor ' + stage + ' ends loading and a late response cannot authorize actions', async t => {
  t.mock.timers.enable({apis: ['setTimeout']}); const gate = deferred(), f = actorFixture(t);
  f[stage] = () => gate.promise; f.mount(); await f.h.flush();
  assert.equal(f.h.current.loading, true); const before = f.calls.slice();
  t.mock.timers.tick(20000); await f.h.flush();
  assert.equal(f.h.current.loading, false); assert.equal(f.h.current.actor, null); assert.equal(f.h.current.anonymous, false); assert.ok(f.h.current.error);
  const response = stage === 'session' ? {data: {session: {user: {id: U}, access_token: token}}, error: null}
    : stage === 'user' ? {data: {user: {id: U}}, error: null} : {data: {active_identity_id: I}, error: null};
  gate.resolve(response); await f.h.flush(); assert.equal(f.h.current.actor, null); assert.deepEqual(f.calls, before);
  f[stage] = null; f.h.current.refresh(); await f.h.flush();
  assert.equal(f.h.current.actor.expectedIdentityId, I); assert.equal(f.h.current.isCurrent(f.h.current.actor), true);
});
test('actor resolution has a single total budget across sequential auth and profile reads', async t => {
  t.mock.timers.enable({apis: ['setTimeout']}); const session = deferred(), user = deferred(), f = actorFixture(t);
  f.session = () => session.promise; f.user = () => user.promise; f.mount(); await f.h.flush();
  t.mock.timers.tick(15000); session.resolve({data: {session: {user: {id: U}, access_token: token}}, error: null}); await f.h.flush();
  assert.deepEqual(f.calls, ['session', 'user']); t.mock.timers.tick(5000); await f.h.flush();
  assert.equal(f.h.current.loading, false); assert.ok(f.h.current.error);
  user.resolve({data: {user: {id: U}}, error: null}); await f.h.flush(); assert.deepEqual(f.calls, ['session', 'user']);
});
test('new actor generation can resolve while a retired read hangs, and ignores its late identity', async t => {
  t.mock.timers.enable({apis: ['setTimeout']}); const old = deferred(), f = actorFixture(t);
  f.profile = () => old.promise; f.mount(); await f.h.flush();
  f.profile = null; f.identityId = J; f.h.event('changed'); await f.h.flush();
  const current = f.h.current.actor; assert.equal(current.expectedIdentityId, J);
  old.resolve({data: {active_identity_id: I}, error: null}); await f.h.flush();
  assert.equal(f.h.current.actor, current); assert.equal(f.h.current.isCurrent(current), true);
});
test('unmount aborts actor resolution and never continues from a late auth response', async t => {
  const old = deferred(), f = actorFixture(t); f.session = () => old.promise; f.mount(); await f.h.flush();
  f.h.close(); old.resolve({data: {session: {user: {id: U}, access_token: token}}, error: null}); await tick();
  assert.deepEqual(f.calls, ['session']); assert.equal(f.unsubscribed, 1);
});
function photoFixture(t, statuses) {
  let actor = context(), revalidations = 0, requests = [], serial = 0, next = 0;
  install(t, 'crypto', {randomUUID: () => `77777777-7777-4777-8777-${String(++serial).padStart(12, '0')}`});
  install(t, 'fetch', async (_url, init) => {const body = JSON.parse(init.body); requests.push(body); const status = statuses[next++] ?? 503;
    if (typeof status === 'function') return status(body, init);
    return Response.json({error: 'synthetic'}, {status});});
  const prepared = {imageBase64: 'YWJj', sourceSha256: 'a'.repeat(64), sourceBytes: 3, sourceMime: 'image/webp',
    preview: new Blob(['abc'], {type: 'image/webp'}), width: 40, height: 30};
  const h = clientHookHarness({'src/entities/conversation/model/messageImagePreparation.ts': {
    MessageImagePreparationError: class extends Error {}, prepareMessageImage: async () => prepared}});
  const {useMessagePhoto} = h.load(photoPath), isCurrent = value => value === actor && !value.signal.aborted;
  const render = () => useMessagePhoto('38', actor, isCurrent, false, () => {revalidations++;}, false);
  h.mount(render); t.after(() => h.close());
  return {h, requests, get revalidations() {return revalidations;}, select() {assert.equal(h.current.beginSelection(), true); h.current.choose({size: 3});},
    changeOwner() {actor = context(J); h.rerender(render);}};
}
for (const status of [400, 409]) test('first photo HTTP ' + status + ' leaves a removable draft and permits a fresh selection', async t => {
  const f = photoFixture(t, [status, status]); f.select(); await f.h.flush();
  assert.equal(f.h.current.photo.state, 'error'); assert.equal(f.h.current.locked, false); assert.equal(f.requests.length, 1);
  const firstKey = f.requests[0].requestKey;
  const {renderUiMessage} = f.h.load('lib/i18n/interfaceMessage.ts');
  assert.match(renderUiMessage('et', f.h.current.photo.error), /Eemalda see ja vali pilt uuesti/);
  f.h.current.remove(); await f.h.flush(); assert.equal(f.h.current.photo, null);
  f.select(); await f.h.flush(); assert.equal(f.requests.length, 2); assert.notEqual(f.requests[1].requestKey, firstKey);
});
test('unknown photo upload stays locked and explicit retry reuses exact key and bytes', async t => {
  const f = photoFixture(t, [503, 409]); f.select(); await f.h.flush();
  assert.equal(f.h.current.photo.state, 'uncertain'); assert.equal(f.h.current.locked, true);
  f.h.current.remove(); await f.h.flush(); assert.equal(f.h.current.photo.state, 'uncertain'); assert.equal(f.requests.length, 1);
  f.h.current.retry(); await f.h.flush(); assert.equal(f.requests.length, 2); assert.deepEqual(f.requests[1], f.requests[0]);
  assert.equal(f.h.current.photo.state, 'uncertain'); assert.equal(f.h.current.locked, true);
});
test('late upload response cannot expose a previous owner photo to the newly active identity', async t => {
  const gate = deferred(), f = photoFixture(t, [body => gate.promise.then(() => Response.json({schema_version: 2,
    actor_user_id: U, identity_id: I, conversation_id: '38', request_key: body.requestKey, attachment_id: P,
    state: 'ready', width: 40, height: 30, bytes: 3, mime: 'image/webp'}))]);
  f.select(); await f.h.flush(); f.changeOwner(); gate.resolve(); await f.h.flush();
  assert.equal(f.h.current.visiblePhoto, null); assert.equal(f.h.current.photo.owner, U + '/' + I);
  assert.equal(f.h.current.changed, true); assert.equal(f.requests.length, 1); assert.equal(f.requests[0].expectedIdentityId, I);
});
