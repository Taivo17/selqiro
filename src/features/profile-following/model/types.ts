export type ProfileFollowActor = Readonly<{
  expectedUserId: string;
  expectedIdentityId: string;
  accessToken: string;
  signal: AbortSignal;
}>;

export type ProfileFollowOutcome = "current" | "applied" | "unchanged" | "conflict" | "replayed" | "unavailable";
export type ProfileFollowState = Readonly<{
  actorUserId: string;
  actorIdentityId: string;
  targetIdentityId: string;
  available: boolean;
  canFollow: boolean;
  following: boolean;
  revision: string | null;
  outcome: ProfileFollowOutcome;
}>;

export type ProfileFollowingClient = Readonly<{
  read: (actor: ProfileFollowActor, targetIdentityId: string, signal?: AbortSignal) => Promise<ProfileFollowState>;
  set: (actor: ProfileFollowActor, before: ProfileFollowState, desired: boolean, nextRevision: string,
    signal?: AbortSignal) => Promise<ProfileFollowState>;
}>;

export type ProfileFollowingErrorCode = "input" | "configuration" | "unauthorized" | "context_changed"
  | "refused" | "conflict" | "release_unavailable" | "unavailable" | "outcome_unknown" | "aborted" | "invalid_response";
export class ProfileFollowingError extends Error {
  readonly name = "ProfileFollowingError";
  constructor(readonly code: ProfileFollowingErrorCode) {super(code);}
}

export function isProfileFollowUuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value)
    && value !== "00000000-0000-0000-0000-000000000000";
}

export function copyProfileFollowActor(value: ProfileFollowActor): ProfileFollowActor {
  if (!value || !isProfileFollowUuid(value.expectedUserId) || !isProfileFollowUuid(value.expectedIdentityId)
    || typeof value.accessToken !== "string" || !/^[A-Za-z0-9._-]{1,8192}$/.test(value.accessToken)
    || !value.signal || typeof value.signal.aborted !== "boolean") throw new ProfileFollowingError("unauthorized");
  if (value.signal.aborted) throw new ProfileFollowingError("context_changed");
  return Object.freeze({expectedUserId: value.expectedUserId, expectedIdentityId: value.expectedIdentityId,
    accessToken: value.accessToken, signal: value.signal});
}

export function followsScope(state: ProfileFollowState, actor: ProfileFollowActor, targetIdentityId: string) {
  return state.actorUserId === actor.expectedUserId && state.actorIdentityId === actor.expectedIdentityId
    && state.targetIdentityId === targetIdentityId;
}
