'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {fixture, deferred, domain, state, OTHER, R} = require('./client-fixtures.cjs');

test('fresh read precedes explicit desired-state writes; follow and stop-follow are each sent once', async () => {
  const f = fixture(); await f.session.setFollowing(true); assert.equal(f.writes.length, 0);
  await f.session.check(); assert.equal(f.session.getSnapshot().phase, 'ready');
  await f.session.setFollowing(true); await f.session.setFollowing(true);
  assert.equal(f.writes.length, 1); assert.equal(f.writes[0].desired, true); assert.equal(f.writes[0].before.revision, null);
  assert.equal(f.session.getSnapshot().message, 'followed');
  await f.session.setFollowing(false); assert.equal(f.writes.length, 2);
  assert.equal(f.writes[1].before.revision, f.writes[0].nextRevision);
  assert.equal(f.session.getSnapshot().state.following, false); assert.equal(f.session.getSnapshot().message, 'unfollowed');
});
test('double click and a check during an in-flight write cannot dispatch another operation', async () => {
  const late = deferred(), f = fixture({set: () => late.promise}); await f.session.check();
  const write = f.session.setFollowing(true); await f.session.setFollowing(true); await f.session.setFollowing(false); await f.session.check();
  assert.equal(f.writes.length, 1); assert.equal(f.reads.length, 1); assert.equal(f.session.getSnapshot().phase, 'writing');
  late.resolve(state({following: true, revision: f.writes[0].nextRevision, outcome: 'applied'})); await write;
  assert.equal(f.session.getSnapshot().phase, 'ready');
});
test('unknown outcome permits only a read; exact desired value and attempted revision confirm the write', async () => {
  for (const desired of [true, false]) {
    const f = fixture({initial: state({following: !desired, revision: desired ? null : R}),
      set: async () => {throw new domain.ProfileFollowingError('outcome_unknown');}});
    await f.session.check(); await f.session.setFollowing(desired); await f.session.setFollowing(desired);
    assert.equal(f.session.getSnapshot().phase, 'uncertain'); assert.equal(f.writes.length, 1);
    f.setSaved(state({following: desired, revision: f.writes[0].nextRevision})); await f.session.check();
    assert.equal(f.session.getSnapshot().message, desired ? 'followed' : 'unfollowed');
    assert.equal(f.writes.length, 1); assert.equal(f.reads.length, 2);
  }
});
test('the same value with another revision is authoritative current state, not success for a lost acknowledgement', async () => {
  for (const saved of [state(), state({following: true, revision: R}), state({following: false, revision: R})]) {
    const f = fixture({set: async () => {throw new Error('private remote response must not leak');}});
    await f.session.check(); await f.session.setFollowing(true); f.setSaved(saved); await f.session.check();
    assert.equal(f.session.getSnapshot().message, 'checked'); assert.equal(f.session.getSnapshot().phase, 'ready');
    assert.equal(f.session.getSnapshot().state, saved); assert.equal(f.writes.length, 1);
  }
});
test('failed reconciliation keeps the write locked and never changes the desired state automatically', async () => {
  let fail = false;
  const f = fixture({read: async () => {if (fail) throw new Error('private'); return state();},
    set: async () => {throw new domain.ProfileFollowingError('outcome_unknown');}});
  await f.session.check(); await f.session.setFollowing(true); fail = true; await f.session.check();
  await f.session.setFollowing(true); assert.equal(f.session.getSnapshot().phase, 'uncertain');
  assert.equal(f.writes.length, 1); assert.equal(f.reads.length, 2); assert.equal(f.session.getSnapshot().message, 'readError');
});
test('conflict returns the saved state without pretending the requested write succeeded', async () => {
  const f = fixture({set: async () => state({following: false, revision: R, outcome: 'conflict'})});
  await f.session.check(); await f.session.setFollowing(true);
  assert.equal(f.session.getSnapshot().phase, 'ready'); assert.equal(f.session.getSnapshot().message, 'conflict');
  assert.equal(f.writes.length, 1); assert.equal(f.session.getSnapshot().state.revision, R);
});
test('malformed write acknowledgements require reconciliation, including a desired value with the wrong revision', async () => {
  for (const returned of [state({following: true, revision: R, outcome: 'applied'}),
    state({actorIdentityId: OTHER, following: true, revision: R, outcome: 'applied'}), state({outcome: 'current'})]) {
    const f = fixture({set: async () => returned}); await f.session.check(); await f.session.setFollowing(true);
    assert.equal(f.session.getSnapshot().phase, 'uncertain'); assert.equal(f.session.getSnapshot().message, 'unknown');
    assert.equal(f.writes.length, 1);
  }
});
test('same active identity token rotation retires a pending write and ignores its late success', async () => {
  const late = deferred(), f = fixture({set: () => late.promise}); await f.session.check();
  const write = f.session.setFollowing(true); const oldActor = f.writes[0].ctx;
  f.invalidate(); assert.equal(f.writes[0].signal.aborted, true);
  late.resolve(state({following: true, revision: f.writes[0].nextRevision, outcome: 'applied'})); await write;
  assert.equal(f.session.getSnapshot().phase, 'idle'); assert.equal(f.session.getSnapshot().message, null);
  assert.equal(oldActor.expectedIdentityId, f.actor.expectedIdentityId); assert.equal(f.writes.length, 1);
});
test('target/visibility/account retirement prevents late reads and writes from entering a new view', async () => {
  for (const operation of ['read', 'write']) {
    const late = deferred(), f = fixture(operation === 'read' ? {read: () => late.promise} : {set: () => late.promise});
    if (operation === 'write') await f.session.check();
    const pending = operation === 'read' ? f.session.check() : f.session.setFollowing(true);
    f.invalidate(); late.resolve(state({following: true, revision: R, outcome: operation === 'read' ? 'current' : 'applied'}));
    await pending; assert.equal(f.session.getSnapshot().phase, 'idle');
    assert.equal((operation === 'read' ? f.reads : f.writes)[0].signal.aborted, true);
  }
});
test('unavailable, own-profile and missing-release responses never expose an actionable follow state', async () => {
  const f = fixture({initial: state({available: false, canFollow: false, outcome: 'unavailable'})});
  await f.session.check(); await f.session.setFollowing(true); assert.equal(f.session.getSnapshot().phase, 'unavailable');
  assert.equal(f.writes.length, 0);
  for (const code of ['release_unavailable', 'unauthorized', 'context_changed', 'refused']) {
    const missing = fixture({read: async () => {throw new domain.ProfileFollowingError(code);}});
    await missing.session.check(); await missing.session.setFollowing(true);
    assert.equal(missing.session.getSnapshot().phase, 'unavailable'); assert.equal(missing.writes.length, 0);
  }
});
