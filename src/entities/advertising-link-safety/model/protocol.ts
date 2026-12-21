import {AD_ACTOR_KEYS, adDraftFail, adDraftRecord, adDraftUuid, copyAdDraftRead,
  type AdDraftActor} from "../../advertising-draft/model/protocol";

export const AD_LINK_SAFETY_POLICY_VERSION = "web-risk-lookup-v1";
export const AD_LINK_SAFETY_NO_MATCH_TTL_MS = 3600000;
export const AD_LINK_SAFETY_THREAT_TYPES = Object.freeze(["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE"] as const);
export const AD_LINK_SAFETY_ERRORS = Object.freeze(["provider_unavailable", "provider_failed", "invalid_result", "invalid_url", "timeout", "interrupted", "stale"] as const);
export type AdLinkSafetyThreatType = typeof AD_LINK_SAFETY_THREAT_TYPES[number];
export type AdLinkSafetyError = typeof AD_LINK_SAFETY_ERRORS[number];
export type AdLinkSafetyMode = "owner" | "admin";
export type AdLinkSafetyResult = Readonly<{verdict: "no_known_threats" | "threat_detected";
  threatTypes: readonly AdLinkSafetyThreatType[]; checkedAt: number; expiresAt: number}>;
export type AdLinkSafetyJob = Readonly<{id: string; reviewId: string; draftRevision: string; policyVersion: string;
  state: "running" | "completed" | "failed" | "stale" | "unknown"; createdAt: number; finishedAt: number | null; retryAt: number | null;
  result: AdLinkSafetyResult | null; error: AdLinkSafetyError | null; source: "lookup" | "cache"}>;
export type AdLinkSafetyStoredRead = Readonly<{reviewId: string; reviewVersion: string; draftRevision: string;
  check: AdLinkSafetyJob | null; scope: "submitted_url_only"; publishable: false}>;
export type AdLinkSafetyRead = AdLinkSafetyStoredRead & Readonly<{configured: boolean}>;
export type AdLinkSafetyReadRequest = AdDraftActor & Readonly<{reviewId: string; expectedVersion: string}>;
export type AdLinkSafetyCheck = AdLinkSafetyReadRequest & Readonly<{requestId: string}>;
export type AdLinkSafetyClaim = Readonly<{outcome: "claimed" | "existing" | "limited"; job: AdLinkSafetyJob | null}>;
const timestamp = (v: unknown): v is number => Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) <= 8640000000000000;
const has = (values: readonly string[], v: unknown): v is string => typeof v === "string" && values.includes(v);
function bind(r: Record<string, unknown>): AdLinkSafetyReadRequest {
  const actor = copyAdDraftRead({expectedUserId: r.expectedUserId, expectedIdentityId: r.expectedIdentityId});
  if (!adDraftUuid(r.reviewId) || !adDraftUuid(r.expectedVersion)) return adDraftFail("input");
  return Object.freeze({...actor, reviewId: r.reviewId, expectedVersion: r.expectedVersion});
}
export function copyAdLinkSafetyRead(value: unknown): AdLinkSafetyReadRequest {
  return bind(adDraftRecord(value, [...AD_ACTOR_KEYS, "reviewId", "expectedVersion"]));
}
export function copyAdLinkSafetyCheck(value: unknown): AdLinkSafetyCheck {
  const r = adDraftRecord(value, [...AD_ACTOR_KEYS, "reviewId", "expectedVersion", "requestId"]);
  if (!adDraftUuid(r.requestId)) return adDraftFail("input");
  return Object.freeze({...bind(r), requestId: r.requestId});
}
/** A historical result may be expired. Consumers must check expiresAt before
 * displaying either an active warning or a current no-match conclusion. */
