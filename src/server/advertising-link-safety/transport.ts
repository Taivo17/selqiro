import "server-only";
import {adDraftFail, type AdDraftErrorCode} from "../../entities/advertising-draft/model/protocol";
import {activeAdDraft, createAdDraftTransport, executeAdDraft} from "../advertising-drafts/transport";
import {boundedMediaFetch, checkedMediaOrigin, type MessageMediaConfig, type MessageMediaFetch} from "../messaging-media/transport";

const RPCS = new Set(["read_advertising_link_safety_v1", "claim_advertising_link_safety_v1", "finish_advertising_link_safety_v1"]);
const FAILURES: Record<string, readonly [string, AdDraftErrorCode]> = {
  AD_LINK_SAFETY_INVALID: ["22023", "input"], AD_REVIEW_FORBIDDEN: ["42501", "refused"],
  AD_REVIEW_NOT_FOUND: ["42501", "refused"], AD_REVIEW_CONFLICT: ["40001", "conflict"],
  AD_REVIEW_INVALID: ["22023", "input"], AD_DRAFT_FORBIDDEN: ["42501", "refused"],
  AD_DRAFT_SERVICE_REQUIRED: ["42501", "refused"], PROFILE_EDITOR_AUTH_CHANGED: ["42501", "context_changed"],
  PROFILE_EDITOR_ACTOR_CHANGED: ["42501", "context_changed"], PROFILE_EDITOR_FORBIDDEN: ["42501", "refused"],
};
export function createAdLinkSafetyTransport(config: MessageMediaConfig, fetcher: MessageMediaFetch = fetch) {
  const origin = checkedMediaOrigin(config.projectOrigin), drafts = createAdDraftTransport(config, fetcher);
  return Object.freeze({authenticate: drafts.authenticate,
    rpc(name: string, args: object, signal?: AbortSignal) {return executeAdDraft(async () => {
      activeAdDraft(signal);
      if (!RPCS.has(name)) return adDraftFail("unavailable");
      const response = await boundedMediaFetch(fetcher, origin + "/rest/v1/rpc/" + name, {method: "POST",
        headers: {apikey: config.serviceKey, authorization: "Bearer " + config.serviceKey, "content-type": "application/json"},
        body: JSON.stringify(args)}, 32768, signal, 12000);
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
export type AdLinkSafetyTransport = ReturnType<typeof createAdLinkSafetyTransport>;
