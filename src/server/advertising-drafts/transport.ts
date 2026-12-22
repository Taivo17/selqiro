import "server-only";
import {AD_DRAFT_LIMITS, AdDraftError, adDraftFail, adDraftUuid} from "../../entities/advertising-draft/model/protocol";
import {boundedMediaFetch, checkedMediaOrigin, createMediaTransport,
  type MessageMediaConfig, type MessageMediaFetch} from "../messaging-media/transport";

const RPCS = new Set(["get_my_advertising_draft_v1", "save_my_advertising_draft_v1", "begin_my_advertising_draft_photo_v1",
  "get_my_advertising_draft_photo_v1", "prepare_advertising_draft_photo_v1", "finish_advertising_draft_photo_v1",
  "get_my_advertising_draft_media_v1", "claim_advertising_draft_cleanup_v1", "finish_advertising_draft_cleanup_v1"]);
const FAILURES = {
  AD_DRAFT_INPUT_INVALID: ["22023", "input"], AD_DRAFT_FORBIDDEN: ["42501", "refused"],
  AD_DRAFT_CONFLICT: ["PT409", "conflict"], AD_DRAFT_IMAGE_NOT_READY: ["42501", "refused"],
  AD_DRAFT_LIMIT: ["54000", "unavailable"], AD_DRAFT_SERVICE_REQUIRED: ["42501", "refused"],
  PROFILE_EDITOR_AUTH_CHANGED: ["42501", "context_changed"], PROFILE_EDITOR_ACTOR_CHANGED: ["42501", "context_changed"],
  PROFILE_EDITOR_FORBIDDEN: ["42501", "refused"],
} as const;
function parse(bytes: Uint8Array): unknown {
  try {return JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(bytes));} catch {return adDraftFail("outcome_unknown");}
}
export const activeAdDraft = (signal?: AbortSignal) => {if (signal?.aborted) adDraftFail("outcome_unknown");};
export async function executeAdDraft<T>(work: () => Promise<T>): Promise<T> {
  try {return await work();} catch (error) {
    if (error instanceof AdDraftError) throw error;
    return adDraftFail("outcome_unknown");
  }
}
/** Only Auth's verified user id reaches the service-only database entrypoints.
 * Every RPC independently locks the available account and active owner. */
export function createAdDraftTransport(config: MessageMediaConfig, fetcher: MessageMediaFetch = fetch) {
  const origin = checkedMediaOrigin(config.projectOrigin), storage = createMediaTransport(config, fetcher);
  return Object.freeze({
    async authenticate(token: string, expectedUserId: string, signal?: AbortSignal) {return executeAdDraft(async () => {
      activeAdDraft(signal);
      if (!/^[A-Za-z0-9._-]{1,8192}$/.test(token)) return adDraftFail("unauthorized");
      const response = await boundedMediaFetch(fetcher, origin + "/auth/v1/user", {method: "GET",
        headers: {apikey: config.publicKey, authorization: "Bearer " + token}}, 65536, signal, 8000);
      activeAdDraft(signal);
      if (response.status !== 200) return adDraftFail([401, 403].includes(response.status) ? "unauthorized" : "unavailable");
      const body = parse(response.bytes);
      const userId = body && typeof body === "object" && !Array.isArray(body) && "id" in body ? body.id : null;
      if (!adDraftUuid(userId)) return adDraftFail("unauthorized");
      if (userId !== expectedUserId) return adDraftFail("context_changed");
      return userId;
    });},
    async rpc(name: string, args: object, signal?: AbortSignal) {return executeAdDraft(async () => {
      activeAdDraft(signal);
      if (!RPCS.has(name)) return adDraftFail("unavailable");
      const response = await boundedMediaFetch(fetcher, origin + "/rest/v1/rpc/" + name, {method: "POST",
        headers: {apikey: config.serviceKey, authorization: "Bearer " + config.serviceKey, "content-type": "application/json"},
        body: JSON.stringify(args)}, AD_DRAFT_LIMITS.responseBytes, signal, 12000);
      activeAdDraft(signal); const value = parse(response.bytes);
      if (response.status !== 200) {
        if (value && typeof value === "object" && !Array.isArray(value)) {
          const error = value as {message?: unknown; code?: unknown};
          if ([400, 403, 409, 422, 500].includes(response.status) && typeof error.message === "string" && typeof error.code === "string"
            && Object.hasOwn(FAILURES, error.message)) {
            const [state, code] = FAILURES[error.message as keyof typeof FAILURES];
            if (state === error.code) return adDraftFail(code);
          }
          if (response.status === 404 && error.code === "PGRST202") return adDraftFail("unavailable");
        }
        return adDraftFail("outcome_unknown");
      }
      return value;
    });},
    readObject: storage.readObject, writeObject: storage.writeObject, deleteObject: storage.deleteObject,
  });
}
export type AdDraftTransport = ReturnType<typeof createAdDraftTransport>;
