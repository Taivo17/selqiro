"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { publicImageDemand } from "./publicImageDemand";

// A public route may perform several bounded eligibility/storage checks. Allow
// those checks to finish, but never let a stalled image hold a queue slot forever.
export const PUBLIC_IMAGE_DEADLINE_MS = 65_000;

type ImageRequest = Readonly<{ source: string | null | undefined; revision: number }>;
type ImageOperation = {
  request: ImageRequest;
  element: HTMLImageElement | null;
  started: boolean;
  ended: boolean;
  cancelled: boolean;
  timer: ReturnType<typeof setTimeout> | null;
  cancelDemand?: () => void;
  release?: () => void;
  settle: (failed: boolean) => void;
};

/** Image presentation only. The caller supplies the existing public URL; retry
 * never invents a URL, skips an eligibility check, or starts an upload. */
export function usePublicImage(source: string | null | undefined, defer = false) {
  const ref = useRef<HTMLImageElement>(null);
  const [revision, setRevision] = useState(0);
  const key = JSON.stringify([source, revision]);
  // Object identity also separates A -> B -> A; a late event for the first A
  // cannot settle the later request even though their URL and revision match.
  const request = useMemo<ImageRequest>(() => ({ source, revision }), [source, revision]);
  const [requested, setRequested] = useState<ImageRequest | null>(null);
  const [permitted, setPermitted] = useState<ImageOperation | null>(null);
  const [outcome, setOutcome] = useState<{ request: ImageRequest; failed: boolean } | null>(null);
  const operation = useRef<ImageOperation | null>(null);
  const active = !!source && (!defer || requested === request);
  const settled = outcome?.request === request;
  const failed = outcome?.request === request && outcome.failed;

  useEffect(() => {
    if (!source || !defer || settled) return;
    const element = ref.current;
    if (!element) return;
    let live = true;
    const update = (nearby: boolean) => {
      if (!live) return;
      // Already-started reads finish normally. Waiting cards must leave the
      // queue when scrolled away, and may rejoin if they become nearby again.
      const ticket = operation.current;
      if (ticket?.request === request && ticket.started) return;
      setRequested(nearby ? request : null);
    };
    if (typeof IntersectionObserver !== "function") { update(true); return () => { live = false; }; }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.target === element) update(entry.isIntersecting);
    }, { rootMargin: "250px 0px", threshold: 0 });
    // The browser also intersects overflow ancestors, so horizontally clipped
    // thumbnails do not consume slots until scrolled into the thumbnail strip.
    // Keep observing until settlement: effect replay can replace a started
    // operation with a waiting one while preserving this same image element.
    observer.observe(element);
    return () => { live = false; observer.disconnect(); };
  }, [source, defer, request, settled]);

  useEffect(() => {
    if (!active) return;
    const ticket: ImageOperation = {
      request, element: ref.current, started: false, ended: false, cancelled: false, timer: null,
      settle: () => {},
    };
    operation.current = ticket;
    setOutcome(null);
    const clearTimer = () => {
      if (ticket.timer !== null) clearTimeout(ticket.timer);
      ticket.timer = null;
    };
    const release = () => { ticket.cancelDemand?.(); ticket.release?.(); };
    ticket.settle = (didFail: boolean) => {
      if (operation.current !== ticket || ticket.ended) return;
      ticket.ended = true;
      clearTimer();
      // Detach the exact in-flight element before granting the next background
      // read. It can already be unmounted; ref.current may be a newer element.
      if (didFail) ticket.element?.removeAttribute("src");
      setOutcome({ request, failed: didFail });
      release();
    };
    const armDeadline = () => {
      clearTimer();
      ticket.timer = setTimeout(() => ticket.settle(true), PUBLIC_IMAGE_DEADLINE_MS);
    };
    const start = (releaseSlot: () => void) => {
      if (operation.current !== ticket || ticket.ended) { releaseSlot(); return; }
      ticket.release = releaseSlot;
      ticket.started = true;
      armDeadline();
      setPermitted(ticket);
    };
    armDeadline();
    if (defer) {
      ticket.cancelDemand = publicImageDemand.acquire(start, () => ticket.settle(true));
      if (ticket.ended) ticket.cancelDemand();
    } else start(() => {});
    return () => {
      if (operation.current === ticket) operation.current = null;
      ticket.cancelled = true;
      clearTimer();
      if (!ticket.ended) {
        ticket.ended = true;
        ticket.element?.removeAttribute("src");
      }
      release();
    };
  }, [active, request, defer]);

  useEffect(() => {
    const ticket = operation.current;
    if (!ticket || ticket.request !== request || !ticket.started || ticket.ended) return;
    const element = ref.current;
    // React can replay effects while preserving the host element. Cleanup has
    // cancelled that element's old read; only the newly granted ticket may
    // reattach it. Normal rendering has already attached this same exact URL.
    if (element && source && (!defer || permitted === ticket) && element.getAttribute("src") !== source) {
      element.setAttribute("src", source);
    }
    // A cached image may settle before hydration attaches its load callback.
    if (element?.complete && element.currentSrc) ticket.settle(element.naturalWidth === 0);
  }, [request, permitted, source, defer]);

  const settle = (didFail: boolean) => {
    const ticket = operation.current;
    if (ticket?.request === request && ticket === permitted && ticket.started) ticket.settle(didFail);
  };
  return {
    ref, key,
    src: active && !failed && (!defer || (permitted?.request === request && !permitted.cancelled)) ? source ?? undefined : undefined,
    failed,
    loading: !!source && outcome?.request !== request,
    loaded: outcome?.request === request && !outcome.failed,
    onLoad: () => settle(false), onError: () => settle(true),
    // A retry gets a new element and request identity. Visible background images
    // return through the same observer and bounded queue; foreground is immediate.
    retry: () => setRevision(value => value + 1),
  };
}
