"use client";
import { useEffect } from "react";
import { readOfferLocationDefault } from "../../../shared/location/offerLocationClient";
import { offerLocationContextFailure } from "../../../entities/location/model/offerLocation";
import type { ListingCreateDraftEntry } from "./listingCreateDrafts";
import type { useOrdinaryPublication } from "./useOrdinaryPublication";

/** Recovery finishes before a new draft may adopt the active profile's coarse
 * place. The entry guard makes manual edits, clears and A -> B -> A wins final. */
export function useOrdinaryListingLocation(entry: ListingCreateDraftEntry,
  publication: ReturnType<typeof useOrdinaryPublication>, ordinary: boolean) {
  const snapshot = entry.getSnapshot(), initialized = snapshot.value.ordinaryLocation.initialized;
  const generation = snapshot.generation;
  useEffect(() => {
    if (!ordinary || !publication.enabled || !publication.contextReady || !publication.canAct(entry.actor) || initialized) return;
    if (publication.view.phase !== "editing") {
      entry.suppressOrdinaryLocationPrefill(generation); return;
    }
    let rejected;
    try { rejected = publication.session.current?.rejectedLocationCommand(); }
    catch { entry.suppressOrdinaryLocationPrefill(generation); return; }
    if (rejected) {
      if (rejected.action === "select") entry.prefillOrdinaryLocation(generation, rejected.selection);
      else entry.suppressOrdinaryLocationPrefill(generation);
      return;
    }
    const controller = new AbortController(), epoch = publication.epoch.current;
    const current = () => !controller.signal.aborted && publication.epoch.current === epoch && publication.canAct(entry.actor);
    void readOfferLocationDefault(entry.actor, "listing", controller.signal).then(selection => {
      if (current()) entry.prefillOrdinaryLocation(generation, selection);
    }).catch(error => {
      if (current() && offerLocationContextFailure(error)) {
        publication.rejectContext(entry.actor); return;
      }
      // A missing/unavailable default does not prevent a deliberate place choice.
      if (current()) entry.prefillOrdinaryLocation(generation, null);
    });
    return () => controller.abort();
  }, [entry, generation, initialized, ordinary, publication.enabled, publication.contextReady,
    publication.view.phase, publication.canAct, publication.epoch, publication.session, publication.rejectContext]);
}
