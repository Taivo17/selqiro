"use client";

import { useLayoutEffect, useRef } from "react";
import { advanceMobileHeader, type HeaderScrollState } from "./mobileHeaderScroll";

/** The page scrolls normally. Only a conversation's explicitly marked history
 * can drive the header from a nested pane; galleries and editors cannot. */
export function useMobileHeader(pathname: string | null) {
  const headerRef = useRef<HTMLElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const header = headerRef.current, surface = surfaceRef.current;
    const shell = header?.parentElement;
    if (!header || !surface || !shell) return;
    const mobile = window.matchMedia("(max-width: 767px)");
    const conversation = /^\/v2\/messages\/[1-9][0-9]*\/?$/.test(pathname ?? "");
    let documentState: HeaderScrollState | null = null;
    let historyState: HeaderScrollState | null = null;
    let historySource: HTMLElement | null = null;
    let hidden = false, height = 64;
    // Pointer focus can remain on a closed trigger after a swipe. Keyboard
    // focus must stay visible; open menus and form interaction pin separately.
    const pinned = () => (header.contains(document.activeElement)
        && !!document.activeElement?.matches(":focus-visible"))
      || !!header.querySelector('[aria-expanded="true"]')
      || (conversation && (!!shell.querySelector('[data-message-thread] form[data-composer-focused="true"]')
        || !!document.activeElement?.closest('[data-message-thread] form')))
      || !!shell.querySelector('dialog[open], [role="dialog"][aria-modal="true"]');
    const paint = (next: boolean) => {
      hidden = mobile.matches && next && !pinned();
      header.dataset.headerHidden = String(hidden);
      shell.style.setProperty("--v2-header-visible-height", hidden ? "0px" : `${height}px`);
    };
    const measure = () => {
      height = Math.ceil(surface.getBoundingClientRect().height);
      shell.style.setProperty("--v2-header-height", `${height}px`);
      paint(hidden);
    };
    const onDocumentScroll = () => {
      const scroller = document.scrollingElement;
      if (!scroller || !mobile.matches || conversation) return;
      documentState = advanceMobileHeader(documentState, {
        position: scroller.scrollTop, maximum: scroller.scrollHeight - scroller.clientHeight,
        pinned: pinned(), hideAfter: height,
      });
      paint(documentState.hidden);
    };
    const onHistoryScroll = (event: Event) => {
      const pane = event.target;
      if (!conversation || !mobile.matches || !(pane instanceof HTMLElement)
        || !pane.matches("[data-conversation-history]")) return;
      if (historySource !== pane) { historySource = pane; historyState = null; }
      historyState = advanceMobileHeader(historyState, {
        position: pane.scrollTop, maximum: pane.scrollHeight - pane.clientHeight,
        pinned: pinned(), hideAfter: 8, reclaimHeight: height,
      });
      paint(historyState.hidden);
    };
    const revealForFocus = () => {
      if (header.contains(document.activeElement) || pinned()) {
        paint(false); documentState = null; historyState = null;
      }
    };
    const reset = () => { documentState = null; historyState = null; paint(false); measure(); onDocumentScroll(); };
    header.dataset.headerThread = String(conversation);
    measure(); onDocumentScroll();
    const observer = new ResizeObserver(measure);
    observer.observe(surface);
    window.addEventListener("scroll", onDocumentScroll, { passive: true });
    window.addEventListener("pageshow", reset);
    mobile.addEventListener("change", reset);
    shell.addEventListener("scroll", onHistoryScroll, { capture: true, passive: true });
    shell.addEventListener("focusin", revealForFocus);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onDocumentScroll);
      window.removeEventListener("pageshow", reset);
      mobile.removeEventListener("change", reset);
      shell.removeEventListener("scroll", onHistoryScroll, true);
      shell.removeEventListener("focusin", revealForFocus);
      shell.style.removeProperty("--v2-header-height");
      shell.style.removeProperty("--v2-header-visible-height");
    };
  }, [pathname]);
  return { headerRef, surfaceRef };
}
