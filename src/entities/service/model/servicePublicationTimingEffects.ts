import type { ServicePublicationDeps, ServicePublicationView } from "./servicePublicationSessionState";
import { ServicePublicationTiming } from "./servicePublicationTiming";
import type { ServicePublicationClientStage, ServicePublicationTimingOutcome } from "./servicePublicationTimingReport";
import {timePhotoPreparationTask, type PhotoPreparationObserver} from "../../../shared/media/photoPreparationTiming";

const requestStages: Readonly<Record<string, ServicePublicationClientStage>> = Object.freeze({
  prepare: "prepare", "prepare-with-location": "prepare", "image-prepare": "image_prepare", "image-verify": "image_verify",
  status: "status", publish: "publish", "owner-read": "gallery", "owner-read-with-location": "gallery",
});

/** Observations wrap precisely the existing dispatch. No auth, lock, request,
 * immutable key, byte proof or automatic retry is introduced here. */
export function servicePublicationTimingEffects(deps: ServicePublicationDeps, timing: ServicePublicationTiming) {
  return {
    digest: (bytes: Blob) => timing.measure("hash", () => deps.digest(bytes)),
    prepareRecoveryPhoto: deps.preparePhoto ? (bytes: Blob, signal?: AbortSignal, _observer?: PhotoPreparationObserver, checkContext?: () => void) => {
      let trace: ReturnType<ServicePublicationTiming["createRecoveryPreparationTrace"]>;
      try { trace = timing.createRecoveryPreparationTrace(); } catch { /* Optional evidence. */ }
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
    get photoStore() {
      const store = deps.photoStore;
      return store ? {
        read: (key: string) => timing.measure("photo_cache_read", () => store.read(key)),
        write: (key: string, photos: Parameters<typeof store.write>[1]) => timing.measure("photo_cache_write", () => store.write(key, photos)),
        // Post-confirmation cleanup is deliberately outside this click segment.
        clear: (key: string) => store.clear(key),
      } : undefined;
    },
  };
}

/** A missing confirmation is never labelled success from a finally handler. */
export function servicePublicationTimingOutcome(view: ServicePublicationView, canAct: () => boolean): ServicePublicationTimingOutcome {
  try { if (!canAct()) return "aborted"; } catch { return "aborted"; }
  if (view.phase === "published" && view.result?.state === "published") return "published";
  if (view.phase === "closed" && view.result?.state === "cancelled") return "cancelled";
  if (view.phase === "editing" || view.phase === "needs_attention") return "refused";
  return "unknown";
}
