"use client";
import {useId} from "react";
import type {AdReview} from "../../../entities/advertising-review/model/protocol";
import type {AdReviewAiAnalysis} from "../../../entities/advertising-review-ai/model/protocol";
import {useV2Translation} from "../../../shared/i18n/V2LanguageProvider";
import type {AdvertisingDraftOwner, AdvertisingDraftOwnerLease} from "../../advertising-draft/model/ownerLease";
import {advertisingAiMessages} from "../model/aiMessages";
import {reviewReasonLabel, reviewViewLabel} from "../model/aiLabels";
import {reviewLanguageLabel} from "../model/reviewLanguages";
import {useReviewAnalysis} from "../model/useReviewAssistance";
import type {AdvertisingReviewAiClient} from "../model/aiClient";
import type {ReviewInvalidation} from "../model/client";
import {reviewButton} from "./ReviewStatus";

type Props = Readonly<{review: AdReview; owner: AdvertisingDraftOwner; lease: AdvertisingDraftOwnerLease;
  ready: boolean; client: AdvertisingReviewAiClient; onInvalidated?: (failure: ReviewInvalidation) => void}>;
const textStyle = "whitespace-pre-wrap text-sm leading-6 [overflow-wrap:anywhere]";
export default function AdvertisingReviewAiPanel(props: Props) {
  const {t} = useV2Translation(advertisingAiMessages), headingId = useId();
  const binding = useReviewAnalysis(props), state = binding?.state;
  const job = state?.value?.analysis;
  const analysis: AdReviewAiAnalysis | null = job?.state === "completed" && job.result && "summaryEt" in job.result ? job.result : null;
  const busy = !state || state.phase !== "ready";
  const pending = state?.pending || job?.state === "running";
  const notice = state?.error ?? (busy ? state?.phase === "running" ? "aiRunning" : "aiLoading"
    : job?.state === "stale" ? "aiStale" : job?.state === "failed" ? "aiFailed" : pending ? job?.state === "running" ? "aiRunning" : "aiPending"
    : !state?.value?.configured ? "aiUnavailable" : !analysis ? "aiEmpty" : null);
  return <section className="min-w-0 space-y-4 rounded-2xl border border-sky-200 bg-sky-50/40 p-4 sm:p-5" aria-labelledby={headingId}>
    <div><h3 id={headingId} className="text-lg font-black text-neutral-950">{t("aiTitle")}</h3>
      <p className="mt-1 text-sm leading-6 text-neutral-700">{t("aiHelp")}</p></div>
    {notice ? <p role="status" aria-live="polite" className="text-sm leading-6 text-neutral-700">{t(notice)}</p> : null}
    {analysis ? <div className="min-w-0 space-y-4">
      <div className="rounded-2xl border border-sky-100 bg-white p-4">
        <p className="font-bold text-neutral-950">{t(analysis.verdict === "no_issues" ? "aiNoIssues" : analysis.verdict === "attention" ? "aiAttention" : "aiIncomplete")}</p>
        <p className="mt-1 text-xs leading-5 text-neutral-600">{t("aiNotDecision")}</p>
        <p className="mt-3 text-sm text-neutral-700">{t("detectedLanguages")}: {analysis.languageCodes.map(code => code === "und" ? t("unknownLanguage") : reviewLanguageLabel(code)).join(", ")}</p>
      </div>
      <div><h4 className="text-sm font-bold">{t("estonianSummary")}</h4>
        <p lang="et" className={`${textStyle} mt-2 text-neutral-800`}>{analysis.summaryEt}</p></div>
      <details className="min-w-0 rounded-2xl border border-neutral-200 bg-white p-4">
        <summary className="cursor-pointer text-sm font-bold">{t("originalImageText")}</summary>
        <p dir="auto" className={`${textStyle} mt-3 text-neutral-800`}>{analysis.extractedText || "—"}</p>
      </details>
      <details className="min-w-0 rounded-2xl border border-neutral-200 bg-white p-4">
        <summary className="cursor-pointer text-sm font-bold">{t("estonianImageText")}</summary>
        <p lang="et" className={`${textStyle} mt-3 text-neutral-800`}>{analysis.translationEt || "—"}</p>
      </details>
      {analysis.findings.length ? <div><h4 className="text-sm font-bold">{t("analysisFindings")}</h4>
        <ul className="mt-2 space-y-3">{analysis.findings.map((finding, index) => <li key={`${finding.code}:${finding.view}:${index}`}
          className="min-w-0 rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
          <p className="text-sm font-bold text-amber-950">{t(reviewReasonLabel[finding.code])} · {t(reviewViewLabel[finding.view])}</p>
          {finding.evidence ? <p dir="auto" className={`${textStyle} mt-2 text-neutral-800`}><span className="font-bold">{t("evidence")}: </span>{finding.evidence}</p> : null}
          <p lang="et" className={`${textStyle} mt-2 text-neutral-800`}>{finding.explanationEt}</p>
          <p lang="et" className={`${textStyle} mt-2 text-neutral-700`}>{finding.suggestionEt}</p>
        </li>)}</ul>
      </div> : null}
      {analysis.uncertaintiesEt.length ? <div><h4 className="text-sm font-bold">{t("analysisLimitations")}</h4>
        <ul className="mt-2 list-disc space-y-2 pl-5">{analysis.uncertaintiesEt.map((text, index) => <li key={index} lang="et" className={`${textStyle} text-neutral-700`}>{text}</li>)}</ul>
      </div> : null}
    </div> : null}
    <div className="flex flex-wrap gap-3">
      <button type="button" className={reviewButton} disabled={!props.ready || !binding || busy} onClick={() => void binding?.session.load()}>{t("aiRefresh")}</button>
      {state?.value?.configured && !pending && !analysis && job?.state !== "stale" ? <button type="button" className={reviewButton}
        disabled={!props.ready || busy} onClick={() => void binding?.session.analyze()}>{t("aiRun")}</button> : null}
    </div>
  </section>;
}
