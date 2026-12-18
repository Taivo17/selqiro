"use client";
import { useState } from "react";
import V2DiscoveryTypeSwitcher from "../../v2-shell/components/V2DiscoveryTypeSwitcher";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { useViewerReadScope } from "../../../shared/provider-controls/useViewerReadScope";
import { useDiscoveryUrl } from "../../../shared/discovery/useDiscoveryUrl";
import { useDiscoveryCenter } from "../../../shared/discovery/useDiscoveryCenter";
import { useLocationResults } from "../../../shared/discovery/useLocationResults";
import { clearDiscoveryFilters } from "../../../shared/discovery/discoveryLocation";
import { readJobDiscoveryFilters } from "../../../shared/discovery/discoveryFilters";
import { searchJobsByLocation } from "../../../shared/discovery/locationSearchClient";
import { discoveryMessages } from "../../../shared/discovery/discoveryMessages";
import DiscoveryLocationPicker from "../../../shared/discovery/DiscoveryLocationPicker";
import DiscoveryLocationSummary from "../../../shared/discovery/DiscoveryLocationSummary";
import DiscoverySearchBar from "../../../shared/discovery/DiscoverySearchBar";
import DiscoveryFilterSheet from "../../../shared/discovery/DiscoveryFilterSheet";
import LocationResults from "../../../shared/discovery/LocationResults";
import { isPlainServiceClick } from "../../service-navigation/model/serviceReturnContext";
import type { JobSearch } from "../../../entities/job/model/types";
import { jobMessages } from "../model/jobMessages";
import { useJobCategories } from "../model/useJobCategories";
import { jobSearchPurpose } from "../model/jobSearchPurpose";
import JobDiscoveryFilters from "./JobDiscoveryFilters";
import JobCard from "./JobCard";
import { jobFeaturedQuery } from "../../../shared/discovery/featuredDiscoveryClient";
import { useFeaturedDiscovery } from "../../../shared/discovery/useFeaturedDiscovery";
import { useFeaturedBadges } from "../../../shared/discovery/useFeaturedBadges";
import FeaturedDiscovery from "../../../shared/discovery/FeaturedDiscovery";
import { useFeaturedReadScope } from "../../../shared/discovery/useFeaturedReadScope";

const summaryButton = "min-h-11 max-w-full rounded-full border border-blue-100 bg-blue-50 px-3 py-2 text-left text-sm font-semibold text-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700";

