import { readOrdinaryPublicationResult } from "./ordinaryPublicationResult";

/** Restore is read-only. One transient read/lock refusal gets one short retry,
 * within a shared eight-second deadline; no interval or publication retry. */
export function readRestoredOrdinaryPublication<T>(
  read: (signal: AbortSignal) => Promise<T>, signal: AbortSignal,
): Promise<T> {
  return readOrdinaryPublicationResult(async activeSignal => {
    try { return await read(activeSignal); }
    catch (error) {
      const code = error instanceof Error ? error.message : "";
      if (activeSignal.aborted || !["outcome_unknown", "private_upload_outcome_unknown", "busy_elsewhere"].includes(code)) throw error;
      await new Promise<void>((resolve, reject) => {
        const abort = () => { clearTimeout(timer); reject(new Error("context_changed")); };
        const timer = setTimeout(() => { activeSignal.removeEventListener("abort", abort); resolve(); }, 250);
        activeSignal.addEventListener("abort", abort, {once: true});
        if (activeSignal.aborted) abort();
      });
      if (activeSignal.aborted) throw new Error("context_changed");
      return read(activeSignal);
    }
  }, signal);
}
