"use client";
import { useV2Translation } from "../i18n/V2LanguageProvider";
import { getOfferTheme } from "../marketplace/offerTheme";
import { discoveryMessages } from "./discoveryMessages";

type Props = {value: string; onChange: (value: string) => void; onSearch?: () => void;
  placeholder: string; label?: string; filterCount: number; onFilters: () => void;
  kind: "listing" | "service" | "job"; searchLabel?: string; maxLength?: number};

export default function DiscoverySearchBar({value, onChange, onSearch, placeholder, label, filterCount, onFilters, kind, searchLabel, maxLength = 200}: Props) {
  const {t} = useV2Translation(discoveryMessages), theme = getOfferTheme(kind);
  return <div data-discovery-search className={`sticky z-30 rounded-2xl border ${theme.border} bg-white p-2 shadow-sm transition-[top] duration-200 motion-reduce:transition-none`}
    style={{top: "calc(var(--v2-header-visible-height, 80px) + 8px)"}}>
    <form role="search" aria-label={label ?? placeholder} className="flex min-w-0 items-center gap-2" onSubmit={event => {event.preventDefault(); onSearch?.();}}>
      <label className="min-w-0 flex-1"><span className="sr-only">{label ?? placeholder}</span>
        <input type="search" value={value} maxLength={maxLength} placeholder={placeholder}
          className="min-h-11 w-full min-w-0 rounded-xl bg-neutral-50 px-3 py-2 text-base outline-none focus:ring-2 focus:ring-neutral-500"
          onChange={event => onChange(event.target.value)} />
      </label>
      {onSearch ? <button type="submit" className={`min-h-11 shrink-0 rounded-full border px-3 py-2 text-sm font-bold ${theme.button}`}>
        <span className="sr-only sm:not-sr-only">{searchLabel ?? t("search")}</span>
        <svg className="size-5 sm:hidden" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg>
      </button> : null}
      <button type="button" aria-haspopup="dialog" onClick={onFilters}
        className={`min-h-11 shrink-0 rounded-full border ${theme.border} ${theme.text} bg-white px-4 py-2 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2`}>{t("filters")}{filterCount ? ` (${filterCount})` : ""}</button>
    </form>
  </div>;
}
