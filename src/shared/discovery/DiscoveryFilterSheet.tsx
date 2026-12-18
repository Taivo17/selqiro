"use client";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { useV2Translation } from "../i18n/V2LanguageProvider";
import { discoveryMessages } from "./discoveryMessages";

type Props = {children: ReactNode; onClose: () => void; onClear: () => void;
  onApply?: () => void; description?: string; applyLabel?: string};

/** All discovery views use the same keyboard, focus and mobile sheet behaviour. */
export default function DiscoveryFilterSheet({children, onClose, onClear, onApply, description, applyLabel}: Props) {
  const {t} = useV2Translation(discoveryMessages), id = useId();
  const ref = useRef<HTMLDialogElement>(null), closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.documentElement.style.overflow;
    dialog.showModal(); document.documentElement.style.overflow = "hidden";
    closeRef.current?.focus({preventScroll: true});
    return () => {
      dialog.close(); document.documentElement.style.overflow = overflow;
      if (previousFocus?.isConnected) previousFocus.focus({preventScroll: true});
    };
  }, []);
  return <dialog ref={ref} aria-labelledby={`${id}-title`} aria-describedby={`${id}-help`}
    className="fixed inset-y-0 left-auto right-0 m-0 h-[100dvh] max-h-none w-full max-w-lg border-0 bg-white p-0 text-neutral-950 shadow-2xl backdrop:bg-black/35"
    onCancel={event => {event.preventDefault(); onClose();}} onClick={event => {if (event.target === event.currentTarget) onClose();}}>
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-neutral-200 px-5 py-4">
        <h2 id={`${id}-title`} className="text-xl font-black sm:text-2xl">{t("refineSearch")}</h2>
        <button ref={closeRef} type="button" aria-label={t("closeFilters")} onClick={onClose}
          className="flex size-11 shrink-0 items-center justify-center rounded-full border border-neutral-300 text-2xl focus-visible:outline-2 focus-visible:outline-offset-2">×</button>
      </header>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 sm:p-5">
        <p id={`${id}-help`} className="text-sm leading-6 text-neutral-600">{description ?? t("filtersHelp")}</p>
        {children}
      </div>
      <footer className="shrink-0 space-y-2 border-t border-neutral-200 bg-white p-4 sm:p-5" style={{paddingBottom: "max(env(safe-area-inset-bottom), 16px)"}}>
        <button type="button" onClick={onApply ?? onClose} className="min-h-12 w-full rounded-full bg-neutral-950 px-5 py-3 font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2">{applyLabel ?? t("showResults")}</button>
        <button type="button" onClick={onClear} className="min-h-11 w-full rounded-full border border-neutral-300 px-5 py-2 font-bold focus-visible:outline-2 focus-visible:outline-offset-2">{t("clearFilters")}</button>
      </footer>
    </div>
  </dialog>;
}
