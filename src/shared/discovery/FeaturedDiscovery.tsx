"use client";
import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";
import { useV2Translation } from "../i18n/V2LanguageProvider";
import { getOfferSectionClass } from "../marketplace/offerTheme";
import { isPlainServiceClick } from "../../features/service-navigation/model/serviceReturnContext";
import { discoveryMessages } from "./discoveryMessages";
import { featuredMessages } from "./featuredMessages";
import type { FeaturedDiscoveryState } from "./useFeaturedDiscovery";
import { useFeaturedPosition } from "./useFeaturedPosition";
import { useFeaturedImpressions } from "./useFeaturedImpressions";
import FeaturedOfferRail from "./FeaturedOfferRail";
import { FeaturedStar } from "./FeaturedBadge";

export default function FeaturedDiscovery<Card>({state, kind, render, layoutReady = true, invalid = false, onClear, availabilityError = false, retryAvailability, obscured = false}: {
  state: FeaturedDiscoveryState<Card>; kind: "listing" | "service" | "job";
  render: (card: Card, distance: string | null, compact: boolean) => ReactNode;
  layoutReady?: boolean; invalid?: boolean; onClear: () => void;
  availabilityError?: boolean; retryAvailability?: () => void;
  obscured?: boolean;
}) {
  const {t} = useV2Translation(featuredMessages), {language, t: d} = useV2Translation(discoveryMessages);
  const {rootRef} = state;
  useFeaturedPosition(rootRef, state.snapshot, layoutReady && !state.loading && !state.error && !!state.page);
  useFeaturedImpressions(rootRef, `${state.scopeKey}:${state.seed}`, new Map(state.items.map(item => [state.itemKey(item), item.impressionToken])), !obscured);
  const distance = (item: typeof state.items[number]) => item.distanceM === null ? null : d(item.precision === "region" ? "regionDistance" : "distance",
    {distance: new Intl.NumberFormat(language === "et" ? "et-EE" : "en-GB", {maximumFractionDigits: item.distanceM < 1000 ? 1 : 0}).format(item.distanceM / 1000)});
  const prepare = (event: MouseEvent<HTMLAnchorElement>, href: string) => {if (isPlainServiceClick(event)) state.prepareBrowse(href);};
  function remember(event: MouseEvent<HTMLDivElement>) {
    if (!isPlainServiceClick(event) || !(event.target instanceof Element) || !event.target.closest("a[href]")) return;
    const card = event.target.closest<HTMLElement>("[data-featured-offer-id]");
    if (!card || !rootRef.current?.contains(card)) return;
    const item = state.items.find(value => state.itemKey(value) === card.dataset.featuredOfferId);
    if (item) state.remember(item, card.getBoundingClientRect().top);
  }
  const button = "inline-flex min-h-11 items-center justify-center rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50";
  if (state.mode !== "all" && (!state.items.length || invalid)) return null;
  return <div ref={rootRef} onClickCapture={remember}>
    {state.mode === "all" ? <section data-featured-grid className={`${getOfferSectionClass(kind, "featured")} p-4 sm:p-6`} aria-busy={state.loading || state.loadingMore}>
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="flex min-w-0 items-center gap-2 text-xl font-black sm:text-2xl"><FeaturedStar /><span>{t("allTitle")}</span></h2>
        <Link href={state.backHref} className={button} onClick={event => prepare(event, state.backHref)}>{t("back")}</Link></header>
      {invalid ? <div role="alert" className="mb-4"><p>{d("invalidFilters")}</p><button className={`${button} mt-3`} type="button" onClick={onClear}>{d("clearFilters")}</button></div>
        : state.error || availabilityError ? <div role="alert" className="mb-4"><p>{t("error")}</p><button className={`${button} mt-3`} type="button"
          onClick={availabilityError ? retryAvailability : state.retry}>{t("retry")}</button></div> : null}
      {(state.loading || !state.ready) && !state.page && !invalid && !availabilityError ? <p role="status">{t("loading")}</p> : null}
      {!invalid && !state.loading && !state.error && state.page && !state.items.length ? <p className="py-4">{t("empty")}</p> : null}
      {state.snapshot?.cursor ? <button className={`${button} mb-4`} type="button" onClick={state.fromBeginning}>{t("fromBeginning")}</button> : null}
      <div className="grid min-w-0 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {state.items.map(item => <div data-featured-offer-id={state.itemKey(item)} key={state.itemKey(item)} className="min-w-0">{render(item.card, distance(item), false)}</div>)}
      </div>
      {state.items.length ? <p className="mt-5 text-center text-sm text-neutral-600">{t("shown", {shown: state.items.length, total: state.totalCount})}</p> : null}
      {state.page?.hasMore ? <div className="mt-4 text-center"><button type="button" className={button} disabled={state.loading || state.loadingMore}
        onClick={() => void state.loadMore()}>{t(state.loadingMore ? "loading" : "more")}</button></div> : null}
    </section> : <FeaturedOfferRail kind={kind} items={state.items} itemKey={state.itemKey} renderItem={item => render(item.card, distance(item), true)}
      title={t("title")} allHref={state.allHref} allLabel={t("all", {count: state.totalCount})} previousLabel={t("previous")} nextLabel={t("next")}
      scopeKey={`${state.scopeKey}:${state.seed}`} onViewAll={event => prepare(event, state.allHref)}
      onScrollPosition={state.onScrollPosition} restoreScrollLeft={state.restoreScrollLeft} />}
  </div>;
}
