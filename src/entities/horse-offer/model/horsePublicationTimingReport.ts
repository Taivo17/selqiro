import { parseServicePublicationTimingReport, type ServicePublicationClientStage,
  type ServicePublicationTimingMetric, type ServicePublicationTimingReport,
  type ServicePublicationTimingOutcome } from "../../service/model/servicePublicationTimingReport";

export const HORSE_PUBLICATION_CLIENT_STAGES = Object.freeze([
  "journal_store", "owner_read", "preparation", "hash", "auth", "prepare", "image_prepare",
  "upload", "image_verify", "status", "publish",
] as const);
export type HorsePublicationClientStage = typeof HORSE_PUBLICATION_CLIENT_STAGES[number];
export type HorsePublicationTimingOutcome = Exclude<ServicePublicationTimingOutcome, "cancelled"> | "closed";
type ServiceReportV2 = Extract<ServicePublicationTimingReport, {format: "selqiro-service-publication-timing-v2"}>;
export type HorsePublicationTimingReport = Omit<ServiceReportV2, "format" | "outcome" | "client"> & Readonly<{
  format: "selqiro-horse-publication-timing-v1";
  outcome: HorsePublicationTimingOutcome;
  client: readonly ServicePublicationTimingMetric<HorsePublicationClientStage>[];
}>;
export type { ServicePublicationTimingMetric as HorsePublicationTimingMetric,
  ServicePublicationServerStage as HorsePublicationServerStage } from "../../service/model/servicePublicationTimingReport";

/** Keep the tested numeric core and strict projection unchanged. Horse owner
 * readback uses the internal gallery slot; synchronous recovery-journal writes
 * use draft_store. Neither internal alias nor service cache stages is accepted
 * on the horse wire. No policy API wait occurs during a horse Publish click. */
export function horseTimingCoreStage(stage: HorsePublicationClientStage): ServicePublicationClientStage {
  return stage === "owner_read" ? "gallery" : stage === "journal_store" ? "draft_store" : stage;
}
function ownValues(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value) || Object.getOwnPropertySymbols(value).length) return null;
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (Object.values(descriptors).some(item => !("value" in item))) return null;
  return Object.fromEntries(Object.entries(descriptors).map(([key, item]) => [key, item.value]));
}

/** This is only called on the shared collector's strict, frozen v2 projection. */
export function horseTimingFromCore(report: ServicePublicationTimingReport | null): HorsePublicationTimingReport | null {
  if (report?.format !== "selqiro-service-publication-timing-v2") return null;
  const client: ServicePublicationTimingMetric<HorsePublicationClientStage>[] = [];
  for (const metric of report.client) {
    const stage = metric.stage === "gallery" ? "owner_read" : metric.stage === "draft_store" ? "journal_store" : metric.stage;
    if (!HORSE_PUBLICATION_CLIENT_STAGES.includes(stage as HorsePublicationClientStage)) return null;
    client.push(Object.freeze({...metric, stage: stage as HorsePublicationClientStage}));
  }
  return Object.freeze({...report, format: "selqiro-horse-publication-timing-v1",
    outcome: report.outcome === "cancelled" ? "closed" : report.outcome, client: Object.freeze(client)});
}

/** Keep the same strict privacy/numeric/trace validation as services. Inspect
 * descriptors before mapping so getters, symbols and unknown fields cannot be
 * executed or silently projected away by this thin domain adapter. */
export function parseHorsePublicationTimingReport(value: unknown): HorsePublicationTimingReport | null {
  try {
    const raw = ownValues(value);
    if (!raw || raw.format !== "selqiro-horse-publication-timing-v1"
      || typeof raw.outcome !== "string" || !["published", "closed", "refused", "unknown", "aborted"].includes(raw.outcome)
      || !Array.isArray(raw.client) || Object.getOwnPropertySymbols(raw.client).length
      || raw.client.length > HORSE_PUBLICATION_CLIENT_STAGES.length
      || Object.keys(raw.client).length !== raw.client.length
      || Object.getOwnPropertyNames(raw.client).length !== raw.client.length + 1) return null;
    const client = [];
    for (let index = 0; index < raw.client.length; index++) {
      const descriptor = Object.getOwnPropertyDescriptor(raw.client, String(index));
      const metric = descriptor && "value" in descriptor ? ownValues(descriptor.value) : null;
      if (!metric || typeof metric.stage !== "string"
        || !HORSE_PUBLICATION_CLIENT_STAGES.includes(metric.stage as HorsePublicationClientStage)) return null;
      client.push({...metric, stage: horseTimingCoreStage(metric.stage as HorsePublicationClientStage)});
    }
    return horseTimingFromCore(parseServicePublicationTimingReport({...raw,
      format: "selqiro-service-publication-timing-v2", outcome: raw.outcome === "closed" ? "cancelled" : raw.outcome, client}));
  } catch { return null; }
}
