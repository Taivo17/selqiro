"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { readDiscoveryLocation, writeDiscoveryLocation, type DiscoveryLocation, type DiscoveryTab } from "./discoveryLocation";

/** URL changes retire the old search synchronously, including browser Back. */
export function useDiscoveryUrl(tab: DiscoveryTab | "home") {
  const routerSearch = useSearchParams().toString(), path = tab === "home" ? "/v2" : `/v2/${tab}`;
  const [serialized, setSerialized] = useState(routerSearch), current = useRef(routerSearch);
  const commit = useCallback((value: string) => {current.current = value; setSerialized(value);}, []);
  useEffect(() => {
    if (typeof window !== "undefined" && window.location.pathname === path) {
      const actual = window.location.search.slice(1);
      // Next can deliver a snapshot from before this control replaced the URL.
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Synchronize the external browser URL before accepting a stale router snapshot.
      if (actual !== routerSearch) {commit(actual); return;}
    }
    commit(routerSearch);
  }, [routerSearch, path, commit]);
  useEffect(() => {const restore = () => {if (window.location.pathname === path) commit(window.location.search.slice(1));};
    window.addEventListener("popstate", restore); return () => window.removeEventListener("popstate", restore);
  }, [path, commit]);
  const replace = useCallback((params: URLSearchParams) => {
    const value = params.toString(); commit(value);
    if (typeof window !== "undefined") {try {window.history.replaceState(null, "", path + (value ? `?${value}` : ""));} catch { /* Controlled filters remain usable when browser history is unavailable. */ }}
  }, [path, commit]);
  const change = useCallback((fields: Record<string, string | null>) => {
    const params = new URLSearchParams(current.current);
    for (const [key, value] of Object.entries(fields)) {if (value) params.set(key, value); else params.delete(key);}
    params.delete("offset"); params.delete("cursor");
    if (!params.has("country") && !params.has("center")) params.set("country", "EE");
    replace(params);
  }, [replace]);
  const changeLocation = useCallback((value: DiscoveryLocation) => replace(writeDiscoveryLocation(new URLSearchParams(current.current), value)), [replace]);
  const params = new URLSearchParams(serialized);
  return {params, serialized, location: readDiscoveryLocation(params), change, changeLocation, replace};
}
