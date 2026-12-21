import "server-only";
import type {AdReviewAfter, AdReviewSubmitted} from "../advertising-review-ai/automatic";
import type {AdLinkSafetyService} from "./service";

/** Reserve before Next after(); only a newly applied submission starts work.
 * Read/render, duplicate submission, scheduling failure and timeout never retry. */
export function createAdLinkSafetyAutomatic(service: AdLinkSafetyService, schedule: AdReviewAfter): AdReviewSubmitted {
  return async (token, command, result, requestSignal, requestStartedAt) => {
    if (requestSignal.aborted || result.outcome !== "applied" || result.review.status !== "pending" || Date.now() - requestStartedAt > 10000) return;
    const prepare = new AbortController(), abort = () => prepare.abort();
    requestSignal.addEventListener("abort", abort, {once: true});
    const timer = setTimeout(abort, 2500);
    try {
      const task = await service.prepareAutomatic(token, {expectedUserId: command.expectedUserId,
        expectedIdentityId: command.expectedIdentityId}, result.review, prepare.signal);
      if (!task || prepare.signal.aborted) return;
      schedule(async () => {
        const work = new AbortController(), timeout = setTimeout(() => work.abort(), 40000);
        try {await task.run(work.signal);} catch {
          // Keep the reservation and private error state. Do not log the URL,
          // credentials or provider exception. A later explicit check is bounded.
        } finally {clearTimeout(timeout); work.abort();}
      });
    } catch {
      // The submitted creative remains saved for manual content review.
    } finally {clearTimeout(timer); requestSignal.removeEventListener("abort", abort); prepare.abort();}
  };
}
