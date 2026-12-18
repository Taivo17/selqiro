"use client";
import { useEffect, useRef, type RefObject } from "react";
import { recordFeaturedImpression } from "./featuredDiscoveryClient";

/** Count a card only after half of it remains visible for one continuous second. */
export function useFeaturedImpressions(root: RefObject<HTMLElement | null>, scopeKey: string, tokens: ReadonlyMap<string, string>, enabled = true) {
  const tokenKey = JSON.stringify([...tokens]), observed = useRef(new Set<string>());
  useEffect(() => {observed.current = new Set();}, [scopeKey]);
  useEffect(() => {
    const element = root.current;
    if (!enabled || !element || typeof IntersectionObserver === "undefined") return;
    const timers = new Map<string, ReturnType<typeof setTimeout>>(), visible = new Set<string>();
    const clear = (key: string) => {const timer = timers.get(key); if (timer) clearTimeout(timer); timers.delete(key);};
    const schedule = (key: string) => {
      if (document.visibilityState !== "visible" || !visible.has(key) || observed.current.has(key) || timers.has(key) || !tokens.has(key)) return;
      timers.set(key, setTimeout(() => {
        timers.delete(key);
        if (document.visibilityState !== "visible" || !visible.has(key)) return;
        observed.current.add(key); void recordFeaturedImpression(tokens.get(key)!);
      }, 1000));
    };
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const key = (entry.target as HTMLElement).dataset.featuredOfferId;
        if (!key) continue;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {visible.add(key); schedule(key);}
        else {visible.delete(key); clear(key);}
      }
    }, {threshold: [0, 0.5, 1]});
    element.querySelectorAll<HTMLElement>("[data-featured-offer-id]").forEach(card => observer.observe(card));
    const visibility = () => {for (const key of visible) {clear(key); schedule(key);}};
    document.addEventListener("visibilitychange", visibility);
    return () => {observer.disconnect(); for (const key of timers.keys()) clear(key); document.removeEventListener("visibilitychange", visibility);};
    // Tokens are immutable per response. Avoid restarting dwell timers on unrelated rerenders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, scopeKey, tokenKey, enabled]);
}
