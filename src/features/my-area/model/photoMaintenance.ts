import { parseListingCleanupContinuation, parseListingCleanupSummary,
  type ListingCleanupSummary } from "../../../entities/listing/model/listingCleanupContinuation";
import { publicationRecoveryDetail, type PublicationRecoveryDetail } from "../../../entities/listing/model/publicationRecovery";
import type { UploadCleanupReport } from "../../../entities/listing/model/uploadCleanupReport";

export type PhotoMaintenanceView = Readonly<{
  phase: "reading" | "working" | "done" | "paused" | "attention" | "error";
  summary: ListingCleanupSummary | null;
  cleanup: UploadCleanupReport | null;
  failure?: PublicationRecoveryDetail;
}>;
type Dependencies = Readonly<{
  read: (signal: AbortSignal) => Promise<unknown>;
  continue: (signal: AbortSignal) => Promise<unknown>;
  available: () => boolean;
}>;
export const MAX_PHOTO_MAINTENANCE_PASSES = 3;
export const hasPhotoMaintenance = (value: ListingCleanupSummary): boolean =>
  value.pending > 0 || value.blocked > 0 || value.needs_attention > 0;

/** Read stays read-only. Another pass needs confirmed progress AND a fresh
 * summary. An unknown response never grants an automatic retry. Every pass
 * uses the existing server claim, delete proof and recording safeguards. */
export async function maintainListingPhotos(deps: Dependencies, signal: AbortSignal,
    update: (view: PhotoMaintenanceView) => void): Promise<void> {
  let summary: ListingCleanupSummary | null = null, cleanup: UploadCleanupReport | null = null;
  const emit = (phase: PhotoMaintenanceView["phase"], failure?: PublicationRecoveryDetail) => {
    if (!signal.aborted) update({ phase, summary, cleanup, ...(failure ? { failure } : {}) });
  };
  try {
    if (signal.aborted) return;
    emit("reading");
    summary = parseListingCleanupSummary(await deps.read(signal));
    if (signal.aborted) return;
    if (!summary) throw new Error("publication_response");
    for (let pass = 0; pass < MAX_PHOTO_MAINTENANCE_PASSES && summary.pending > 0; pass++) {
      if (signal.aborted) return;
      if (!deps.available()) { emit("paused"); return; }
      emit("working");
      const result = parseListingCleanupContinuation(await deps.continue(signal));
      if (signal.aborted) return;
      if (!result) throw new Error("publication_response");
      summary = result.summary;
      cleanup = result.cleanup;
      if (!hasPhotoMaintenance(summary)) { emit("done"); return; }
      // Earlier progress must not hide a later uncertain claim/delete/record.
      // These account-level stops occur between completed worker operations.
      const cleanStop = cleanup.stop.scope === "account" && cleanup.stop.stage === "pass"
        && ["complete", "object_limit", "work_deadline", "pass_deadline"].includes(cleanup.stop.outcome);
      if (cleanup.confirmed.total === 0 || !cleanStop) { emit("attention"); return; }
    }
    emit(hasPhotoMaintenance(summary) ? "attention" : "done");
  } catch (error) {
    emit("error", publicationRecoveryDetail(error, "status"));
  }
}
