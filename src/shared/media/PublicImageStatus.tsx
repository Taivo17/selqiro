"use client";

import { useV2Translation } from "../i18n/V2LanguageProvider";

export const publicImageMessages = {
  en: {loading: "Loading image…", failed: "Could not load this image.", retry: "Retry image"},
  et: {loading: "Laen pilti…", failed: "Pilti ei õnnestunud laadida.", retry: "Lae pilt uuesti"},
} as const;

export function PublicImageStatus({failed, loading}: {failed: boolean; loading: boolean}) {
  const {t} = useV2Translation(publicImageMessages);
  return failed || loading ? <span className="pointer-events-none absolute inset-0 flex items-center justify-center px-4 text-center text-sm text-neutral-500">
    {t(failed ? "failed" : "loading")}
  </span> : null;
}

/** Keep this outside a card link or an enlarge-image button. */
export function PublicImageRetry({onRetry, className = ""}: {onRetry: () => void; className?: string}) {
  const {t} = useV2Translation(publicImageMessages);
  return <button type="button" onPointerDown={event => event.stopPropagation()} onPointerUp={event => event.stopPropagation()}
    onClick={event => {event.stopPropagation(); onRetry();}}
    className={`pointer-events-auto min-h-11 rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm font-bold text-neutral-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${className}`}>
    {t("retry")}
  </button>;
}
