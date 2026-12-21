import "server-only";
import type {AdReviewMutation, AdReviewSubmit} from "../../entities/advertising-review/model/protocol";
import type {AdReviewAiService} from "./service";
export type AdReviewAfter = (work: () => Promise<void>) => void;
export type AdReviewSubmitted = (token: string, command: AdReviewSubmit, result: AdReviewMutation,
  requestSignal: AbortSignal, requestStartedAt: number) => Promise<void>;

/** Durable reservation first, bounded Next after() work second. A scheduling or
 * provider interruption never opens a timed retry window or blocks manual review. */
export function createAdReviewAutomatic(service: AdReviewAiService, schedule: AdReviewAfter): AdReviewSubmitted {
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
          // A running reservation remains visible. Do not retry unknown cost or
          // leak prompts, provider messages, private media or credentials in logs.
        } finally {clearTimeout(timeout); work.abort();}
      });
    } catch {
      // Review submission already succeeded. Manual review remains usable when
      // AI configuration, budget, authorization or scheduling is unavailable.
    } finally {clearTimeout(timer); requestSignal.removeEventListener("abort", abort); prepare.abort();}
  };
}
