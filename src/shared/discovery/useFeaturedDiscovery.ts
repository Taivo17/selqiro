"use client";
import { useEffect, useRef, useState } from "react";
import type { DiscoveryTab } from "./discoveryLocation";
import type { DiscoveryCursor } from "./locationSearchResponse";
import { useScrollPages } from "./useScrollPages";
import { readFeaturedOffers, type FeaturedQuery } from "./featuredDiscoveryClient";
import { featuredOfferKey, type FeaturedItem, type FeaturedPage } from "./featuredDiscoveryResponse";
import { readFeaturedVisit, saveFeaturedReturn, prepareFeaturedBrowse, featuredMode, featuredViewUrl, type FeaturedReturn } from "./featuredDiscoveryReturn";

type ViewPage<Card> = FeaturedPage<Card> & {receivedAt: number; origins: Record<string, DiscoveryCursor | null>};
export function useFeaturedDiscovery<Card>(options: {tab: DiscoveryTab; scopeKey: string; requestKey?: string; audienceKey: string; ready: boolean;
  params: URLSearchParams; query: FeaturedQuery<Card>}) {
  const mode = featuredMode(options.params), bootKey = `${options.scopeKey}:${mode}`;
  const [boot, setBoot] = useState<{key: string; seed: string; context: FeaturedReturn | null} | null>(null);
  const preferred = useRef<{audience: string; seed: string} | null>(null), scrollLeft = useRef(0), lastBootKey = useRef("");
  const [position, setPosition] = useState<{key: string; left: number} | null>(null);
  const rootRef = useRef<HTMLDivElement>(null), [restart, setRestart] = useState(0), [clock, setClock] = useState(0);
  useEffect(() => {
    if (!options.ready || mode === "invalid") return;
    const visit = readFeaturedVisit({tab: options.tab, scopeKey: options.scopeKey, audienceKey: options.audienceKey,
      preferredSeed: preferred.current?.audience === options.audienceKey ? preferred.current.seed : undefined});
    preferred.current = {audience: options.audienceKey, seed: visit.seed};
    if (lastBootKey.current !== bootKey) {lastBootKey.current = bootKey; scrollLeft.current = visit.context?.scrollLeft ?? 0;}
    setBoot(previous => previous?.key === bootKey ? previous : {key: bootKey, ...visit});
  }, [bootKey, mode, options.ready, options.tab, options.scopeKey, options.audienceKey]);
  const visit = boot?.key === bootKey ? boot : null, ready = options.ready && mode !== "invalid" && !!visit;
  const snapshot = visit?.context ?? null, seed = visit?.seed ?? "";
  const data = useScrollPages<ViewPage<Card>, DiscoveryCursor | null>({key: `${bootKey}:${options.requestKey ?? options.scopeKey}:${seed}:${restart}`, ready,
    initialCursor: mode === "all" ? snapshot?.cursor ?? null : null, debounceMs: 200,
    read: async (cursor, signal) => {
      const page = await readFeaturedOffers(options.query, seed, mode === "all" ? 30 : 15, cursor, signal);
      return {...page, receivedAt: Date.now(), origins: Object.fromEntries(page.items.map(item => [featuredOfferKey(options.query.offerRef(item.card)), cursor]))};
    }, nextCursor: page => mode === "all" ? page.nextCursor : null,
    merge: (before, after) => {
      const known = new Set(before.items.map(item => featuredOfferKey(options.query.offerRef(item.card))));
      return {...after, items: [...before.items, ...after.items.filter(item => !known.has(featuredOfferKey(options.query.offerRef(item.card))))],
        origins: {...after.origins, ...before.origins}};
    }});
  const page = data.page, revalidate = data.revalidate;
  const serverNow = page ? Date.parse(page.readAt) + Math.max(0, clock - page.receivedAt) : 0;
  const items = page?.items.filter(item => Date.parse(item.featuredUntil) > serverNow) ?? [];
  const earliest = items.reduce((min, item) => Math.min(min, Date.parse(item.featuredUntil)), Infinity);
  useEffect(() => {
    if (!page || !Number.isFinite(earliest)) return;
    const elapsed = Date.parse(page.readAt) + Math.max(0, Date.now() - page.receivedAt);
    const delay = Math.min(60_000, Math.max(50, earliest - elapsed + 10));
    const timer = setTimeout(() => setClock(Date.now()), delay);
    return () => clearTimeout(timer);
  }, [page, earliest, clock]);
  const loadedCount = page?.items.length ?? 0;
  useEffect(() => {
    if (!ready) return;
    const refresh = () => {if (document.visibilityState === "visible" && (mode !== "all" || loadedCount <= 30)) void revalidate();};
    window.addEventListener("focus", refresh); document.addEventListener("visibilitychange", refresh);
    return () => {window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", refresh);};
  }, [ready, mode, loadedCount, revalidate]);
  const allHref = featuredViewUrl(options.tab, options.params, true), backHref = featuredViewUrl(options.tab, options.params, false);
  return {...data, mode, ready, seed, scopeKey: options.scopeKey, rootRef, snapshot, items,
    totalCount: page ? Math.max(items.length, page.totalCount - (page.items.length - items.length)) : 0,
    allHref, backHref, itemKey: (item: FeaturedItem<Card>) => featuredOfferKey(options.query.offerRef(item.card)),
    restoreScrollLeft: position?.key === bootKey ? position.left : snapshot?.scrollLeft ?? 0,
    onScrollPosition: (left: number) => {scrollLeft.current = left; setPosition(before => before?.key === bootKey && before.left === left ? before : {key: bootKey, left});},
    prepareBrowse: (href: string) => {if (visit) prepareFeaturedBrowse(href, {seed, scopeKey: options.scopeKey, audienceKey: options.audienceKey});},
    remember: (item: FeaturedItem<Card>, top: number) => {
      const ref = options.query.offerRef(item.card), key = featuredOfferKey(ref);
      if (!visit || !page || !Object.hasOwn(page.origins, key)) return;
      saveFeaturedReturn({tab: options.tab, scopeKey: options.scopeKey, audienceKey: options.audienceKey, seed,
        offerRef: ref, cursor: mode === "all" ? page.origins[key] : null, mode: mode === "all" ? "all" : "rail", scrollLeft: scrollLeft.current, top});
    },
    fromBeginning: () => {setBoot(visit ? {...visit, context: null} : null); setRestart(value => value + 1);},
  };
}
export type FeaturedDiscoveryState<Card> = ReturnType<typeof useFeaturedDiscovery<Card>>;
