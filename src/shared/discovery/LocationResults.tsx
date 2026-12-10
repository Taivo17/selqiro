"use client";
import type { ReactNode } from "react";
import { getLocationCountryName } from "../../entities/location/model/countries";
import { useV2Translation } from "../i18n/V2LanguageProvider";
import { getOfferSectionClass } from "../marketplace/offerTheme";
import { useScrollBatchTrigger } from "./useScrollBatchTrigger";
import { discoveryMessages } from "./discoveryMessages";
import type { LocationSearchPage } from "./locationSearchResponse";

export default function LocationResults<Card>(props: {kind: "listing" | "service" | "job"; countryCode: string; nearest: boolean;
  page: LocationSearchPage<Card> | null; loading: boolean; loadingMore: boolean; error: boolean; invalidFilters?: boolean;
  id: (card: Card) => string; render: (card: Card, distance: string | null) => ReactNode;
  retry: () => void; loadMore: () => void; countryView: () => void; clearFilters: () => void; resumed: boolean; fromBeginning: () => void}) {
  const {language, t} = useV2Translation(discoveryMessages), busy = props.loading || props.loadingMore;
  const grid = useScrollBatchTrigger(props.page?.items.length ?? 0, !!props.page?.hasMore && !busy && !props.error, props.loadMore);
  const button = "min-h-12 rounded-full border border-neutral-300 bg-white px-5 py-3 font-bold disabled:opacity-50";
  const countryName = getLocationCountryName(props.countryCode, language);
  return <section aria-busy={busy} className={`${getOfferSectionClass(props.kind)} p-4 sm:p-6`}>
    <header className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl font-black">{t("results")}</h2>
      <p className="text-sm text-neutral-600">{t(props.nearest ? "nearest" : "newest")}</p></header>
    {props.invalidFilters ? <div role="alert" className="mb-4 rounded-2xl border border-red-200 bg-white p-4"><p>{t("invalidFilters")}</p>
      <button type="button" className={`${button} mt-3`} onClick={props.clearFilters}>{t("clearFilters")}</button></div>
      : props.error ? <div role="alert" className="mb-4 rounded-2xl border border-red-200 bg-white p-4"><p>{t("loadError")}</p>
        <button type="button" className={`${button} mt-3`} onClick={props.retry}>{t("retry")}</button></div> : null}
    {props.loading && !props.page ? <p role="status" className="py-8">{t("loading")}</p> : null}
    {props.page?.items.length === 0 && !busy && !props.error ? <div className="rounded-2xl bg-white p-6"><h3 className="text-xl font-bold">{t(props.nearest ? "emptyNearest" : "emptyCountry")}</h3>
      <p className="mt-2 text-sm leading-6 text-neutral-600">{t("emptyHelp")}</p><button type="button" className={`${button} mt-4`} onClick={props.clearFilters}>{t("clearFilters")}</button></div> : null}
    {!props.invalidFilters && (props.resumed || (props.error && props.page !== null)) ? <button type="button" className={`${button} mb-5`} disabled={busy} onClick={props.fromBeginning}>{t("fromBeginning")}</button> : null}
    <div ref={grid} className="grid min-w-0 gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {props.page?.items.map(item => {
        const distance = item.distanceM === null ? null : t(item.precision === "region" ? "regionDistance" : "distance",
          {distance: new Intl.NumberFormat(language === "et" ? "et-EE" : "en-GB", {maximumFractionDigits: item.distanceM < 1000 ? 1 : 0}).format(item.distanceM / 1000)});
        return <div data-discovery-id={props.id(item.card)} key={props.id(item.card)} className="min-w-0">{props.render(item.card, distance)}</div>;
      })}
    </div>
    {props.page?.items.length ? <p className="mt-5 text-center text-sm text-neutral-600">{t("shown", {count: props.page.items.length})}</p> : null}
    {props.page?.hasMore ? <div className="mt-5 text-center"><button type="button" className={button} disabled={busy} onClick={props.loadMore}>{t(props.loadingMore ? "loadingMore" : "loadMore")}</button></div> : null}
    {props.nearest ? <div className="mt-6 border-t border-black/10 pt-5 text-sm leading-6 text-neutral-600"><p>{t("countryViewHelp")}</p>
      <button type="button" className={`${button} mt-3 text-neutral-900`} onClick={props.countryView}>{t("countryView", {country: countryName})}</button></div> : null}
  </section>;
}
