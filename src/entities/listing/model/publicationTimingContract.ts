/** Fixed, data-free Server-Timing contract shared by the server and local reader.
 * Metrics are nested observations, not additive proof of total publication time.
 */
export const PUBLICATION_TIMING_STAGES = Object.freeze([
  "gate", "image_auth", "source_session", "source_finalize", "source_read",
  "sanitize", "web_session", "web_write", "web_finalize", "web_read", "owner_rpc",
  "location_prepare", "prepare_rpc", "capacity_cleanup", "status_rpc", "publish_rpc",
] as const);
export type PublicationTimingStage = typeof PUBLICATION_TIMING_STAGES[number];
export const PUBLICATION_TIMING_TOTAL_STAGE = "total" as const;
export const PUBLICATION_TIMING_HEADER_STAGES = Object.freeze([
  ...PUBLICATION_TIMING_STAGES, PUBLICATION_TIMING_TOTAL_STAGE,
] as const);
export type PublicationTimingMetric = typeof PUBLICATION_TIMING_HEADER_STAGES[number];
export const PUBLICATION_TIMING_MAX_MILLISECONDS = 600_000;
export const PUBLICATION_TIMING_MAX_HEADER_BYTES = 512;
export const PUBLICATION_TIMING_MAX_METRICS = PUBLICATION_TIMING_HEADER_STAGES.length;

/** Wire values are unique known labels followed by ;dur=N.N, separated by
 * comma-space. No descriptions, identifiers, arbitrary parameters or text.
 * A missing or malformed observation is unavailable, never a request failure.
 * On service image actions owner_rpc measures the domain image-binding RPC.
 */
