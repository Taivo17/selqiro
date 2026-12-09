"use client";
import { awaitBoundedRead } from "../../../shared/async/awaitBoundedRead";
import { useEffect, useRef, useState } from "react";
import type { PublicationActor } from "../../../entities/listing/model/publicationJourney";
import type { OwnerHorseOfferEditSnapshot } from "../../../entities/horse-offer/model/editSnapshot";
import { horsePublicationRequest } from "../../../entities/horse-offer/api/horsePublicationClient";
import { exactLocationKeys, parseSelectedLocation } from "../../../entities/location/model/location";
import { restoredOfferLocationDraft, type OfferLocationDraft } from "../../../entities/location/model/offerLocation";
import { prepareOwnerHorseDraftForm } from "./ownerHorseDraftForm";

/** A separate bounded owner read keeps the established publication snapshot
 * and its receipt format unchanged. A stale response cannot replace edits. */
export function useOwnerHorseLocation(actor: PublicationActor | null, snapshot: OwnerHorseOfferEditSnapshot | null,
  active: boolean, canAct: () => boolean) {
  const [revision, retry] = useState(0);
  const userId = actor?.userId, identityId = actor?.identityId;
  const actorKey = userId && identityId ? `${userId}/${identityId}` : null;
  const [state, setState] = useState<{snapshot: OwnerHorseOfferEditSnapshot; actorKey: string; revision: number;
    draft: OfferLocationDraft | null; error: boolean} | null>(null);
  const latest = useRef(state); latest.current = state;
  useEffect(() => {
    if (!userId || !identityId || !actorKey || !snapshot || !active || !canAct()) return;
    // Focus/context checks create an equivalent actor object. They do not own
    // this draft: only a new owner/snapshot or an explicit retry may hydrate it.
    // Retain local edits across a temporary same-owner readiness suspension.
    const retained = latest.current;
    if (retained?.actorKey === actorKey && retained.snapshot === snapshot
      && retained.revision === revision && retained.draft) return;
    const form = prepareOwnerHorseDraftForm(snapshot.detail);
    if (!form) return;
    const branch = form.offerType === "wanted" ? "wanted" : "specific";
    const controller = new AbortController();
    setState({snapshot, actorKey, revision, draft: null, error: false});
    void awaitBoundedRead(signal => horsePublicationRequest({userId, identityId}, "owner-location", {expectedUserId: userId,
      expectedIdentityId: identityId, offerId: snapshot.detail.offerId}, signal), controller.signal, 30000,
      {timeout: () => new Error("location_timeout"), aborted: () => new Error("location_aborted")}).then(value => {
      if (controller.signal.aborted || !canAct()) return;
      if (!exactLocationKeys(value, ["location"])) throw new Error("location_response");
      const location = value.location === null ? null : parseSelectedLocation(value.location);
      if ((value.location !== null && !location) || (location && location.country_code !== "EE")) throw new Error("location_response");
      const legacy = form.locationFields[branch];
      if (location && (location.place_name !== legacy.cityOrMunicipality || location.region_name !== legacy.region))
        throw new Error("location_snapshot_changed");
      setState({snapshot, actorKey, revision, error: false, draft: restoredOfferLocationDraft(location,
        {country: "Eesti", countryCode: "EE", city: legacy.cityOrMunicipality})});
    }).catch(() => {
      if (!controller.signal.aborted && canAct()) setState({snapshot, actorKey, revision, draft: null, error: true});
    });
    return () => controller.abort();
  }, [userId, identityId, actorKey, snapshot, active, canAct, revision]);
  const current = active && state?.snapshot === snapshot && state.actorKey === actorKey ? state : null;
  return {draft: current?.draft ?? null, ready: !!current?.draft, error: !!current?.error,
    retry: () => retry(value => value + 1),
    change: (draft: OfferLocationDraft) => {
      if (snapshot && actorKey && current?.draft && canAct()) setState({snapshot, actorKey, revision, draft, error: false});
    }};
}
