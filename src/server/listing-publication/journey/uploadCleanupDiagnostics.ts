import "server-only";
import { parseUploadCleanupReport, UPLOAD_CLEANUP_BUDGETS, UPLOAD_CLEANUP_MAX_EVENTS,
  UPLOAD_CLEANUP_REPORT_FORMAT, UPLOAD_CLEANUP_REPORT_RELEASE,
  type UploadCleanupEvent, type UploadCleanupReport, type UploadCleanupScope, type UploadCleanupStop,
} from "../../../entities/listing/model/uploadCleanupReport";

export type UploadCleanupReportObserver = (report: UploadCleanupReport) => void;
export const cleanupElapsed = (start: number): number => Math.min(120000, Math.max(0, Math.floor(performance.now() - start)));

/** A single-use accumulator. Only the closed report is exposed to its observer. */
export function createUploadCleanupDiagnostics(onReport?: UploadCleanupReportObserver) {
  const startedUtc = Date.now(), started = performance.now(), events: UploadCleanupEvent[] = [];
  const counts = { source: 0, terminal: 0, total: 0 };
  let finished = false;
  return Object.freeze({
    event(scope: UploadCleanupScope, event: Omit<UploadCleanupEvent, "scope">) {
      if (!finished && events.length < UPLOAD_CLEANUP_MAX_EVENTS) events.push(Object.freeze({ scope, ...event }));
    },
    confirmed(scope: "source" | "terminal") {
      if (!finished && counts.total < 20) { counts[scope] += 1; counts.total += 1; }
    },
    finish(stop: UploadCleanupStop): UploadCleanupReport | null {
      if (finished) return null;
      finished = true;
      const elapsedMs = cleanupElapsed(started);
      // A wall-clock correction must not make an otherwise safe diagnostic invalid.
      const report = parseUploadCleanupReport({ format: UPLOAD_CLEANUP_REPORT_FORMAT,
        release: UPLOAD_CLEANUP_REPORT_RELEASE, startedAtUtc: new Date(startedUtc).toISOString(),
        finishedAtUtc: new Date(startedUtc + elapsedMs).toISOString(), budgets: UPLOAD_CLEANUP_BUDGETS,
        elapsedMs, confirmed: counts, stop, events });
      if (report && typeof onReport === "function") {
        try { onReport(report); } catch { /* Observing cannot change completed cleanup work. */ }
      }
      return report;
    },
  });
}

/** Coverage for a host without the narrowly configured cleanup executor. */
export function createUnavailableUploadCleanupReport(): UploadCleanupReport {
  return createUploadCleanupDiagnostics().finish({ scope: "account", stage: "pass", outcome: "executor_unavailable" })!;
}
