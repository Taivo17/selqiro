import { ServicePublicationTiming, timeServicePublicationTask,
  observeServicePublicationServerTiming, type ServicePublicationTimingObserver } from "../../service/model/servicePublicationTiming";
import { ordinaryTimingCoreStage, ordinaryTimingFromCore, type OrdinaryPublicationClientStage,
  type OrdinaryPublicationTimingOutcome, type OrdinaryPublicationTimingReport } from "./ordinaryPublicationTimingReport";
import type { PhotoPreparationTrace, PhotoPreparationReadiness } from "../../../shared/media/photoPreparationTiming";

export type OrdinaryPublicationTimingObserver = ServicePublicationTimingObserver;
export const observeOrdinaryPublicationServerTiming = observeServicePublicationServerTiming;
export function timeOrdinaryPublicationTask<T>(observer: OrdinaryPublicationTimingObserver | undefined,
  stage: OrdinaryPublicationClientStage, work: () => Promise<T>): Promise<T> {
  return timeServicePublicationTask(observer, ordinaryTimingCoreStage(stage), work);
}

/** Ordinary-only naming/lifetime adapter; durations, trace splitting, bounds and
 * observer isolation remain implemented by the tested service collector. No
 * journal, form data, transport, gallery load or persistence lives here. */
export class OrdinaryPublicationTiming {
  private readonly core: ServicePublicationTiming;
  private active: object | null = null;
  private report: OrdinaryPublicationTimingReport | null = null;
  private listeners = new Set<() => void>();
  constructor(clock?: () => number) { this.core = new ServicePublicationTiming(clock); }
  getSnapshot = () => this.report;
  isActive = () => this.active !== null;
  subscribe = (listener: () => void) => {this.listeners.add(listener); return () => {this.listeners.delete(listener);};};
  private notify() { for (const listener of this.listeners) {try {listener();} catch { /* Optional evidence. */ }} }
  begin(action: "start" | "resume"): (outcome: OrdinaryPublicationTimingOutcome) => void {
    const token = {}, finish = this.core.begin(action);
    this.active = token; this.report = null; this.notify();
    return outcome => {
      if (this.active !== token) return;
      try { finish(outcome === "closed" ? "cancelled" : outcome); this.report = ordinaryTimingFromCore(this.core.getSnapshot()); }
      catch { this.report = null; }
      this.active = null; this.notify();
    };
  }
  observer = () => this.core.observer();
  measure<T>(stage: OrdinaryPublicationClientStage, work: () => Promise<T>) {
    return timeOrdinaryPublicationTask(this.observer(), stage, work);
  }
  createPhotoPreparationTrace = () => this.core.createPhotoPreparationTrace();
  capturePhotoPreparation(state: Readonly<{atStart: PhotoPreparationReadiness; traces: readonly PhotoPreparationTrace[]; limited: boolean}>) {
    return this.core.capturePhotoPreparation(state);
  }
  createRecoveryPreparationTrace = () => this.core.createRecoveryPreparationTrace();
  prepared(inputBytes: number, outputBytes: number) {this.core.prepared(inputBytes, outputBytes);}
  upload(bytes: number) {this.core.upload(bytes);}
  clear() {this.active = null; this.report = null; this.core.clear(); this.notify();}
  invalidate() {this.clear(); this.core.invalidate(); this.listeners.clear();}
}
