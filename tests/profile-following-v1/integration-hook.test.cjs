// Actual following hook + session with deterministic effect scheduling.
// Auth observations, visibility source and server client are controlled boundaries;
// this is not browser/React hydration or live Supabase acceptance.
const test = require('node:test'), assert = require('node:assert/strict');
const {clientHookHarness} = require('../publication-followup-v1/client-hook-harness.cjs');
const {U, I, T, OTHER, R, actor, state, deferred} = require('./client-fixtures.cjs');

async function fixture(work) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const visibilityListeners = new Set(), documentListeners = new Set(), calls = [];
  let controller = new AbortController(), generation = 1, revision = 0, refreshes = 0;
  let currentActor = actor({signal: controller.signal, generation});
  let reply = async (who, target) => state({actorUserId: who.expectedUserId,
    actorIdentityId: who.expectedIdentityId, targetIdentityId: target});
  let write = async (who, before, desired, next) => ({...before, following: desired, revision: next, outcome: 'applied'});
  const doc = {visibilityState: 'visible', addEventListener(type, fn) {assert.equal(type, 'visibilitychange');documentListeners.add(fn);},
    removeEventListener(type, fn) {assert.equal(type, 'visibilitychange');documentListeners.delete(fn);}};
  Object.defineProperty(globalThis, 'document', {configurable: true, value: doc});
  function changeActor(patch = {}) {
    controller.abort();controller = new AbortController();generation++;
    currentActor = actor({...currentActor, ...patch, signal: controller.signal, generation});
  }
  const isCurrent = who => who === currentActor && !who.signal.aborted;
  const refresh = () => {refreshes++;changeActor();};
  const h = clientHookHarness({
    'src/features/listing-conversation/model/useConversationActor.ts': {useConversationActor: () => ({actor: currentActor, isCurrent, refresh})},
    'src/shared/provider-controls/useViewerReadScope.ts': {useProviderControlRevision: () => revision},
    'src/shared/provider-controls/providerControlEvents.ts': {providerControlRevision: () => revision,
      subscribeProviderControlChanges(fn) {visibilityListeners.add(fn);return () => visibilityListeners.delete(fn);}},
    'src/features/profile-following/api/profileFollowingClient.ts': {profileFollowingClient: {
      async read(who, target, signal) {calls.push({kind: 'read', who, target, signal});return reply(who, target);},
      async set(who, before, desired, next, signal) {calls.push({kind: 'write', who, before, desired, next, signal});return write(who, before, desired, next);},
    }},
  });
  const {useProfileFollowing} = h.load('src/features/profile-following/model/useProfileFollowing.ts');
  try {
    await work({h, calls, mount: () => h.mount(() => useProfileFollowing(T, 'target-profile')),
      beforeEffects: target => h.renderWithoutEffects(() => useProfileFollowing(target, 'changed-profile')),
      changeActor, read(fn) {reply = fn;}, write(fn) {write = fn;},
      visibility() {revision++;for (const fn of [...visibilityListeners]) fn();},
      document(value) {doc.visibilityState = value;for (const fn of [...documentListeners]) fn();},
      get refreshes() {return refreshes;}, get actor() {return currentActor;}});
  } finally {
    h.close();assert.equal(visibilityListeners.size, 0);assert.equal(documentListeners.size, 0);
    if (previous) Object.defineProperty(globalThis, 'document', previous);else delete globalThis.document;
  }
}

test('new profile render hides former state and cannot invoke the former target before effect cleanup', async () => {
  await fixture(async f => {
    f.mount();await f.h.flush();assert.equal(f.h.current.view.phase, 'ready');
    const changed = f.beforeEffects(OTHER);
    assert.equal(changed.view.phase, 'idle');
    await changed.setFollowing(true);await changed.check();
    assert.equal(f.calls.length, 1, 'a new render may not operate on a former session');
  });
});

test('identity change while writing aborts the former request and ignores its late acknowledgement', async () => {
  await fixture(async f => {
    const pending = deferred();f.write(() => pending.promise);f.mount();await f.h.flush();
    const finished = f.h.current.setFollowing(true);await f.h.flush();
    const old = f.calls.find(call => call.kind === 'write');assert.equal(f.h.current.view.phase, 'writing');
    f.changeActor({expectedIdentityId: OTHER});await f.h.flush();
    assert.equal(old.signal.aborted, true);assert.equal(f.h.current.view.state.actorIdentityId, OTHER);
    pending.resolve({...old.before, following: true, revision: old.next, outcome: 'applied'});await finished;await f.h.flush();
    assert.equal(f.h.current.view.state.following, false);assert.equal(f.h.current.view.message, null);
    assert.equal(f.calls.filter(call => call.kind === 'write').length, 1);
  });
});

test('same-identity token refresh obtains a fresh scoped read without acknowledging or replaying a retired write', async () => {
  await fixture(async f => {
    const pending = deferred();f.write(() => pending.promise);f.mount();await f.h.flush();
    const finished = f.h.current.setFollowing(true);await f.h.flush();const old = f.calls.find(call => call.kind === 'write');
    f.read(async (who, target) => state({actorUserId: who.expectedUserId, actorIdentityId: who.expectedIdentityId,
      targetIdentityId: target, following: true, revision: old.next}));
    f.changeActor({accessToken: 'new.captured.token'});await f.h.flush();
    assert.equal(f.h.current.view.state.following, true);assert.equal(f.h.current.view.message, null);
    assert.equal(f.calls.at(-1).who.accessToken, 'new.captured.token');
    pending.resolve({...old.before, following: true, revision: old.next, outcome: 'applied'});await finished;await f.h.flush();
    assert.equal(f.h.current.view.message, null);assert.equal(f.calls.filter(call => call.kind === 'write').length, 1);
  });
});

test('provider visibility changes retire an in-flight write before a fresh unavailable state is read', async () => {
  await fixture(async f => {
    const pending = deferred();f.write(() => pending.promise);f.mount();await f.h.flush();
    const finished = f.h.current.setFollowing(true);await f.h.flush();const old = f.calls.find(call => call.kind === 'write');
    f.read(async () => state({available: false, canFollow: false, outcome: 'unavailable'}));f.visibility();await f.h.flush();
    assert.equal(old.signal.aborted, true);assert.equal(f.h.current.view.phase, 'unavailable');
    pending.resolve({...old.before, following: true, revision: old.next, outcome: 'applied'});await finished;await f.h.flush();
    assert.equal(f.h.current.view.phase, 'unavailable');assert.equal(f.h.current.view.message, null);
  });
});

test('hidden document revokes captured actions; returning refreshes the actor and reads without writing', async () => {
  await fixture(async f => {
    f.mount();await f.h.flush();const captured = f.h.current;
    f.document('hidden');await captured.setFollowing(true);await captured.check();await f.h.flush();
    assert.equal(f.h.current.view.phase, 'idle');assert.equal(f.calls.length, 1);
    f.document('visible');await f.h.flush();assert.equal(f.refreshes, 1);assert.equal(f.h.current.view.phase, 'ready');
    assert.equal(f.calls.filter(call => call.kind === 'read').length, 2);
    assert.equal(f.calls.filter(call => call.kind === 'write').length, 0);
  });
});
