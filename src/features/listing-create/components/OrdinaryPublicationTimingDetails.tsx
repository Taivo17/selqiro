"use client";
import { parseOrdinaryPublicationTimingReport, type OrdinaryPublicationClientStage, type OrdinaryPublicationServerStage,
  type OrdinaryPublicationTimingMetric, type OrdinaryPublicationTimingReport } from "../../../entities/listing/model/ordinaryPublicationTimingReport";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { ordinaryTimingMessages } from "../model/ordinaryTimingMessages";

type Metric = OrdinaryPublicationTimingMetric<OrdinaryPublicationClientStage | OrdinaryPublicationServerStage>;
const phaseLabels = {prepare: "local_prepare", header: "local_header", decode_bitmap: "local_bitmap",
  decode_fallback: "local_fallback", encode: "local_encode"} as const;
/** A completed in-memory observation, never form data or an automatic upload. */
export default function OrdinaryPublicationTimingDetails({report, canDownload}: {report?: OrdinaryPublicationTimingReport | null; canDownload?: () => boolean}) {
  const {t, language} = useV2Translation(ordinaryTimingMessages);
  const safe = parseOrdinaryPublicationTimingReport(report);
  if (!safe) return null;
  const duration = (value: number | null) => value === null ? t("unavailable")
    : `${new Intl.NumberFormat(language, {maximumFractionDigits: 4}).format(value / 1000)} s`;
  const preparation = safe.format === "selqiro-listing-publication-timing-v1" ? safe.photoPreparation : null;
  const incomplete = safe.limited || safe.totalMs === null || safe.responses.withoutServerTiming > 0
    || safe.client.some(item => item.timedCount < item.count) || safe.server.some(item => item.timedCount < item.count)
    || preparation?.limited || preparation?.phases.some(item => item.timedCount < item.count || item.completedCount < item.count);
  const table = (metrics: readonly Metric[], heading: "clientHeading" | "serverHeading") => metrics.length ?
    <div className="mt-5 overflow-x-auto"><table className="w-full text-left text-xs leading-5 sm:text-sm">
      <caption className="mb-2 text-left font-bold">{t(heading)}</caption>
      <thead><tr><th scope="col" className="p-2">{t("stage")}</th><th scope="col" className="p-2">{t("coverage")}</th>
        <th scope="col" className="p-2">{t("duration")}</th><th scope="col" className="p-2">{t("longest")}</th></tr></thead>
      <tbody>{metrics.map(item => <tr key={item.stage} className="border-t border-neutral-200">
        <th scope="row" className="p-2 font-normal">{t(item.stage)}</th><td className="whitespace-nowrap p-2">{item.timedCount} / {item.count}</td>
        <td className="whitespace-nowrap p-2">{duration(item.totalMs)}</td><td className="whitespace-nowrap p-2">{duration(item.maxMs)}</td>
      </tr>)}</tbody>
    </table></div> : null;
  return <details className="mt-5 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-sm leading-6" data-listing-timing-details="true">
    <summary className="cursor-pointer font-bold">{t("heading")}</summary>
    <p className="mt-3 font-semibold">{t(safe.action)} · {t(safe.outcome)}</p>
    <p>{t("elapsed")}: <strong>{duration(safe.totalMs)}</strong></p>
    <p className="mt-3">{t(safe.action === "resume" ? "resumeHelp" : "startHelp")}</p>
    <p className="mt-3">{t("preparedCount", {count: safe.photos.prepared})}<br />{t("uploadedCount", {count: safe.photos.uploaded})}</p>
    <p className="mt-2 text-neutral-600">{t("preparedHelp")} {t("uploadHelp")}</p>
    {incomplete ? <p className="mt-3 text-amber-900">{t("incomplete")}</p> : null}
    {preparation ? <section className="mt-5 min-w-0" aria-label={t("preparationHeading")}>
      <h3 className="font-bold">{t("preparationHeading")}</h3>
      {preparation.scope === "recovery" ? <p className="mt-2">{t("preparationResume")}</p> :
        preparation.atStart ? <div className="mt-2 rounded-xl border border-neutral-200 p-3">
          <h4 className="font-semibold">{t("readinessHeading")}</h4>
          <p>{t("selectedCount", {count: preparation.atStart.selected})}</p>
          <div className="mt-1 grid gap-x-4 sm:grid-cols-2">
            <p>{t("readyCount", {count: preparation.atStart.ready})}</p>
            <p>{t("workingCount", {count: preparation.atStart.working})}</p>
            <p>{t("queuedCount", {count: preparation.atStart.queued})}</p>
            <p>{t("failedCount", {count: preparation.atStart.failed})}</p>
            <p>{t("untrackedCount", {count: preparation.atStart.untracked})}</p>
          </div>
        </div> : <p className="mt-2">{t("readinessUnavailable")}</p>}
      <p className="mt-3 text-neutral-600">{t("preparationHelp")}</p>
      {preparation.phases.length ? <div className="mt-3 grid gap-3 sm:grid-cols-2">{preparation.phases.map(item =>
        <div key={item.stage} className="min-w-0 rounded-xl border border-neutral-200 p-3">
          <h4 className="font-semibold">{t(phaseLabels[item.stage])}</h4>
          <p>{t("preparationCalls", {count: item.count})}</p>
          {preparation.scope === "selection" ? <>
            <p>{t("preparationStarts", {before: item.beforeStartCount, after: item.afterStartCount})}</p>
            <p>{t("preparationActive", {count: item.activeAtStartCount})}</p>
          </> : null}
          <p>{t("preparationUnfinished", {count: item.count - item.completedCount})}</p>
          <p>{t("preparationCoverage", {timed: item.timedCount, count: item.count})}</p>
          <dl className="mt-2">
            {preparation.scope === "selection" ? <><dt>{t("preparationBefore")}</dt><dd className="font-semibold">{duration(item.beforeStartMs)}</dd></> : null}
            <dt>{t(preparation.scope === "recovery" ? "preparationRecovery" : "preparationAfter")}</dt>
            <dd className="font-semibold">{duration(item.afterStartMs)}</dd>
          </dl>
        </div>)}</div> : <p className="mt-2">{t("preparationNone")}</p>}
    </section> : null}
    {table(safe.client, "clientHeading")}{table(safe.server, "serverHeading")}
    {safe.server.length === 0 ? <p className="mt-3">{t("noServerTiming")}</p> : null}
    <p className="mt-3">{t("responses", {available: safe.responses.withServerTiming,
      total: safe.responses.withServerTiming + safe.responses.withoutServerTiming})}</p>
    <p className="mt-3">{t("nested")}</p><p className="mt-3 text-neutral-600">{t("privacy")}</p>
    <a className="mt-3 inline-flex min-h-11 items-center font-bold underline" download="selqiro-kuulutuse-ajakulu.json"
      onClick={event => {try {if (!canDownload?.()) event.preventDefault();} catch {event.preventDefault();}}}
      href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(safe, null, 2) + "\n")}`}>{t("download")}</a>
    <p className="mt-2 text-neutral-600">{t("retention")}</p>
  </details>;
}