export function parseAdLinkSafetyResult(value: unknown): AdLinkSafetyResult {
  const r = adDraftRecord(value, ["verdict", "threatTypes", "checkedAt", "expiresAt"], "outcome_unknown");
  if (!has(["no_known_threats", "threat_detected"], r.verdict) || !timestamp(r.checkedAt) || !timestamp(r.expiresAt)
    || r.expiresAt <= r.checkedAt || !Array.isArray(r.threatTypes) || r.threatTypes.length > 3
    || r.threatTypes.some(v => !has(AD_LINK_SAFETY_THREAT_TYPES, v)) || new Set(r.threatTypes).size !== r.threatTypes.length
    || r.verdict === "no_known_threats" && (r.threatTypes.length !== 0 || r.expiresAt !== r.checkedAt + AD_LINK_SAFETY_NO_MATCH_TTL_MS)
    || r.verdict === "threat_detected" && r.threatTypes.length === 0) return adDraftFail("outcome_unknown");
  const threats = AD_LINK_SAFETY_THREAT_TYPES.filter(v => (r.threatTypes as unknown[]).includes(v));
  return Object.freeze({verdict: r.verdict as AdLinkSafetyResult["verdict"], threatTypes: Object.freeze(threats), checkedAt: r.checkedAt, expiresAt: r.expiresAt});
}
export function parseAdLinkSafetyJob(value: unknown): AdLinkSafetyJob {
  const r = adDraftRecord(value, ["id", "reviewId", "draftRevision", "policyVersion", "state", "createdAt", "finishedAt", "retryAt", "result", "error", "source"], "outcome_unknown");
  if (![r.id, r.reviewId, r.draftRevision].every(adDraftUuid) || r.policyVersion !== AD_LINK_SAFETY_POLICY_VERSION
    || !has(["running", "completed", "failed", "stale", "unknown"], r.state) || !has(["lookup", "cache"], r.source)
    || !timestamp(r.createdAt) || r.finishedAt !== null && (!timestamp(r.finishedAt) || r.finishedAt < r.createdAt)
    || r.retryAt !== null && (!timestamp(r.retryAt) || r.retryAt < r.createdAt)
    || r.error !== null && !has(AD_LINK_SAFETY_ERRORS, r.error)) return adDraftFail("outcome_unknown");
  const result = r.result === null ? null : parseAdLinkSafetyResult(r.result);
  if (r.state === "running" && (r.finishedAt !== null || result !== null || r.error !== null || r.source !== "lookup")
    || r.state === "completed" && (r.finishedAt === null || !result || r.error !== null || r.retryAt !== null)
    || r.state === "failed" && (r.finishedAt === null || result !== null || !["provider_unavailable", "invalid_result", "invalid_url"].includes(String(r.error)))
    || r.state === "stale" && (r.finishedAt === null || result !== null || r.error !== "stale" || r.retryAt !== null)
    || r.state === "unknown" && (result !== null || !["interrupted", "timeout", "provider_failed"].includes(String(r.error)) || r.source !== "lookup")
    || r.source === "cache" && r.state !== "completed" && r.state !== "stale") return adDraftFail("outcome_unknown");
  if (result && (result.checkedAt > Number(r.finishedAt) + 30000
    || r.source === "lookup" && result.checkedAt < r.createdAt - 30000)) return adDraftFail("outcome_unknown");
  return Object.freeze({id: r.id as string, reviewId: r.reviewId as string, draftRevision: r.draftRevision as string,
    policyVersion: r.policyVersion, state: r.state as AdLinkSafetyJob["state"], createdAt: r.createdAt,
    finishedAt: r.finishedAt as number | null, retryAt: r.retryAt as number | null,
    result, error: r.error as AdLinkSafetyError | null, source: r.source as "lookup" | "cache"});
}
export function parseAdLinkSafetyStoredRead(value: unknown): AdLinkSafetyStoredRead {
  const r = adDraftRecord(value, ["reviewId", "reviewVersion", "draftRevision", "check", "scope", "publishable"], "outcome_unknown");
  if (![r.reviewId, r.reviewVersion, r.draftRevision].every(adDraftUuid) || r.scope !== "submitted_url_only" || r.publishable !== false)
    return adDraftFail("outcome_unknown");
  const check = r.check === null ? null : parseAdLinkSafetyJob(r.check);
  if (check && (check.reviewId !== r.reviewId || check.draftRevision !== r.draftRevision)) return adDraftFail("outcome_unknown");
  return Object.freeze({reviewId: r.reviewId as string, reviewVersion: r.reviewVersion as string,
    draftRevision: r.draftRevision as string, check, scope: r.scope, publishable: false});
}
export function parseAdLinkSafetyRead(value: unknown): AdLinkSafetyRead {
  const r = adDraftRecord(value, ["reviewId", "reviewVersion", "draftRevision", "check", "scope", "publishable", "configured"], "outcome_unknown");
  if (typeof r.configured !== "boolean") return adDraftFail("outcome_unknown");
  const {configured, ...stored} = r;
  return Object.freeze({...parseAdLinkSafetyStoredRead(stored), configured});
}
export function parseAdLinkSafetyClaim(value: unknown): AdLinkSafetyClaim {
  const r = adDraftRecord(value, ["outcome", "job"], "outcome_unknown");
  if (!has(["claimed", "existing", "limited"], r.outcome)) return adDraftFail("outcome_unknown");
  const job = r.job === null ? null : parseAdLinkSafetyJob(r.job);
  if (r.outcome === "limited" ? job !== null : !job) return adDraftFail("outcome_unknown");
  if (r.outcome === "claimed" && (job!.state !== "running" || job!.source !== "lookup")) return adDraftFail("outcome_unknown");
  return Object.freeze({outcome: r.outcome as AdLinkSafetyClaim["outcome"], job});
}
