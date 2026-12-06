import { parseUploadCleanupReport, type UploadCleanupReport } from "./uploadCleanupReport";
import { readPublicationStatusFailure, type PublicationStatusFailure } from "./publicationStatusFailure";

export type PublicationRecoveryStage = "auth" | "prepare" | "status" | "publish" | "cancel" |
  "image" | "lock" | "journal" | "unknown";
export type PublicationRecoveryCode = "auth_timeout" | "auth_failed" | "context_refused" |
  "network_failure" | "service_unavailable" | "request_refused" | "invalid_response" |
  "attempt_not_found" | "lock_busy" | "lock_unavailable" | "journal_invalid" |
  "capacity_open" | "capacity_daily" | "capacity_bytes" | "status_timeout" | "unknown";
export type PublicationRecoveryDetail = Readonly<{
  code: PublicationRecoveryCode; stage: PublicationRecoveryStage; httpStatus?: number;
  cleanupReport?: UploadCleanupReport;
  statusReport?: PublicationStatusFailure;
}>;

const codes = new Set<PublicationRecoveryCode>(["auth_timeout", "auth_failed", "context_refused",
  "network_failure", "service_unavailable", "request_refused", "invalid_response", "attempt_not_found",
  "lock_busy", "lock_unavailable", "journal_invalid", "capacity_open", "capacity_daily", "capacity_bytes", "status_timeout", "unknown"]);
const stages = new Set<PublicationRecoveryStage>(["auth", "prepare", "status", "publish", "cancel", "image", "lock", "journal", "unknown"]);

/** Read only own data fields. Diagnostics never copy remote text or execute an error getter. */
function field(value: unknown, key: string): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  try { const descriptor = Object.getOwnPropertyDescriptor(value, key); return descriptor && "value" in descriptor ? descriptor.value : undefined; }
  catch { return undefined; }
}
/** A bounded report is support evidence only, never permission to replay. */
export function readPublicationCleanupReport(value: unknown): UploadCleanupReport | null {
  return parseUploadCleanupReport(field(value, "cleanupReport"));
}
function safeDetail(value: unknown, fallbackStage: PublicationRecoveryStage): PublicationRecoveryDetail {
  const code = field(value, "code"), stage = field(value, "stage"), status = field(value, "httpStatus");
  const cleanupReport = readPublicationCleanupReport(value);
  const statusReport = readPublicationStatusFailure(value);
  return Object.freeze({code: codes.has(code as PublicationRecoveryCode) ? code as PublicationRecoveryCode : "unknown",
    stage: stages.has(stage as PublicationRecoveryStage) ? stage as PublicationRecoveryStage
      : stages.has(fallbackStage) ? fallbackStage : "unknown",
    ...(typeof status === "number" && Number.isInteger(status) && status >= 100 && status <= 599 ? {httpStatus: status} : {}),
    ...(cleanupReport ? {cleanupReport} : {}), ...(statusReport ? {statusReport} : {})});
}

/** Legacy control-flow messages stay finite; only allowlisted metadata reaches the UI. */
export class PublicationRecoveryError extends Error {
  readonly detail: PublicationRecoveryDetail;
  constructor(message: "context_changed" | "outcome_unknown", detail: PublicationRecoveryDetail) {
    super(message === "context_changed" ? message : "outcome_unknown");
    this.name = "PublicationRecoveryError";
    this.detail = safeDetail(detail, "unknown");
  }
}

/** Classification is deliberately finite. Unknown messages, tokens, URLs and IDs are never retained. */
export function publicationRecoveryDetail(error: unknown, fallbackStage: PublicationRecoveryStage = "unknown"): PublicationRecoveryDetail {
  try { if (error instanceof PublicationRecoveryError) return safeDetail(field(error, "detail"), fallbackStage); }
  catch { /* An arbitrary thrown object is still only an unknown diagnostic. */ }
  const message = field(error, "message"), code = field(error, "code");
  let detail: PublicationRecoveryDetail;
  if (code === "54000" && message === "publication_open_attempt_limit") detail = {code: "capacity_open", stage: fallbackStage};
  else if (code === "54000" && message === "publication_daily_attempt_limit") detail = {code: "capacity_daily", stage: fallbackStage};
  else if (code === "54000" && message === "publication_retained_bytes_limit") detail = {code: "capacity_bytes", stage: fallbackStage};
  else if (message === "context_changed" || message === "private_upload_context_changed") detail = {code: "context_refused", stage: fallbackStage};
  else if (message === "busy_elsewhere") detail = {code: "lock_busy", stage: "lock"};
  else if (message === "lock_unavailable") detail = {code: "lock_unavailable", stage: "lock"};
  else if (message === "journal_missing" || message === "journal_invalid") detail = {code: "journal_invalid", stage: "journal"};
  else if (message === "publication_response" || message === "private_upload_invalid_response") detail = {code: "invalid_response", stage: fallbackStage};
  else if (message === "private_upload_outcome_unknown") detail = {code: "network_failure", stage: fallbackStage};
  else if (message === "offer_location_expired") detail = {code: "request_refused", stage: "prepare"};
  else detail = {code: "unknown", stage: fallbackStage};
  const cleanupReport = readPublicationCleanupReport(error);
  return safeDetail({...detail, ...(cleanupReport ? {cleanupReport} : {})}, "unknown");
}
