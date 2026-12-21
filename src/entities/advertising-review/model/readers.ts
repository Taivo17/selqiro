import {isLocationCountry} from "../../location/model/countries";
import {adDraftFail, adDraftRecord, adDraftUuid} from "../../advertising-draft/model/protocol";
import {parseAdDraftRecord} from "../../advertising-draft/model/readParsers";
import {isAdReviewLanguage, parseAdReviewReasonBundle} from "./languages";
import {AD_REVIEW_LIMITS, parseAdReviewCursor, validAdReviewReason,
  type AdReview, type AdReviewOwnerRead, type AdReviewDetail, type AdReviewMutation, type AdReviewQueue, type AdReviewQueueItem} from "./protocol";

const stamp = (value: unknown) => Number.isSafeInteger(value) && Number(value) >= 0 && Number.isFinite(new Date(Number(value)).getTime());
export function parseAdReview(value: unknown): AdReview {
  const hasLanguage = !!value && typeof value === "object" && Object.hasOwn(value, "communicationLanguage");
  const hasBundle = !!value && typeof value === "object" && Object.hasOwn(value, "reasonBundle");
  if (hasLanguage !== hasBundle) return adDraftFail("outcome_unknown");
  const r = adDraftRecord(value, ["id", "version", "draftRevision", "draftId", "contentRevision", "status", "submittedAt",
    "decidedAt", "reason", "linkCheck", "publishable", ...(hasLanguage ? ["communicationLanguage", "reasonBundle"] : [])], "outcome_unknown");
  const language = hasLanguage ? r.communicationLanguage : null;
  const bundle = hasBundle ? parseAdReviewReasonBundle(r.reasonBundle, "outcome_unknown") : null;
  if (language !== null && !isAdReviewLanguage(language) || bundle && (r.reason !== bundle.translatedText
    || !["needs_changes", "stale"].includes(String(r.status)) || language !== null && language !== bundle.targetLanguage)) return adDraftFail("outcome_unknown");
  if (![r.id, r.version, r.draftRevision, r.draftId, r.contentRevision].every(adDraftUuid)
    || typeof r.status !== "string" || !["pending", "needs_changes", "approved", "stale"].includes(r.status) || !stamp(r.submittedAt)
    || r.linkCheck !== "not_configured" || r.publishable !== false) return adDraftFail("outcome_unknown");
  const decided = r.decidedAt !== null || r.reason !== null;
  const reasonValid = r.reason === null ? r.status === "approved" || r.status === "stale" : validAdReviewReason(r.reason);
  if (decided && (!stamp(r.decidedAt) || Number(r.decidedAt) < Number(r.submittedAt) || !reasonValid || r.version === r.id)
    || !decided && r.version !== r.id
    || r.status === "pending" && decided || ["needs_changes", "approved"].includes(String(r.status)) && !decided)
    return adDraftFail("outcome_unknown");
  return Object.freeze({...r, communicationLanguage: language, reasonBundle: bundle}) as AdReview;
}
export function parseAdReviewOwnerRead(value: unknown): AdReviewOwnerRead {
  const r = adDraftRecord(value, ["review", "currentRevision"], "outcome_unknown");
  if (r.currentRevision !== null && !adDraftUuid(r.currentRevision)) return adDraftFail("outcome_unknown");
  const review = r.review === null ? null : parseAdReview(r.review);
  if (review && review.status !== "stale" && review.draftRevision !== r.currentRevision) return adDraftFail("outcome_unknown");
  return Object.freeze({review, currentRevision: r.currentRevision as string | null});
}
export const parseAdReviewOwner = parseAdReviewOwnerRead;
export function parseAdReviewMutation(value: unknown): AdReviewMutation {
  const r = adDraftRecord(value, ["outcome", "review"], "outcome_unknown");
  if (typeof r.outcome !== "string" || !["applied", "replayed", "existing"].includes(r.outcome)) return adDraftFail("outcome_unknown");
  return Object.freeze({outcome: r.outcome as AdReviewMutation["outcome"], review: parseAdReview(r.review)});
}
export function parseAdReviewDetail(value: unknown): AdReviewDetail {
  const r = adDraftRecord(value, ["review", "record", "identityId"], "outcome_unknown"), review = parseAdReview(r.review);
  if (!adDraftUuid(r.identityId)) return adDraftFail("outcome_unknown");
  const record = parseAdDraftRecord(r.record);
  if (review.status === "stale" ? record !== null : !record?.draft || !record.draft.photo
    || record.revision !== review.draftRevision || record.draft.draftId !== review.draftId
    || record.draft.contentRevision !== review.contentRevision) return adDraftFail("outcome_unknown");
  return Object.freeze({review, record, identityId: r.identityId});
}
export function parseAdReviewQueue(value: unknown): AdReviewQueue {
  const r = adDraftRecord(value, ["items", "nextCursor"], "outcome_unknown");
  if (!Array.isArray(r.items) || r.items.length > AD_REVIEW_LIMITS.page) return adDraftFail("outcome_unknown");
  const ids = new Set<string>();
  const items = r.items.map((value): AdReviewQueueItem => {
    const item = adDraftRecord(value, ["review", "identityId", "advertiserName", "countryCode", "surface", "scope"], "outcome_unknown");
    const review = parseAdReview(item.review);
    if (review.status !== "pending" || ids.has(review.id) || !adDraftUuid(item.identityId)
      || typeof item.advertiserName !== "string" || !item.advertiserName.trim() || item.advertiserName.length > 80
      || !isLocationCountry(item.countryCode) || typeof item.surface !== "string" || !["products", "services", "jobs"].includes(item.surface)
      || (item.scope !== "country" && item.scope !== "local")) return adDraftFail("outcome_unknown");
    ids.add(review.id);
    return Object.freeze({...item, review}) as AdReviewQueueItem;
  });
  for (let i = 1; i < items.length; i++) {
    const a = items[i - 1].review, b = items[i].review;
    if (a.submittedAt > b.submittedAt || a.submittedAt === b.submittedAt && a.id >= b.id) return adDraftFail("outcome_unknown");
  }
  const nextCursor = parseAdReviewCursor(r.nextCursor, "outcome_unknown"), last = items.at(-1)?.review;
  if (nextCursor && (!last || nextCursor.id !== last.id || nextCursor.submittedAt !== last.submittedAt)) return adDraftFail("outcome_unknown");
  return Object.freeze({items: Object.freeze(items), nextCursor});
}
