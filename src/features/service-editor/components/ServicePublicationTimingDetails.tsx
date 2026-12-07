"use client";
import { parseServicePublicationTimingReport, type ServicePublicationClientStage, type ServicePublicationServerStage,
  type ServicePublicationTimingMetric, type ServicePublicationTimingReport } from "../../../entities/service/model/servicePublicationTimingReport";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { serviceTimingMessages } from "../model/serviceTimingMessages";

type Metric = ServicePublicationTimingMetric<ServicePublicationClientStage | ServicePublicationServerStage>;
/** A completed in-memory observation, never form data or an automatic upload. */
export default function ServicePublicationTimingDetails({report, canDownload}: {report?: ServicePublicationTimingReport | null; canDownload?: () => boolean}) {
  const {t, language} = useV2Translation(serviceTimingMessages);
  const safe = parseServicePublicationTimingReport(report);
  if (!safe) return null;
  const duration = (value: number | null) => value === null ? t("unavailable")
    : `${new Intl.NumberFormat(language, {maximumFractionDigits: 4}).format(value / 1000)} s`;
  const incomplete = safe.limited || safe.totalMs === null || safe.responses.withoutServerTiming > 0
    || safe.client.some(item => item.timedCount < item.count) || safe.server.some(item => item.timedCount < item.count);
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
  return <details className="mt-5 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-sm leading-6" data-service-timing-details="true">
    <summary className="cursor-pointer font-bold">{t("heading")}</summary>
    <p className="mt-3 font-semibold">{t(safe.action)} · {t(safe.outcome)}</p>
    <p>{t("elapsed")}: <strong>{duration(safe.totalMs)}</strong></p>
    <p className="mt-3">{t(safe.action === "resume" ? "resumeHelp" : "startHelp")}</p>
    <p className="mt-3">{t("preparedCount", {count: safe.photos.prepared})}<br />{t("uploadedCount", {count: safe.photos.uploaded})}</p>
    <p className="mt-2 text-neutral-600">{t("uploadHelp")}</p>
    {incomplete ? <p className="mt-3 text-amber-900">{t("incomplete")}</p> : null}
    {table(safe.client, "clientHeading")}{table(safe.server, "serverHeading")}
    {safe.server.length === 0 ? <p className="mt-3">{t("noServerTiming")}</p> : null}
    <p className="mt-3">{t("responses", {available: safe.responses.withServerTiming,
      total: safe.responses.withServerTiming + safe.responses.withoutServerTiming})}</p>
    <p className="mt-3">{t("nested")}</p><p className="mt-3 text-neutral-600">{t("privacy")}</p>
    <a className="mt-3 inline-flex min-h-11 items-center font-bold underline" download="selqiro-teenuse-ajakulu.json"
      onClick={event => {try {if (!canDownload?.()) event.preventDefault();} catch {event.preventDefault();}}}
      href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(safe, null, 2) + "\n")}`}>{t("download")}</a>
    <p className="mt-2 text-neutral-600">{t("retention")}</p>
  </details>;
}
