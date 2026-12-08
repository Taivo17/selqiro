import { parseServicePublicationTimingReport, type ServicePublicationClientStage,
  type ServicePublicationTimingMetric, type ServicePublicationTimingReport,
  type ServicePublicationTimingOutcome } from "../../service/model/servicePublicationTimingReport";

export const ORDINARY_PUBLICATION_CLIENT_STAGES = Object.freeze([
  "draft_store", "policy", "preparation", "hash", "auth", "prepare", "image_prepare",
  "upload", "image_verify", "status", "publish",
] as const);
export type OrdinaryPublicationClientStage = typeof ORDINARY_PUBLICATION_CLIENT_STAGES[number];
export type OrdinaryPublicationTimingOutcome = Exclude<ServicePublicationTimingOutcome, "cancelled"> | "closed";
type ServiceReportV2 = Extract<ServicePublicationTimingReport, {format: "selqiro-service-publication-timing-v2"}>;
export type OrdinaryPublicationTimingReport = Omit<ServiceReportV2, "format" | "outcome" | "client"> & Readonly<{
  format: "selqiro-listing-publication-timing-v1";
  outcome: OrdinaryPublicationTimingOutcome;
  client: readonly ServicePublicationTimingMetric<OrdinaryPublicationClientStage>[];
}>;
export type { ServicePublicationTimingMetric as OrdinaryPublicationTimingMetric,
  ServicePublicationServerStage as OrdinaryPublicationServerStage } from "../../service/model/servicePublicationTimingReport";

/** Reuse the tested numeric collector and strict projection without widening the
 * service wire contract. Ordinary creation has no owner-gallery request. Its
 * existing policy wait uses that otherwise-unused internal slot; neither
 * "gallery" nor service cache stages are allowed in an ordinary report. */
export function ordinaryTimingCoreStage(stage: OrdinaryPublicationClientStage): ServicePublicationClientStage {
  return stage === "policy" ? "gallery" : stage;
}
function ownValues(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value) || Object.getOwnPropertySymbols(value).length) return null;
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (Object.values(descriptors).some(item => !("value" in item))) return null;
  return Object.fromEntries(Object.entries(descriptors).map(([key, item]) => [key, item.value]));
}

/** This is only called on the shared collector's strict, frozen v2 projection. */
export function ordinaryTimingFromCore(report: ServicePublicationTimingReport | null): OrdinaryPublicationTimingReport | null {
  if (report?.format !== "selqiro-service-publication-timing-v2") return null;
  const client: ServicePublicationTimingMetric<OrdinaryPublicationClientStage>[] = [];
  for (const metric of report.client) {
    const stage = metric.stage === "gallery" ? "policy" : metric.stage;
    if (!ORDINARY_PUBLICATION_CLIENT_STAGES.includes(stage as OrdinaryPublicationClientStage)) return null;
    client.push(Object.freeze({...metric, stage: stage as OrdinaryPublicationClientStage}));
  }
  return Object.freeze({...report, format: "selqiro-listing-publication-timing-v1",
    outcome: report.outcome === "cancelled" ? "closed" : report.outcome, client: Object.freeze(client)});
}

/** Keep the same strict privacy/numeric/trace validation as services. Inspect
 * descriptors before mapping so getters, symbols and unknown fields cannot be
 * executed or silently projected away by this thin domain adapter. */
export function parseOrdinaryPublicationTimingReport(value: unknown): OrdinaryPublicationTimingReport | null {
  try {
    const raw = ownValues(value);
    if (!raw || raw.format !== "selqiro-listing-publication-timing-v1"
      || typeof raw.outcome !== "string" || !["published", "closed", "refused", "unknown", "aborted"].includes(raw.outcome)
      || !Array.isArray(raw.client) || Object.getOwnPropertySymbols(raw.client).length
      || raw.client.length > ORDINARY_PUBLICATION_CLIENT_STAGES.length
      || Object.keys(raw.client).length !== raw.client.length
      || Object.getOwnPropertyNames(raw.client).length !== raw.client.length + 1) return null;
    const client = [];
    for (let index = 0; index < raw.client.length; index++) {
      const descriptor = Object.getOwnPropertyDescriptor(raw.client, String(index));
      const metric = descriptor && "value" in descriptor ? ownValues(descriptor.value) : null;
      if (!metric || typeof metric.stage !== "string"
        || !ORDINARY_PUBLICATION_CLIENT_STAGES.includes(metric.stage as OrdinaryPublicationClientStage)) return null;
      client.push({...metric, stage: ordinaryTimingCoreStage(metric.stage as OrdinaryPublicationClientStage)});
    }
    return ordinaryTimingFromCore(parseServicePublicationTimingReport({...raw,
      format: "selqiro-service-publication-timing-v2", outcome: raw.outcome === "closed" ? "cancelled" : raw.outcome, client}));
  } catch { return null; }
}
