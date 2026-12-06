"use client";
import { useEffect } from "react";
import type { ListingCreateDraftEntry } from "./listingCreateDrafts";
import type { useOrdinaryPublication } from "./useOrdinaryPublication";
import { readListingCurrencyPreference, rememberListingCurrency } from "./listingCurrencyPreference";

export function useOrdinaryListingCurrency(entry: ListingCreateDraftEntry,
  publication: ReturnType<typeof useOrdinaryPublication>, ordinary: boolean) {
  const generation = entry.getSnapshot().generation;
  useEffect(() => {
    if (!ordinary || !publication.contextReady || !publication.canAct(entry.actor)
      || publication.view.phase !== "editing") return;
    entry.prefillOrdinaryCurrency(generation, readListingCurrencyPreference(entry.actor));
  }, [entry, generation, ordinary, publication.contextReady, publication.view.phase, publication.canAct]);

  return (currency: string) => {
    if (!ordinary || !publication.canAct(entry.actor) || !publication.ownsForm(entry.actor)
      || publication.view.phase !== "editing") return;
    const rejectedRequestKey = publication.session.current?.rejectedPreparationRequestKey() ?? null;
    if (entry.chooseOrdinaryCurrency(generation, currency, rejectedRequestKey)) rememberListingCurrency(entry.actor, currency);
  };
}
