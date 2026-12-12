import type { UploadFetch } from "../../../entities/listing/api/privateUploadHttp";
import { publicationStorageOrigin } from "../../../entities/listing/model/privatePublicationUpload";
import { serviceOwnerPageHttp as boundedHttp } from "../../../entities/service/api/serviceOwnerPageHttp";
import { parseProfileFollowRead, parseProfileFollowReceipt } from "../model/parsers";
import { copyProfileFollowActor, followsScope, isProfileFollowUuid, ProfileFollowingError,
  type ProfileFollowActor, type ProfileFollowingClient, type ProfileFollowingErrorCode } from "../model/types";

type Options = Readonly<{projectOrigin?: string; publicKey?: string; fetcher?: UploadFetch; timeoutMs?: number}>;
const safeError = (value: unknown) => value && typeof value === "object" && !Array.isArray(value)
  ? value as Record<string, unknown> : {};

/** A captured bearer belongs to this account and active identity only. Requests
 * are bounded and never replayed, including after authentication refresh. */
export function createProfileFollowingClient(options: Options = {}): ProfileFollowingClient {
  const fetcher = options.fetcher ?? fetch;
  async function request(name: string, suppliedActor: ProfileFollowActor, args: object, signal?: AbortSignal, writing = false) {
    const actor = copyProfileFollowActor(suppliedActor);
    if (signal?.aborted) throw new ProfileFollowingError("aborted");
    let origin: string;
    try {origin = publicationStorageOrigin(options.projectOrigin ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");}
    catch {throw new ProfileFollowingError("configuration");}
    const key = options.publicKey ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const timeoutMs = options.timeoutMs ?? 15000;
    if (!key || !/^[A-Za-z0-9._-]{1,8192}$/.test(key) || !Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 15000)
      throw new ProfileFollowingError("configuration");
    const controller = new AbortController(), abort = () => controller.abort();
    actor.signal.addEventListener("abort", abort, {once: true}); signal?.addEventListener("abort", abort, {once: true});
    if (actor.signal.aborted || signal?.aborted) abort();
    let result: Awaited<ReturnType<typeof boundedHttp>>;
    try {
      result = await boundedHttp(fetcher, origin + "/rest/v1/rpc/" + name, {method: "POST",
        headers: {apikey: key, authorization: "Bearer " + actor.accessToken, "content-type": "application/json"},
        body: JSON.stringify({p_expected_user_id: actor.expectedUserId, p_expected_identity_id: actor.expectedIdentityId, ...args})},
      {signal: controller.signal, timeoutMs, responseBytes: 16384, readErrorStatuses: [400, 401, 403, 404, 409, 422, 500]});
    } catch {throw new ProfileFollowingError(writing ? "outcome_unknown" : controller.signal.aborted ? "aborted" : "unavailable");}
    finally {actor.signal.removeEventListener("abort", abort); signal?.removeEventListener("abort", abort);}
    if (result.status !== 200) {
      const error = safeError(result.json), code = error.code;
      const mapped: ProfileFollowingErrorCode = code === "PGRST202" || code === "42883" || result.status === 404 ? "release_unavailable"
        : code === "40001" || result.status === 409 ? "conflict"
        : code === "42501" && error.message === "PROFILE_FOLLOW_AUTH_CHANGED" ? "unauthorized"
        : code === "42501" && error.message === "PROFILE_FOLLOW_ACTOR_CHANGED" ? "context_changed"
        : result.status === 401 ? "unauthorized" : code === "42501" || result.status === 403 ? "refused"
        : code === "22023" ? "input" : writing ? "outcome_unknown" : "unavailable";
      throw new ProfileFollowingError(mapped);
    }
    return result.json;
  }
  return Object.freeze({
    async read(suppliedActor, targetIdentityId, signal) {
      const actor = copyProfileFollowActor(suppliedActor);
      if (!isProfileFollowUuid(targetIdentityId)) throw new ProfileFollowingError("input");
      return parseProfileFollowRead(await request("get_my_profile_follow_v2", actor,
        {p_target_identity_id: targetIdentityId}, signal), actor, targetIdentityId);
    },
    async set(suppliedActor, before, desired, nextRevision, signal) {
      const actor = copyProfileFollowActor(suppliedActor);
      if (!before || !followsScope(before, actor, before.targetIdentityId)) throw new ProfileFollowingError("context_changed");
      if (!before.available || !before.canFollow || before.targetIdentityId === actor.expectedIdentityId)
        throw new ProfileFollowingError("refused");
      if (!isProfileFollowUuid(before.targetIdentityId) || typeof desired !== "boolean"
        || (before.revision !== null && !isProfileFollowUuid(before.revision))
        || !isProfileFollowUuid(nextRevision) || nextRevision === before.revision) throw new ProfileFollowingError("input");
      const result = await request("set_my_profile_follow_v2", actor, {p_target_identity_id: before.targetIdentityId,
        p_is_following: desired, p_expected_revision: before.revision, p_next_revision: nextRevision}, signal, true);
      try {return parseProfileFollowReceipt(result, actor, before, desired, nextRevision);}
      catch {throw new ProfileFollowingError("outcome_unknown");}
    },
  });
}
export const profileFollowingClient = createProfileFollowingClient();
