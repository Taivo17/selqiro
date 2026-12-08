import { PUBLICATION_TIMING_HEADER_STAGES, PUBLICATION_TIMING_MAX_MILLISECONDS } from "../../listing/model/publicationTimingContract";
import {PhotoPreparationTrace, type PhotoPreparationReadiness} from "../../../shared/media/photoPreparationTiming";
import {ServicePhotoPreparationObservation, type ServicePhotoPreparationEvidence} from "./servicePhotoPreparationObservation";
import { SERVICE_PUBLICATION_CLIENT_STAGES, SERVICE_PUBLICATION_TIMING_MAX_BYTES, SERVICE_PUBLICATION_TIMING_MAX_COUNT,
  parseServicePublicationServerTiming, parseServicePublicationTimingReport,
  type ServicePublicationClientStage, type ServicePublicationServerStage, type ServicePublicationTimingAction,
  type ServicePublicationTimingMetric, type ServicePublicationTimingOutcome, type ServicePublicationTimingReport } from "./servicePublicationTimingReport";
export type { ServicePublicationTimingReport } from "./servicePublicationTimingReport";
export { parseServicePublicationTimingReport } from "./servicePublicationTimingReport";

export type ServicePublicationTimingObserver = Readonly<{
  begin: (stage: ServicePublicationClientStage) => () => void;
  serverTiming: (header: string | null) => void;
}>;
type Metric = {count: number; timedCount: number; totalMs: number; maxMs: number};
type Segment = {
  action: ServicePublicationTimingAction; started: number | null; limited: boolean;
  client: Map<ServicePublicationClientStage, Metric>; server: Map<ServicePublicationServerStage, Metric>;
  pending: Set<() => void>;
  photos: {prepared: number; uploaded: number; inputBytes: number; preparedBytes: number; uploadedBytes: number};
  responses: {withServerTiming: number; withoutServerTiming: number};
  preparation: ServicePhotoPreparationObservation;
};
const noop = () => {};
const monotonic = () => performance.now();
function safeTime(clock: () => number): number | null {
  try { const value = clock(); return Number.isFinite(value) && value >= 0 ? value : null; } catch { return null; }
}
function elapsed(started: number | null, ended: number | null): number | null {
  return started !== null && ended !== null && ended >= started ? ended - started : null;
}
function round(value: number) { return Math.round(value * 10) / 10; }

/** Observers are optional and cannot replace a result/error or repeat work. */
export async function timeServicePublicationTask<T>(observer: ServicePublicationTimingObserver | undefined,
  stage: ServicePublicationClientStage, work: () => Promise<T>): Promise<T> {
  let end = noop;
  try { const finish = observer?.begin(stage); if (typeof finish === "function") end = finish; } catch { /* Optional evidence only. */ }
  try { return await work(); } finally { try { end(); } catch { /* Preserve the operation's exact result. */ } }
}
export function observeServicePublicationServerTiming(observer: ServicePublicationTimingObserver | undefined, header: string | null) {
  try { observer?.serverTiming(header); } catch { /* Optional evidence only. */ }
}

/** One explicit click/resume segment, held only by its actor-bound controller.
 * Completed evidence is immutable. Old callbacks retain their old segment and
 * cannot write to a newer action, even after reset or actor invalidation. */
