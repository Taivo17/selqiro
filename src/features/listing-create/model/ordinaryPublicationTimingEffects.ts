import type { PublicationSessionDeps, PublicationView } from "./ordinaryPublicationSession";
import { OrdinaryPublicationTiming } from "../../../entities/listing/model/ordinaryPublicationTiming";
import type { OrdinaryPublicationClientStage, OrdinaryPublicationTimingOutcome } from "../../../entities/listing/model/ordinaryPublicationTimingReport";
import { timePhotoPreparationTask, type PhotoPreparationObserver } from "../../../shared/media/photoPreparationTiming";

const requestStages: Readonly<Record<string, OrdinaryPublicationClientStage>> = Object.freeze({
  "prepare-with-terms": "prepare", "image-prepare": "image_prepare", "image-verify": "image_verify",
  status: "status", publish: "publish",
});
/** Passive wrappers around the existing single effects. No new request, auth
 * check, retry, upload, lock, byte recipe or publication authority. */
export function ordinaryPublicationTimingEffects(deps: PublicationSessionDeps, timing: OrdinaryPublicationTiming) {
  return {
    digest: (bytes: Blob) => timing.measure("hash", () => deps.digest(bytes)),
    prepareRecoveryPhoto: deps.preparePhoto ? (bytes: Blob, signal?: AbortSignal, _observer?: PhotoPreparationObserver, checkContext?: () => void) => {
      let trace: ReturnType<OrdinaryPublicationTiming["createRecoveryPreparationTrace"]>;
      try {trace = timing.createRecoveryPreparationTrace();} catch { /* Optional evidence. */ }
      return timePhotoPreparationTask(trace, "prepare", () => deps.preparePhoto!(bytes, signal, trace, checkContext));
    } : undefined,
    request: (action: string, body: object, signal: AbortSignal) => {
      const observer = timing.observer(), work = () => deps.request(action, body, signal, observer);
      return requestStages[action] ? timing.measure(requestStages[action], work) : work();
    },
    putPart: (url: string, headers: Record<string, string>, bytes: Blob, signal: AbortSignal) => {
      timing.upload(bytes.size);
      return timing.measure("upload", () => deps.putPart(url, headers, bytes, signal));
    },
  };
}
export function ordinaryPublicationTimingOutcome(view: PublicationView, canAct: () => boolean): OrdinaryPublicationTimingOutcome {
  try {if (!canAct()) return "aborted";} catch {return "aborted";}
  if (view.phase === "published" && view.receipt?.state === "published") return "published";
  if (view.phase === "closed") return "closed";
  if (view.phase === "editing" || view.phase === "needs_attention") return "refused";
  return "unknown";
}
