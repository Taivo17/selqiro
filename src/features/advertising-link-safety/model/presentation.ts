import type {AdLinkSafetyResult} from "../../../entities/advertising-link-safety/model/protocol";
import {LINK_CHECK_WAIT_MS, type LinkSafetyState} from "./session";

export type LinkSafetyNotice = "loading" | "checking" | "notConfigured" | "notChecked" | "clear" | "threat"
  | "expired" | "interrupted" | "failed" | "invalidUrl" | "loadFailed" | "checkFailed" | "unknown" | "stale" | "forbidden";
export type LinkSafetyPresentation = Readonly<{notice: LinkSafetyNotice; result: AdLinkSafetyResult | null; canCheck: boolean; recheck: boolean}>;

/** Expired reputation results are history, never a current warning or a current
 * assurance. The same predicate is used by the panel and clock-transition tests. */
export function linkSafetyPresentation(state: LinkSafetyState | null, now: number): LinkSafetyPresentation {
  const plain = (notice: LinkSafetyNotice, canCheck = false, recheck = false): LinkSafetyPresentation => ({notice, result: null, canCheck, recheck});
  if (!state || state.phase === "loading" || !Number.isFinite(now) || now <= 0) return plain("loading");
  if (state.phase === "checking") return plain("checking");
  if (state.error) return plain(state.error);
  if (state.pending) return plain("unknown");
  const value = state.value, job = value?.check;
  if (!value) return plain("loadFailed");
  if (!job) return plain(value.configured ? "notChecked" : "notConfigured", value.configured);
  if (job.state === "stale") return plain("stale");
  const retryReady = value.configured && (job.retryAt === null || now >= job.retryAt);
  if (job.state === "running" || job.state === "unknown") {
    const elapsed = now >= job.createdAt + LINK_CHECK_WAIT_MS;
    return plain(elapsed ? "interrupted" : "checking", elapsed && retryReady, true);
  }
  if (job.state === "failed") return job.error === "invalid_url" ? plain("invalidUrl") : plain("failed", retryReady, true);
  if (!job.result || job.result.expiresAt <= now) return plain("expired", value.configured, true);
  return {notice: job.result.verdict === "threat_detected" ? "threat" : "clear", result: job.result,
    canCheck: value.configured, recheck: true};
}
