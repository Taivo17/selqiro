"use client";
import { useEffect, useRef, useState } from "react";
import { uiMessage } from "../../../../lib/i18n/interfaceMessage";
import { publicSearchKey, type PublicSearchInput } from "../../../entities/listing/model/publicSearch";
import { useScrollPages } from "../../../shared/discovery/useScrollPages";
import { readListingSearchPage, readPublicListingWindow } from "./readPublicListingWindow";
import { mergeListingSearchWindows, type ListingSearchWindow } from "./listingSearchWindow";

export function usePublicListingSearch(input: PublicSearchInput, audience: string, enabled: boolean) {
  const [visit, setVisit] = useState(0), lastRefresh = useRef(0);
  const key = audience + "|" + publicSearchKey(input) + "|" + visit;
  const data = useScrollPages<ListingSearchWindow, number>({key, ready: enabled, initialCursor: input.offset, debounceMs: 300,
    read: (offset, signal, initial) => {
      lastRefresh.current = Date.now();
      return initial ? readPublicListingWindow({...input, offset}, signal) : readListingSearchPage({...input, offset}, signal);
    }, nextCursor: page => page.nextOffset, merge: mergeListingSearchWindows});
  useEffect(() => {
    function refresh() {
      if (document.visibilityState === "visible" && Date.now() - lastRefresh.current > 30000) {
        lastRefresh.current = Date.now(); setVisit(value => value + 1);
      }
    }
    // The URL hook must render the new filters before starting its read.
    const historyChanged = () => setVisit(value => value + 1);
    window.addEventListener("focus", refresh); window.addEventListener("pageshow", refresh); window.addEventListener("popstate", historyChanged);
    return () => {window.removeEventListener("focus", refresh); window.removeEventListener("pageshow", refresh); window.removeEventListener("popstate", historyChanged);};
  }, []);
  return {...data, error: data.error ? uiMessage("could_not_load_listings_check_your_connection_and_try_again") : null};
}
