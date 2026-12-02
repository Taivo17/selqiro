"use client";
import Link from "next/link";
import V2DiscoveryTypeSwitcher from "../../v2-shell/components/V2DiscoveryTypeSwitcher";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { useScrollBatchTrigger } from "../../../shared/discovery/useScrollBatchTrigger";
import { getOfferSectionClass } from "../../../shared/marketplace/offerTheme";
import { EMPTY_JOB_SEARCH } from "../../../entities/job/model/types";
import { jobMessages } from "../model/jobMessages";
import { useJobDiscovery } from "../model/useJobDiscovery";
import { useJobSearchUrl } from "../model/useJobSearchUrl";
import JobSearchForm from "./JobSearchForm";
import JobCard from "./JobCard";
import { jobButton,jobPanel,jobSecondary } from "./jobStyles";
export default function JobDiscoveryPage() {
  const {t} = useV2Translation(jobMessages), {search,change} = useJobSearchUrl();
  const result = useJobDiscovery(search), filtered = Object.values(search).some(Boolean);
  const busy = result.loading || result.loadingMore;
  const grid = useScrollBatchTrigger(result.page?.items.length ?? 0,
    !!result.page?.has_more && !busy && !result.error, () => {void result.loadMore();});
  return <div className="min-w-0 space-y-6">
    <V2DiscoveryTypeSwitcher active="jobs"/>
    <section className={jobPanel}>
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-4"><div><h1 className="text-3xl font-black">{t("jobs")}</h1><p className="mt-2 text-sm text-neutral-600">{t("intro")}</p></div><Link href="/v2/my-area/jobs/new" className={jobButton}>{t("addJob")}</Link></div>
      <JobSearchForm value={search} onSearch={value => {if (JSON.stringify(value) === JSON.stringify(search)) void result.reload(); else change(value);}}/>
    </section>
    <section aria-busy={busy} aria-label={t("jobs")} className={`${getOfferSectionClass("job")} p-4 sm:p-6`}>
      {result.error ? <div role="alert" className={`${jobPanel} mb-5`}><p>{t("loadError")}</p><button type="button" className={`${jobSecondary} mt-4`} onClick={result.retry}>{t("retry")}</button></div> : null}
      {result.loading && !result.page ? <p role="status" className={jobPanel}>{t("loading")}</p> : null}
      {!busy && !result.error && result.page?.items.length === 0 ? <div className={`${jobPanel} text-center`}><h2 className="text-xl font-bold">{t(filtered ? "noResults" : "noJobs")}</h2><p className="mt-3 text-sm leading-6 text-neutral-600">{t(filtered ? "noResultsHelp" : "noJobsHelp")}</p>{filtered ? <button type="button" className={`${jobSecondary} mt-5`} onClick={() => change(EMPTY_JOB_SEARCH)}>{t("clearFilters")}</button> : <Link className={`${jobButton} mt-5`} href="/v2/my-area/jobs/new">{t("addJob")}</Link>}</div> : null}
      <div ref={grid} className="grid min-w-0 gap-5 md:grid-cols-2 xl:grid-cols-3">{result.page?.items.map(job => <JobCard key={job.content_id} job={job}/>)}</div>
      {result.page?.items.length ? <p className="mt-5 text-center text-sm text-neutral-600">{t("jobCount", {count: result.page.items.length})}</p> : null}
      {result.page?.has_more ? <div className="mt-5 text-center"><button type="button" className={jobSecondary} disabled={busy}
        onClick={() => {void result.loadMore();}}>{t(result.loadingMore ? "loadingMore" : "loadMore")}</button></div> : null}
    </section>
  </div>;
}
