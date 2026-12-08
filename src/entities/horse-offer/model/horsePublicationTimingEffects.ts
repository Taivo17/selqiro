import type { HorsePublicationDeps, HorsePublicationView } from "./horsePublicationSession";
import { HorsePublicationTiming } from "./horsePublicationTiming";
import type { HorsePublicationClientStage, HorsePublicationTimingOutcome } from "./horsePublicationTimingReport";
import { timePhotoPreparationTask, type PhotoPreparationObserver } from "../../../shared/media/photoPreparationTiming";

const stages: Readonly<Record<string, HorsePublicationClientStage>> = Object.freeze({
  prepare: "prepare", status: "status", publish: "publish", "image-prepare": "image_prepare",
  "image-verify": "image_verify", "owner-read": "owner_read",
});
/** Observes existing effects once. Does not prepare earlier, flush drafts, read
 * policies, change byte recipes, retry commands or relax final owner readback. */
export function horsePublicationTimingEffects(deps: HorsePublicationDeps, timing: HorsePublicationTiming) {
  return {
    digest: (bytes: Blob) => timing.measure("hash", () => deps.digest(bytes)),
    preparePhoto: deps.preparePhoto ? (bytes: Blob, signal?: AbortSignal, _observer?: PhotoPreparationObserver, checkContext?: () => void) => {
      let trace: ReturnType<HorsePublicationTiming["createPreparationTrace"]>;
      try {trace = timing.createPreparationTrace();} catch { /* Optional evidence. */ }
      return timePhotoPreparationTask(trace, "prepare", () => deps.preparePhoto!(bytes, signal, trace, checkContext));
    } : undefined,
    writeJournal: (journal: Parameters<HorsePublicationDeps["writeJournal"]>[0]) =>
      timing.measureSync("journal_store", () => deps.writeJournal(journal)),
    request: (action: string, body: object, signal: AbortSignal) => {
      const observer = timing.observer(), work = () => deps.request(action, body, signal, observer);
      return stages[action] ? timing.measure(stages[action], work) : work();
    },
    putPart: (url: string, headers: Record<string, string>, bytes: Blob, signal: AbortSignal) => {
      timing.upload(bytes.size);
      return timing.measure("upload", () => deps.putPart(url, headers, bytes, signal));
    },
  };
}
export function horsePublicationTimingOutcome(view: HorsePublicationView, canAct: () => boolean): HorsePublicationTimingOutcome {
  // The committed receipt alone is not the horse success boundary. The owner
  // readback must have been accepted by the existing session as well.
  if (view.phase === "published" && view.result?.state === "published" && view.confirmed) return "published";
  try {if (!canAct()) return "aborted";} catch {return "aborted";}
  if (view.phase === "closed") return "closed";
  if (view.phase === "editing" || view.phase === "needs_attention") return "refused";
  return "unknown";
}
