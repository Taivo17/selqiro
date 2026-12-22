import {AdDraftError, AD_DRAFT_LIMITS, type AdDraftPhoto} from "../../../entities/advertising-draft/model/protocol";
import {parseAdReviewOwnerRead, parseAdReviewQueue, parseAdReviewDetail, parseAdReviewMutation} from "../../../entities/advertising-review/model/readers";
import type {AdReviewDecision, AdReviewQueue, AdReviewLanguage} from "../../../entities/advertising-review/model/protocol";
import {privateUploadHttp, type UploadFetch} from "../../../entities/listing/api/privateUploadHttp";
import {awaitBoundedRead} from "../../../shared/async/awaitBoundedRead";
import {advertisingPhotoHash} from "../../advertising-draft/model/serverDraftTransport";
import type {AdvertisingSavedVersion} from "../../advertising-draft/model/draftSession";
import type {ConversationActorContext} from "../../listing-conversation/model/useConversationActor";

export type ReviewSubmission = AdvertisingSavedVersion & Readonly<{requestId: string; communicationLanguage: AdReviewLanguage | null}>;
export type ReviewDecision = Omit<AdReviewDecision, "expectedUserId" | "expectedIdentityId">;
export type ReviewInvalidation = Readonly<{actor: ConversationActorContext; reviewId: string; expectedVersion: string;
  code: "conflict" | "unauthorized" | "refused" | "context_changed"}>;
const base = "/api/v2/advertising-review/";
const failures = ["input", "unauthorized", "context_changed", "conflict", "refused", "unavailable", "outcome_unknown"] as const;
const actorFields = (actor: ConversationActorContext) => ({expectedUserId: actor.expectedUserId, expectedIdentityId: actor.expectedIdentityId});

/** Preserve only the finite application error, never an upstream response body.
 * A stale private image must invalidate the review instead of offering a retry
 * of the same obsolete version. The small error body shares the image deadline. */
async function photoFailure(response: Response, signal: AbortSignal): Promise<AdDraftError> {
  const fallback = response.status === 401 ? "unauthorized" : response.status === 403 ? "refused"
    : response.status === 409 ? "conflict" : "unavailable";
  const reader = response.body?.getReader();
  const cancel = () => {void reader?.cancel().catch(() => {});};
  signal.addEventListener("abort", cancel, {once: true});
  try {
    if (!reader || response.redirected || response.headers.get("content-type")?.split(";")[0] !== "application/json")
      return new AdDraftError(fallback);
    const chunks: Uint8Array[] = []; let length = 0;
    while (true) {
      const part = await reader.read();
      if (signal.aborted) return new AdDraftError("context_changed");
      if (part.done) break;
      length += part.value.byteLength;
      if (length > 4096) return new AdDraftError(fallback);
      chunks.push(part.value);
    }
    const bytes = new Uint8Array(length); let offset = 0;
    for (const chunk of chunks) {bytes.set(chunk, offset); offset += chunk.byteLength;}
    const value: unknown = JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(bytes));
    const code = value && typeof value === "object" && !Array.isArray(value) && "error" in value ? value.error : null;
    return new AdDraftError(typeof code === "string" && failures.includes(code as typeof failures[number])
      ? code as typeof failures[number] : fallback);
  } catch {return new AdDraftError(signal.aborted ? "context_changed" : fallback);}
  finally {signal.removeEventListener("abort", cancel); cancel();}
}

/** A private authenticated transport. Submitted URLs are never fetched here. */
export function createAdvertisingReviewClient(fetcher: UploadFetch = fetch) {
  async function json(actor: ConversationActorContext, action: string, input: object = {}) {
    if (actor.signal.aborted) throw new AdDraftError("context_changed");
    const result = await privateUploadHttp(fetcher, base + action, {
      method: "POST", headers: {authorization: "Bearer " + actor.accessToken, "content-type": "application/json"},
      body: JSON.stringify({...actorFields(actor), ...input}),
    }, {signal: actor.signal, timeoutMs: 20000, responseBytes: 65536, readErrorStatuses: [400, 401, 403, 404, 409, 422, 503]});
    if (actor.signal.aborted) throw new AdDraftError("context_changed");
    if (result.status !== 200) {
      const code = result.json && typeof result.json === "object" && "error" in result.json ? result.json.error : null;
      throw new AdDraftError(typeof code === "string" && failures.includes(code as typeof failures[number])
        ? code as typeof failures[number] : "outcome_unknown");
    }
    return result.json;
  }
  return Object.freeze({
    async ownerRead(actor: ConversationActorContext) {return parseAdReviewOwnerRead(await json(actor, "owner-read"));},
    async submit(actor: ConversationActorContext, input: ReviewSubmission) {return parseAdReviewMutation(await json(actor, "submit", input));},
    async list(actor: ConversationActorContext, cursor: AdReviewQueue["nextCursor"]) {return parseAdReviewQueue(await json(actor, "admin-list", {cursor}));},
    async detail(actor: ConversationActorContext, reviewId: string) {return parseAdReviewDetail(await json(actor, "admin-detail", {reviewId}));},
    async decide(actor: ConversationActorContext, input: ReviewDecision) {return parseAdReviewMutation(await json(actor, "admin-decide", input));},
    async photo(actor: ConversationActorContext, reviewId: string, expectedVersion: string, descriptor: AdDraftPhoto,
      requestSignal?: AbortSignal) {
      const scope = new AbortController(), abort = () => scope.abort();
      const signals = requestSignal ? [actor.signal, requestSignal] : [actor.signal];
      for (const signal of signals) {signal.addEventListener("abort", abort, {once: true}); if (signal.aborted) abort();}
      try {return await awaitBoundedRead(async signal => {
        const response = await fetcher(base + "admin-photo", {method: "POST", cache: "no-store", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer", signal,
          headers: {authorization: "Bearer " + actor.accessToken, "content-type": "application/json"},
          body: JSON.stringify({...actorFields(actor), reviewId, expectedVersion, photoId: descriptor.id})});
        if (response.status !== 200) throw await photoFailure(response, signal);
        if (response.redirected || response.headers.get("content-type")?.split(";")[0] !== "image/webp") {
          void response.body?.cancel().catch(() => {}); throw new AdDraftError("unavailable");
        }
        const reader = response.body?.getReader(); if (!reader) throw new AdDraftError("unavailable");
        const cancel = () => {void reader.cancel().catch(() => {});};
        signal.addEventListener("abort", cancel, {once: true});
        const chunks: BlobPart[] = []; let length = 0;
        try {
          while (true) {
            const part = await reader.read(); if (signal.aborted) throw new AdDraftError("context_changed"); if (part.done) break;
            length += part.value.byteLength;
            if (length > descriptor.byteLength || length > AD_DRAFT_LIMITS.webBytes) throw new AdDraftError("unavailable");
            chunks.push(part.value.slice());
          }
          if (length !== descriptor.byteLength) throw new AdDraftError("unavailable");
          const bytes = new Blob(chunks, {type: "image/webp"});
          if (await advertisingPhotoHash(bytes) !== descriptor.sha256 || signal.aborted) throw new AdDraftError("unavailable");
          return bytes;
        } finally {signal.removeEventListener("abort", cancel); cancel();}
      }, scope.signal, 30000, {timeout: () => new AdDraftError("unavailable"), aborted: () => new AdDraftError("context_changed")});
      } finally {for (const signal of signals) signal.removeEventListener("abort", abort); scope.abort();}
    },
  });
}
export type AdvertisingReviewClient = ReturnType<typeof createAdvertisingReviewClient>;
