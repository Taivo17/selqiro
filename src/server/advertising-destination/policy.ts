import "server-only";
import {adDraftRecord, adDraftUuid} from "../../entities/advertising-draft/model/protocol";
import {parseAdLinkSafetyRead} from "../../entities/advertising-link-safety/model/protocol";
import {resolveAdLocation, reviewDestinationTarget} from "../../entities/advertising-draft/model/reviewDestination";

export const AD_DESTINATION_POLICY = "ad-destination-v1" as const;
export const MAX_AD_REDIRECTS = 3;
export const MAX_TRACE_AGE_MS = 10 * 60 * 1000;
const redirects = new Set([301, 302, 303, 307, 308]);

export type SavedAdDestination = Readonly<{
  reviewId: string; reviewVersion: string; draftRevision: string; destinationUrl: string;
}>;
export type AdDestinationTrace = Readonly<{
  policy: typeof AD_DESTINATION_POLICY; checkId: string; observedAt: number;
  responses: readonly Readonly<{url: string; status: number; location: string | null}>[];
}>;
type Reason = "invalid_destination" | "changed_review" | "lookup_required" | "threat_reported"
  | "trace_required" | "invalid_trace" | "stale_trace" | "target_mismatch" | "unsupported_response"
  | "invalid_location" | "origin_changed" | "redirect_loop" | "too_many_redirects"
  | "redirect_checks_required" | "landing_review_required";
export type AdDestinationAssessment = Readonly<{
  reason: Reason; redirectCount: number; publishable: false; canNavigate: false;
}>;

function verdict(reason: Reason, redirectCount = 0): AdDestinationAssessment {
  return Object.freeze({reason, redirectCount, publishable: false, canNavigate: false});
}

// A fragment does not identify a different HTTP resource. A bounded chain
// also limits aliases whose equivalence depends on a particular web server.
function resource(url: URL) {
  return url.href.split("#", 1)[0];
}

function assessTrace(target: string, responses: unknown): AdDestinationAssessment {
  if (!Array.isArray(responses) || !responses.length) return verdict("trace_required");
  if (responses.length > MAX_AD_REDIRECTS + 1) return verdict("too_many_redirects");
  let expected = target;
  const first = new URL(target);
  const seen = new Set([resource(first)]);
  for (let i = 0; i < responses.length; i++) {
    const item = adDraftRecord(responses[i], ["url", "status", "location"]);
    if (item.url !== expected) return verdict("target_mismatch", i);
    if (item.status === 200) {
      if (item.location !== null || i !== responses.length - 1) return verdict("invalid_trace", i);
      return verdict(i ? "redirect_checks_required" : "landing_review_required", i);
    }
    if (typeof item.status !== "number" || !redirects.has(item.status)) return verdict("unsupported_response", i);
    if (i === MAX_AD_REDIRECTS) return verdict("too_many_redirects", i);
    const next = resolveAdLocation(new URL(expected), item.location);
    if (!next) return verdict("invalid_location", i);
    if (next.origin !== first.origin) return verdict("origin_changed", i);
    const key = resource(next);
    if (seen.has(key)) return verdict("redirect_loop", i);
    seen.add(key);
    expected = next.href;
  }
  return verdict("trace_required", responses.length);
}

/** For trusted server observations only. The current review, exact saved URL,
 * latest server read and clock come from the backend, never the browser.
 * No DNS, HTTP, Google lookup, persistence, approval or link opening here. */
export function assessAdDestination(saved: SavedAdDestination, lookup: unknown, trace: unknown,
  now: number): AdDestinationAssessment {
  try {
    const target = reviewDestinationTarget(saved.destinationUrl);
    if (!target) return verdict("invalid_destination");
    if (!Number.isSafeInteger(now) || now < 0 || !lookup) return verdict("lookup_required");
    const read = parseAdLinkSafetyRead(lookup);
    if (read.reviewId !== saved.reviewId || read.reviewVersion !== saved.reviewVersion
      || read.draftRevision !== saved.draftRevision) return verdict("changed_review");
    const job = read.check;
    if (!job || job.state !== "completed" || !job.result || job.finishedAt === null
      || job.finishedAt > now || job.result.checkedAt > now || job.result.expiresAt <= now) return verdict("lookup_required");
    if (job.result.verdict === "threat_detected") return verdict("threat_reported");
    if (!read.configured) return verdict("lookup_required");
    if (!trace) return verdict("trace_required");
    const record = adDraftRecord(trace, ["policy", "checkId", "observedAt", "responses"]);
    if (record.policy !== AD_DESTINATION_POLICY || !adDraftUuid(record.checkId) || record.checkId !== job.id
      || typeof record.observedAt !== "number" || !Number.isSafeInteger(record.observedAt)
      || record.observedAt < job.finishedAt || record.observedAt > now
      || now - record.observedAt >= MAX_TRACE_AGE_MS) return verdict("stale_trace");
    return assessTrace(target, record.responses);
  } catch {return verdict("invalid_trace");}
}
