"use client";
import { parseJobLoadDiagnostic, type JobLoadDiagnostic } from "../../../entities/job/model/jobReadFailure";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { jobMessages } from "../model/jobMessages";

export default function JobLoadDetails({detail}: {detail?: JobLoadDiagnostic | null}) {
  const {t} = useV2Translation(jobMessages), safe = parseJobLoadDiagnostic(detail);
  if (!safe) return null;
  return <details className="mt-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
    <summary className="cursor-pointer text-sm font-bold">{t("loadDetails")}</summary>
    <p className="mt-3 text-sm text-neutral-600">{t("loadDetailsHelp")}</p>
    <pre className="mt-3 whitespace-pre-wrap break-words text-xs">{JSON.stringify({format: "selqiro-job-load-v1", ...safe}, null, 2)}</pre>
  </details>;
}
