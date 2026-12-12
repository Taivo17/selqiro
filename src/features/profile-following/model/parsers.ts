import { followsScope, isProfileFollowUuid, ProfileFollowingError, type ProfileFollowActor,
  type ProfileFollowOutcome, type ProfileFollowState } from "./types";

const keys = ["contract", "actor_user_id", "actor_identity_id", "target_identity_id", "available", "can_follow",
  "is_following", "revision", "outcome"] as const;
const outcomes: readonly ProfileFollowOutcome[] = ["current", "applied", "unchanged", "conflict", "replayed", "unavailable"];
function ensure(value: unknown): asserts value {if (!value) throw new ProfileFollowingError("invalid_response");}

/** Closed responses prevent an unrelated, stale or partial row from becoming a
 * working control. The revision is opaque: retain the exact server UUID. */
export function parseProfileFollowState(value: unknown, actor: ProfileFollowActor, targetIdentityId: string): ProfileFollowState {
  ensure(value && typeof value === "object" && !Array.isArray(value));
  const row = value as Record<string, unknown>;
  ensure(Object.keys(row).length === keys.length && keys.every(key => Object.hasOwn(row, key)));
  ensure(row.contract === "profile-following-v2" && isProfileFollowUuid(actor.expectedUserId)
    && isProfileFollowUuid(actor.expectedIdentityId) && isProfileFollowUuid(targetIdentityId));
  ensure(row.actor_user_id === actor.expectedUserId && row.actor_identity_id === actor.expectedIdentityId
    && row.target_identity_id === targetIdentityId);
  ensure(typeof row.available === "boolean" && typeof row.can_follow === "boolean" && typeof row.is_following === "boolean");
  ensure(row.revision === null || isProfileFollowUuid(row.revision));
  ensure(typeof row.outcome === "string" && outcomes.includes(row.outcome as ProfileFollowOutcome));
  ensure(!row.is_following || row.revision !== null);
  ensure(!row.can_follow || row.available);
  ensure(row.available || (!row.can_follow && !row.is_following && row.revision === null && row.outcome === "unavailable"));
  ensure(row.outcome !== "unavailable" || !row.available);
  return Object.freeze({actorUserId: actor.expectedUserId, actorIdentityId: actor.expectedIdentityId, targetIdentityId,
    available: row.available, canFollow: row.can_follow, following: row.is_following,
    revision: row.revision, outcome: row.outcome as ProfileFollowOutcome});
}

export function parseProfileFollowRead(value: unknown, actor: ProfileFollowActor, targetIdentityId: string) {
  const state = parseProfileFollowState(value, actor, targetIdentityId);
  ensure(state.outcome === "current" || state.outcome === "unavailable");
  return state;
}

export function parseProfileFollowReceipt(value: unknown, actor: ProfileFollowActor, before: ProfileFollowState,
  desired: boolean, nextRevision: string) {
  ensure(followsScope(before, actor, before.targetIdentityId));
  const state = parseProfileFollowState(value, actor, before.targetIdentityId);
  ensure(state.outcome !== "current");
  if (["applied", "unchanged", "replayed"].includes(state.outcome)) {
    ensure(state.available && state.canFollow && state.following === desired && state.revision === nextRevision);
  }
  return state;
}
