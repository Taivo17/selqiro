"use client";
import { useSyncExternalStore } from "react";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import type { ListingCreateDraftEntry } from "../model/listingCreateDrafts";

export const localListingDraftMessages = {
  en: {
    loading: "Restoring your draft…", saving: "Saving the draft on this device…",
    saved: "Draft saved in this device’s browser.",
    unavailable: "This browser could not save the draft. Keep this page open; your details and photos are still here.",
    conflict: "The draft was changed in another window. Changes in this window are only kept on this open page.",
    retry: "Try saving again",
  },
  et: {
    loading: "Taastame sinu mustandit…", saving: "Salvestame mustandit selles seadmes…",
    saved: "Mustand on salvestatud selle seadme brauserisse.",
    unavailable: "Mustandit ei õnnestunud brauserisse salvestada. Hoia leht avatuna; sisestatud andmed ja pildid on siin alles.",
    conflict: "Mustandit muudeti teises aknas. Selle akna muudatused on praegu ainult avatud lehel alles.",
    retry: "Proovi uuesti salvestada",
  },
} as const;
export default function LocalListingDraftStatus({entry}: {entry: ListingCreateDraftEntry}) {
  const {t} = useV2Translation(localListingDraftMessages);
  const {localDraftState: state} = useSyncExternalStore(entry.subscribe, entry.getSnapshot, entry.getSnapshot);
  if (state === "idle") return null;
  return <div role="status" aria-live="polite" className={`text-sm leading-6 ${state === "unavailable" || state === "conflict" ? "text-amber-900" : "text-neutral-600"}`}>
    <p>{t(state)}</p>
    {state === "unavailable" ? <button type="button" className="mt-1 font-bold underline"
      onClick={() => {void entry.retryLocalDraft();}}>{t("retry")}</button> : null}
  </div>;
}
