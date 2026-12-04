/** Identifier-free diagnostics for one bounded account cleanup pass.
 * This is a deliberately closed transport contract, never a provider log. */
export const UPLOAD_CLEANUP_REPORT_RELEASE = "20261204-runtime-v1" as const;
export const UPLOAD_CLEANUP_REPORT_FORMAT = "selqiro-upload-cleanup-report-v1" as const;
export const UPLOAD_CLEANUP_BUDGETS = Object.freeze({ passMs: 25000, workMs: 20000,
  claimMs: 10000, recordMs: 5000 } as const);
export const UPLOAD_CLEANUP_MAX_EVENTS = 128;
export const UPLOAD_CLEANUP_MAX_REPORT_BYTES = 32768;

const scopes = ["account", "source", "terminal"] as const;
const stages = ["input", "authentication", "claim", "lease", "delete", "absence", "record", "pass"] as const;
const outcomes = ["accepted", "no_work", "invalid_response", "lease_rejected", "delete_acknowledged",
  "absent", "present", "recorded_deleted", "recorded_retry_wait", "recorded_needs_attention",
  "http_rejected", "transport_unknown", "unauthorized", "invalid_input", "caller_aborted",
  "work_deadline", "pass_deadline", "claim_deadline", "record_deadline", "auth_deadline",
  "object_limit", "complete", "executor_unavailable", "internal_unknown"] as const;
// SQLSTATE only. Provider messages, hints, details and arbitrary codes never enter this contract.
export const UPLOAD_CLEANUP_SQLSTATES = ["42501", "57014", "55P03", "40P01", "40001", "54000",
  "53300", "53400", "08000", "08003", "08006", "57P01", "57P02", "57P03",
  "25001", "55000", "42883", "22023", "22P02", "23503", "23505", "23514", "42703", "42P01", "42702", "XX000"] as const;
export type UploadCleanupScope = typeof scopes[number];
export type UploadCleanupStage = typeof stages[number];
export type UploadCleanupOutcome = typeof outcomes[number];
export type UploadCleanupSqlstate = typeof UPLOAD_CLEANUP_SQLSTATES[number];
export type UploadCleanupStop = Readonly<{ scope: UploadCleanupScope; stage: UploadCleanupStage;
  outcome: UploadCleanupOutcome }>;
export type UploadCleanupEvent = UploadCleanupStop & Readonly<{ elapsedMs: number;
  httpStatus?: number; sqlstate?: UploadCleanupSqlstate; leaseSeconds?: number }>;
export type UploadCleanupReport = Readonly<{
  format: typeof UPLOAD_CLEANUP_REPORT_FORMAT;
  release: typeof UPLOAD_CLEANUP_REPORT_RELEASE;
  startedAtUtc: string;
  finishedAtUtc: string;
  budgets: typeof UPLOAD_CLEANUP_BUDGETS;
  elapsedMs: number;
  confirmed: Readonly<{ source: number; terminal: number; total: number }>;
  stop: UploadCleanupStop;
  events: readonly UploadCleanupEvent[];
}>;

type Data = Record<string, unknown>;
function data(value: unknown, required: readonly string[], optional: readonly string[] = []): Data | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) return null;
  const descriptors = Object.getOwnPropertyDescriptors(value), keys = Reflect.ownKeys(descriptors);
  if (keys.some(key => typeof key !== "string" || !required.includes(key) && !optional.includes(key))
      || required.some(key => !Object.hasOwn(descriptors, key))) return null;
  const result: Data = {};
  for (const key of keys as string[]) {
    const descriptor = descriptors[key];
    if (!Object.hasOwn(descriptor, "value") || !descriptor.enumerable) return null;
    result[key] = descriptor.value;
  }
  return result;
}
function integer(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;
}
function instant(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) return false;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) && new Date(parsed).toISOString() === value;
}
function stop(value: Data): UploadCleanupStop | null {
  if (!(scopes as readonly unknown[]).includes(value.scope)
    || !(stages as readonly unknown[]).includes(value.stage)
    || !(outcomes as readonly unknown[]).includes(value.outcome)) return null;
  return Object.freeze({ scope: value.scope as UploadCleanupScope, stage: value.stage as UploadCleanupStage,
    outcome: value.outcome as UploadCleanupOutcome });
}

