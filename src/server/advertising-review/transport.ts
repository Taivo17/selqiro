import "server-only";
import {adDraftFail, type AdDraftErrorCode} from "../../entities/advertising-draft/model/protocol";
import {AD_REVIEW_LIMITS} from "../../entities/advertising-review/model/protocol";
import {activeAdDraft, createAdDraftTransport, executeAdDraft} from "../advertising-drafts/transport";
import {boundedMediaFetch, checkedMediaOrigin, createMediaTransport,
  type MessageMediaConfig, type MessageMediaFetch} from "../messaging-media/transport";

const RPCS = new Set(["get_my_advertising_review_v2", "submit_my_advertising_review_v2", "get_advertising_review_queue_v2",
  "get_advertising_review_detail_v2", "decide_advertising_review_v2", "get_advertising_review_photo_v1"]);
const FAILURES: Record<string, readonly [string, AdDraftErrorCode]> = {
  AD_REVIEW_AI_INVALID: ["22023", "input"],
  AD_REVIEW_INVALID: ["22023", "input"], AD_REVIEW_FORBIDDEN: ["42501", "refused"], AD_REVIEW_NOT_FOUND: ["42501", "refused"],
  AD_REVIEW_CONFLICT: ["PT409", "conflict"], AD_REVIEW_INCOMPLETE: ["22023", "input"], AD_REVIEW_LIMIT: ["54000", "unavailable"],
  AD_DRAFT_INPUT_INVALID: ["22023", "input"], AD_DRAFT_FORBIDDEN: ["42501", "refused"], AD_DRAFT_SERVICE_REQUIRED: ["42501", "refused"],
  PROFILE_EDITOR_AUTH_CHANGED: ["42501", "context_changed"], PROFILE_EDITOR_ACTOR_CHANGED: ["42501", "context_changed"],
  PROFILE_EDITOR_FORBIDDEN: ["42501", "refused"],
};
export function createAdReviewTransport(config: MessageMediaConfig, fetcher: MessageMediaFetch = fetch) {
  const origin = checkedMediaOrigin(config.projectOrigin), drafts = createAdDraftTransport(config, fetcher);
  const storage = createMediaTransport(config, fetcher);
  return Object.freeze({authenticate: drafts.authenticate, readDraft: (args: object, signal?: AbortSignal) =>
    drafts.rpc("get_my_advertising_draft_v1", args, signal), readObject: storage.readObject,
    rpc(name: string, args: object, signal?: AbortSignal) {return executeAdDraft(async () => {
      activeAdDraft(signal);
      if (!RPCS.has(name)) return adDraftFail("unavailable");
      const response = await boundedMediaFetch(fetcher, origin + "/rest/v1/rpc/" + name, {method: "POST",
        headers: {apikey: config.serviceKey, authorization: "Bearer " + config.serviceKey, "content-type": "application/json"},
        body: JSON.stringify(args)}, AD_REVIEW_LIMITS.responseBytes, signal, 12000);
      activeAdDraft(signal);
      let value: unknown;
      try {value = JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(response.bytes));} catch {return adDraftFail("outcome_unknown");}
      if (response.status !== 200) {
        if (value && typeof value === "object" && !Array.isArray(value)) {
          const error = value as {message?: unknown; code?: unknown};
          if ([400, 403, 409, 422, 500].includes(response.status) && typeof error.message === "string"
            && typeof error.code === "string" && Object.hasOwn(FAILURES, error.message)) {
            const [state, code] = FAILURES[error.message];
            if (state === error.code) return adDraftFail(code);
          }
          if (response.status === 404 && error.code === "PGRST202") return adDraftFail("unavailable");
        }
        return adDraftFail("outcome_unknown");
      }
      return value;
    });},
  });
}
export type AdReviewTransport = ReturnType<typeof createAdReviewTransport>;
