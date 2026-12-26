import {AD_ACTOR_KEYS, adDraftFail, adDraftRecord, adDraftUuid, copyAdDraftRead,
  type AdDraftActor} from "../../advertising-draft/model/protocol";
import {isAdReviewLanguage, type AdReviewLanguage, type AdReviewReasonBundle} from "../../advertising-review/model/languages";

export const AD_REVIEW_AI_POLICY_VERSION = "selqiro-ad-review-assist-20261226-v3";
// Translation inputs and instructions are unchanged. Keep existing reservations.
export const AD_REVIEW_AI_COMPOSITION_POLICY_VERSION = "selqiro-ad-review-assist-20261221-v2";
export const AD_REVIEW_AI_IMAGE_VIEWS = Object.freeze(["original", "mobile_original", "desktop", "mobile"] as const);
export const AD_REVIEW_AI_FINDING_VIEWS = Object.freeze([...AD_REVIEW_AI_IMAGE_VIEWS, "text"] as const);
export const AD_REVIEW_AI_POLICY_CODES = Object.freeze(["unreadable_text", "cropped_text", "political", "violence",
  "fraud_or_illegal", "weapons", "gambling", "adult", "high_risk_investment", "claim_needs_clarification"] as const);
export const AD_REVIEW_AI_REASON_CODES = Object.freeze([...AD_REVIEW_AI_POLICY_CODES, "other"] as const);
export type AdReviewAiPolicyCode = typeof AD_REVIEW_AI_POLICY_CODES[number];
export type AdReviewAiReasonCode = typeof AD_REVIEW_AI_REASON_CODES[number];
export type AdReviewAiSourceLanguage = "et" | "en";
export type AdReviewAiFinding = Readonly<{code: AdReviewAiPolicyCode; view: typeof AD_REVIEW_AI_FINDING_VIEWS[number];
  evidence: string; explanationEt: string; suggestionEt: string}>;
export type AdReviewAiAnalysis = Readonly<{languageCodes: readonly string[]; extractedText: string; translationEt: string;
  summaryEt: string; verdict: "no_issues" | "attention" | "incomplete"; findings: readonly AdReviewAiFinding[];
  uncertaintiesEt: readonly string[]}>;
export type AdReviewAiComposition = AdReviewReasonBundle & Readonly<{reasonCode: AdReviewAiReasonCode}>;
export type AdReviewAiError = "provider_unavailable" | "provider_failed" | "invalid_result" | "timeout" | "interrupted" | "stale";
export type AdReviewAiJob = Readonly<{id: string; kind: "analysis" | "composition"; reviewId: string; reviewVersion: string;
  state: "running" | "completed" | "failed" | "stale"; createdAt: number; finishedAt: number | null;
  policyVersion: string; model: string; result: AdReviewAiAnalysis | AdReviewAiComposition | null; error: AdReviewAiError | null}>;
export type AdReviewAiStoredRead = Readonly<{reviewId: string; reviewVersion: string; analysis: AdReviewAiJob | null; composition: AdReviewAiJob | null}>;
export type AdReviewAiRead = AdReviewAiStoredRead & Readonly<{configured: boolean}>;
export type AdReviewAiReadRequest = AdDraftActor & Readonly<{reviewId: string; expectedVersion: string}>;
export type AdReviewAiAnalyze = AdReviewAiReadRequest & Readonly<{requestId: string}>;
export type AdReviewAiCompose = AdReviewAiAnalyze & Readonly<{reasonCode: AdReviewAiReasonCode; sourceText: string;
  sourceLanguage: AdReviewAiSourceLanguage; targetLanguage: AdReviewLanguage}>;
export type AdReviewAiUsage = Readonly<{inputTokens: number; outputTokens: number; totalTokens: number; durationMs: number}>;
export type AdReviewAiClaim = Readonly<{outcome: "claimed" | "existing" | "limited"; job: AdReviewAiJob | null}>;
export type AdReviewAiInput = Pick<AdReviewAiCompose, "reasonCode" | "sourceText" | "sourceLanguage" | "targetLanguage">;

export const AD_REVIEW_AI_ERRORS: readonly AdReviewAiError[] = Object.freeze(["provider_unavailable", "provider_failed", "invalid_result", "timeout", "interrupted", "stale"]);
const actor = (r: Record<string, unknown>) => copyAdDraftRead({expectedUserId: r.expectedUserId, expectedIdentityId: r.expectedIdentityId});
function bind(r: Record<string, unknown>): AdReviewAiReadRequest {
  if (!adDraftUuid(r.reviewId) || !adDraftUuid(r.expectedVersion)) return adDraftFail("input");
  return Object.freeze({...actor(r), reviewId: r.reviewId, expectedVersion: r.expectedVersion});
}
export function copyAdReviewAiRead(value: unknown): AdReviewAiReadRequest {
  return bind(adDraftRecord(value, [...AD_ACTOR_KEYS, "reviewId", "expectedVersion"]));
}
export function copyAdReviewAiAnalyze(value: unknown): AdReviewAiAnalyze {
  const r = adDraftRecord(value, [...AD_ACTOR_KEYS, "reviewId", "expectedVersion", "requestId"]);
  if (!adDraftUuid(r.requestId)) return adDraftFail("input");
  return Object.freeze({...bind(r), requestId: r.requestId});
}
export function copyAdReviewAiCompose(value: unknown): AdReviewAiCompose {
  const r = adDraftRecord(value, [...AD_ACTOR_KEYS, "reviewId", "expectedVersion", "requestId", "reasonCode", "sourceText", "sourceLanguage", "targetLanguage"]);
  if (!adDraftUuid(r.requestId) || typeof r.reasonCode !== "string" || !(AD_REVIEW_AI_REASON_CODES as readonly string[]).includes(r.reasonCode)
    || typeof r.sourceText !== "string" || r.sourceText.length > 1000 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(r.sourceText)
    || r.sourceLanguage !== "et" && r.sourceLanguage !== "en" || !isAdReviewLanguage(r.targetLanguage)
    || r.sourceText.trim().length > 0 && r.sourceText.trim().length < 10 || !r.sourceText.trim() && r.reasonCode === "other") return adDraftFail("input");
  return Object.freeze({...bind(r), requestId: r.requestId, reasonCode: r.reasonCode as AdReviewAiReasonCode,
    sourceText: r.sourceText.trim(), sourceLanguage: r.sourceLanguage, targetLanguage: r.targetLanguage});
}
export {parseAdReviewAiRead, parseAdReviewAiStoredRead, parseAdReviewAiJob, parseAdReviewAiAnalysis,
  parseAdReviewAiComposition, parseAdReviewAiClaim} from "./readers";
export {adReviewReasonTemplate} from "./templates";