/** Reject extra fields and non-data objects before copying. The returned object
 * contains only finite allowlisted values and cannot carry credentials or paths. */
export function parseUploadCleanupReport(value: unknown): UploadCleanupReport | null {
  try {
    const v = data(value, ["format", "release", "startedAtUtc", "finishedAtUtc", "budgets", "elapsedMs", "confirmed", "stop", "events"]);
    if (!v || v.format !== UPLOAD_CLEANUP_REPORT_FORMAT || v.release !== UPLOAD_CLEANUP_REPORT_RELEASE
      || !instant(v.startedAtUtc) || !instant(v.finishedAtUtc) || !integer(v.elapsedMs, 0, 120000)
      || Date.parse(v.finishedAtUtc) < Date.parse(v.startedAtUtc)
      || Date.parse(v.finishedAtUtc) - Date.parse(v.startedAtUtc) > 120000) return null;
    const budgets = data(v.budgets, ["passMs", "workMs", "claimMs", "recordMs"]);
    if (!budgets || Object.entries(UPLOAD_CLEANUP_BUDGETS).some(([key, n]) => budgets[key] !== n)) return null;
    const confirmed = data(v.confirmed, ["source", "terminal", "total"]);
    if (!confirmed || !integer(confirmed.source, 0, 20) || !integer(confirmed.terminal, 0, 20)
      || !integer(confirmed.total, 0, 20) || confirmed.source + confirmed.terminal !== confirmed.total) return null;
    const rawStop = data(v.stop, ["scope", "stage", "outcome"]), finalStop = rawStop && stop(rawStop);
    if (!finalStop || !Array.isArray(v.events) || v.events.length > UPLOAD_CLEANUP_MAX_EVENTS) return null;
    const rawEvents = v.events;
    const arrayDescriptors = Object.getOwnPropertyDescriptors(rawEvents);
    if (Reflect.ownKeys(arrayDescriptors).some(key => key !== "length"
      && (typeof key !== "string" || !/^(?:0|[1-9]\d*)$/.test(key) || Number(key) >= rawEvents.length))) return null;
    const events: UploadCleanupEvent[] = [];
    for (let i = 0; i < rawEvents.length; i++) {
      const descriptor = arrayDescriptors[String(i)];
      if (!descriptor || !Object.hasOwn(descriptor, "value")) return null;
      const item = data(descriptor.value, ["scope", "stage", "outcome", "elapsedMs"], ["httpStatus", "sqlstate", "leaseSeconds"]);
      if (!item || !integer(item.elapsedMs, 0, 120000)) return null;
      const base = stop(item);
      if (!base || Object.hasOwn(item, "httpStatus") && !integer(item.httpStatus, 100, 599)
        || Object.hasOwn(item, "sqlstate") && !(UPLOAD_CLEANUP_SQLSTATES as readonly unknown[]).includes(item.sqlstate)
        || Object.hasOwn(item, "leaseSeconds") && !integer(item.leaseSeconds, -120000, 120000)) return null;
      events.push(Object.freeze({ ...base, elapsedMs: item.elapsedMs,
        ...(Object.hasOwn(item, "httpStatus") ? { httpStatus: item.httpStatus as number } : {}),
        ...(Object.hasOwn(item, "sqlstate") ? { sqlstate: item.sqlstate as UploadCleanupSqlstate } : {}),
        ...(Object.hasOwn(item, "leaseSeconds") ? { leaseSeconds: item.leaseSeconds as number } : {}) }));
    }
    if (finalStop.outcome === "executor_unavailable" && (finalStop.scope !== "account"
      || finalStop.stage !== "pass" || confirmed.total !== 0 || events.length !== 0)) return null;
    const result: UploadCleanupReport = Object.freeze({ format: UPLOAD_CLEANUP_REPORT_FORMAT,
      release: UPLOAD_CLEANUP_REPORT_RELEASE, startedAtUtc: v.startedAtUtc, finishedAtUtc: v.finishedAtUtc,
      budgets: UPLOAD_CLEANUP_BUDGETS, elapsedMs: v.elapsedMs,
      confirmed: Object.freeze({ source: confirmed.source, terminal: confirmed.terminal, total: confirmed.total }),
      stop: finalStop, events: Object.freeze(events) });
    return JSON.stringify(result).length <= UPLOAD_CLEANUP_MAX_REPORT_BYTES ? result : null;
  } catch { return null; }
}
