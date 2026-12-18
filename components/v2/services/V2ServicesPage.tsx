"use client";
import { useMemo, useState, type MouseEvent } from "react";
import V2DiscoveryTypeSwitcher from "../../../src/features/v2-shell/components/V2DiscoveryTypeSwitcher";
import { useV2Translation } from "../../../src/shared/i18n/V2LanguageProvider";
import { serviceEditorMessages } from "../../../src/features/service-editor/model/serviceEditorMessages";
import { isPlainServiceClick, saveServiceReturnContext } from "../../../src/features/service-navigation/model/serviceReturnContext";
import ServiceDiscoveryCard from "../../../src/features/service-detail/components/ServiceDiscoveryCard";
import { useServiceCategories } from "../../../src/features/service-category-selection/model/useServiceCategories";
import { buildServiceCategoryTree } from "../../../src/entities/service-category/model/types";
import { useViewerReadScope } from "../../../src/shared/provider-controls/useViewerReadScope";
import { useDiscoveryUrl } from "../../../src/shared/discovery/useDiscoveryUrl";
import { useDiscoveryCenter } from "../../../src/shared/discovery/useDiscoveryCenter";
import { useLocationResults } from "../../../src/shared/discovery/useLocationResults";
import { clearDiscoveryFilters } from "../../../src/shared/discovery/discoveryLocation";
import { readServiceDiscoveryFilters } from "../../../src/shared/discovery/discoveryFilters";
import { searchServicesByLocation } from "../../../src/shared/discovery/locationSearchClient";
import DiscoverySearchBar from "../../../src/shared/discovery/DiscoverySearchBar";
import DiscoveryLocationSummary from "../../../src/shared/discovery/DiscoveryLocationSummary";
import DiscoveryFilterSheet from "../../../src/shared/discovery/DiscoveryFilterSheet";
import DiscoveryLocationPicker from "../../../src/shared/discovery/DiscoveryLocationPicker";
import LocationResults from "../../../src/shared/discovery/LocationResults";
import type { PublicServiceOffer } from "../../../src/entities/service/model/publicService";
import { serviceFeaturedQuery } from "../../../src/shared/discovery/featuredDiscoveryClient";
import { useFeaturedDiscovery } from "../../../src/shared/discovery/useFeaturedDiscovery";
import { useFeaturedBadges } from "../../../src/shared/discovery/useFeaturedBadges";
import FeaturedDiscovery from "../../../src/shared/discovery/FeaturedDiscovery";
import { useFeaturedReadScope } from "../../../src/shared/discovery/useFeaturedReadScope";

