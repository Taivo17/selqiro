"use client";
import { useEffect, useRef, type RefObject } from "react";
import { consumeFeaturedReturn, type FeaturedReturn } from "./featuredDiscoveryReturn";
import { featuredOfferKey } from "./featuredDiscoveryResponse";

/** Restore only this featured container, never the duplicate card in natural results. */
export function useFeaturedPosition(root: RefObject<HTMLElement | null>, context: FeaturedReturn | null, ready: boolean) {
  const finished = useRef<string | null>(null);
  const release = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!context || finished.current === context.token) return;
    const moved = () => {finished.current = context.token; release.current?.(); consumeFeaturedReturn(context.token);};
    const events = ["wheel", "touchstart", "pointerdown", "keydown"];
    events.forEach(event => window.addEventListener(event, moved, {passive: true}));
    return () => events.forEach(event => window.removeEventListener(event, moved));
  }, [context]);
  useEffect(() => {
    if (!context || !ready || finished.current === context.token || !root.current) return;
    let active = true;
    const previous = window.history.scrollRestoration, timers: ReturnType<typeof setTimeout>[] = [];
    window.history.scrollRestoration = "manual";
    const stop = () => {
      if (!active) return;
      active = false; timers.forEach(clearTimeout); window.history.scrollRestoration = previous;
    };
    release.current = stop;
    for (const delay of [0, 120, 360]) timers.push(setTimeout(() => {
      if (!active || finished.current === context.token) return;
      const container = root.current;
      if (!container) {finished.current = context.token; consumeFeaturedReturn(context.token); stop(); return;}
      const card = Array.from(container.querySelectorAll<HTMLElement>("[data-featured-offer-id]"))
        .find(node => node.dataset.featuredOfferId === featuredOfferKey(context.offerRef));
      const target = card ? window.scrollY + card.getBoundingClientRect().top - context.top : context.scrollY;
      window.scrollTo({top: Math.max(0, target), behavior: "auto"});
      if (delay === 360) {finished.current = context.token; consumeFeaturedReturn(context.token); stop();}
    }, delay));
    return () => {stop(); if (release.current === stop) release.current = null;};
  }, [context, ready, root]);
}
