"use client";
import { useEffect, useRef } from "react";
import { DISCOVERY_PREFETCH_REMAINING } from "./discoveryConstants";

/** The 25th card of a 30-card batch triggers the next bounded read.
 * A visible manual button remains available when observation is unsupported. */
export function useScrollBatchTrigger(count: number, enabled: boolean, loadMore: () => void) {
  const grid = useRef<HTMLDivElement>(null), latest = useRef(loadMore);
  useEffect(() => {latest.current = loadMore;}, [loadMore]);
  useEffect(() => {
    if (!enabled || count === 0 || typeof IntersectionObserver === "undefined") return;
    const target = grid.current?.children[Math.max(0, count - DISCOVERY_PREFETCH_REMAINING - 1)];
    if (!target) return;
    let fired = false;
    const observer = new IntersectionObserver(entries => {
      if (!fired && entries.some(entry => entry.isIntersecting)) {
        fired = true; observer.disconnect(); latest.current();
      }
    }, {rootMargin: "0px", threshold: 0});
    observer.observe(target);
    return () => observer.disconnect();
  }, [count, enabled]);
  return grid;
}
