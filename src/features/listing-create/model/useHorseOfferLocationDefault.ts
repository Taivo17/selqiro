"use client";
import { useEffect, useRef } from "react";
import { offerLocationContextFailure } from "../../../entities/location/model/offerLocation";
import { readHorseOfferLocationDefault } from "../../../shared/location/offerLocationClient";
import type { useHorsePublication } from "../../horse-publication/model/useHorsePublication";
import { getHorseOfferLocationBranch } from "./horseOfferLocationFields";
import type { ListingCreateDraftEntry } from "./listingCreateDrafts";
import type { useOrdinaryPublication } from "./useOrdinaryPublication";

/** An independent, editable EE hint from the active profile. It is not a horse
 * location assertion and has no subscription to subsequent profile changes. */
export function useHorseOfferLocationDefault(entry: ListingCreateDraftEntry,
  publication: ReturnType<typeof useOrdinaryPublication>, horsePublication: ReturnType<typeof useHorsePublication>, horseMode: boolean) {
  const draft = entry.getSnapshot(), generation = draft.generation;
  const branch = draft.value.horseOfferType ? getHorseOfferLocationBranch(draft.value.horseOfferType) : null;
  const session = horsePublication.session, epoch = publication.epoch.current;
  const mayPrefill = !!branch && entry.canPrefillHorseLocation(generation, branch);
  const previous = useRef({entry, session, generation, branch, horseMode, epoch, version: 0});
  const before = previous.current;
  if (before.entry !== entry || before.session !== session || before.generation !== generation || before.branch !== branch
    || before.horseMode !== horseMode || before.epoch !== epoch)
    previous.current = {entry, session, generation, branch, horseMode, epoch, version: before.version + 1};
  const version = previous.current.version;
  useEffect(() => {
    if (!horseMode || !branch || !session || !mayPrefill || !publication.contextReady || !publication.canAct(entry.actor)
      || horsePublication.view.phase !== "editing" || !session.canPrefillLocation()) return;
    const controller = new AbortController();
    const current = () => !controller.signal.aborted && previous.current.version === version
      && publication.epoch.current === epoch && publication.canAct(entry.actor)
      && session.canPrefillLocation() && entry.getSnapshot().generation === generation;
    void readHorseOfferLocationDefault(entry.actor, controller.signal).then(location => {
      if (current()) entry.prefillHorseLocation(generation, branch, location);
    }).catch(error => {
      if (!current()) return;
      if (offerLocationContextFailure(error)) {publication.rejectContext(entry.actor); return;}
      // An optional missing/unavailable hint never blocks manual location entry.
      entry.prefillHorseLocation(generation, branch, null);
    });
    return () => controller.abort();
  }, [entry, generation, branch, session, horseMode, mayPrefill, epoch, version, publication.contextReady,
    publication.canAct, publication.epoch, publication.rejectContext, horsePublication.view.phase]);
}
