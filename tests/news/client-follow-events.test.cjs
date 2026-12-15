const test = require('node:test'), assert = require('node:assert/strict');
const {load, fixture, deferred} = require('../profile-following-v1/client-fixtures.cjs');
const {profileFollowingRevision, subscribeProfileFollowingChanges} = load('src/features/profile-following/model/profileFollowingEvents.ts');

test('only a confirmed follow change invalidates News readers; starting a pending write does not', async () => {
  const pending = deferred(), f = fixture({set: () => pending.promise});
  let notifications = 0;
  const stop = subscribeProfileFollowingChanges(() => notifications++), before = profileFollowingRevision();
  try {
    await f.session.check();
    const writing = f.session.setFollowing(true);
    assert.equal(notifications, 0);
    const call = f.writes[0];
    pending.resolve({...call.before, following: true, revision: call.nextRevision, outcome: 'applied'});
    await writing;
    assert.equal(notifications, 1);
    assert.equal(profileFollowingRevision(), before + 1);
  } finally {stop(); f.session.retire();}
});

test('uncertain or retired follow writes cannot announce a new News scope', async () => {
  for (const retired of [false, true]) {
    const pending = deferred(), f = fixture({set: () => pending.promise});
    let notifications = 0;
    const stop = subscribeProfileFollowingChanges(() => notifications++);
    try {
      await f.session.check(); const writing = f.session.setFollowing(true);
      if (retired) f.invalidate();
      pending.reject(Error('connection interrupted')); await writing;
      assert.equal(notifications, 0);
    } finally {stop(); f.session.retire();}
  }
});

test('read reconciliation announces a previously uncertain follow only when the exact revision is confirmed', async () => {
  const f = fixture({set: async () => {throw Error('response lost');}});
  let notifications = 0;
  const stop = subscribeProfileFollowingChanges(() => notifications++);
  try {
    await f.session.check(); await f.session.setFollowing(true);
    const call = f.writes[0];
    f.setSaved({...call.before, following: true, revision: call.nextRevision, outcome: 'current'});
    await f.session.check(); assert.equal(notifications, 1);
    await f.session.check(); assert.equal(notifications, 1);
  } finally {stop(); f.session.retire();}
});
