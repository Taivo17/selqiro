"use client";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import type { ListingCreateDraftEntry } from "../model/listingCreateDrafts";
import { localListingDraftMessages } from "./LocalListingDraftStatus";

export default function LocalListingDraftBoundary({entry, children}: {entry: ListingCreateDraftEntry; children: ReactNode}) {
  const {t} = useV2Translation(localListingDraftMessages);
  const {localDraftState} = useSyncExternalStore(entry.subscribe, entry.getSnapshot, entry.getSnapshot);
  useEffect(() => {
    void entry.restoreLocalDraft();
    const flush = () => {void entry.flushLocalDraft();};
    const hidden = () => {if (document.visibilityState === "hidden") flush();};
    window.addEventListener("pagehide", flush); document.addEventListener("visibilitychange", hidden);
    return () => {window.removeEventListener("pagehide", flush); document.removeEventListener("visibilitychange", hidden); flush();};
  }, [entry]);
  // Inputs and profile/currency defaults mount after the bounded read settles.
  // Unavailable storage opens a usable in-memory form with an unsaved notice.
  return localDraftState === "loading" ? <p role="status" className="rounded-2xl bg-white p-6">{t("loading")}</p> : children;
}
