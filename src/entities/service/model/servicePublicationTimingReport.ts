import { PUBLICATION_TIMING_HEADER_STAGES, PUBLICATION_TIMING_MAX_HEADER_BYTES,
  PUBLICATION_TIMING_MAX_METRICS, PUBLICATION_TIMING_MAX_MILLISECONDS,
  type PublicationTimingStage } from "../../listing/model/publicationTimingContract";
import {PHOTO_PREPARATION_PHASES, type PhotoPreparationReadiness} from "../../../shared/media/photoPreparationTiming";
import type {ServicePhotoPreparationEvidence, ServicePhotoPreparationPhase} from "./servicePhotoPreparationObservation";

export const SERVICE_PUBLICATION_CLIENT_STAGES = Object.freeze([
  "draft_store", "preparation", "hash", "photo_cache_read", "photo_cache_write", "auth",
  "prepare", "image_prepare", "upload", "image_verify", "status", "publish", "gallery",
] as const);
export type ServicePublicationClientStage = typeof SERVICE_PUBLICATION_CLIENT_STAGES[number];
export type ServicePublicationServerStage = PublicationTimingStage | "total";
export type ServicePublicationTimingAction = "start" | "resume";
export type ServicePublicationTimingOutcome = "published" | "cancelled" | "refused" | "unknown" | "aborted";
export const SERVICE_PUBLICATION_TIMING_MAX_COUNT = 1024;
export const SERVICE_PUBLICATION_TIMING_MAX_BYTES = 1024 * 1024 * 1024;
export type ServicePublicationTimingMetric<Stage extends string = string> = Readonly<{
  stage: Stage; count: number; timedCount: number; totalMs: number | null; maxMs: number | null;
}>;
/** Only this explicit action segment. Hash/auth/server durations are nested in
 * client spans; neither list is additive to totalMs. No wall-clock time or IDs. */
type ServicePublicationTimingBase = Readonly<{
  action: ServicePublicationTimingAction; outcome: ServicePublicationTimingOutcome;
  totalMs: number | null; limited: boolean;
  photos: Readonly<{prepared: number; uploaded: number; inputBytes: number; preparedBytes: number; uploadedBytes: number}>;
  client: readonly ServicePublicationTimingMetric<ServicePublicationClientStage>[];
  server: readonly ServicePublicationTimingMetric<ServicePublicationServerStage>[];
  responses: Readonly<{withServerTiming: number; withoutServerTiming: number}>;
}>;
export type ServicePublicationTimingReport = ServicePublicationTimingBase & (
  Readonly<{format: "selqiro-service-publication-timing-v1"}>
  | Readonly<{format: "selqiro-service-publication-timing-v2"; photoPreparation: ServicePhotoPreparationEvidence}>
);

function record(value: unknown, keys: readonly string[]): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (Object.getOwnPropertySymbols(value).length || Object.keys(descriptors).sort().join(",") !== [...keys].sort().join(",")
    || Object.values(descriptors).some(item => !("value" in item))) return null;
  return Object.fromEntries(Object.entries(descriptors).map(([key, item]) => [key, item.value]));
}
const bounded = (value: unknown, max: number): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= max;
const count = (value: unknown): value is number => bounded(value, SERVICE_PUBLICATION_TIMING_MAX_COUNT) && Number.isSafeInteger(value);
const bytes = (value: unknown): value is number => bounded(value, SERVICE_PUBLICATION_TIMING_MAX_BYTES) && Number.isSafeInteger(value);
const duration = (value: unknown): value is number => bounded(value, PUBLICATION_TIMING_MAX_MILLISECONDS)
  && Math.abs(value * 10 - Math.round(value * 10)) < 0.000001;
function metrics<Stage extends string>(value: unknown, stages: readonly Stage[]): readonly ServicePublicationTimingMetric<Stage>[] | null {
  if (!Array.isArray(value) || value.length > stages.length || Object.keys(value).length !== value.length
    || Object.getOwnPropertySymbols(value).length) return null;
  const output: ServicePublicationTimingMetric<Stage>[] = [], seen = new Set<string>();
  for (let index = 0; index < value.length; index++) {
    const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
    if (!descriptor || !("value" in descriptor)) return null;
    const r = record(descriptor.value, ["stage", "count", "timedCount", "totalMs", "maxMs"]);
    if (!r || typeof r.stage !== "string" || !stages.includes(r.stage as Stage) || seen.has(r.stage)
      || !count(r.count) || r.count < 1 || !count(r.timedCount) || r.timedCount > r.count
      || (r.timedCount === 0 ? r.totalMs !== null || r.maxMs !== null
        : !duration(r.totalMs) || !duration(r.maxMs) || r.maxMs > r.totalMs)) return null;
    seen.add(r.stage); output.push(Object.freeze(r) as ServicePublicationTimingMetric<Stage>);
  }
  return Object.freeze(output);
}

