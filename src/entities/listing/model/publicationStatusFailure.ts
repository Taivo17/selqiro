/** Identifier-free evidence of one failed status read. It never authorizes
 * publication replay, cancellation, journal clearing or a terminal result. */
export type PublicationStatusFailureCode = "query_canceled" | "lock_not_available" | "upstream_failure" |
  "transport_unknown" | "transport_aborted" | "invalid_response" | "read_deadline";
export type PublicationStatusFailure = Readonly<{
  format: "selqiro-publication-status-failure-v1";
  code: PublicationStatusFailureCode;
  upstreamHttpStatus: number | null;
  sqlstate: "57014" | "55P03" | null;
}>;
const format = "selqiro-publication-status-failure-v1" as const;
const codes = new Set<PublicationStatusFailureCode>(["query_canceled", "lock_not_available", "upstream_failure",
  "transport_unknown", "transport_aborted", "invalid_response", "read_deadline"]);

function own(value: unknown, key: string): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  try { const field = Object.getOwnPropertyDescriptor(value, key); return field && "value" in field ? field.value : undefined; }
  catch { return undefined; }
}

/** Fail closed on extra fields, getters, inconsistent codes and unbounded values.
 * Reconstructing the object keeps upstream error text and arbitrary IDs out. */
export function parsePublicationStatusFailure(value: unknown): PublicationStatusFailure | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  try {
    if (Object.getPrototypeOf(value) !== Object.prototype || Reflect.ownKeys(value).length !== 4
      || Object.keys(value).sort().join(",") !== "code,format,sqlstate,upstreamHttpStatus"
      || Object.values(Object.getOwnPropertyDescriptors(value)).some(field => !field.enumerable || !("value" in field))) return null;
    const code = own(value, "code"), status = own(value, "upstreamHttpStatus"), sqlstate = own(value, "sqlstate");
    if (own(value, "format") !== format || !codes.has(code as PublicationStatusFailureCode)) return null;
    if (["query_canceled", "lock_not_available", "upstream_failure"].includes(String(code))) {
      if (typeof status !== "number" || !Number.isInteger(status) || status < 400 || status > 599
        || status === 401 || status === 403) return null;
      if (sqlstate !== (code === "query_canceled" ? "57014" : code === "lock_not_available" ? "55P03" : null)) return null;
    } else if (status !== null || sqlstate !== null) return null;
    return Object.freeze({format, code: code as PublicationStatusFailureCode,
      upstreamHttpStatus: status as number | null, sqlstate: sqlstate as PublicationStatusFailure["sqlstate"]});
  } catch { return null; }
}

export function readPublicationStatusFailure(value: unknown): PublicationStatusFailure | null {
  return parsePublicationStatusFailure(own(value, "statusReport"));
}

/** Accept only the two relevant SQLSTATE values, never messages/details/hints. */
export function publicationStatusUpstreamFailure(status: number, body: unknown): PublicationStatusFailure | null {
  const sqlstate = own(body, "code");
  return parsePublicationStatusFailure({format,
    code: sqlstate === "57014" ? "query_canceled" : sqlstate === "55P03" ? "lock_not_available" : "upstream_failure",
    upstreamHttpStatus: status, sqlstate: sqlstate === "57014" || sqlstate === "55P03" ? sqlstate : null});
}

export function publicationStatusTransportFailure(code: "outcome_unknown" | "aborted" | "invalid_response" | "read_deadline"): PublicationStatusFailure {
  return Object.freeze({format, code: code === "outcome_unknown" ? "transport_unknown" : code === "aborted" ? "transport_aborted" : code,
    upstreamHttpStatus: null, sqlstate: null});
}
