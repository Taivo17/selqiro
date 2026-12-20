"use client";
import { useEffect } from "react";

/** Ordinary same-tab, same-origin links can use client navigation and skip
 * beforeunload. Hash-only changes, downloads and new tabs keep this editor. */
export function isAdvertisingEditorExit(event: MouseEvent, currentHref: string): boolean {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  const target = event.target as Element | null;
  const anchor = target && typeof target.closest === "function" ? target.closest<HTMLAnchorElement>("a[href]") : null;
  if (!anchor || anchor.hasAttribute("download") || anchor.target && anchor.target.toLowerCase() !== "_self") return false;
  try {
    const here = new URL(currentHref), destination = new URL(anchor.href, here);
    return destination.origin === here.origin && ["https:", "http:"].includes(destination.protocol)
      && (destination.pathname !== here.pathname || destination.search !== here.search);
  } catch {return false;}
}

export function installAdvertisingUnsavedNavigation(targetWindow: Window, targetDocument: Document, message: string): () => void {
  let approvedAnchor = false, reset: ReturnType<typeof setTimeout> | null = null;
  const beforeUnload = (event: BeforeUnloadEvent) => {
    if (approvedAnchor) return;
    event.preventDefault(); event.returnValue = "";
  };
  const click = (event: MouseEvent) => {
    if (!isAdvertisingEditorExit(event, targetWindow.location.href)) return;
    if (!targetWindow.confirm(message)) {event.preventDefault(); event.stopPropagation(); return;}
    // A native same-origin anchor may unload during this click's default
    // action. Its explicit confirmation should not be followed by a second
    // beforeunload confirmation. A later unrelated unload is guarded again.
    approvedAnchor = true;
    if (reset !== null) clearTimeout(reset);
    reset = setTimeout(() => {approvedAnchor = false; reset = null;}, 0);
  };
  targetDocument.addEventListener("click", click, true);
  targetWindow.addEventListener("beforeunload", beforeUnload);
  return () => {
    if (reset !== null) clearTimeout(reset);
    targetDocument.removeEventListener("click", click, true);
    targetWindow.removeEventListener("beforeunload", beforeUnload);
  };
}

/** Browser-history traversal has no cancellable anchor event. This hook does
 * not patch history or router internals; users should explicitly save first. */
export function useAdvertisingUnsavedNavigation(dirty: boolean, message: string) {
  useEffect(() => {
    if (!dirty) return;
    return installAdvertisingUnsavedNavigation(window, document, message);
  }, [dirty, message]);
}