export default function JobDiscoveryPage() {
  const {language, t} = useV2Translation(jobMessages), {t: d} = useV2Translation(discoveryMessages), audience = useViewerReadScope("discovery");
  const featuredScope = useFeaturedReadScope(audience);
  const url = useDiscoveryUrl("jobs"), center = useDiscoveryCenter(url.location), categories = useJobCategories();
  const [editingLocation, setEditingLocation] = useState(false), [open, setOpen] = useState(false);
  const filters = readJobDiscoveryFilters(url.params), {input, view} = filters, purpose = jobSearchPurpose(input);
  const key = JSON.stringify(["jobs", audience.key, url.location.value, input, view]);
  const ready = audience.ready && center.ready && !editingLocation && !filters.error, featuredQuery = jobFeaturedQuery(input, url.location.value, view);
  const featuredKey = JSON.stringify(["jobs", featuredScope.stableKey, url.location.value, input, view]);
  const featuredRequestKey = `${featuredKey}:${featuredScope.requestKey}`;
  const featured = useFeaturedDiscovery({tab: "jobs", scopeKey: featuredKey, requestKey: featuredRequestKey,
    audienceKey: featuredScope.stableKey, ready: ready && featuredScope.ready, params: url.params, query: featuredQuery});
  const invalid = filters.error || featured.mode === "invalid";
  const result = useLocationResults({tab: "jobs", key, ready: ready && featured.mode === "rail", layoutReady: !featured.loading,
    read: (cursor, signal) => searchJobsByLocation(input, url.location.value, view, cursor, signal), id: card => card.content_id});
  const isFeatured = useFeaturedBadges(featuredQuery, featuredRequestKey, ready && featuredScope.ready && featured.mode === "rail",
    result.page?.items.map(item => featuredQuery.offerRef(item.card)) ?? [],
    Object.fromEntries(result.page?.items.map(item => [`job:${item.card.content_id}`, item.card.active_until]) ?? []));
  function change(value: JobSearch) {
    const next = {...value, countryCode: null, city: null, workplaceType: view === "remote" ? "remote" as const : value.workplaceType};
    if (JSON.stringify(next) === JSON.stringify(input)) {void result.reload(); void featured.revalidate(); return;}
    url.change({q: next.query, category: next.category, workplace: next.workplaceType, employment: next.employmentType, hours: next.workingTime, view});
  }
  const clear = () => url.replace(clearDiscoveryFilters(url.params));
  const category = categories.items.find(item => item.code === input.category);
  const count = [input.category, input.employmentType, input.workingTime, input.workplaceType].filter(Boolean).length;
  const summaries = [input.workplaceType && view === "local" ? t(input.workplaceType) : d(view),
    purpose === "task" ? t("task") : purpose === "employment" ? input.employmentType && input.employmentType !== "employment"
      ? `${t("employmentOffer")} · ${t(input.employmentType)}` : t("employmentOffer") : null,
    input.workingTime ? t(input.workingTime) : null,
    category ? category.labels[language === "et" ? "et" : "en"] : input.category].filter(Boolean);
  return <div className="min-w-0 space-y-4">
    <V2DiscoveryTypeSwitcher active="jobs" search={url.serialized} />
    <h1 className="text-2xl font-black tracking-tight sm:text-3xl">{t("jobs")}</h1>
    <DiscoverySearchBar kind="job" value={input.query} onChange={query => change({...input, query})}
      placeholder={t("discoverySearch")} label={t("query")} filterCount={count} onFilters={() => setOpen(true)} />
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <DiscoveryLocationSummary read={url.location} center={center.center} pending={center.pending} error={center.error}
        onOpen={() => setOpen(true)} remote={view === "remote"} />
      {summaries.map((label, index) => <button key={`${index}:${label}`} type="button" className={summaryButton}
        aria-haspopup="dialog" onClick={() => setOpen(true)}>{label}</button>)}
      {input.query || count || filters.error ? <button type="button" className="min-h-11 px-2 text-sm font-bold text-neutral-700 underline underline-offset-2" onClick={clear}>{t("clearFilters")}</button> : null}
    </div>
    <FeaturedDiscovery state={featured} kind="job" layoutReady={!result.loading} invalid={invalid} onClear={clear} obscured={open}
      availabilityError={!!audience.error || !!center.error} retryAvailability={audience.error ? audience.refresh : center.retry}
      render={(card, distance, compact) => <JobCard job={card} distance={distance} compact={compact} featured />} />
    {featured.mode !== "all" ? <LocationResults kind="job" countryCode={url.location.value.countryCode} nearest={view === "local" && !!url.location.value.centerId}
      page={result.page} loading={result.loading} loadingMore={result.loadingMore} error={!!audience.error || result.error} invalidFilters={invalid}
      id={card => card.content_id} render={(card, distance) => <JobCard job={card} distance={distance} featured={isFeatured(featuredQuery.offerRef(card))} onRemember={event => {
        if (isPlainServiceClick(event)) result.remember(card, event.currentTarget.closest<HTMLElement>("[data-discovery-id]")?.getBoundingClientRect().top ?? event.currentTarget.getBoundingClientRect().top);
      }} />}
      retry={audience.error ? audience.refresh : result.retry} loadMore={() => {void result.loadMore();}} clearFilters={clear}
      countryView={() => url.changeLocation({...url.location.value, centerId: null})} resumed={result.resumed} fromBeginning={result.fromBeginning} /> : null}
    {open ? <DiscoveryFilterSheet onClose={() => setOpen(false)} onClear={clear}>
      <DiscoveryLocationPicker read={url.location} center={center.center} pending={center.pending} error={center.error}
        onChange={url.changeLocation} onEditing={setEditingLocation} onRetry={center.retry} remote={view === "remote"} />
      <JobDiscoveryFilters value={input} view={view} categories={categories} onChange={change}
        onView={next => url.change({view: next, workplace: next === "remote" ? "remote" : null})} />
    </DiscoveryFilterSheet> : null}
  </div>;
}
