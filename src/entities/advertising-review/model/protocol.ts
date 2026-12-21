/** Manual content review of a saved private draft. Approval never authorizes
 * delivery, external navigation, payment or a claim that a destination is safe. */
import {AD_ACTOR_KEYS, AdDraftError, adDraftFail, adDraftRecord, adDraftUuid, copyAdDraftRead,
  type AdDraftActor, type AdDraftErrorCode, type AdDraftRecord} from "../../advertising-draft/model/protocol";

export {AdDraftError as AdReviewError};
export type AdReviewErrorCode = AdDraftErrorCode;
export const AD_REVIEW_LIMITS = Object.freeze({reason: 1000, minimumReason: 10, page: 20, responseBytes: 131072});
export type AdReviewStatus = "pending" | "needs_changes" | "approved" | "stale";
export type AdReview = Readonly<{id: string; version: string; draftRevision: string; draftId: string; contentRevision: string;
  status: AdReviewStatus; submittedAt: number; decidedAt: number | null; reason: string | null;
  linkCheck: "not_configured"; publishable: false}>;
export type AdReviewOwnerRead = Readonly<{review: AdReview | null; currentRevision: string | null}>;
export type AdReviewOwnerResult = AdReviewOwnerRead;
export type AdReviewCursor = Readonly<{submittedAt: number; id: string}>;
export type AdReviewQueueItem = Readonly<{review: AdReview; identityId: string; advertiserName: string;
  countryCode: string; surface: "products" | "services" | "jobs"; scope: "country" | "local"}>;
export type AdReviewQueue = Readonly<{items: readonly AdReviewQueueItem[]; nextCursor: AdReviewCursor | null}>;
export type AdReviewDetail = Readonly<{review: AdReview; record: AdDraftRecord | null; identityId: string}>;
export type AdReviewMutation = Readonly<{outcome: "applied" | "replayed" | "existing"; review: AdReview}>;
export type AdReviewSubmit = AdDraftActor & Readonly<{revision: string; draftId: string; contentRevision: string; requestId: string}>;
export type AdReviewList = AdDraftActor & Readonly<{cursor: AdReviewCursor | null}>;
export type AdReviewDetailRequest = AdDraftActor & Readonly<{reviewId: string}>;
export type AdReviewDecision = AdReviewDetailRequest & Readonly<{expectedVersion: string; decision: "approved" | "needs_changes";
  reason: string | null; requestId: string}>;
export type AdReviewPhotoRequest = AdReviewDetailRequest & Readonly<{expectedVersion: string; photoId: string}>;
export const copyAdReviewRead = copyAdDraftRead;
const actor = (r: Record<string, unknown>) => copyAdDraftRead({expectedUserId: r.expectedUserId, expectedIdentityId: r.expectedIdentityId});
export function validAdReviewReason(value: unknown): value is string {
  return typeof value === "string" && value === value.trim() && value.length >= AD_REVIEW_LIMITS.minimumReason
    && value.length <= AD_REVIEW_LIMITS.reason && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value);
}
/** Approval may have no explanation. Existing bounded approval notes remain readable. */
export function validAdReviewDecisionReason(decision: unknown, reason: unknown): reason is string | null {
  return decision === "approved" ? reason === null || validAdReviewReason(reason)
    : decision === "needs_changes" && validAdReviewReason(reason);
}
export function parseAdReviewCursor(value: unknown, code: AdDraftErrorCode = "input"): AdReviewCursor | null {
  if (value === null) return null;
  const r = adDraftRecord(value, ["submittedAt", "id"], code);
  if (!adDraftUuid(r.id) || !Number.isSafeInteger(r.submittedAt) || Number(r.submittedAt) < 0
    || !Number.isFinite(new Date(Number(r.submittedAt)).getTime())) return adDraftFail(code);
  return Object.freeze({submittedAt: Number(r.submittedAt), id: r.id});
}
export function copyAdReviewSubmit(value: unknown): AdReviewSubmit {
  const r = adDraftRecord(value, [...AD_ACTOR_KEYS, "revision", "draftId", "contentRevision", "requestId"]), a = actor(r);
  if (![r.revision, r.draftId, r.contentRevision, r.requestId].every(adDraftUuid)) return adDraftFail("input");
  return Object.freeze({...a, revision: r.revision, draftId: r.draftId, contentRevision: r.contentRevision, requestId: r.requestId}) as AdReviewSubmit;
}
export function copyAdReviewList(value: unknown): AdReviewList {
  const r = adDraftRecord(value, [...AD_ACTOR_KEYS, "cursor"]);
  return Object.freeze({...actor(r), cursor: parseAdReviewCursor(r.cursor)});
}
export function copyAdReviewDetail(value: unknown): AdReviewDetailRequest {
  const r = adDraftRecord(value, [...AD_ACTOR_KEYS, "reviewId"]);
  if (!adDraftUuid(r.reviewId)) return adDraftFail("input");
  return Object.freeze({...actor(r), reviewId: r.reviewId});
}
export function copyAdReviewDecision(value: unknown): AdReviewDecision {
  const r = adDraftRecord(value, [...AD_ACTOR_KEYS, "reviewId", "expectedVersion", "decision", "reason", "requestId"]);
  if (![r.reviewId, r.expectedVersion, r.requestId].every(adDraftUuid) || r.expectedVersion === r.requestId
    || !validAdReviewDecisionReason(r.decision, r.reason)) return adDraftFail("input");
  return Object.freeze({...r, ...actor(r)}) as AdReviewDecision;
}
export function copyAdReviewPhoto(value: unknown): AdReviewPhotoRequest {
  const r = adDraftRecord(value, [...AD_ACTOR_KEYS, "reviewId", "expectedVersion", "photoId"]);
  if (![r.reviewId, r.expectedVersion, r.photoId].every(adDraftUuid)) return adDraftFail("input");
  return Object.freeze({...r, ...actor(r)}) as AdReviewPhotoRequest;
}
