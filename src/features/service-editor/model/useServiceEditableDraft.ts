"use client";
import { useEffect, useRef, useState } from "react";
import type { PublicationActor } from "../../../entities/listing/model/publicationJourney";
import { createEditableDraftStore } from "../../../shared/drafts/editableDraftStore";
import { ServiceEditableDraft, type ServiceEditableSnapshot } from "./serviceEditableDraft";

/** Browser-local new-service content. No publication or identity operation starts here. */
export function useServiceEditableDraft(actor: PublicationActor | null, serviceId: string | null, active: boolean, canAct: () => boolean) {
  const [controller, setController] = useState<ServiceEditableDraft | null>(null);
  const [snapshot, setSnapshot] = useState<ServiceEditableSnapshot | null>(null);
  const current = useRef(canAct); current.current = canAct;
  const userId = actor?.userId, identityId = actor?.identityId;
  useEffect(() => {
    if (serviceId || !userId || !identityId || !active) {setController(null); setSnapshot(null); return;}
    let live = true;
    const bound = Object.freeze({userId, identityId});
    const draft = new ServiceEditableDraft(bound, {canAct: () => live && current.current(),
      store: check => createEditableDraftStore(bound, {canAct: check, namespace: "service-create"})});
    const unsubscribe = draft.subscribe(() => {if (live) setSnapshot(draft.getSnapshot());});
    setController(draft); setSnapshot(draft.getSnapshot()); void draft.restore();
    const flush = () => {void draft.flush();};
    const hidden = () => {if (document.visibilityState === "hidden") flush();};
    window.addEventListener("pagehide", flush); document.addEventListener("visibilitychange", hidden);
    return () => {flush(); live = false; unsubscribe(); draft.close(); window.removeEventListener("pagehide", flush); document.removeEventListener("visibilitychange", hidden);};
  }, [userId, identityId, serviceId, active]);
  const owned = !!actor && !!controller && controller.actor.userId === actor.userId
    && controller.actor.identityId === actor.identityId && active && !serviceId;
  return {controller: owned ? controller : null, snapshot: owned ? snapshot : null,
    ready: !!serviceId || owned && !!snapshot && snapshot.state !== "loading"};
}
