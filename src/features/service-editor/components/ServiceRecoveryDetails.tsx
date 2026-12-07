"use client";
import type { PublicationRecoveryDetail } from "../../../entities/listing/model/publicationRecovery";
import { parsePublicationStatusFailure } from "../../../entities/listing/model/publicationStatusFailure";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { serviceEditorMessages } from "../model/serviceEditorMessages";

/** Finite diagnostics stay collapsed; no request payload, identity or provider text. */
export default function ServiceRecoveryDetails({detail}: {detail?: PublicationRecoveryDetail | null}) {
  const {t} = useV2Translation(serviceEditorMessages);
  if (!detail || !["auth", "status"].includes(detail.stage)) return null;
  const statusReport = parsePublicationStatusFailure(detail.statusReport);
  return <details className="mb-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
    <summary className="cursor-pointer text-sm font-bold">{t("failureDetails")}</summary>
    <p className="mt-3 text-sm text-neutral-600">{t("failureDetailsHelp")}</p>
    <pre className="mt-3 whitespace-pre-wrap break-words text-xs">{JSON.stringify({format: "selqiro-publication-recovery-v1",
      stage: detail.stage, code: detail.code,
      ...(Number.isInteger(detail.httpStatus) && detail.httpStatus! >= 100 && detail.httpStatus! <= 599 ? {httpStatus: detail.httpStatus} : {}),
      ...(statusReport ? {statusReport} : {})}, null, 2)}</pre>
  </details>;
}
