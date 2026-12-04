"use client";

import { useEffect, useRef, useState } from "react";

/** Image presentation only. The caller supplies the existing public URL; retry
 * never invents a URL, skips an eligibility check, or starts an upload. */
export function usePublicImage(source: string | null | undefined, defer = false) {
  const ref = useRef<HTMLImageElement>(null);
  const [revision, setRevision] = useState(0);
  const key = JSON.stringify([source, revision]);
  const [requested, setRequested] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<{key: string; failed: boolean} | null>(null);
  const operation = useRef<{key: string} | null>(null);
  const active = !!source && (!defer || requested === key);

  useEffect(() => {
    if (!source || active) return;
    const element = ref.current;
    if (!element) return;
    let live = true;
    const start = () => {if (live) setRequested(key);};
    // Native lazy loading may request several screens of full-size images. Only
    // nearby cards need a source yet; unsupported observers still show images.
    if (typeof IntersectionObserver !== "function") {start(); return () => {live = false;};}
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {start(); observer.disconnect();}
    }, {rootMargin: "250px", threshold: 0});
    observer.observe(element);
    return () => {live = false; observer.disconnect();};
  }, [source, active, key]);

  useEffect(() => {
    if (!active) return;
    const ticket = {key}; operation.current = ticket;
    const element = ref.current;
    // A cached image may settle before hydration attaches its load callback.
    if (element?.complete && element.currentSrc) {
      // Synchronize the external image state, not another React state value.
      setOutcome({key, failed: element.naturalWidth === 0});
    } else setOutcome(null); // A reopened viewer has a new element and a new read.
    return () => {if (operation.current === ticket) operation.current = null;};
  }, [active, key]);

  const settle = (failed: boolean) => {if (operation.current?.key === key) setOutcome({key, failed});};
  return {
    ref, key, src: active ? source ?? undefined : undefined,
    failed: outcome?.key === key && outcome.failed,
    loading: !!source && outcome?.key !== key,
    onLoad: () => settle(false), onError: () => settle(true),
    retry: () => {
      // An explicit retry is immediate even for an observer-delayed image.
      setRequested(JSON.stringify([source, revision + 1]));
      setRevision(value => value + 1);
    },
  };
}
