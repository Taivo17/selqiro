"use client";

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState, type FocusEvent, type MouseEvent, type ReactNode } from "react";
import { getOfferSectionClass, getOfferTheme } from "../marketplace/offerTheme";
import { FeaturedStar } from "./FeaturedBadge";
import styles from "./featuredOfferRail.module.css";

export type FeaturedOfferRailProps<Item> = {
  kind: "listing" | "service" | "job";
  items: readonly Item[];
  itemKey: (item: Item) => string;
  renderItem: (item: Item, index: number) => ReactNode;
  title: string;
  allHref: string;
  allLabel: string;
  previousLabel: string;
  nextLabel: string;
  scopeKey: string;
  onViewAll?: (event: MouseEvent<HTMLAnchorElement>) => void;
  onScrollPosition?: (left: number) => void;
  restoreScrollLeft?: number | null;
};

type Edges = {overflow: boolean; start: boolean; end: boolean};
const EDGE_TOLERANCE = 2;

function Arrow({direction}: {direction: -1 | 1}) {
  return <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" width="20" height="20">
    <path d={direction === -1 ? "m14 6-6 6 6 6" : "m10 6 6 6-6 6"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

/** A new filter/viewer/visit scope owns a fresh viewport and restoration attempt. */
export default function FeaturedOfferRail<Item>(props: FeaturedOfferRailProps<Item>) {
  return <FeaturedOfferRailVisit key={props.scopeKey} {...props} />;
}

function FeaturedOfferRailVisit<Item>({kind, items, itemKey, renderItem, title, allHref, allLabel,
  previousLabel, nextLabel, onViewAll, onScrollPosition, restoreScrollLeft}: FeaturedOfferRailProps<Item>) {
  const railRef = useRef<HTMLUListElement>(null), restoreApplied = useRef(false), interacted = useRef(false);
  const [edges, setEdges] = useState<Edges>({overflow: false, start: true, end: true});
  const id = useId(), headingId = `${id}-heading`, railId = `${id}-rail`, theme = getOfferTheme(kind);
  // Eligibility and selection belong to the caller; this surface remains bounded even if it receives a larger page.
  const visibleItems = items.slice(0, 15), itemKeys = visibleItems.map(itemKey), measureKey = JSON.stringify(itemKeys);
  const hasItems = visibleItems.length > 0;

  useLayoutEffect(() => {
    if (!hasItems || restoreApplied.current || interacted.current || restoreScrollLeft == null
      || !Number.isFinite(restoreScrollLeft) || restoreScrollLeft < 0) return;
    const rail = railRef.current;
    if (!rail) return;
    rail.scrollLeft = Math.min(restoreScrollLeft, Math.max(0, rail.scrollWidth - rail.clientWidth));
    restoreApplied.current = true;
  }, [hasItems, measureKey, restoreScrollLeft]);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const maximum = Math.max(0, rail.scrollWidth - rail.clientWidth), left = Math.max(0, Math.min(rail.scrollLeft, maximum));
      const next = {overflow: maximum > EDGE_TOLERANCE, start: left <= EDGE_TOLERANCE, end: maximum - left <= EDGE_TOLERANCE};
      setEdges(previous => previous.overflow === next.overflow && previous.start === next.start && previous.end === next.end ? previous : next);
    };
    const schedule = () => {if (!frame) frame = requestAnimationFrame(measure);};
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    observer?.observe(rail);
    for (const item of rail.children) observer?.observe(item);
    rail.addEventListener("scroll", schedule, {passive: true});
    window.addEventListener("resize", schedule, {passive: true});
    schedule();
    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer?.disconnect();
      rail.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [measureKey]);

  const beginInteraction = () => {interacted.current = true;};
  function move(direction: -1 | 1) {
    const rail = railRef.current, first = rail?.firstElementChild, second = first?.nextElementSibling;
    if (!rail || !first) return;
    beginInteraction();
    const firstBounds = first.getBoundingClientRect();
    const stride = second ? second.getBoundingClientRect().left - firstBounds.left : firstBounds.width;
    const count = stride > 0 ? Math.max(1, Math.floor(rail.clientWidth / stride)) : 1;
    const distance = stride > 0 ? count * stride : rail.clientWidth;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rail.scrollBy({left: direction * distance, behavior: reducedMotion ? "auto" : "smooth"});
  }

  function revealFocusedItem(event: FocusEvent<HTMLUListElement>) {
    const rail = event.currentTarget;
    const item = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-featured-offer-id]") : null;
    if (!item || item.parentElement !== rail) return;
    const bounds = item.getBoundingClientRect(), viewport = rail.getBoundingClientRect();
    const left = bounds.left < viewport.left + 4 ? bounds.left - viewport.left - 4
      : bounds.right > viewport.right - 4 ? bounds.right - viewport.right + 4 : 0;
    // Reveal the focused card in its row without moving the document or overriding native wheel/touch behavior.
    if (left) rail.scrollBy({left, behavior: "auto"});
  }

  if (!hasItems) return null;
  const controlClass = `${styles.control} ${theme.border} ${theme.text}`;
  return <section aria-labelledby={headingId} data-featured-section={kind} className={`${getOfferSectionClass(kind, "featured")} ${styles.section}`}>
    <header className={styles.header}>
      <h2 id={headingId} className="flex min-w-0 items-center gap-2 text-lg font-black leading-6 text-neutral-950 sm:text-xl"><FeaturedStar /><span>{title}</span></h2>
      <div className={styles.actions}>
        {edges.overflow ? <div className={styles.arrows}>
          <button type="button" className={controlClass} aria-label={previousLabel} aria-controls={railId}
            disabled={edges.start} onClick={() => move(-1)}><Arrow direction={-1} /></button>
          <button type="button" className={controlClass} aria-label={nextLabel} aria-controls={railId}
            disabled={edges.end} onClick={() => move(1)}><Arrow direction={1} /></button>
        </div> : null}
        <Link href={allHref} prefetch={false} onClick={onViewAll} className={`${controlClass} ${styles.all}`}>{allLabel}</Link>
      </div>
    </header>
    <ul id={railId} ref={railRef} role="list" aria-labelledby={headingId} tabIndex={0} data-featured-rail={kind}
      className={`${styles.viewport} ${theme.text}`} onFocusCapture={revealFocusedItem}
      onPointerDown={beginInteraction} onTouchStart={beginInteraction} onWheel={beginInteraction} onKeyDown={beginInteraction}
      onScroll={event => {
        const rail = event.currentTarget;
        onScrollPosition?.(Math.max(0, Math.min(rail.scrollLeft, Math.max(0, rail.scrollWidth - rail.clientWidth))));
      }}>
      {visibleItems.map((item, index) => <li key={itemKeys[index]} data-featured-offer-id={itemKeys[index]} className={styles.item}>
        {renderItem(item, index)}
      </li>)}
    </ul>
  </section>;
}
