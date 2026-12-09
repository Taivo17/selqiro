"use client";
import Link from "next/link";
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
import LocationResults from "../../../shared/discovery/LocationResults";
import { isPlainServiceClick } from "../../service-navigation/model/serviceReturnContext";
import type { JobSearch } from "../../../entities/job/model/types";
import { jobMessages } from "../model/jobMessages";
import JobSearchForm from "./JobSearchForm";
import JobCard from "./JobCard";
import { jobButton, jobPanel } from "./jobStyles";
export default function JobDiscoveryPage() {
  const {t} = useV2Translation(jobMessages), {t: d} = useV2Translation(discoveryMessages), audience = useViewerReadScope("discovery");
  const url = useDiscoveryUrl("jobs"), center = useDiscoveryCenter(url.location), [editingLocation, setEditingLocation] = useState(false);
  const filters = readJobDiscoveryFilters(url.params), {input, view} = filters;
  const key = JSON.stringify(["jobs", audience.key, url.location.value, input, view]);
  const result = useLocationResults({tab: "jobs", key, ready: audience.ready && center.ready && !editingLocation && !filters.error,
    read: (cursor, signal) => searchJobsByLocation(input, url.location.value, view, cursor, signal), id: card => card.content_id});
  function change(value: JobSearch) {
    const next = {...value, countryCode: null, city: null, workplaceType: view === "remote" ? "remote" as const : value.workplaceType};
    if (JSON.stringify(next) === JSON.stringify(input)) {void result.reload(); return;}
    url.change({q: next.query, category: next.category, workplace: next.workplaceType, employment: next.employmentType, hours: next.workingTime, view});
  }
  return <div className="min-w-0 space-y-6">
    <V2DiscoveryTypeSwitcher active="jobs" search={url.serialized} />
    <section className={jobPanel}>
      <header className="flex min-w-0 flex-wrap items-start justify-between gap-4"><div><h1 className="text-3xl font-black">{t("jobs")}</h1><p className="mt-2 text-sm text-neutral-600">{t("intro")}</p></div><Link href="/v2/my-area/jobs/new" className={jobButton}>{t("addJob")}</Link></header>
      <div className="mt-5 grid min-w-0 grid-cols-2 gap-2 rounded-2xl bg-neutral-100 p-1">
        {(["local", "remote"] as const).map(item => <button key={item} type="button" aria-pressed={view === item}
          className={`min-h-12 rounded-xl px-3 py-2 text-sm font-bold ${view === item ? "bg-white text-blue-900 shadow-sm" : "text-neutral-700"}`}
          onClick={() => url.change({view: item, workplace: item === "remote" ? "remote" : null})}>{d(item)}</button>)}
      </div>
      <JobSearchForm value={input} onSearch={change} locationView={view} />
    </section>
    <DiscoveryLocationPicker read={url.location} center={center.center} pending={center.pending} error={center.error}
      onChange={url.changeLocation} onEditing={setEditingLocation} onRetry={center.retry} remote={view === "remote"} />
    <LocationResults kind="job" countryCode={url.location.value.countryCode} nearest={view === "local" && !!url.location.value.centerId}
      page={result.page} loading={result.loading} loadingMore={result.loadingMore} error={!!audience.error || result.error} invalidFilters={filters.error}
      id={card => card.content_id} render={(card, distance) => <JobCard job={card} distance={distance} onRemember={event => {
        if (isPlainServiceClick(event)) result.remember(card, event.currentTarget.closest<HTMLElement>("[data-discovery-id]")?.getBoundingClientRect().top ?? event.currentTarget.getBoundingClientRect().top);
      }} />}
      retry={audience.error ? audience.refresh : result.retry} loadMore={() => {void result.loadMore();}} clearFilters={() => url.replace(clearDiscoveryFilters(url.params))}
      countryView={() => url.changeLocation({...url.location.value, centerId: null})} resumed={result.resumed} fromBeginning={result.fromBeginning} />
  </div>;
}
