"use client";
import Link from "next/link";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { getOfferTheme } from "../../../shared/marketplace/offerTheme";
import { jobMessages } from "../model/jobMessages";
import { useJobEditor } from "../model/useJobEditor";
import JobEditorForm from "./JobEditorForm";
import JobLoadDetails from "./JobLoadDetails";
import { jobButton,jobPanel,jobSecondary } from "./jobStyles";
export default function JobEditorPage({jobId = null}: {jobId?: string | null}) {
  const {t} = useV2Translation(jobMessages), editor = useJobEditor(jobId ?? "new");
  const route = jobId ? `/v2/my-area/jobs/${encodeURIComponent(jobId)}/edit` : "/v2/my-area/jobs/new";
  const {context,identity,bound,view,ready} = editor;
  const canPublish = identity?.type === "business" || identity?.type === "private";
  return <div className="mx-auto min-w-0 max-w-4xl space-y-6">
    <header className={`${jobPanel} ${getOfferTheme("job").border}`}>
      <Link className="text-sm font-bold text-blue-800 underline" href="/v2/my-area/jobs">{t("myJobs")}</Link>
      <h1 className="mt-3 text-3xl font-black">{t(jobId || view.job && view.phase !== "published" ? "editJob" : "addJob")}</h1>
      <p className="mt-3 text-sm leading-6 text-neutral-600">{t(jobId || view.job?.status !== undefined && view.job.status !== "draft" ? "ownerNotice" : "publishNotice")}</p>
      {ready && identity ? <div className="mt-5 rounded-2xl bg-blue-50 p-4"><p className="text-sm font-medium text-blue-800">{t("employer")}</p><p className="mt-1 break-words font-bold">{identity.displayName}</p><p className="mt-1 text-sm text-blue-800">{t(identity.type === "private" ? "privatePublisher" : "businessPublisher")}</p></div> : null}
    </header>
    {context.anonymous ? <section className={jobPanel}><p>{t("signIn")}</p><Link href={`/auth?next=${encodeURIComponent(route)}`} className={`${jobButton} mt-4`}>{t("signInButton")}</Link></section>
      : editor.error ? <section role="alert" className={jobPanel}><p>{t("formLoadError")}</p><JobLoadDetails detail={editor.detail}/><button type="button" className={`${jobSecondary} mt-4`} onClick={editor.reload}>{t("retry")}</button></section>
      : !ready ? <p role="status" className={jobPanel}>{t("loading")}</p>
      : !canPublish ? <section className={jobPanel}><p>{t("chooseProfile")}</p></section> : null}
    {bound ? <div hidden={!ready || !canPublish}>
      <JobEditorForm key={`${bound.key}:${view.createGeneration ?? 0}`} session={bound.session} view={view} enabled={ready && canPublish} policies={editor.policies} reloadPolicies={editor.reload} defaultTask={identity?.type === "private"}/>
    </div> : null}
  </div>;
}
