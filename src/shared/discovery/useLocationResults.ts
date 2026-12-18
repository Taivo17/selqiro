"use client";
import { useEffect, useRef, useState } from "react";
import { useScrollPages } from "./useScrollPages";
import { mergeLocationSearchPages, type DiscoveryCursor, type LocationSearchPage } from "./locationSearchResponse";
import { clearLocationReturn, readLocationReturn, saveLocationReturn, type DiscoveryTab, type LocationReturn } from "./locationSearchReturn";

type ViewPage<Card> = LocationSearchPage<Card> & {origins: Readonly<Record<string, DiscoveryCursor | null>>};
export function useLocationResults<Card>(options: {tab: DiscoveryTab; key: string; ready: boolean;
  layoutReady?: boolean;
  read: (cursor: DiscoveryCursor | null, signal: AbortSignal) => Promise<LocationSearchPage<Card>>; id: (card: Card) => string}) {
  const [boot, setBoot] = useState<{key: string; snapshot: LocationReturn | null}>({key: "", snapshot: null});
  const [restart, setRestart] = useState(0), restored = useRef("");
  useEffect(() => {
    if (!options.ready) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Read browser-only return metadata before allowing the first bounded page read.
    setBoot(previous => previous.key === options.key ? previous : {key: options.key, snapshot: readLocationReturn(options.tab, options.key)});
  }, [options.key, options.ready, options.tab]);
  const snapshot = boot.key === options.key ? boot.snapshot : null;
  const data = useScrollPages<ViewPage<Card>, DiscoveryCursor | null>({key: `${options.key}:${restart}`, ready: options.ready && boot.key === options.key,
    initialCursor: snapshot?.cursor ?? null, debounceMs: 300,
    read: async (cursor, signal) => {
      const page = await options.read(cursor, signal);
      return {...page, origins: Object.fromEntries(page.items.map(item => [options.id(item.card), cursor]))};
    }, nextCursor: page => page.nextCursor,
    merge: (before, after) => ({...mergeLocationSearchPages(before, after, options.id), origins: {...after.origins, ...before.origins}})});
  const ids = data.page?.items.map(item => options.id(item.card)).join(",") ?? "";
  useEffect(() => {
    if (!snapshot || restored.current === snapshot.token) return;
    // A user may start scrolling while the featured layout is still loading.
    // That intent also cancels a restoration which has not started yet.
    const moved = () => {restored.current = snapshot.token; clearLocationReturn(snapshot.token);};
    const events = ["wheel", "touchstart", "pointerdown", "keydown"];
    events.forEach(event => window.addEventListener(event, moved, {passive: true}));
    return () => events.forEach(event => window.removeEventListener(event, moved));
  }, [snapshot]);
  useEffect(() => {
    if (!snapshot || restored.current === snapshot.token || !options.ready || options.layoutReady === false || data.loading || data.error || !data.page) return;
    let active = true; const timers: ReturnType<typeof setTimeout>[] = [], previous = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    const stop = (consume: boolean) => {if (!active) return; active = false; timers.forEach(clearTimeout); window.history.scrollRestoration = previous;
      if (consume) {restored.current = snapshot.token; clearLocationReturn(snapshot.token);}};
    const moved = () => stop(true);
    for (const event of ["wheel", "touchstart", "pointerdown", "keydown"]) window.addEventListener(event, moved, {passive: true});
    for (const delay of [0, 120, 360]) timers.push(setTimeout(() => {
      if (!active) return;
      const card = Array.from(document.querySelectorAll<HTMLElement>("[data-discovery-id]")).find(element => element.dataset.discoveryId === snapshot.cardId);
      if (card) window.scrollTo({top: Math.max(0, window.scrollY + card.getBoundingClientRect().top - snapshot.top), behavior: "auto"});
      if (delay === 360) stop(true);
    }, delay));
    return () => {stop(false); for (const event of ["wheel", "touchstart", "pointerdown", "keydown"]) window.removeEventListener(event, moved);};
  }, [snapshot, options.ready, options.layoutReady, data.loading, data.error, data.page, ids]);
  return {...data, resumed: snapshot?.cursor !== null && snapshot?.cursor !== undefined,
    fromBeginning: () => {clearLocationReturn(); setBoot({key: options.key, snapshot: null}); setRestart(value => value + 1);},
    remember: (card: Card, top: number) => {
      const id = options.id(card); if (!data.page || !Object.hasOwn(data.page.origins, id)) return;
      saveLocationReturn({tab: options.tab, key: options.key, cardId: id, cursor: data.page.origins[id], top});
    }};
}
