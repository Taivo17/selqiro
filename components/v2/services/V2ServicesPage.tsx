"use client";
import Link from "next/link";
import { useMemo, useState, type MouseEvent } from "react";
import V2DiscoveryTypeSwitcher from "../../../src/features/v2-shell/components/V2DiscoveryTypeSwitcher";
import { useV2Translation } from "../../../src/shared/i18n/V2LanguageProvider";
import { serviceEditorMessages } from "../../../src/features/service-editor/model/serviceEditorMessages";
import { isPlainServiceClick, saveServiceReturnContext } from "../../../src/features/service-navigation/model/serviceReturnContext";
import ServiceDiscoveryCard from "../../../src/features/service-detail/components/ServiceDiscoveryCard";
import { useServiceCategories } from "../../../src/features/service-category-selection/model/useServiceCategories";
import { buildServiceCategoryTree } from "../../../src/entities/service-category/model/types";
import { getOfferTheme, offerButtonLayout } from "../../../src/shared/marketplace/offerTheme";
import { useViewerReadScope } from "../../../src/shared/provider-controls/useViewerReadScope";
import { useDiscoveryUrl } from "../../../src/shared/discovery/useDiscoveryUrl";
import { useDiscoveryCenter } from "../../../src/shared/discovery/useDiscoveryCenter";
import { useLocationResults } from "../../../src/shared/discovery/useLocationResults";
import { clearDiscoveryFilters } from "../../../src/shared/discovery/discoveryLocation";
import { readServiceDiscoveryFilters } from "../../../src/shared/discovery/discoveryFilters";
import { searchServicesByLocation } from "../../../src/shared/discovery/locationSearchClient";
import DiscoveryLocationPicker from "../../../src/shared/discovery/DiscoveryLocationPicker";
import LocationResults from "../../../src/shared/discovery/LocationResults";
import type { PublicServiceOffer } from "../../../src/entities/service/model/publicService";

const inputClass = "min-h-12 w-full min-w-0 rounded-full border border-neutral-200 bg-white px-4 py-3 text-base outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20";
export default function V2ServicesPage() {
  const {language, t} = useV2Translation(serviceEditorMessages), categories = useServiceCategories(), audience = useViewerReadScope("discovery");
  const tree = useMemo(() => buildServiceCategoryTree(categories.categories), [categories.categories]);
  const url = useDiscoveryUrl("services"), center = useDiscoveryCenter(url.location), [editingLocation, setEditingLocation] = useState(false);
  const filters = readServiceDiscoveryFilters(url.params), {query, category, subcategory} = filters.input;
  const children = tree.childrenByParent.get(category) ?? [];
  const categoryInvalid = !categories.loading && !categories.error && (!!category && !tree.roots.some(item => item.code === category)
    || !!subcategory && !children.some(item => item.code === subcategory));
  const invalid = filters.error || categoryInvalid, key = JSON.stringify(["services", audience.key, url.location.value, filters.input]);
  const result = useLocationResults({tab: "services", key, ready: audience.ready && center.ready && !editingLocation && !invalid,
    read: (cursor, signal) => searchServicesByLocation(filters.input, url.location.value, cursor, signal), id: card => card.id});
  const clear = () => url.replace(clearDiscoveryFilters(url.params));
  const categoryLabel = (code: string | null) => {const item = categories.categories.find(value => value.code === code); return item ? language === "et" ? item.labelEt : item.labelEn : code;};
  const remember = (event: MouseEvent<HTMLAnchorElement>, service: PublicServiceOffer) => {
    if (!isPlainServiceClick(event)) return;
    const top = event.currentTarget.closest<HTMLElement>("[data-discovery-id]")?.getBoundingClientRect().top ?? event.currentTarget.getBoundingClientRect().top;
    saveServiceReturnContext({source: "services", serviceId: service.id, cardViewportTop: top}); result.remember(service, top);
  };
  return <div className="min-w-0 space-y-6">
    <V2DiscoveryTypeSwitcher active="services" search={url.serialized} />
    <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div><h1 className="text-4xl font-black tracking-tight sm:text-5xl">{t("services")}</h1><p className="mt-3 leading-7 text-neutral-600">{t("discoveryHelp")}</p></div>
      <Link href="/v2/services/new" className={`${offerButtonLayout} ${getOfferTheme("service").button} shrink-0`}>{t("addService")}</Link>
    </header>
    <section aria-label={t("browse")} className="rounded-[28px] border border-teal-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="grid min-w-0 gap-3 md:grid-cols-2">
        <label className="block min-w-0"><span className="sr-only">{t("search")}</span><input type="search" maxLength={200} value={query} onChange={event => url.change({q: event.target.value})} placeholder={t("search")} className={inputClass} /></label>
        <label className="block min-w-0"><span className="sr-only">{t("category")}</span><select value={category} className={inputClass} disabled={categories.loading || !!categories.error} onChange={event => url.change({category: event.target.value, subcategory: ""})}>
          <option value="">{t("allCategories")}</option>{tree.roots.map(item => <option key={item.code} value={item.code}>{language === "et" ? item.labelEt : item.labelEn}</option>)}
        </select></label>
      </div>
      {children.length ? <label className="mt-3 block max-w-lg"><span className="sr-only">{t("subcategory")}</span><select value={subcategory} onChange={event => url.change({subcategory: event.target.value})} className={inputClass}>
        <option value="">{t("noSubcategory")}</option>{children.map(item => <option key={item.code} value={item.code}>{language === "et" ? item.labelEt : item.labelEn}</option>)}
      </select></label> : null}
      {categories.error ? <p role="status" className="mt-3 text-sm text-neutral-600">{t("categoryError")} <button type="button" onClick={() => void categories.refresh()} className="font-bold underline">{t("retry")}</button></p> : null}
      {query || category || subcategory ? <button type="button" className="mt-3 min-h-10 px-2 text-sm font-bold underline" onClick={clear}>{t("clearFilters")}</button> : null}
    </section>
    <DiscoveryLocationPicker read={url.location} center={center.center} pending={center.pending} error={center.error}
      onChange={url.changeLocation} onEditing={setEditingLocation} onRetry={center.retry} services />
    <LocationResults kind="service" countryCode={url.location.value.countryCode} nearest={!!url.location.value.centerId}
      page={result.page} loading={result.loading} loadingMore={result.loadingMore} error={!!audience.error || result.error} invalidFilters={invalid}
      id={card => card.id} render={(card, distance) => <ServiceDiscoveryCard service={card} distance={distance}
        categoryLabel={[categoryLabel(card.category), categoryLabel(card.subcategory)].filter(Boolean).join(" › ")} onRemember={event => remember(event, card)} />}
      retry={audience.error ? audience.refresh : result.retry} loadMore={() => {void result.loadMore();}} clearFilters={clear}
      countryView={() => url.changeLocation({...url.location.value, centerId: null})} resumed={result.resumed} fromBeginning={result.fromBeginning} />
  </div>;
}
