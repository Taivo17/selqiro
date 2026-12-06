import { parseUploadCleanupReport, type UploadCleanupReport } from "./uploadCleanupReport";

/** These legacy owner counters describe retained upload objects, not the
 * allocator's charged quota. In particular, reserved_bytes includes live WEB. */
export type ListingCleanupSummary = Readonly<{
  schema_version: 1;
  pending: number;
  blocked: number;
  needs_attention: number;
  oldest_pending_seconds: number;
  reserved_bytes: number;
}>;
export type ListingCleanupContinuation = Readonly<{
  schema_version: 1;
  summary: ListingCleanupSummary;
  cleanup: UploadCleanupReport;
}>;

function exactData(value: unknown, keys: readonly string[]): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) return null;
  const fields = Object.getOwnPropertyDescriptors(value), names = Reflect.ownKeys(fields);
  if (names.length !== keys.length || names.some(name => typeof name !== "string" || !keys.includes(name))) return null;
  const result: Record<string, unknown> = {};
  for (const key of keys) {
    const descriptor = fields[key];
    if (!descriptor || !Object.hasOwn(descriptor, "value") || !descriptor.enumerable) return null;
    result[key] = descriptor.value;
  }
  return result;
}

export function parseListingCleanupSummary(value: unknown): ListingCleanupSummary | null {
  try {
    const counters = ["pending", "blocked", "needs_attention", "oldest_pending_seconds", "reserved_bytes"] as const;
    const row = exactData(value, ["schema_version", ...counters]);
    if (!row || row.schema_version !== 1 || counters.some(key =>
      typeof row[key] !== "number" || !Number.isSafeInteger(row[key]) || Number(row[key]) < 0)) return null;
    return Object.freeze({ schema_version: 1, pending: Number(row.pending), blocked: Number(row.blocked),
      needs_attention: Number(row.needs_attention), oldest_pending_seconds: Number(row.oldest_pending_seconds),
      reserved_bytes: Number(row.reserved_bytes) });
  } catch { return null; }
}

/** A continuation report is evidence of this bounded pass. It never authorizes
 * a repeated delete, and its summary is the fresh owner read after the pass. */
export function parseListingCleanupContinuation(value: unknown): ListingCleanupContinuation | null {
  try {
    const row = exactData(value, ["schema_version", "summary", "cleanup"]);
    if (!row || row.schema_version !== 1) return null;
    const summary = parseListingCleanupSummary(row.summary), cleanup = parseUploadCleanupReport(row.cleanup);
    return summary && cleanup ? Object.freeze({ schema_version: 1, summary, cleanup }) : null;
  } catch { return null; }
}
