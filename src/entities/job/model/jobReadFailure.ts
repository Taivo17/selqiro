import { JobError, type JobFailure } from "./types";

const stages = ["actor", "identity", "policies", "owner", "categories", "draft"] as const;
const codes = ["unavailable", "timeout", "cancelled", "lock_not_available", "query_canceled", "network", "http_error", "invalid_response", "forbidden", "conflict", "invalid", "policy"] as const;
export type JobLoadStage = (typeof stages)[number];
export type JobReadCode = (typeof codes)[number];
export type JobLoadDiagnostic = Readonly<{stage: JobLoadStage; code: JobReadCode; httpStatus?: number}>;

/** Local read diagnostics only. No raw provider text, payload or identity is kept. */
export class JobReadError extends JobError {
  constructor(kind: JobFailure, readonly readCode: JobReadCode, readonly httpStatus?: number) {super(kind);}
}
export function jobReadCode(error: unknown, status?: number): JobReadCode {
  const detail = error as {code?: unknown; name?: unknown; message?: unknown} | null;
  if (detail?.code === "55P03") return "lock_not_available";
  if (detail?.code === "57014") return "query_canceled";
  if (detail?.code === "42501") return "forbidden";
  if (detail?.code === "40001") return "conflict";
  if (detail?.code === "22023" || detail?.code === "23514") return "invalid";
  if (detail?.code === "55000") return "policy";
  if (detail?.code) return "unavailable";
  if (detail?.name === "AbortError" || typeof detail?.message === "string" && detail.message.startsWith("AbortError:")) return "cancelled";
  if (status === 0 && typeof detail?.message === "string" && /^(?:TypeError|NetworkError|FetchError):/.test(detail.message)) return "network";
  return typeof status === "number" && status >= 400 && status <= 599 ? "http_error" : "unavailable";
}
export function jobLoadDiagnostic(stage: JobLoadStage, error?: unknown): JobLoadDiagnostic {
  const code = error instanceof JobReadError ? error.readCode
    : error instanceof JobError && codes.includes(error.kind as JobReadCode) ? error.kind as JobReadCode : "unavailable";
  const status = error instanceof JobReadError ? error.httpStatus : undefined;
  return Object.freeze({stage, code,
    ...(Number.isInteger(status) && status! >= 100 && status! <= 599 ? {httpStatus: status} : {})});
}
/** The view also validates diagnostics instead of serializing an arbitrary object. */
export function parseJobLoadDiagnostic(value: unknown): JobLoadDiagnostic | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const fields = Object.getOwnPropertyDescriptors(value), keys = Object.keys(fields);
  if (keys.some(key => !["stage", "code", "httpStatus"].includes(key) || !Object.hasOwn(fields[key], "value"))) return null;
  const stage = fields.stage?.value, code = fields.code?.value, status = fields.httpStatus?.value;
  if (!stages.includes(stage) || !codes.includes(code)
    || fields.httpStatus && (!Number.isInteger(status) || status < 100 || status > 599)) return null;
  return Object.freeze({stage, code, ...(fields.httpStatus ? {httpStatus: status} : {})});
}
