import { readOrdinaryPublicationResult } from "./ordinaryPublicationResult";
import { publicationRecoveryDetail } from "../../../entities/listing/model/publicationRecovery";

/** Restore is read-only. At most two separately bounded reads and a short gap
 * let a timed-out first read release its lock before one recovery attempt.
 * There is no interval and no preparation, upload, publication or cancel retry. */
export async function readRestoredOrdinaryPublication<T>(
  read: (signal: AbortSignal) => Promise<T>, signal: AbortSignal,
): Promise<T> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try { return await readOrdinaryPublicationResult(read, signal); }
    catch (error) {
      const code = error instanceof Error ? error.message : "";
      const recovery = publicationRecoveryDetail(error, "status");
      if (attempt === 1 || signal.aborted || !["outcome_unknown", "private_upload_outcome_unknown", "busy_elsewhere"].includes(code)) throw error;
      if (!["unknown", "network_failure", "service_unavailable", "lock_busy", "auth_timeout"].includes(recovery.code)) throw error;
      await new Promise<void>((resolve, reject) => {
        const abort = () => { clearTimeout(timer); reject(new Error("context_changed")); };
        const timer = setTimeout(() => { signal.removeEventListener("abort", abort); resolve(); }, 250);
        signal.addEventListener("abort", abort, {once: true});
        if (signal.aborted) abort();
      });
      if (signal.aborted) throw new Error("context_changed");
    }
  }
  throw new Error("outcome_unknown");
}
