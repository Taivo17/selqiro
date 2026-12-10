"use client";

import { useState, useTransition, type FormEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { discoveryTabUrl, readHomeDiscoveryTab, type DiscoveryTab } from "../../../shared/discovery/discoveryLocation";
import { useDiscoveryUrl } from "../../../shared/discovery/useDiscoveryUrl";
import { useDiscoveryCenter } from "../../../shared/discovery/useDiscoveryCenter";

/** The homepage only prepares a public search URL. Results keep their existing readers and pagination. */
export function useHomeSearch() {
  const router = useRouter(), url = useDiscoveryUrl("home"), center = useDiscoveryCenter(url.location);
  const [editingLocation, setEditingLocation] = useState(false);
  const [queryComposing, setQueryComposing] = useState(false);
  const [searchPending, startSearch] = useTransition();
  const tab = readHomeDiscoveryTab(url.params), query = url.params.get("q") ?? "";
  const queryInvalid = url.params.getAll("q").length > 1 || Array.from(query).length > 160 || /[\u0000-\u001f\u007f]/.test(query);
  const canSearch = center.ready && !editingLocation && !queryInvalid && !queryComposing && !searchPending;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSearch) return;
    const href = discoveryTabUrl(tab, url.params);
    startSearch(() => router.push(href));
  }

  return {
    url, center, tab, query, queryInvalid, editingLocation, setEditingLocation, canSearch, searchPending, submit,
    setQueryComposing,
    queryKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Enter" && (event.nativeEvent.isComposing || queryComposing)) event.preventDefault();
    },
    changeTab: (value: DiscoveryTab) => url.change({tab: value}),
    changeQuery: (value: string) => url.change({q: value}),
  };
}
