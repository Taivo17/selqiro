'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {clientHookHarness} = require('../publication-followup-v1/client-hook-harness.cjs');
const {deferred} = require('../helpers/jobs-public-loader.cjs');
const U = '11111111-1111-4111-8111-111111111111', I = '22222222-2222-4222-8222-222222222222';
const OTHER = '33333333-3333-4333-8333-333333333333';

async function fixture(work) {
  let identity = I, signedIn = true, readSession = null;
  const callbacks = new Set();
  const session = () => signedIn ? {user: {id: U}, access_token: 'captured.test.token'} : null;
  const browser = {auth: {
    getSession: () => readSession ? readSession.promise : Promise.resolve({data: {session: session()}, error: null}),
    getUser: async () => ({data: {user: signedIn ? {id: U} : null}, error: null}),
    onAuthStateChange(fn) {callbacks.add(fn);return {data: {subscription: {unsubscribe() {callbacks.delete(fn);}}}};},
  }, from() {return {select() {return {eq() {return {maybeSingle: async () => ({data: {active_identity_id: identity}, error: null})};}};}};}};
  const h = clientHookHarness({'src/shared/supabase/browserClient.ts': {supabaseBrowserClient: browser}});
  const {useAnnouncementOwner} = h.load('src/features/profile-announcements/model/useAnnouncementOwner.ts');
  try {h.mount(useAnnouncementOwner);await h.flush();await work({h, session,
    pending() {readSession = deferred();return readSession;}, clearPending() {readSession = null;},
    setIdentity(value) {identity = value;}, signOut() {signedIn = false;for (const fn of [...callbacks]) fn('SIGNED_OUT', null);}});
  } finally {h.close();assert.equal(callbacks.size, 0);assert.equal(h.listenerCount('focus'), 0);}
}

test('actual conversation actor focus invalidation suspends picker permission without replacing the owner lease', async () => {
  await fixture(async f => {
    assert.equal(f.h.current.ready, true);const {owner, lease, actor} = f.h.current, permission = lease.captureSelection(owner);
    assert.equal(permission(), 'ready');const pending = f.pending();f.h.event('focus');await f.h.flush();
    assert.equal(actor.signal.aborted, true);assert.equal(permission(), 'pending');assert.equal(f.h.current.owner, owner);
    f.clearPending();pending.resolve({data: {session: f.session()}, error: null});await f.h.flush();
    assert.equal(f.h.current.ready, true);assert.equal(f.h.current.owner, owner);assert.equal(permission(), 'ready');
  });
});

test('actual identity-changing event synchronously revokes old picker scope and the next identity receives a new lease', async () => {
  await fixture(async f => {
    const {owner, lease} = f.h.current, permission = lease.captureSelection(owner);
    f.h.event('selqiro:active-identity-changing');assert.equal(permission(), 'revoked');assert.equal(lease.current(owner), false);
    f.setIdentity(OTHER);f.h.event('selqiro:active-identity-changed');await f.h.flush();
    assert.equal(f.h.current.owner.identityId, OTHER);assert.notEqual(f.h.current.owner, owner);assert.equal(permission(), 'revoked');
  });
});

test('sign-out revokes selection and a late previous session read cannot revive it', async () => {
  await fixture(async f => {
    const {owner, lease} = f.h.current, permission = lease.captureSelection(owner), oldSession = f.session();
    const pending = f.pending();f.h.event('focus');await f.h.flush();f.signOut();f.clearPending();
    // The real actor hook intentionally schedules auth work outside its callback.
    await new Promise(resolve => setTimeout(resolve, 5));await f.h.flush();
    pending.resolve({data: {session: oldSession}, error: null});await f.h.flush();
    assert.equal(permission(), 'revoked');assert.equal(f.h.current.owner, null);assert.equal(f.h.current.anonymous, true);
  });
});
