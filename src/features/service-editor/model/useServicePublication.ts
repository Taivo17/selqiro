"use client";
import { useEffect, useState } from "react";
import { ServicePublicationSession, type ServicePublicationJournal, type ServicePublicationView } from "../../../entities/service/model/servicePublicationSession";
import { servicePublicationRequest } from "../../../entities/service/api/servicePublicationClient";
import { putPublicationPart } from "../../../entities/listing/api/publicationJourneyClient";
import type { PublicationActor } from "../../../entities/listing/model/publicationJourney";
import { prepareListingPhoto } from "../../../entities/listing/model/listingPhotoPreparation";
import { publicationUploadOrigin } from "../../../shared/config/v2Integration";
import { createServiceDraftPhotoStore } from "../../../entities/service/api/serviceDraftPhotoStore";
import type { ServicePublicationTimingReport } from "../../../entities/service/model/servicePublicationTimingReport";

export const servicePublicationStorageKey = (actor: PublicationActor, serviceId: string | null) =>
  `selqiro:v2:service-publication:1:${actor.userId}:${actor.identityId}:${serviceId ?? "create"}`;
const initial: ServicePublicationView = {phase: "editing", message: "", result: null, confirmed: null, currentImage: null, intent: null};
export function useServicePublication(actor: PublicationActor | null, serviceId: string | null, active: boolean, canAct: () => boolean) {
  const [session, setSession] = useState<ServicePublicationSession | null>(null), [view, setView] = useState<ServicePublicationView>(initial);
  const [timingState, setTimingState] = useState<Readonly<{key: string; report: ServicePublicationTimingReport | null}> | null>(null);
  const userId = actor?.userId, identityId = actor?.identityId;
  useEffect(() => {
    // This hook bridges an actor-bound external session. Detaching it must also
    // detach its visible snapshot; inactive actor props already gate all edits.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!userId || !identityId || !active) {setSession(null); setView(initial); setTimingState(null); return;}
    const bound = {userId, identityId}, key = servicePublicationStorageKey(bound, serviceId); let live = true;
    const controller = new ServicePublicationSession({actor: bound, serviceId,
      projectOrigin: process.env.NEXT_PUBLIC_SUPABASE_URL!, storageOrigin: publicationUploadOrigin(),
      readJournal: () => {const value = localStorage.getItem(key); return value ? JSON.parse(value) as ServicePublicationJournal : null;},
      writeJournal: value => localStorage.setItem(key, JSON.stringify(value)), clearJournal: () => localStorage.removeItem(key),
      withLock: async work => {
        if (!navigator.locks?.request) throw new Error("busy_elsewhere");
        return await navigator.locks.request(key, {ifAvailable: true}, lock => {if (!lock) throw new Error("busy_elsewhere"); return work();});
      },
      request: (action, body, signal, observer) => servicePublicationRequest(bound, action, body, signal, observer), putPart: putPublicationPart,
      uuid: () => crypto.randomUUID(), digest: async bytes => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", await bytes.arrayBuffer()))).map(b => b.toString(16).padStart(2, "0")).join(""),
      preparePhoto: prepareListingPhoto, canAct: () => live && canAct(),
      photoStore: createServiceDraftPhotoStore(bound, serviceId, {canAct: () => live && canAct()}),
    });
    const unsubscribe = controller.subscribe(() => {if (live) setView(controller.getSnapshot());});
    const unsubscribeTiming = controller.subscribeTiming(() => {if (live) setTimingState({key, report: controller.getTimingSnapshot()});});
    // Publish the newly subscribed controller only after commit; creating one
    // during render would leak its lock/storage lifecycle on abandoned renders.
    setSession(controller); setView(controller.getSnapshot()); setTimingState({key, report: controller.getTimingSnapshot()}); void controller.inspect({automatic: true});
    const storage = (event: StorageEvent) => {if (event.key === key) void controller.inspect({automatic: true});};
    const recover = () => {if (live && canAct() && controller.canAutomaticallyInspect()) void controller.inspect({automatic: true});};
    const unload = (event: BeforeUnloadEvent) => {const current = controller.getSnapshot();
      if (current.result?.state !== "published" && !["editing", "published", "closed"].includes(current.phase)) {event.preventDefault(); event.returnValue = "";}};
    window.addEventListener("storage", storage); window.addEventListener("beforeunload", unload);
    window.addEventListener("focus", recover); window.addEventListener("online", recover);
    return () => {live = false; unsubscribe(); unsubscribeTiming(); controller.invalidate(); window.removeEventListener("storage", storage); window.removeEventListener("beforeunload", unload);
      window.removeEventListener("focus", recover); window.removeEventListener("online", recover);};
  }, [userId, identityId, serviceId, active, canAct]);
  // Hide old evidence during the render preceding an actor/service effect change.
  const timing = active && userId && identityId && timingState?.key === servicePublicationStorageKey({userId, identityId}, serviceId)
    ? timingState.report : null;
  const canDownloadTiming = () => {try {return timing !== null && session?.getTimingSnapshot() === timing && canAct();} catch {return false;}};
  return {session, view, timing, canDownloadTiming};
}
