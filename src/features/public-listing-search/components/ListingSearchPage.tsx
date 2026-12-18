"use client";
import { useEffect, useRef, useState } from "react";
import { useV2Translation } from "@/src/shared/i18n/V2LanguageProvider";
import { publicUiMessages } from "@/lib/i18n/catalogs/publicUi";
import { useViewerReadScope } from "../../../shared/provider-controls/useViewerReadScope";
import { changePublicSearch, publicCategoryPath, publicFilterCount, searchConditionLabel, type PublicSearchFields } from "../../../entities/listing/model/publicSearch";
import { listingOfferMessages, listingTransactionKindLabel } from "../../../entities/listing/model/listingOfferPresentation";
import { getCatalogTranslation } from "../../../../lib/i18n/useTranslation";
import V2DiscoveryTypeSwitcher from "../../v2-shell/components/V2DiscoveryTypeSwitcher";
import { useDiscoveryUrl } from "../../../shared/discovery/useDiscoveryUrl";
import { useDiscoveryCenter } from "../../../shared/discovery/useDiscoveryCenter";
import { useLocationResults } from "../../../shared/discovery/useLocationResults";
import { clearDiscoveryFilters } from "../../../shared/discovery/discoveryLocation";
import { readMarketplaceDiscoveryFilters } from "../../../shared/discovery/discoveryFilters";
import { searchMarketplaceByLocation } from "../../../shared/discovery/locationSearchClient";
import DiscoverySearchBar from "../../../shared/discovery/DiscoverySearchBar";
import DiscoveryLocationSummary from "../../../shared/discovery/DiscoveryLocationSummary";
import DiscoveryLocationPicker from "../../../shared/discovery/DiscoveryLocationPicker";
import LocationResults from "../../../shared/discovery/LocationResults";
import SearchFilters from "./SearchFilters";
import SearchResultCard from "./SearchResultCard";

export default function ListingSearchPage() {
  const {language: uiLanguage, t} = useV2Translation(publicUiMessages), url = useDiscoveryUrl("products"), audience = useViewerReadScope("discovery");
  const filters = readMarketplaceDiscoveryFilters(url.params), input = filters.input, center = useDiscoveryCenter(url.location);
  const [open, setOpen] = useState(false), [editingLocation, setEditingLocation] = useState(false), [headerHeight, setHeaderHeight] = useState(80);
  const resultsRef = useRef<HTMLDivElement>(null), moveToResults = useRef(false);
  const key = JSON.stringify(["marketplace", audience.key, url.location.value, input]);
  const result = useLocationResults({tab: "products", key, ready: audience.ready && center.ready && !editingLocation && !filters.error,
    read: (cursor, signal) => searchMarketplaceByLocation(input, url.location.value, cursor, signal), id: card => `${card.contentType}:${card.id}`});
  useEffect(() => {
    const header = document.querySelector<HTMLElement>("[data-v2-header]"); if (!header) return;
    const measure = () => setHeaderHeight(Math.ceil(header.getBoundingClientRect().height)); measure();
    const observer = new ResizeObserver(measure); observer.observe(header); return () => observer.disconnect();
  }, []);
  useEffect(() => {if (!open && !result.loading && moveToResults.current) {moveToResults.current = false; resultsRef.current?.scrollIntoView({block: "start", behavior: "auto"});}}, [open, result.loading, key]);
  function change(fields: Partial<PublicSearchFields>) {
    const next = changePublicSearch(input, fields); moveToResults.current = true;
    url.change({q: next.query, category: next.category, subcategory: next.subcategory, detail: next.detailCategory,
      condition: next.condition, transaction_kind: next.transactionKind});
  }
  const clear = () => url.replace(clearDiscoveryFilters(url.params));
  const count = publicFilterCount(input), category = publicCategoryPath(input, uiLanguage), condition = searchConditionLabel(input.condition, uiLanguage);
  return <div className="min-w-0 space-y-4">
    <V2DiscoveryTypeSwitcher active="products" search={url.serialized} />
    <header><h1 className="text-2xl font-black tracking-tight sm:text-3xl">{t("listings")}</h1></header>
    <DiscoverySearchBar kind="listing" value={input.query} onChange={value => change({query: value})}
      label={t("search_listings")} placeholder={t("search_listings_2")} maxLength={160}
      filterCount={count} onFilters={() => setOpen(true)} />
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <DiscoveryLocationSummary read={url.location} center={center.center} pending={center.pending} error={center.error} onOpen={() => setOpen(true)} />
      {category ? <button type="button" className="min-h-10 rounded-full border border-amber-300 bg-amber-50 px-3 py-2 text-left" aria-label={t("remove_category") + category}
        onClick={() => change({category: "", subcategory: "", detailCategory: ""})}>{category} ×</button> : null}
      {input.transactionKind ? <button type="button" className="min-h-10 rounded-full border border-amber-300 bg-amber-50 px-3 py-2"
        aria-label={getCatalogTranslation(uiLanguage, listingOfferMessages, "remove_transaction_kind")} onClick={() => change({transactionKind: ""})}>{listingTransactionKindLabel(input.transactionKind, uiLanguage)} ×</button> : null}
      {condition ? <button type="button" className="min-h-10 rounded-full border border-neutral-300 bg-white px-3 py-2" aria-label={t("remove_condition") + condition} onClick={() => change({condition: ""})}>{condition} ×</button> : null}
    </div>
    <div ref={resultsRef} style={{scrollMarginTop: `calc(var(--v2-header-visible-height, ${headerHeight}px) + 88px)`}}>
      <LocationResults kind="listing" countryCode={url.location.value.countryCode} nearest={!!url.location.value.centerId}
        page={result.page} loading={result.loading} loadingMore={result.loadingMore} error={!!audience.error || result.error} invalidFilters={filters.error}
        id={card => `${card.contentType}:${card.id}`} render={(card, distance) => <SearchResultCard item={card} distance={distance} onRemember={result.remember} />}
        retry={audience.error ? audience.refresh : result.retry} loadMore={() => {void result.loadMore();}} clearFilters={clear}
        countryView={() => url.changeLocation({...url.location.value, centerId: null})} resumed={result.resumed} fromBeginning={result.fromBeginning} />
    </div>
    {open ? <SearchFilters input={input} onChange={change} onClear={clear} onClose={() => setOpen(false)} hideLegacyLocation
      locationControls={<DiscoveryLocationPicker read={url.location} center={center.center} pending={center.pending} error={center.error}
        onChange={url.changeLocation} onEditing={setEditingLocation} onRetry={center.retry} />} /> : null}
  </div>;
}