export class ServicePublicationTiming {
  private active: Segment | null = null;
  private report: ServicePublicationTimingReport | null = null;
  private listeners = new Set<() => void>();
  constructor(private readonly clock: () => number = monotonic) {}
  getSnapshot = () => this.report;
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => {this.listeners.delete(listener);}; };
  private notify() { for (const listener of this.listeners) {try {listener();} catch { /* An observer cannot affect publication. */ }} }
  begin(action: ServicePublicationTimingAction): (outcome: ServicePublicationTimingOutcome) => void {
    const started = safeTime(this.clock);
    const segment: Segment = {action, started, limited: false, client: new Map(), server: new Map(), pending: new Set(),
      photos: {prepared: 0, uploaded: 0, inputBytes: 0, preparedBytes: 0, uploadedBytes: 0},
      responses: {withServerTiming: 0, withoutServerTiming: 0},
      preparation: new ServicePhotoPreparationObservation(action === "start" ? "selection" : "recovery", started)};
    this.active = segment; this.report = null; this.notify();
    return outcome => {if (this.active === segment) this.finish(outcome);};
  }
  /** Queue creation is service-scoped and can precede the explicit click. */
  createPhotoPreparationTrace = () => new PhotoPreparationTrace(this.clock);
  capturePhotoPreparation(state: Readonly<{atStart: PhotoPreparationReadiness; traces: readonly PhotoPreparationTrace[]; limited: boolean}>) {
    const segment = this.active;
    if (!segment || segment.action !== "start") return undefined;
    try { segment.preparation.capture(state.atStart, state.traces, state.limited); }
    catch { segment.preparation.include(undefined); }
    return (trace: PhotoPreparationTrace | undefined) => {
      if (this.active === segment) segment.preparation.include(trace);
    };
  }
  /** A recovery reports only newly invoked exact-recipe preparation. Warm jobs
   * from a previous action are drained separately, never presented as known. */
  createRecoveryPreparationTrace() {
    const segment = this.active;
    if (!segment || segment.action !== "resume") return undefined;
    const trace = this.createPhotoPreparationTrace();
    segment.preparation.include(trace);
    return trace;
  }
  private sum(segment: Segment, value: number, addition: number, maximum: number): number {
    if (!Number.isFinite(addition) || addition < 0) return value;
    if (value + addition > maximum) segment.limited = true;
    return Math.min(maximum, value + addition);
  }
  private add<Stage extends string>(segment: Segment, map: Map<Stage, Metric>, stage: Stage, milliseconds: number | null) {
    if (this.active !== segment) return;
    const metric = map.get(stage) ?? {count: 0, timedCount: 0, totalMs: 0, maxMs: 0};
    if (metric.count === SERVICE_PUBLICATION_TIMING_MAX_COUNT) {segment.limited = true; return;}
    metric.count++;
    if (milliseconds !== null && Number.isFinite(milliseconds) && milliseconds >= 0) {
      metric.timedCount++;
      metric.totalMs = this.sum(segment, metric.totalMs, milliseconds, PUBLICATION_TIMING_MAX_MILLISECONDS);
      metric.maxMs = Math.max(metric.maxMs, Math.min(milliseconds, PUBLICATION_TIMING_MAX_MILLISECONDS));
    }
    map.set(stage, metric);
  }
  observer(): ServicePublicationTimingObserver | undefined {
    const segment = this.active; if (!segment) return undefined;
    return Object.freeze({
      begin: (stage: ServicePublicationClientStage) => {
        if (this.active !== segment || !SERVICE_PUBLICATION_CLIENT_STAGES.includes(stage)) return noop;
        if (segment.pending.size >= 32) {segment.limited = true; return noop;}
        const started = safeTime(this.clock); let ended = false;
        const end = () => {if (ended) return; ended = true; segment.pending.delete(end);
          this.add(segment, segment.client, stage, elapsed(started, safeTime(this.clock)));};
        segment.pending.add(end); return end;
      },
      serverTiming: (header: string | null) => {
        if (this.active !== segment) return;
        const metrics = parseServicePublicationServerTiming(header);
        const field = metrics ? "withServerTiming" : "withoutServerTiming";
        segment.responses[field] = this.sum(segment, segment.responses[field], 1, SERVICE_PUBLICATION_TIMING_MAX_COUNT);
        if (metrics) for (const metric of metrics) this.add(segment, segment.server, metric.stage, metric.milliseconds);
      },
    });
  }
  measure<T>(stage: ServicePublicationClientStage, work: () => Promise<T>) {
    return timeServicePublicationTask(this.observer(), stage, work);
  }
  prepared(inputBytes: number, preparedBytes: number) {
    const segment = this.active; if (!segment) return;
    if (![inputBytes, preparedBytes].every(value => Number.isSafeInteger(value) && value > 0)) return;
    segment.photos.prepared = this.sum(segment, segment.photos.prepared, 1, SERVICE_PUBLICATION_TIMING_MAX_COUNT);
    segment.photos.inputBytes = this.sum(segment, segment.photos.inputBytes, inputBytes, SERVICE_PUBLICATION_TIMING_MAX_BYTES);
    segment.photos.preparedBytes = this.sum(segment, segment.photos.preparedBytes, preparedBytes, SERVICE_PUBLICATION_TIMING_MAX_BYTES);
  }
  /** Count dispatch/bytes even when the PUT reply is unknown. This does not
   * imply stored bytes, server confirmation or permission for another PUT. */
  upload(bytes: number) {
    const segment = this.active; if (!segment || !Number.isSafeInteger(bytes) || bytes < 1) return;
    segment.photos.uploaded = this.sum(segment, segment.photos.uploaded, 1, SERVICE_PUBLICATION_TIMING_MAX_COUNT);
    segment.photos.uploadedBytes = this.sum(segment, segment.photos.uploadedBytes, bytes, SERVICE_PUBLICATION_TIMING_MAX_BYTES);
  }
  finish(outcome: ServicePublicationTimingOutcome) {
    const segment = this.active; if (!segment) return;
    // On abort, describe only the observed part of an in-flight wait. Its later
    // completion has no authority to alter this report or a new segment.
    for (const end of Array.from(segment.pending)) end();
    const ended = safeTime(this.clock), duration = elapsed(segment.started, ended);
    if (duration !== null && duration > PUBLICATION_TIMING_MAX_MILLISECONDS) segment.limited = true;
    const list = <Stage extends string>(map: Map<Stage, Metric>, stages: readonly Stage[]): ServicePublicationTimingMetric<Stage>[] =>
      stages.flatMap(stage => { const metric = map.get(stage); return metric ? [{stage, count: metric.count, timedCount: metric.timedCount,
        totalMs: metric.timedCount ? round(metric.totalMs) : null, maxMs: metric.timedCount ? round(metric.maxMs) : null}] : []; });
    let photoPreparation: ServicePhotoPreparationEvidence;
    try { photoPreparation = segment.preparation.freeze(ended); }
    catch { photoPreparation = Object.freeze({scope: segment.action === "start" ? "selection" : "recovery", atStart: null, limited: true, phases: Object.freeze([])}); }
    this.report = parseServicePublicationTimingReport({format: "selqiro-service-publication-timing-v2", action: segment.action, outcome,
      totalMs: duration === null ? null : round(Math.min(duration, PUBLICATION_TIMING_MAX_MILLISECONDS)), limited: segment.limited,
      photos: {...segment.photos}, client: list(segment.client, SERVICE_PUBLICATION_CLIENT_STAGES),
      server: list(segment.server, PUBLICATION_TIMING_HEADER_STAGES), responses: {...segment.responses}, photoPreparation});
    this.active = null; this.notify();
  }
  clear() { this.active = null; this.report = null; this.notify(); }
  invalidate() { this.clear(); this.listeners.clear(); }
}