const inputClass = "min-h-12 w-full min-w-0 rounded-full border border-neutral-200 bg-white px-4 py-3 text-base outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20";
export default function V2ServicesPage() {
  const {language, t} = useV2Translation(serviceEditorMessages), categories = useServiceCategories(), audience = useViewerReadScope("discovery");
  const featuredScope = useFeaturedReadScope(audience);
  const tree = useMemo(() => buildServiceCategoryTree(categories.categories), [categories.categories]);
  const url = useDiscoveryUrl("services"), center = useDiscoveryCenter(url.location), [editingLocation, setEditingLocation] = useState(false);
  const [open, setOpen] = useState(false);
  const filters = readServiceDiscoveryFilters(url.params), {query, category, subcategory} = filters.input;
  const children = tree.childrenByParent.get(category) ?? [];
  const categoryInvalid = !categories.loading && !categories.error && (!!category && !tree.roots.some(item => item.code === category)
    || !!subcategory && !children.some(item => item.code === subcategory));
  const key = JSON.stringify(["services", audience.key, url.location.value, filters.input]);
  const ready = audience.ready && center.ready && !editingLocation && !filters.error && !categoryInvalid, featuredQuery = serviceFeaturedQuery(filters.input, url.location.value);
  const featuredKey = JSON.stringify(["services", featuredScope.stableKey, url.location.value, filters.input]);
  const featuredRequestKey = `${featuredKey}:${featuredScope.requestKey}`;
  const featured = useFeaturedDiscovery({tab: "services", scopeKey: featuredKey, requestKey: featuredRequestKey,
    audienceKey: featuredScope.stableKey, ready: ready && featuredScope.ready, params: url.params, query: featuredQuery});
  const invalid = filters.error || categoryInvalid || featured.mode === "invalid";
  const result = useLocationResults({tab: "services", key, ready: ready && featured.mode === "rail", layoutReady: !featured.loading,
    read: (cursor, signal) => searchServicesByLocation(filters.input, url.location.value, cursor, signal), id: card => card.id});
  const isFeatured = useFeaturedBadges(featuredQuery, featuredRequestKey, ready && featuredScope.ready && featured.mode === "rail", result.page?.items.map(item => featuredQuery.offerRef(item.card)) ?? []);
  const clear = () => url.replace(clearDiscoveryFilters(url.params));
  const categoryLabel = (code: string | null) => {const item = categories.categories.find(value => value.code === code); return item ? language === "et" ? item.labelEt : item.labelEn : code;};
  const remember = (event: MouseEvent<HTMLAnchorElement>, service: PublicServiceOffer) => {
    if (!isPlainServiceClick(event)) return;
    const top = event.currentTarget.closest<HTMLElement>("[data-discovery-id]")?.getBoundingClientRect().top ?? event.currentTarget.getBoundingClientRect().top;
    saveServiceReturnContext({source: "services", serviceId: service.id, cardViewportTop: top}); result.remember(service, top);
  };
  return <div className="min-w-0 space-y-4">
    <V2DiscoveryTypeSwitcher active="services" search={url.serialized} />
    <header><h1 className="text-2xl font-black tracking-tight sm:text-3xl">{t("services")}</h1></header>
    <DiscoverySearchBar kind="service" value={query} onChange={value => url.change({q: value})} placeholder={t("search")}
      filterCount={Number(!!category) + Number(!!subcategory)} onFilters={() => setOpen(true)} />
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <DiscoveryLocationSummary read={url.location} center={center.center} pending={center.pending} error={center.error} onOpen={() => setOpen(true)} />
      {category ? <button type="button" className="min-h-10 rounded-full border border-teal-200 bg-teal-50 px-3 py-2 text-left"
        onClick={() => url.change({category: "", subcategory: ""})}>{[categoryLabel(category), categoryLabel(subcategory)].filter(Boolean).join(" › ")} ×<span className="sr-only"> · {t("clearFilters")}</span></button> : null}
    </div>
    <FeaturedDiscovery state={featured} kind="service" layoutReady={!result.loading} invalid={invalid} onClear={clear} obscured={open}
      availabilityError={!!audience.error || !!center.error} retryAvailability={audience.error ? audience.refresh : center.retry}
      render={(card, distance, compact) => <ServiceDiscoveryCard service={card} distance={distance} compact={compact} featured
        categoryLabel={[categoryLabel(card.category), categoryLabel(card.subcategory)].filter(Boolean).join(" › ")} onRemember={() => {}} />} />
    {featured.mode !== "all" ? <LocationResults kind="service" countryCode={url.location.value.countryCode} nearest={!!url.location.value.centerId}
      page={result.page} loading={result.loading} loadingMore={result.loadingMore} error={!!audience.error || result.error} invalidFilters={invalid}
      id={card => card.id} render={(card, distance) => <ServiceDiscoveryCard service={card} distance={distance} featured={isFeatured(featuredQuery.offerRef(card))}
        categoryLabel={[categoryLabel(card.category), categoryLabel(card.subcategory)].filter(Boolean).join(" › ")} onRemember={event => remember(event, card)} />}
      retry={audience.error ? audience.refresh : result.retry} loadMore={() => {void result.loadMore();}} clearFilters={clear}
      countryView={() => url.changeLocation({...url.location.value, centerId: null})} resumed={result.resumed} fromBeginning={result.fromBeginning} /> : null}
    {open ? <DiscoveryFilterSheet onClose={() => setOpen(false)} onClear={clear}>
      <DiscoveryLocationPicker read={url.location} center={center.center} pending={center.pending} error={center.error}
        onChange={url.changeLocation} onEditing={setEditingLocation} onRetry={center.retry} services />
      <label className="block min-w-0 space-y-2 text-sm font-bold"><span>{t("category")}</span>
        <select value={category} className={inputClass} disabled={categories.loading || !!categories.error} onChange={event => url.change({category: event.target.value, subcategory: ""})}>
          <option value="">{t("allCategories")}</option>{tree.roots.map(item => <option key={item.code} value={item.code}>{language === "et" ? item.labelEt : item.labelEn}</option>)}
        </select>
      </label>
      {children.length ? <label className="block min-w-0 space-y-2 text-sm font-bold"><span>{t("subcategory")}</span>
        <select value={subcategory} onChange={event => url.change({subcategory: event.target.value})} className={inputClass}>
          <option value="">{t("noSubcategory")}</option>{children.map(item => <option key={item.code} value={item.code}>{language === "et" ? item.labelEt : item.labelEn}</option>)}
        </select>
      </label> : null}
      {categories.error ? <p role="status" className="text-sm text-neutral-600">{t("categoryError")} <button type="button" onClick={() => void categories.refresh()} className="font-bold underline">{t("retry")}</button></p> : null}
    </DiscoveryFilterSheet> : null}
  </div>;
}
