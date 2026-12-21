import {AdDraftError} from "../../../entities/advertising-draft/model/protocol";
import type {AdReviewLanguage} from "../../../entities/advertising-review/model/protocol";
import {parseAdReviewAiRead, type AdReviewAiReasonCode} from "../../../entities/advertising-review-ai/model/protocol";
import {privateUploadHttp, type UploadFetch} from "../../../entities/listing/api/privateUploadHttp";
import type {ConversationActorContext} from "../../listing-conversation/model/useConversationActor";

export type ReviewAiBinding = Readonly<{reviewId: string; expectedVersion: string}>;
export type ReviewAiAnalyze = ReviewAiBinding & Readonly<{requestId: string}>;
export type ReviewAiCompose = ReviewAiAnalyze & Readonly<{reasonCode: AdReviewAiReasonCode;
  sourceText: string; sourceLanguage: "et" | "en"; targetLanguage: AdReviewLanguage}>;
const base = "/api/v2/advertising-review-ai/";
const failures = ["input", "unauthorized", "context_changed", "conflict", "refused", "unavailable", "outcome_unknown"] as const;

/** Reads and deliberate AI requests use the same private actor lease as human
 * review. No retry can launch another provider operation after a lost reply. */
export function createAdvertisingReviewAiClient(fetcher: UploadFetch = fetch) {
  async function json(actor: ConversationActorContext, action: string, input: object) {
    if (actor.signal.aborted) throw new AdDraftError("context_changed");
    const result = await privateUploadHttp(fetcher, base + action, {
      method: "POST", headers: {authorization: "Bearer " + actor.accessToken, "content-type": "application/json"},
      body: JSON.stringify({expectedUserId: actor.expectedUserId, expectedIdentityId: actor.expectedIdentityId, ...input}),
    }, {signal: actor.signal, timeoutMs: action === "read" ? 20000 : 60000, responseBytes: 131072, responseProfile: "advertising-review-ai",
      readErrorStatuses: [400, 401, 403, 404, 409, 422, 429, 503]});
    if (actor.signal.aborted) throw new AdDraftError("context_changed");
    if (result.status !== 200) {
      const code = result.json && typeof result.json === "object" && "error" in result.json ? result.json.error : null;
      throw new AdDraftError(typeof code === "string" && failures.includes(code as typeof failures[number])
        ? code as typeof failures[number] : "outcome_unknown");
    }
    return parseAdReviewAiRead(result.json);
  }
  return Object.freeze({
    read: (actor: ConversationActorContext, input: ReviewAiBinding) => json(actor, "read", input),
    analyze: (actor: ConversationActorContext, input: ReviewAiAnalyze) => json(actor, "analyze", input),
    compose: (actor: ConversationActorContext, input: ReviewAiCompose) => json(actor, "compose", input),
  });
}
export type AdvertisingReviewAiClient = ReturnType<typeof createAdvertisingReviewAiClient>;
