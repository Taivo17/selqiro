"use client";
import { useEffect, useRef, useState } from "react";
import { readFeaturedStatuses, type FeaturedQuery } from "./featuredDiscoveryClient";
import { featuredOfferKey, type FeaturedOfferRef } from "./featuredDiscoveryResponse";

/** Batch the actual natural-result IDs; rail membership is never badge authority. */
export function useFeaturedBadges<Card>(query: FeaturedQuery<Card>, scopeKey: string, ready: boolean, refs: readonly FeaturedOfferRef[],
  sourceExpiries: Readonly<Record<string, string>> = {}) {
  const [revision, refresh] = useState(0), [clock, setClock] = useState(0);
  const [state, setState] = useState<{key: string; values: ReadonlyMap<string, number | null>; sources: ReadonlyMap<string, string>; receivedAt: number}>
    ({key: "", values: new Map(), sources: new Map(), receivedAt: 0});
  const cache = useRef<{key: string; values: Map<string, number | null>; sources: Map<string, string>}>({key: "", values: new Map(), sources: new Map()});
  const currentQuery = useRef(query);
  useEffect(() => {currentQuery.current = query;}, [query]);
  const refsKey = JSON.stringify(refs), expiryKey = JSON.stringify(sourceExpiries), key = `${scopeKey}:${revision}`;
  useEffect(() => {
    if (!ready) return;
    if (cache.current.key !== key) cache.current = {key, values: new Map(), sources: new Map()};
    const request = new AbortController(), saved = cache.current;
    const requested = JSON.parse(refsKey) as FeaturedOfferRef[];
    const sourceUntil = JSON.parse(expiryKey) as Record<string, string>;
    for (const ref of requested) {
      const id = featuredOfferKey(ref), source = sourceUntil[id];
      if (saved.sources.get(id) !== source) {
        // A reloaded source may have a shorter or longer lifetime. Re-read its
        // grant; source metadata alone can never extend a cached entitlement.
        saved.values.delete(id);
        if (source) saved.sources.set(id, source); else saved.sources.delete(id);
      }
    }
    const missing = requested.filter(ref => !saved.values.has(featuredOfferKey(ref)));
    async function read() {
      for (let offset = 0; offset < missing.length && !request.signal.aborted; offset += 60) {
        const batch = missing.slice(offset, offset + 60);
        try {
          const result = await readFeaturedStatuses(currentQuery.current, batch, request.signal);
          if (request.signal.aborted || cache.current !== saved) return;
          for (const ref of batch) saved.values.set(featuredOfferKey(ref), null);
          const receivedAt = Date.now();
          for (const item of result.items) {
            const ref = featuredOfferKey(item), sourceEnd = Date.parse(sourceUntil[ref] ?? "");
            const until = Math.min(Date.parse(item.featuredUntil), Number.isFinite(sourceEnd) ? sourceEnd : Infinity);
            saved.values.set(ref, receivedAt + until - Date.parse(result.readAt));
          }
          setState({key, values: new Map(saved.values), sources: new Map(saved.sources), receivedAt});
        } catch {return; /* Optional labels must not disrupt ordinary discovery. */}
      }
    }
    void read(); return () => request.abort();
  }, [key, refsKey, expiryKey, ready]);
  useEffect(() => {
    const refreshVisible = () => {if (document.visibilityState === "visible") refresh(value => value + 1);};
    window.addEventListener("focus", refreshVisible); document.addEventListener("visibilitychange", refreshVisible);
    return () => {window.removeEventListener("focus", refreshVisible); document.removeEventListener("visibilitychange", refreshVisible);};
  }, []);
  const now = Math.max(clock, state.receivedAt), visible = ready && state.key === key ? state.values : new Map<string, number | null>();
  const nextExpiry = [...visible.values()].reduce<number>((earliest, value) => value !== null && value > now ? Math.min(earliest, value) : earliest, Infinity);
  useEffect(() => {
    if (!Number.isFinite(nextExpiry)) return;
    const timer = setTimeout(() => setClock(Date.now()), Math.min(60_000, Math.max(50, nextExpiry - Date.now() + 10)));
    return () => clearTimeout(timer);
  }, [nextExpiry, now]);
  return (ref: FeaturedOfferRef): boolean => {
    const id = featuredOfferKey(ref);
    return state.sources.get(id) === sourceExpiries[id] && (visible.get(id) ?? 0) > now;
  };
}
