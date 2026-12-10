"use client";

import { useId } from "react";
import DiscoveryLocationPicker from "../../../shared/discovery/DiscoveryLocationPicker";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { getOfferTheme } from "../../../shared/marketplace/offerTheme";
import { useHomeSearch } from "../model/useHomeSearch";
import { homeSearchMessages } from "../model/homeSearchMessages";

const choices = [
  {tab: "products", kind: "listing", hint: "productsHint", action: "searchProducts"},
  {tab: "services", kind: "service", hint: "servicesHint", action: "searchServices"},
  {tab: "jobs", kind: "job", hint: "jobsHint", action: "searchJobs"},
] as const;

export default function HomeSearch() {
  const {t} = useV2Translation(homeSearchMessages), search = useHomeSearch(), id = useId();
  const selected = choices.find(choice => choice.tab === search.tab) ?? choices[0];
  const theme = getOfferTheme(selected.kind);
  const status = search.editingLocation ? t("choosePlace") : search.center.pending ? t("checkPlace")
    : search.center.error ? t("repairPlace") : "";

  return <form role="search" aria-label={t("searchLabel")} onSubmit={search.submit} className="space-y-5">
    <fieldset>
      <legend className="mb-3 text-sm font-bold text-neutral-700">{t("chooseType")}</legend>
      <div className="grid min-w-0 grid-cols-3 gap-2 rounded-[24px] border border-neutral-200 bg-white p-2">
        {choices.map(choice => <label key={choice.tab} className="relative min-w-0 cursor-pointer">
          <input type="radio" name={`${id}-type`} value={choice.tab} checked={search.tab === choice.tab}
            onChange={() => search.changeTab(choice.tab)} className="peer sr-only" />
          <span className={`flex min-h-14 items-center justify-center rounded-[18px] border px-2 py-3 text-center text-sm font-black transition peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-neutral-900 sm:text-base ${search.tab === choice.tab ? getOfferTheme(choice.kind).activeTab : "border-transparent text-neutral-600 hover:bg-neutral-50"}`}>
            {t(choice.tab)}
          </span>
        </label>)}
      </div>
    </fieldset>

    <div>
      <label htmlFor={`${id}-query`} className="block text-sm font-bold text-neutral-700">{t("keyword")}</label>
      <input id={`${id}-query`} type="search" value={search.query} onChange={event => search.changeQuery(event.target.value)}
        maxLength={160} placeholder={t(selected.hint)} enterKeyHint="search" autoComplete="off"
        onKeyDown={search.queryKeyDown} onCompositionStart={() => search.setQueryComposing(true)} onCompositionEnd={() => search.setQueryComposing(false)}
        aria-invalid={search.queryInvalid} aria-describedby={`${id}-query-help${search.queryInvalid ? ` ${id}-query-error` : ""}`}
        className="mt-2 min-h-14 w-full min-w-0 rounded-2xl border border-neutral-300 bg-white px-4 py-3 text-base outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20 sm:px-5" />
      <p id={`${id}-query-help`} className="mt-2 text-sm leading-6 text-neutral-600">{t("keywordHelp")}</p>
      {search.queryInvalid ? <p id={`${id}-query-error`} role="alert" className="mt-2 text-sm font-semibold text-red-700">{t("queryError")}</p> : null}
    </div>

    <DiscoveryLocationPicker read={search.url.location} center={search.center.center} pending={search.center.pending}
      error={search.center.error} onChange={search.url.changeLocation} onEditing={search.setEditingLocation}
      onRetry={search.center.retry} services={search.tab === "services"} submitOnConfirmedEnter />

    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="max-w-xl text-sm leading-6 text-neutral-600">
        <p>{t("locationHelp")}</p>
        <p id={`${id}-status`} role="status" aria-live="polite" className={status ? "mt-1 font-semibold text-neutral-800" : "sr-only"}>{status}</p>
      </div>
      <button type="submit" disabled={!search.canSearch} aria-describedby={status ? `${id}-status` : undefined}
        className={`inline-flex min-h-14 w-full shrink-0 items-center justify-center gap-2 rounded-full border px-7 py-3 text-base font-bold shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto ${theme.button}`}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 4.5 4.5"/></svg>
        {t(search.searchPending ? "opening" : selected.action)}
      </button>
    </div>
  </form>;
}
