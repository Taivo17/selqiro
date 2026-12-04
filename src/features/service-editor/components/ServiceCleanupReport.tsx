"use client";
import { parseUploadCleanupReport, type UploadCleanupReport } from "../../../entities/listing/model/uploadCleanupReport";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { serviceEditorMessages } from "../model/serviceEditorMessages";

/** Download the bounded server observation only, without the form or photos. */
export default function ServiceCleanupReport({ report }: { report?: UploadCleanupReport | null }) {
  const { t } = useV2Translation(serviceEditorMessages);
  const safe = parseUploadCleanupReport(report);
  if (!safe) return null;
  return <a className="my-3 inline-flex min-h-11 items-center text-sm font-bold underline"
    download="selqiro-teenuse-salvestamise-raport.json"
    href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(safe, null, 2) + "\n")}`}>
    {t("cleanupReportDownload")}
  </a>;
}