function preparationEvidence(value: unknown, action: string): ServicePhotoPreparationEvidence | null {
  const r = record(value, ["scope", "atStart", "limited", "phases"]);
  if (!r || r.scope !== (action === "start" ? "selection" : "recovery") || typeof r.limited !== "boolean") return null;
  let atStart: PhotoPreparationReadiness | null = null;
  if (r.atStart !== null) {
    const state = record(r.atStart, ["selected", "ready", "working", "queued", "failed", "untracked"]);
    if (r.scope !== "selection" || !state || Object.values(state).some(value => !count(value) || value > 10)
      || state.selected !== Number(state.ready) + Number(state.working) + Number(state.queued) + Number(state.failed) + Number(state.untracked)) return null;
    atStart = Object.freeze(state) as PhotoPreparationReadiness;
  }
  const phases = r.phases;
  if (!Array.isArray(phases) || phases.length > PHOTO_PREPARATION_PHASES.length
    || Object.keys(phases).length !== phases.length || Object.getOwnPropertySymbols(phases).length) return null;
  const output: ServicePhotoPreparationPhase[] = [], seen = new Set<string>();
  for (let index = 0; index < phases.length; index++) {
    const descriptor = Object.getOwnPropertyDescriptor(phases, String(index));
    if (!descriptor || !("value" in descriptor)) return null;
    const phase = record(descriptor.value, ["stage", "count", "beforeStartCount", "afterStartCount", "activeAtStartCount",
      "completedCount", "timedCount", "beforeStartMs", "afterStartMs"]);
    if (!phase || typeof phase.stage !== "string" || !PHOTO_PREPARATION_PHASES.includes(phase.stage as typeof PHOTO_PREPARATION_PHASES[number])
      || seen.has(phase.stage) || !count(phase.count) || phase.count < 1
      || !count(phase.beforeStartCount) || !count(phase.afterStartCount) || phase.beforeStartCount + phase.afterStartCount !== phase.count
      || !count(phase.activeAtStartCount) || phase.activeAtStartCount > phase.beforeStartCount
      || !count(phase.completedCount) || phase.completedCount > phase.count
      || phase.completedCount < phase.beforeStartCount - phase.activeAtStartCount
      || !count(phase.timedCount) || phase.timedCount > phase.count
      || (phase.timedCount === 0 ? phase.beforeStartMs !== null || phase.afterStartMs !== null
        : !duration(phase.beforeStartMs) || !duration(phase.afterStartMs))
      || (phase.timedCount > 0 && (phase.beforeStartCount === 0 && phase.beforeStartMs !== 0
        || phase.afterStartCount === 0 && phase.activeAtStartCount === 0 && phase.afterStartMs !== 0))
      || (r.scope === "recovery" && (phase.beforeStartCount !== 0 || phase.activeAtStartCount !== 0
        || phase.beforeStartMs !== (phase.timedCount === 0 ? null : 0)))) return null;
    seen.add(phase.stage); output.push(Object.freeze(phase) as ServicePhotoPreparationPhase);
  }
  return Object.freeze({scope: r.scope, atStart, limited: r.limited, phases: Object.freeze(output)}) as ServicePhotoPreparationEvidence;
}

/** Use this same strict projection for the UI and downloadable JSON. An invalid
 * object is unavailable, never repaired into plausible-looking measurements. */
export function parseServicePublicationTimingReport(value: unknown): ServicePublicationTimingReport | null {
  try {
    const keys = ["format", "action", "outcome", "totalMs", "limited", "photos", "client", "server", "responses"];
    const r = record(value, keys) ?? record(value, [...keys, "photoPreparation"]);
    if (!r || (r.format !== "selqiro-service-publication-timing-v1" && r.format !== "selqiro-service-publication-timing-v2")
      || (r.format === "selqiro-service-publication-timing-v2") !== Object.hasOwn(r, "photoPreparation")
      || typeof r.action !== "string" || !["start", "resume"].includes(r.action)
      || typeof r.outcome !== "string" || !["published", "cancelled", "refused", "unknown", "aborted"].includes(r.outcome)
      || r.totalMs !== null && !duration(r.totalMs) || typeof r.limited !== "boolean") return null;
    const photos = record(r.photos, ["prepared", "uploaded", "inputBytes", "preparedBytes", "uploadedBytes"]);
    const responses = record(r.responses, ["withServerTiming", "withoutServerTiming"]);
    if (!photos || !count(photos.prepared) || !count(photos.uploaded) || !bytes(photos.inputBytes)
      || !bytes(photos.preparedBytes) || !bytes(photos.uploadedBytes)
      || !responses || !count(responses.withServerTiming) || !count(responses.withoutServerTiming)) return null;
    const client = metrics(r.client, SERVICE_PUBLICATION_CLIENT_STAGES), server = metrics(r.server, PUBLICATION_TIMING_HEADER_STAGES);
    if (!client || !server || (responses.withServerTiming === 0 && server.length > 0)
      || server.some(metric => metric.count > Number(responses.withServerTiming))) return null;
    const photoPreparation = r.format === "selqiro-service-publication-timing-v2" ? preparationEvidence(r.photoPreparation, r.action) : null;
    if (r.format === "selqiro-service-publication-timing-v2" && !photoPreparation) return null;
    return Object.freeze({...r, photos: Object.freeze(photos), responses: Object.freeze(responses), client, server,
      ...(photoPreparation ? {photoPreparation} : {})}) as ServicePublicationTimingReport;
  } catch { return null; }
}

/** Exact server contract only. Raw header text is never retained or exported. */
export function parseServicePublicationServerTiming(value: unknown): readonly Readonly<{stage: ServicePublicationServerStage; milliseconds: number}>[] | null {
  if (typeof value !== "string" || !value || value.length > PUBLICATION_TIMING_MAX_HEADER_BYTES || /[^\x20-\x7e]/.test(value)) return null;
  const parts = value.split(", ");
  if (parts.length > PUBLICATION_TIMING_MAX_METRICS) return null;
  const seen = new Set<string>(), output: {stage: ServicePublicationServerStage; milliseconds: number}[] = [];
  for (const part of parts) {
    const match = /^([a-z_]+);dur=(\d+\.\d)$/.exec(part);
    if (!match || !PUBLICATION_TIMING_HEADER_STAGES.includes(match[1] as ServicePublicationServerStage) || seen.has(match[1])) return null;
    const milliseconds = Number(match[2]);
    if (!duration(milliseconds)) return null;
    seen.add(match[1]); output.push(Object.freeze({stage: match[1] as ServicePublicationServerStage, milliseconds}));
  }
  return seen.has("total") ? Object.freeze(output) : null;
}
