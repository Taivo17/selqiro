"use client";

import { useState } from "react";
import type { PublicationRecoveryDetail } from "../../../entities/listing/model/publicationRecovery";
import { parseUploadCleanupReport } from "../../../entities/listing/model/uploadCleanupReport";
import { parsePublicationStatusFailure } from "../../../entities/listing/model/publicationStatusFailure";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { listingCreateMessages } from "../model/listingCreateMessages";

/** Only finite failure metadata is shown. No request body or browser storage is exported. */
export default function PublicationRecoveryDetails({detail}: {detail?: PublicationRecoveryDetail | null}) {
  const {t} = useV2Translation(listingCreateMessages);
  const [copied, setCopied] = useState<string | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);
  if (!detail) return null;
  const cleanupReport = parseUploadCleanupReport(detail.cleanupReport);
  const statusReport = parsePublicationStatusFailure(detail.statusReport);
  const text = JSON.stringify({format: "selqiro-publication-recovery-v1", stage: detail.stage, code: detail.code,
    ...(Number.isInteger(detail.httpStatus) && detail.httpStatus! >= 100 && detail.httpStatus! <= 599
      ? {httpStatus: detail.httpStatus} : {}), ...(cleanupReport ? {cleanupReport} : {}),
    ...(statusReport ? {statusReport} : {})}, null, 2);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setCopied(text); setCopyFailed(false); }
    catch { setCopyFailed(true); }
  };
  return <details className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
    <summary className="cursor-pointer text-sm font-bold">{t("publicationFailureDetails")}</summary>
    <p className="mt-3 text-sm text-neutral-600">{t("publicationFailureDetailsHelp")}</p>
    <pre className="my-3 whitespace-pre-wrap break-words text-xs">{text}</pre>
    <button type="button" className="min-h-11 rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm font-bold"
      onClick={() => { void copy(); }}>{t("copyPublicationFailure")}</button>
    <p role="status" className="mt-2 text-sm">{copyFailed ? t("publicationFailureCopyFailed")
      : copied === text ? t("publicationFailureCopied") : ""}</p>
  </details>;
}
