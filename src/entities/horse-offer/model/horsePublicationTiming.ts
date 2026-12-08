import { ServicePublicationTiming, timeServicePublicationTask,
  observeServicePublicationServerTiming, type ServicePublicationTimingObserver } from "../../service/model/servicePublicationTiming";
import { horseTimingCoreStage, horseTimingFromCore, type HorsePublicationClientStage,
  type HorsePublicationTimingOutcome, type HorsePublicationTimingReport } from "./horsePublicationTimingReport";
import type { PhotoPreparationTrace, PhotoPreparationReadiness } from "../../../shared/media/photoPreparationTiming";

export type HorsePublicationTimingObserver = ServicePublicationTimingObserver;
export const observeHorsePublicationServerTiming = observeServicePublicationServerTiming;
export function timeHorsePublicationTask<T>(observer: HorsePublicationTimingObserver | undefined,
  stage: HorsePublicationClientStage, work: () => Promise<T>): Promise<T> {
  return timeServicePublicationTask(observer, horseTimingCoreStage(stage), work);
}

/** Horse-only naming/lifetime adapter; durations, trace splitting, bounds and
 * observer isolation remain implemented by the tested service collector. No
 * journal, form data, transport or persistence lives here. */
export class HorsePublicationTiming {
  private readonly core: ServicePublicationTiming;
  private active: object | null = null;
  private report: HorsePublicationTimingReport | null = null;
  private action: "start" | "resume" | null = null;
  private preparationObserver: ReturnType<ServicePublicationTiming["capturePhotoPreparation"]>;
  private listeners = new Set<() => void>();
  constructor(clock?: () => number) { this.core = new ServicePublicationTiming(clock); }
  getSnapshot = () => this.report;
  isActive = () => this.active !== null;
  subscribe = (listener: () => void) => {this.listeners.add(listener); return () => {this.listeners.delete(listener);};};
  private notify() { for (const listener of this.listeners) {try {listener();} catch { /* Optional evidence. */ }} }
  begin(action: "start" | "resume"): (outcome: HorsePublicationTimingOutcome) => void {
    const token = {}, finish = this.core.begin(action);
    this.active = token; this.action = action; this.preparationObserver = undefined; this.report = null; this.notify();
    return outcome => {
      if (this.active !== token) return;
      try { finish(outcome === "closed" ? "cancelled" : outcome); this.report = horseTimingFromCore(this.core.getSnapshot()); }
      catch { this.report = null; }
      this.active = null; this.notify();
    };
  }
  observer = () => this.core.observer();
  measure<T>(stage: HorsePublicationClientStage, work: () => Promise<T>) {
    return timeHorsePublicationTask(this.observer(), stage, work);
  }
  createPhotoPreparationTrace = () => this.core.createPhotoPreparationTrace();
  capturePhotoPreparation(state: Readonly<{atStart: PhotoPreparationReadiness; traces: readonly PhotoPreparationTrace[]; limited: boolean}>) {
    this.preparationObserver = this.core.capturePhotoPreparation(state); return this.preparationObserver;
  }
  createPreparationTrace = () => {
    if (!this.active) return undefined;
    if (this.action === "resume") return this.core.createRecoveryPreparationTrace();
    const trace = this.core.createPhotoPreparationTrace(); this.preparationObserver?.(trace); return trace;
  };
  measureSync<T>(stage: HorsePublicationClientStage, work: () => T): T {
    let end: (() => void) | undefined;
    try {end = this.observer()?.begin(horseTimingCoreStage(stage));} catch { /* Optional evidence. */ }
    try {return work();} finally {try {end?.();} catch { /* Preserve the original result. */ }}
  }
  prepared(inputBytes: number, outputBytes: number) {this.core.prepared(inputBytes, outputBytes);}
  upload(bytes: number) {this.core.upload(bytes);}
  clear() {this.active = null; this.action = null; this.preparationObserver = undefined; this.report = null; this.core.clear(); this.notify();}
  invalidate() {this.clear(); this.core.invalidate(); this.listeners.clear();}
}
