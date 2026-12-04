"use client";
import { useEffect, useRef, useState } from "react";
import type { PublicationActor } from "../../../entities/listing/model/publicationJourney";
import type { ServiceOwnerSnapshot } from "../../../entities/service/model/servicePublication";
import type { ServicePublicationSession, ServicePublicationView } from "../../../entities/service/model/servicePublicationSession";
import { hasServiceOfferLocation, type ServicePublicationIntent } from "../../../entities/service/model/serviceOfferLocation";
import { changeOfferLocationPlace, clearOfferLocation, newOfferLocationDraft, offerLocationDirty,
  offerLocationContextFailure, prefillOfferLocation, restoredOfferLocationDraft, selectOfferLocation, validOfferLocationDraft,
  type OfferLocationDraft } from "../../../entities/location/model/offerLocation";
import { readOfferLocationDefault } from "../../../shared/location/offerLocationClient";

type Context = {actor: PublicationActor | null; serviceId: string | null; active: boolean; canAct: () => boolean;
  retry?: () => void; snapshot: ServiceOwnerSnapshot | null; session: ServicePublicationSession | null; view: ServicePublicationView};
function pendingLocation(intent: ServicePublicationIntent, snapshot: ServiceOwnerSnapshot | null): OfferLocationDraft {
  if (hasServiceOfferLocation(intent)) {
    if (intent.location.action === "select") return selectOfferLocation(newOfferLocationDraft(), intent.location.selection);
    if (intent.location.action === "clear") return clearOfferLocation(newOfferLocationDraft());
    return restoredOfferLocationDraft(snapshot?.location ?? null,
      {country: intent.content.country ?? "", city: intent.content.city ?? ""});
  }
  const legacy = restoredOfferLocationDraft(null, {country: intent.content.country ?? "", city: intent.content.city ?? ""});
  return legacy.countryQuery || legacy.placeQuery ? changeOfferLocationPlace(legacy, legacy.placeQuery) : clearOfferLocation(legacy);
}
export function useServiceOfferLocation({actor, serviceId, active, canAct, retry, snapshot, session, view}: Context) {
  const [draft, setDraft] = useState<OfferLocationDraft>(newOfferLocationDraft);
  const recovered = useRef<string | null>(null);
  const manuallyChosen = useRef(false);
  const [manualChange, setManualChange] = useState(false);
  const [contextFailure, setContextFailure] = useState(false);
  const [defaultUnavailable, setDefaultUnavailable] = useState(false);
  const userId = actor?.userId, identityId = actor?.identityId;
  useEffect(() => {
    if (!snapshot || !Object.hasOwn(snapshot, "location")) return;
    // Same atomic owner read as the editable content. A later profile change
    // has no subscription and cannot replace this independent service location.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraft(restoredOfferLocationDraft(snapshot.location ?? null,
      {country: snapshot.service.country ?? "", city: snapshot.service.city ?? ""}));
  }, [snapshot]);
  useEffect(() => {
    if (!view.intent) return;
    const intent = view.intent;
    if (view.recoveryDraft && recovered.current !== intent.requestKey && (!serviceId || snapshot && Object.hasOwn(snapshot, "location"))) {
      recovered.current = intent.requestKey;
      const restored = pendingLocation(intent, snapshot);
      // A selected proof belongs to the cancelled request. Require a fresh
      // choice for its replacement; an explicit clear remains a clear.
      setDraft(hasServiceOfferLocation(intent) && intent.location.action === "select"
        ? changeOfferLocationPlace(restored, restored.placeQuery) : restored);
      return;
    }
    if (serviceId) return;
    // An inspected pending operation always precedes a new-draft default.
    // Its immutable session command remains authoritative on resume.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraft(current => {
      if (current.initialized) return current;
      return pendingLocation(intent, snapshot);
    });
  }, [serviceId, snapshot, view.intent, view.recoveryDraft]);
  useEffect(() => {
    if (serviceId || !userId || !identityId || !active || !session || view.phase !== "editing" || view.intent || draft.initialized || contextFailure) return;
    const controller = new AbortController(); let live = true;
    void readOfferLocationDefault({userId, identityId}, "service", controller.signal).then(selection => {
      if (live && !controller.signal.aborted && canAct()) setDraft(current => prefillOfferLocation(current, selection));
    }).catch(error => {
      if (!live || controller.signal.aborted || !canAct()) return;
      if (offerLocationContextFailure(error)) {setContextFailure(true); return;}
      setDefaultUnavailable(true); setDraft(current => prefillOfferLocation(current, null));
    });
    return () => {live = false; controller.abort();};
  }, [serviceId, userId, identityId, active, session, view.phase, view.intent, draft.initialized, contextFailure, canAct]);
  const change = (next: OfferLocationDraft) => {
    if (active && canAct() && !contextFailure) {manuallyChosen.current = true; setManualChange(true); setDraft(next); setDefaultUnavailable(false);}
  };
  const retryContext = () => {if (contextFailure) {setContextFailure(false); retry?.();}};
  const retryDefault = () => {
    if (!defaultUnavailable || manuallyChosen.current || serviceId || !active || !canAct()
      || contextFailure || view.phase !== "editing" || view.intent) return;
    setDefaultUnavailable(false); setDraft(newOfferLocationDraft());
  };
  const reset = () => {
    if (serviceId || !active || !canAct()) return;
    manuallyChosen.current = false; setManualChange(false); recovered.current = null;
    setDefaultUnavailable(false); setContextFailure(false); setDraft(newOfferLocationDraft());
  };
  const displayedDraft = view.phase !== "editing" && view.intent ? pendingLocation(view.intent, snapshot) : draft;
  // A new service must submit its profile default as a selection, but loading
  // that initial value is not a user edit. An explicit clear still is an edit,
  // even when its empty values match the original wire-command baseline.
  const dirty = serviceId ? offerLocationDirty(draft) : manualChange || !!view.intent && offerLocationDirty(draft);
  return {draft, displayedDraft, change, dirty, valid: !contextFailure && validOfferLocationDraft(draft),
    manualChange, defaultUnavailable, contextFailure, retryContext, retryDefault, reset};
}
