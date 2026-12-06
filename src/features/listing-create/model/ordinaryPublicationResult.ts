/** One read-only reconciliation after an uncertain final reply. This deadline
 * does not establish whether the earlier publication committed or rolled back. */
export async function readOrdinaryPublicationResult<T>(
  read: (signal: AbortSignal) => Promise<T>, signal: AbortSignal,
): Promise<T> {
  if (signal.aborted) throw new Error("context_changed");
  const controller = new AbortController();
  let rejectDeadline: (error: Error) => void = () => {};
  const deadline = new Promise<never>((_, reject) => { rejectDeadline = reject; });
  const abort = () => { rejectDeadline(new Error("context_changed")); controller.abort(); };
  signal.addEventListener("abort", abort, {once: true});
  const timer = setTimeout(() => {
    rejectDeadline(new PublicationRecoveryError("outcome_unknown", {
      code: "status_timeout", stage: "status", statusReport: publicationStatusTransportFailure("read_deadline"),
    })); controller.abort();
  }, PUBLICATION_STATUS_READ_BUDGET.totalMs);
  try {
    if (signal.aborted) abort();
    return await Promise.race([read(controller.signal), deadline]);
  } finally {
    clearTimeout(timer); signal.removeEventListener("abort", abort); controller.abort();
  }
}
import { PUBLICATION_STATUS_READ_BUDGET } from "../../../shared/config/publicationStatusReadBudget";
import { PublicationRecoveryError } from "../../../entities/listing/model/publicationRecovery";
import { publicationStatusTransportFailure } from "../../../entities/listing/model/publicationStatusFailure";

