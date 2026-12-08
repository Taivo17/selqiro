import {PHOTO_PREPARATION_PHASES, type PhotoPreparationPhase, type PhotoPreparationMark,
  type PhotoPreparationReadiness, type PhotoPreparationTrace} from "../../../shared/media/photoPreparationTiming";
import {PUBLICATION_TIMING_MAX_MILLISECONDS} from "../../listing/model/publicationTimingContract";

export const SERVICE_PHOTO_PREPARATION_MAX_TRACES = 32;
export type ServicePhotoPreparationPhase = Readonly<{
  stage: PhotoPreparationPhase; count: number; beforeStartCount: number; afterStartCount: number;
  activeAtStartCount: number; completedCount: number; timedCount: number;
  beforeStartMs: number | null; afterStartMs: number | null;
}>;
export type ServicePhotoPreparationEvidence = Readonly<{
  scope: "selection" | "recovery"; atStart: PhotoPreparationReadiness | null; limited: boolean;
  phases: readonly ServicePhotoPreparationPhase[];
}>;
type Metric = {stage: PhotoPreparationPhase; count: number; beforeStartCount: number; afterStartCount: number;
  activeAtStartCount: number; completedCount: number; timedCount: number; beforeStartMs: number; afterStartMs: number};
const emptyMark: PhotoPreparationMark = Object.freeze({count: 0, active: Object.freeze([])});
const round = (value: number) => Math.round(value * 10) / 10;

/** Observes only selected jobs (or newly invoked exact-recipe recovery work).
 * Count each phase invocation once, while splitting a crossing phase's elapsed
 * observation around the click. No trace/clock/Blob references leave freeze(). */
export class ServicePhotoPreparationObservation {
  private traces = new Map<PhotoPreparationTrace, PhotoPreparationMark>();
  private atStart: PhotoPreparationReadiness | null = null;
  private limited = false;
  constructor(private readonly scope: "selection" | "recovery", private readonly boundary: number | null) {}
  capture(atStart: PhotoPreparationReadiness, traces: readonly PhotoPreparationTrace[], limited = false) {
    if (this.scope !== "selection" || this.atStart) return;
    this.atStart = Object.freeze({...atStart});
    this.limited ||= limited;
    for (const trace of traces) this.add(trace, trace.mark());
  }
  include(trace: PhotoPreparationTrace | undefined) { if (trace) this.add(trace, emptyMark); else this.limited = true; }
  private add(trace: PhotoPreparationTrace, mark: PhotoPreparationMark) {
    if (this.traces.has(trace)) return;
    if (this.traces.size >= SERVICE_PHOTO_PREPARATION_MAX_TRACES) { this.limited = true; return; }
    this.traces.set(trace, mark);
  }
  freeze(until: number | null): ServicePhotoPreparationEvidence {
    const metrics = new Map<PhotoPreparationPhase, Metric>();
    let limited = this.limited;
    const boundedSum = (value: number, addition: number) => {
      if (value + addition > PUBLICATION_TIMING_MAX_MILLISECONDS) limited = true;
      return Math.min(value + addition, PUBLICATION_TIMING_MAX_MILLISECONDS);
    };
    for (const [trace, mark] of this.traces) {
      const snapshot = trace.snapshot();
      limited ||= snapshot.limited;
      snapshot.spans.forEach((span, index) => {
        const metric = metrics.get(span.phase) ?? {stage: span.phase, count: 0, beforeStartCount: 0, afterStartCount: 0,
          activeAtStartCount: 0, completedCount: 0, timedCount: 0, beforeStartMs: 0, afterStartMs: 0};
        const before = index < mark.count, active = before && mark.active.includes(index);
        metric.count++; metric[before ? "beforeStartCount" : "afterStartCount"]++;
        if (active) metric.activeAtStartCount++;
        if (span.completed) metric.completedCount++;
        const end = span.completed ? span.ended : until, start = span.started, boundary = this.boundary;
        // A missing/regressing clock never turns into a zero-duration sample.
        // Marks still identify invocation counts without consulting the clock.
        if (start !== null && end !== null && boundary !== null && until !== null
          && boundary <= until && end <= until && start <= end
          && (before ? start <= boundary && (active ? end >= boundary : end <= boundary) : start >= boundary)) {
          metric.timedCount++;
          metric.beforeStartMs = boundedSum(metric.beforeStartMs, before ? Math.min(end, boundary) - start : 0);
          metric.afterStartMs = boundedSum(metric.afterStartMs, before ? Math.max(0, end - boundary) : end - start);
        }
        metrics.set(span.phase, metric);
      });
    }
    return Object.freeze({scope: this.scope, atStart: this.atStart, limited,
      phases: Object.freeze(PHOTO_PREPARATION_PHASES.flatMap(stage => {
        const metric = metrics.get(stage);
        return metric ? [Object.freeze({...metric,
          beforeStartMs: metric.timedCount ? round(metric.beforeStartMs) : null,
          afterStartMs: metric.timedCount ? round(metric.afterStartMs) : null})] : [];
      }))});
  }
}
