'use strict';
const {loader, deferred, config, jsonResponse} = require('../helpers/jobs-public-loader.cjs');
const load = loader(), domain = load('src/features/profile-following/model/types.ts');
const {ProfileFollowingSession, EMPTY_PROFILE_FOLLOWING_VIEW} = load('src/features/profile-following/model/profileFollowingSession.ts');
const U = '11111111-1111-4111-8111-111111111111', I = '22222222-2222-4222-8222-222222222222';
const T = '33333333-3333-4333-8333-333333333333', OTHER = '44444444-4444-4444-8444-444444444444';
const R = '55555555-5555-4555-8555-555555555555', NEXT = '66666666-6666-4666-8666-666666666666';
const actor = extra => ({expectedUserId: U, expectedIdentityId: I, accessToken: 'synthetic.captured.bearer',
  signal: new AbortController().signal, ...extra});
const state = extra => Object.freeze({actorUserId: U, actorIdentityId: I, targetIdentityId: T,
  available: true, canFollow: true, following: false, revision: null, outcome: 'current', ...extra});
const wire = extra => ({contract: 'profile-following-v2', actor_user_id: U, actor_identity_id: I,
  target_identity_id: T, available: true, can_follow: true, is_following: false, revision: null, outcome: 'current', ...extra});
function fixture(options = {}) {
  const abort = new AbortController(), liveActor = actor({signal: abort.signal});
  let live = true, saved = options.initial ?? state(), revision = 6;
  const reads = [], writes = [];
  const client = {
    read: async (ctx, target, signal) => {reads.push({ctx, target, signal});return options.read ? options.read(ctx, target, signal) : saved;},
    set: async (ctx, before, desired, nextRevision, signal) => {
      writes.push({ctx, before, desired, nextRevision, signal});
      if (options.set) return options.set(ctx, before, desired, nextRevision, signal);
      saved = state({following: desired, revision: nextRevision, outcome: 'applied'});return saved;
    },
  };
  const session = new ProfileFollowingSession({actor: liveActor, targetIdentityId: T, isCurrent: () => live, client,
    newRevision: () => `${String(revision++).repeat(8)}-6666-4666-8666-666666666666`});
  return {session, actor: liveActor, reads, writes, abort, setSaved: value => {saved = value;},
    invalidate: () => {live = false; abort.abort(); session.retire();}};
}
module.exports = {loader, load, deferred, config, jsonResponse, domain, ProfileFollowingSession, EMPTY_PROFILE_FOLLOWING_VIEW,
  U, I, T, OTHER, R, NEXT, actor, state, wire, fixture};
