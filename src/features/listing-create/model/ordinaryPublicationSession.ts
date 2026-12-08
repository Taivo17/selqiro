import { completePublicationImage, publicationImageUploadOrigin } from "../../../entities/listing/api/completePublicationImage";
import type { ListingCreationInput } from "../../../entities/listing/model/listingCreationInput";
import { PRIVATE_UPLOAD, isUploadUuid, uploadRecord } from "../../../entities/listing/model/privatePublicationUpload";
import { publicationJourney, publicationSnapshot, type PublicationActor, type PublicationSnapshot } from "../../../entities/listing/model/publicationJourney";
import { receipt, type FinalReceipt } from "../../../server/listing-publication/final/finalContract";
import { bindPrepareListingPublicationCommand } from "../../../server/listing-publication/attempts/prepareInput";
import {preparedImageDescriptor, preparationMatchesUpload,
  restorePublicationFile, type PrepareListingPhoto, type PublicationFilePreparation} from "../../../entities/listing/model/publicationFilePreparation";
import {measurePhotoTask} from "../../../entities/listing/model/photoPerformance";
import type { OfferLocationCommand } from "../../../entities/location/model/offerLocation";
import { captureListingOfferLocation } from "../../../entities/listing/model/listingOfferLocationCommand";
import { parseListingOfferTerms, listingOfferTermsProblem, listingOfferTermsEqual,
  type ListingOfferTerms } from "../../../entities/listing/model/listingOfferTerms";
import { isPublicationCapacityError } from "../../../entities/listing/model/publicationCapacity";
import { PublicationRecoveryError, publicationRecoveryDetail,
  type PublicationRecoveryDetail, type PublicationRecoveryStage } from "../../../entities/listing/model/publicationRecovery";
import { bindOrdinaryPublicationJournal, bindPublicationTerminalObservation, locationPreparationRejected, preparationRejected, publicationImageJournal,
  type JourneyJournal, type PublicationPreparationRejection } from "./ordinaryPublicationJournal";
import { readOrdinaryPublicationResult } from "./ordinaryPublicationResult";
import { readRestoredOrdinaryPublication } from "./ordinaryPublicationRestore";
import { bindEditableDraftBinding, type EditableDraftBinding, type EditableDraftSubmission } from "../../../shared/drafts/editableDraftStore";
import { OrdinaryPublicationTiming, type OrdinaryPublicationTimingObserver } from "../../../entities/listing/model/ordinaryPublicationTiming";
import type { OrdinaryPublicationClientStage, OrdinaryPublicationTimingOutcome } from "../../../entities/listing/model/ordinaryPublicationTimingReport";
import { ordinaryPublicationTimingEffects, ordinaryPublicationTimingOutcome } from "./ordinaryPublicationTimingEffects";
import { PublicationPhotoPreparationQueue } from "./publicationPhotoPreparationQueue";
import { PUBLICATION_STATUS_READ_BUDGET } from "../../../shared/config/publicationStatusReadBudget";
export type { JourneyJournal } from "./ordinaryPublicationJournal";

export type PublicationView = Readonly<{
  phase: "editing" | "busy" | "resume" | "needs_files" | "unknown" | "needs_attention" | "published" | "closed";
  message: string; messageParams?: Readonly<Record<string, string | number>>; snapshot: PublicationSnapshot | null; receipt: FinalReceipt | null;
  recovery?: PublicationRecoveryDetail;
}>;
export type PublicationSessionDeps = {
  actor: PublicationActor; projectOrigin: string;
  /** Trusted application configuration, never an origin learned from an upload response. */
  storageOrigin?: string;
  readJournal: () => JourneyJournal | null; writeJournal: (journal: JourneyJournal) => void; clearJournal: () => void;
  withLock: <T>(work: () => Promise<T>) => Promise<T>;
  request: (action: string, body: object, signal: AbortSignal, timing?: OrdinaryPublicationTimingObserver) => Promise<unknown>;
  onContextRejected?: (detail: PublicationRecoveryDetail) => void;
  putPart: (url: string, headers: Record<string, string>, bytes: Blob, signal: AbortSignal) => Promise<void>;
  uuid: () => string; digest: (bytes: Blob) => Promise<string>; preparePhoto?: PrepareListingPhoto;
  timingClock?: () => number;
  canOwnForm?: () => boolean;
};
const initial = (): PublicationView => ({phase: "editing", message: "", snapshot: null, receipt: null});
function recoveryMessage(detail: PublicationRecoveryDetail, fallback: string): string {
  const messages: Partial<Record<PublicationRecoveryDetail["code"], string>> = {
    auth_timeout: "publicationAuthTimeout", auth_failed: "publicationAuthFailed",
    context_refused: "publicationContextRefused", network_failure: "publicationConnectionFailed",
    service_unavailable: "publicationServiceUnavailable", request_refused: "publicationRequestRefused",
    invalid_response: "publicationResponseInvalid", attempt_not_found: "publicationAttemptNotFound",
    lock_busy: "busyElsewhere", lock_unavailable: "publicationLockUnavailable", journal_invalid: "publicationJournalInvalid",
    capacity_open: "publicationCapacityOpen", capacity_daily: "publicationCapacityDaily", capacity_bytes: "publicationCapacityBytes",
    status_timeout: "publicationStatusTimedOut",
  };
  return messages[detail.code] ?? fallback;
}
/** A single ordinary-publication controller. It retains an immutable input/Blob set,
 * survives reload by an actor-scoped key, and never turns an unknown PUT into a retry.
 * The cross-tab lock protects the journal before dispatch, not server authorization. */
export class OrdinaryPublicationSession {
  private generation = 0;
  private abort = new AbortController();
  private operation: Promise<void> | null = null;
  private remoteIntent = false;
  private terminalRequestKey: string | null = null;
  private automaticReadAfter: {requestKey: string; time: number} | null = null;
  private stage: PublicationRecoveryStage = "unknown";
  private contextRejectionNotified = false;
  private files = new Map<string, Blob>();
  private listener: (view: PublicationView) => void = () => {};
  private readonly deps: PublicationSessionDeps;
  private readonly uploadOrigin: string;
  private readonly photoPreparation: PublicationPhotoPreparationQueue;
  private readonly timing: OrdinaryPublicationTiming;
  private readonly effects: ReturnType<typeof ordinaryPublicationTimingEffects>;
  private warmPermission: ((file: Blob) => boolean) | undefined;
  private photoCapturePending = false;
  private preparationObserver: ReturnType<OrdinaryPublicationTiming["capturePhotoPreparation"]>;
  private timingRequestKey: string | null = null;
  view: PublicationView = initial();
  constructor(deps: PublicationSessionDeps) {
    this.uploadOrigin = publicationImageUploadOrigin(deps.projectOrigin, deps.storageOrigin);
    this.deps = {...deps, actor: Object.freeze({...deps.actor})};
    this.timing = new OrdinaryPublicationTiming(deps.timingClock);
    this.effects = ordinaryPublicationTimingEffects(this.deps, this.timing);
    this.photoPreparation = new PublicationPhotoPreparationQueue({...this.deps, digest: this.effects.digest},
      {createTrace: this.timing.createPhotoPreparationTrace}, file => {
        this.checkGeneration(this.generation);
        return !!this.operation || this.photoCapturePending || !this.warmPermission || this.warmPermission(file);
      });
  }
  subscribe(fn: (view: PublicationView) => void) { this.listener = fn; fn(this.view); return () => { this.listener = () => {}; }; }
  getTimingSnapshot = () => this.timing.getSnapshot();
  subscribeTiming = (listener: () => void) => this.timing.subscribe(listener);
  measureTiming<T>(stage: OrdinaryPublicationClientStage, work: () => Promise<T>) { return this.timing.measure(stage, work); }
  /** Called by the action before its first capture/draft/policy wait. Direct
   * session callers use the same boundary below. An existing segment is owned
   * by its first caller; nested start/resume cannot finish or replace it. */
  beginTiming(action: "start" | "resume", selected: readonly Blob[] = []): (outcome?: OrdinaryPublicationTimingOutcome) => void {
    if (this.operation || this.abort.signal.aborted || this.timing.isActive()) return () => {};
    let finish: (outcome: OrdinaryPublicationTimingOutcome) => void = () => {};
    try {
      finish = this.timing.begin(action); this.timingRequestKey = null;
      this.preparationObserver = action === "start" ? this.timing.capturePhotoPreparation(this.photoPreparation.inspect(selected)) : undefined;
    } catch { /* Optional evidence never controls capture or publication. */ }
    return outcome => { try { finish(outcome ?? ordinaryPublicationTimingOutcome(this.view, () => !this.abort.signal.aborted)); }
      catch { /* Preserve the operation's result. */ } };
  }
  private clearTiming() {this.timing.clear(); this.preparationObserver = undefined; this.timingRequestKey = null;}
  private finishTimingOperation(operation: Promise<void>, finish: () => void) {
    // Keep the original operation Promise identity for duplicate callers.
    void operation.then(finish, finish); return operation;
  }
  invalidate() { this.generation++; this.abort.abort(); this.timing.invalidate(); this.preparationObserver = undefined;
    this.photoCapturePending = false; this.listener = () => {}; this.files.clear(); this.photoPreparation.clear(); }
  warmPhotos(selected: readonly Blob[], permitted?: (file: Blob) => boolean) {
    if (!this.abort.signal.aborted && !this.operation && !this.photoCapturePending && this.view.phase === "editing") {
      this.warmPermission = permitted; this.photoPreparation.warm(selected);
    }
  }
  /** The shared create form can change to horse mode without discarding its
   * ordinary controller or journal. Retire only optional, unsubmitted work. */
  pausePhotoPreparation(): void {
    if (!this.operation && !this.photoCapturePending && this.view.phase === "editing") this.photoPreparation.clear();
  }
  capturePhotos(selected: readonly Blob[]): Blob[] {
    this.checkGeneration(this.generation);
    this.photoCapturePending = true;
    try {return this.photoPreparation.capture(selected, this.preparationObserver);}
    catch (error) {this.photoCapturePending = false; throw error;}
  }
  /** The explicit action owns captured bytes across its draft/policy waits.
   * Refusal releases this local lease; it never grants actor ownership. */
  releasePhotoCapture(): void {this.photoCapturePending = false;}
  private change(patch: Partial<PublicationView>) { this.view = Object.freeze({...this.view, ...patch,
    ...(Object.hasOwn(patch, "message") ? {messageParams: patch.messageParams, recovery: patch.recovery} : {})}); this.listener(this.view); }
  private checkGeneration(g: number) { if (g !== this.generation || this.abort.signal.aborted
    || (this.deps.canOwnForm && !this.deps.canOwnForm())) throw new Error("context_changed"); }
  private args(j: JourneyJournal) { return {expectedUserId: this.deps.actor.userId, expectedIdentityId: this.deps.actor.identityId, requestKey: j.requestKey}; }
  private journal(): JourneyJournal {
    try { const journal = bindOrdinaryPublicationJournal(this.deps.readJournal(), this.deps.actor);
      if (this.timingRequestKey && this.timingRequestKey !== journal.requestKey) this.clearTiming();
      return journal; }
    catch { throw new PublicationRecoveryError("outcome_unknown", {code: "journal_invalid", stage: "journal"}); }
  }
  rejectedLocationCommand(): OfferLocationCommand | null {
    const saved = this.deps.readJournal();
    if (!saved || saved.version !== 2) return null;
    const journal = bindOrdinaryPublicationJournal(saved, this.deps.actor);
    return journal.version === 2 && locationPreparationRejected(journal) ? journal.locationCommand : null;
  }
  /** A known rejected preparation can be edited without deleting its recovery journal. */
  rejectedPreparationRequestKey(): string | null {
    if (this.abort.signal.aborted || this.operation || this.view.phase !== "editing") return null;
    try {
      const journal = this.journal();
      return preparationRejected(journal) ? journal.requestKey : null;
    } catch { return null; }
  }
  /** Retained for callers predating the finite preparation-rejection contract. */
  rejectedLocationRequestKey(): string | null { return this.rejectedPreparationRequestKey(); }
  private hasIntent(): boolean {
    if (this.remoteIntent) return true;
    try { const journal = this.deps.readJournal(); return journal !== null && !preparationRejected(bindOrdinaryPublicationJournal(journal, this.deps.actor)); } catch { return true; }
  }
  private showPreparationRejected(rejection: PublicationPreparationRejection, restored = false) {
    if (restored && rejection !== "offer_location_expired") {
      // This marker proves an earlier request was refused. It does not describe
      // today's capacity and must not masquerade as a new server error.
      this.change({...initial(), message: "restoredRejectedDraft"}); return;
    }
    const recovery = rejection === "offer_location_expired" ? undefined
      : publicationRecoveryDetail({code: "54000", message: rejection}, "prepare");
    this.change({...initial(), message: recovery ? recoveryMessage(recovery, "prepareFailed") : "locationSelectionExpired", recovery});
  }
  /** Called only with a verified terminal server result while the actor lock is
   * held. A local write failure cannot undo that known remote result. */
  private rememberTerminal(g: number, journal: JourneyJournal, confirmed: FinalReceipt | null) {
    this.checkGeneration(g);
    let saved: JourneyJournal | null;
    try { saved = this.deps.readJournal(); }
    catch {
      // The exact server receipt is already verified. Losing local storage
      // cannot make that remote result uncertain; reset still rechecks storage.
      this.terminalRequestKey = journal.requestKey; return;
    }
    if (!saved) { this.terminalRequestKey = journal.requestKey; return; }
    let record: Record<string, unknown>, latest: JourneyJournal;
    try { record = uploadRecord(saved); }
    catch { this.terminalRequestKey = journal.requestKey; return; }
    // An observed replacement must still win even if some of its other local
    // fields are damaged. Do not write the old result over that request.
    if (isUploadUuid(record.requestKey) && record.requestKey !== journal.requestKey) throw new Error("context_changed");
    try { latest = bindOrdinaryPublicationJournal(saved); }
    catch { this.terminalRequestKey = journal.requestKey; return; }
    if (latest.requestKey !== journal.requestKey) throw new Error("context_changed");
    if (latest.terminal && (latest.terminal.userId !== this.deps.actor.userId || latest.terminal.identityId !== this.deps.actor.identityId))
      throw new Error("context_changed");
    const canonical = confirmed ? {...confirmed} : null;
    if (canonical) delete canonical.replayed;
    const terminal = bindPublicationTerminalObservation({version: 1, ...this.deps.actor,
      requestKey: journal.requestKey, receipt: canonical}, journal.requestKey, this.deps.actor);
    try { this.deps.writeJournal({...latest, terminal}); }
    catch { /* Keep the original journal and the confirmed in-memory result. */ }
    this.terminalRequestKey = journal.requestKey;
  }
  private showRememberedTerminal(journal: JourneyJournal) {
    const terminal = journal.terminal;
    if (!terminal) throw new Error("journal_missing");
    this.terminalRequestKey = journal.requestKey;
    const published = terminal.receipt?.state === "published";
    this.change({phase: published ? "published" : "closed", snapshot: null, receipt: terminal.receipt,
      message: published ? "previouslyPublished" : "previouslyClosed"});
  }
  /** Browser focus/connectivity may retry only uncertain read outcomes. It must
   * never resume files, prepare an attempt, or reinterpret a definitive refusal. */
  canAutomaticallyInspect(): boolean {
    if (this.operation || this.abort.signal.aborted || this.view.phase !== "unknown"
      || !["unknown", "network_failure", "service_unavailable", "lock_busy", "auth_timeout", "status_timeout"].includes(this.view.recovery?.code ?? "")) return false;
    try { const journal = this.journal(); return !journal.terminal && !preparationRejected(journal) && !this.automaticReadCooling(journal); }
    catch { return false; }
  }
  private automaticReadCooling(journal: JourneyJournal): boolean {
    // This session already owns one immutable actor. The extra request-key check
    // prevents a prior attempt's pause from delaying another saved intent.
    return this.automaticReadAfter?.requestKey === journal.requestKey && Date.now() < this.automaticReadAfter.time;
  }
  private failed(g: number, error: unknown, fallback: string, stage = this.stage) {
    if (g !== this.generation || this.abort.signal.aborted) return;
    const code = error instanceof Error ? error.message : "outcome_unknown";
    const recovery = publicationRecoveryDetail(error, stage);
    if (stage === "status" && ["unknown", "network_failure", "service_unavailable", "lock_busy", "auth_timeout", "status_timeout"].includes(recovery.code)) {
      try { this.automaticReadAfter = {requestKey: this.journal().requestKey,
        time: Date.now() + PUBLICATION_STATUS_READ_BUDGET.automaticCooldownMs}; }
      catch { /* An unreadable journal remains unavailable; never create a new intent. */ }
    }
    if (code === "context_changed") {
      this.change({phase: "unknown", message: recoveryMessage(recovery, "publicationContextRefused"), recovery});
      if (!this.contextRejectionNotified) {
        this.contextRejectionNotified = true;
        // The hook suspends this exact actor and offers explicit re-verification.
        // A consumer callback cannot replace the retained publication outcome.
        try { this.deps.onContextRejected?.(recovery); } catch { /* Retain the diagnostic and journal. */ }
      }
      return;
    }
    if (!this.hasIntent()) {
      this.files.clear();
      this.change({phase: "editing", message: code === "offer_location_expired" ? "locationSelectionExpired"
        : recoveryMessage(recovery, "prepareFailed"), recovery});
      return;
    }
    this.change({phase: code === "files_required" ? "needs_files"
      : ["needs_attention", "image_rejected", "image_processor_unavailable", "photo_preparation_changed"].includes(code) ? "needs_attention" : "unknown",
      message: code === "files_required" ? "sameImagesRequired"
        : code === "photo_preparation_changed" ? "imagePreparationChanged"
        : code === "image_rejected" ? "imageRejected"
        : code === "image_processor_unavailable" ? "imageProcessorUnavailable"
        : code === "needs_attention" ? "imageNeedsAttention" : recoveryMessage(recovery, fallback), recovery});
  }
  private captureFiles(selected: readonly Blob[]): Blob[] {
    if (selected.length > 10) throw new Error("images_invalid");
    const captured = Array.from(selected, file => {
      if (!(file instanceof Blob) || file.size < 1 || file.size > PRIVATE_UPLOAD.maxSourceBytes) throw new Error("images_invalid");
      return file.slice(0, file.size, "application/octet-stream");
    });
    if (captured.reduce((n, file) => n + file.size, 0) > 100 * 1024 * 1024) throw new Error("images_invalid");
    return captured;
  }
  private captureFailed(): Promise<void> {
    if (!this.abort.signal.aborted) this.change(this.hasIntent()
      ? {phase: "resume", message: "captureFailedExisting"}
      : {phase: "editing", message: "checkDetailsImages"});
    return Promise.resolve();
  }
  private run(work: (g: number) => Promise<void>, measureTotal = false, stage: PublicationRecoveryStage = "unknown"): Promise<void> {
    if (this.operation) return this.operation;
    const g = this.generation;
    const operation = this.deps.withLock(async () => {
      this.checkGeneration(g);
      this.stage = stage;
      this.change({phase: "busy", message: "checkingPublication"});
      try { await (measureTotal ? measurePhotoTask("total", () => work(g)) : work(g)); }
      catch (error) { this.failed(g, error, "outcomeUnknown"); }
    }).catch(error => { this.failed(g, error, "busyElsewhere", "lock"); });
    this.operation = operation.finally(() => { this.operation = null; this.releasePhotoCapture(); }); return this.operation;
  }
  private async status(g: number, j: JourneyJournal, signal = this.abort.signal, expectedAttemptId?: string) {
    this.stage = "status";
    if (this.timing.isActive() && !this.timingRequestKey) this.timingRequestKey = j.requestKey;
    const value = await this.effects.request("status", this.args(j), signal); this.checkGeneration(g);
    // The bounded reconciliation deadline may expire even if a transport ignores
    // abort. Its late reply must not overwrite the visible uncertain result.
    if (signal.aborted) throw new Error("context_changed");
    const result = publicationJourney(value, this.deps.actor, j.requestKey);
    if (expectedAttemptId && (!result.snapshot || result.snapshot.attempt_id !== expectedAttemptId)) throw new Error("publication_response");
    // Neither contradictory closure nor a terminal state without its bound
    // receipt may authorize discarding the original recovery intent.
    if (result.snapshot && (result.intentClosed && result.snapshot.state === "open"
      || !result.receipt && ["published", "deleted"].includes(result.snapshot.state))) throw new Error("publication_response");
    // A reply belongs to the exact journal that initiated it. Never repaint an
    // older command if another tab replaced or retired its recovery data.
    if (result.receipt) { this.rememberTerminal(g, j, result.receipt); this.change({phase: result.receipt.state === "published" ? "published" : "closed",
      snapshot: result.snapshot, receipt: result.receipt, message: result.receipt.state === "published" ? "published" : "listingRemoved"}); return null; }
    if (result.intentClosed || result.snapshot && result.snapshot.state !== "open") {
      this.rememberTerminal(g, j, null);
      this.change({phase: "closed", snapshot: result.snapshot, receipt: result.receipt, message: "attemptClosed"}); return null;
    }
    if (this.journal().requestKey !== j.requestKey) throw new Error("context_changed");
    this.change({snapshot: result.snapshot, receipt: result.receipt});
    if (!result.snapshot) throw new PublicationRecoveryError("outcome_unknown", {code: "attempt_not_found", stage: "status"});
    return result.snapshot;
  }
  inspect(options: {automatic?: boolean} = {}): Promise<void> {
    // An inspect during initial preparation must not reopen an editing form
    // merely because that in-flight operation has not written its journal yet.
    if (this.operation) return this.operation;
    if (this.abort.signal.aborted) return Promise.resolve();
    let saved: JourneyJournal | null;
    try { saved = this.deps.readJournal(); }
    catch {
      this.failed(this.generation, new PublicationRecoveryError("outcome_unknown", {code: "journal_invalid", stage: "journal"}), "outcomeUnknown");
      return Promise.resolve();
    }
    if (!saved) { this.clearTiming(); this.change(initial()); return Promise.resolve(); }
    if (saved.version === 2) {
      try { const journal = this.journal(); if (journal.version === 2 && preparationRejected(journal)) {
        this.showPreparationRejected(journal.prepareRejected!, true); return Promise.resolve();
      } } catch { /* A malformed journal follows the existing uncertain recovery path. */ }
    }
    if (Object.hasOwn(saved, "terminal")) {
      try {
        // Showing a historical observation does not need the mutation lock.
        // Reset still acquires it and compares the exact request and revision.
        const journal = this.journal();
        if (journal.requestKey !== saved.requestKey) throw new Error("context_changed");
        this.showRememberedTerminal(journal);
      } catch (error) { this.failed(this.generation, error, "outcomeUnknown", "journal"); }
      return Promise.resolve();
    }
    if (options.automatic) {
      if (this.automaticReadCooling(saved)) return Promise.resolve();
      return this.restore(saved);
    }
    return this.run(async g => {
      const journal = this.journal();
      const snapshot = await readOrdinaryPublicationResult(signal => this.status(g, journal, signal), this.abort.signal);
      if (snapshot) this.change({phase: "resume", message: "attemptFound"});
    }, false, "status");
  }
  private restore(saved: JourneyJournal): Promise<void> {
    const g = this.generation;
    this.change({phase: "busy", message: "checkingSavedPublication"});
    const operation = readRestoredOrdinaryPublication(signal => this.deps.withLock(async () => {
      this.checkGeneration(g);
      if (signal.aborted) throw new Error("context_changed");
      const journal = this.journal();
      if (journal.requestKey !== saved.requestKey) throw new Error("context_changed");
      const snapshot = await this.status(g, journal, signal);
      if (snapshot) this.change({phase: "resume", message: "attemptFound"});
    }), this.abort.signal).catch(error => { this.failed(g, error, "publicationRestoreFailed", "status"); });
    this.operation = operation.finally(() => { this.operation = null; });
    return this.operation;
  }
  start(listing: ListingCreationInput, selected: readonly Blob[], terms: ListingOfferTerms,
    onIntentCreated?: EditableDraftSubmission, locationCommand: OfferLocationCommand = {action: "keep"}): Promise<void> {
    if (this.operation) return this.operation;
    const finishTiming = this.beginTiming("start", selected);
    // Capture at the user action boundary, before even the cross-tab lock awaits.
    // A caller may replace or mutate its form state while another tab holds it.
    let j: JourneyJournal, capturedListing: ListingCreationInput, capturedTerms: ListingOfferTerms, captured: Blob[];
    try {
      capturedTerms = parseListingOfferTerms(terms);
      j = {version: 2, requestKey: this.deps.uuid(), dispatched: [], locationCommand: captureListingOfferLocation(locationCommand),
        ...(onIntentCreated?.editorBinding ? {editorBinding: bindEditableDraftBinding(onIntentCreated.editorBinding)} : {})};
      capturedListing = bindPrepareListingPublicationCommand({...this.args(j), listing, images: []}).p_input;
      const problem = listingOfferTermsProblem(capturedTerms, capturedListing.price.kind, capturedListing.category_path);
      if (problem) throw new Error(problem);
      captured = this.capturePhotos(selected);
    } catch (error) {
      this.releasePhotoCapture();
      if (error instanceof Error && error.message === "offer_location_expired" && !this.hasIntent()) {
        this.change({phase: "editing", message: "locationSelectionExpired"}); finishTiming("refused"); return Promise.resolve();
      }
      const failed = this.captureFailed(); finishTiming("refused"); return failed;
    }
    return this.finishTimingOperation(this.run(async g => {
      if (this.deps.readJournal() && !preparationRejected(this.journal())) { this.photoPreparation.clear(); const s = await this.status(g, this.journal());
        if (s) this.change({phase: "resume", message: "identityAttemptOpen"}); return; }
      this.files.clear();
      const images = [], preparation: PublicationFilePreparation[] = [];
      for (const bytes of captured) {
        this.stage = "image";
        this.change({message: "preparingPhotos"});
        const prepared = await this.timing.measure("preparation", () => this.photoPreparation.prepare(bytes, this.deps.uuid(),
          {signal: this.abort.signal, checkContext: () => this.checkGeneration(g)})); this.checkGeneration(g);
        this.timing.prepared(bytes.size, prepared.bytes.size); preparation.push(prepared.preparation);
        this.files.set(prepared.preparation.clientFileId, prepared.bytes); images.push(preparedImageDescriptor(prepared.preparation));
      }
      j = {...j, preparation};
      const bound = bindPrepareListingPublicationCommand({...this.args(j), listing: capturedListing, images});
      if (j.version === 2) captureListingOfferLocation(j.locationCommand);
      this.deps.writeJournal(j); // Persist before dispatch. v2 adds only the captured coarse location command.
      this.timingRequestKey = j.requestKey;
      this.remoteIntent = true;
      onIntentCreated?.(j.requestKey);
      let value: unknown;
      try {
        this.stage = "prepare";
        value = await this.effects.request("prepare-with-terms",
          {...this.args(j), listing: bound.p_input, images: bound.p_images, terms: capturedTerms,
            locationCommand: j.version === 2 ? j.locationCommand : {action: "keep"}}, this.abort.signal);
      } catch (error) {
        const rejection: PublicationPreparationRejection | null = error instanceof Error && error.message === "offer_location_expired"
          ? "offer_location_expired" : isPublicationCapacityError(error) ? error.message : null;
        if (j.version !== 2 || !rejection) throw error;
        this.checkGeneration(g);
        const latest = this.journal();
        if (latest.version !== 2 || latest.requestKey !== j.requestKey) throw new Error("context_changed");
        if (latest.dispatched.length) throw new Error("context_changed");
        this.deps.writeJournal({...latest, prepareRejected: rejection});
        this.remoteIntent = false; this.files.clear();
        this.showPreparationRejected(rejection); return;
      }
      this.checkGeneration(g);
      const s = publicationSnapshot(value, this.deps.actor, j.requestKey);
      if (!listingOfferTermsEqual(s.terms, capturedTerms)) throw new Error("publication_response");
      this.change({snapshot: s});
      await this.complete(g, j, s);
    }, true, "prepare"), () => finishTiming());
  }
  resume(selected: readonly Blob[]): Promise<void> {
    if (this.operation) return this.operation;
    const finishTiming = this.beginTiming("resume");
    let captured: Blob[];
    try { captured = this.captureFiles(selected); } catch { const failed = this.captureFailed(); finishTiming("refused"); return failed; }
    return this.finishTimingOperation(this.run(async g => {
      // Recovery keeps its original hash/recipe path. Drain optional local
      // preparation before it can start a second native image decoder.
      this.photoPreparation.clear();
      await this.photoPreparation.waitForIdle({signal: this.abort.signal, checkContext: () => this.checkGeneration(g)});
      this.checkGeneration(g);
      const j = this.journal(), s = await this.status(g, j); if (!s) return;
      this.stage = "image";
      const waiting = s.slots.filter(slot => !j.dispatched.includes(slot.slot_id));
      for (const bytes of waiting.length ? captured : []) {
        const hash = await this.effects.digest(bytes); this.checkGeneration(g);
        for (const slot of waiting) {
          if (j.preparation) {
            const proof = j.preparation.find(item => item.clientFileId === slot.client_file_id);
            if (!proof || !preparationMatchesUpload(proof, slot.client_file_id, slot.expected_bytes, slot.expected_sha256))
              throw new Error("photo_preparation_invalid");
            if (proof.originalBytes !== bytes.size || proof.originalSha256 !== hash) continue;
            const prepared = await this.timing.measure("preparation", () => restorePublicationFile(bytes, proof,
              {...this.deps, digest: this.effects.digest, preparePhoto: this.effects.prepareRecoveryPhoto},
              {signal: this.abort.signal, checkContext: () => this.checkGeneration(g)}, hash));
            this.timing.prepared(bytes.size, prepared.size); this.files.set(slot.client_file_id, prepared);
          } else if (slot.expected_bytes === bytes.size && slot.expected_sha256 === hash) this.files.set(slot.client_file_id, bytes);
        }
      }
      await this.complete(g, j, s);
    }, true, "image"), () => finishTiming());
  }
  private async complete(g: number, journal: JourneyJournal, s: PublicationSnapshot) {
    if (s.state !== "open" || !s.payload) { await this.status(g, journal); return; }
    this.stage = "image";
    if (journal.preparation && (journal.preparation.length !== s.slots.length || s.slots.some(slot =>
      !journal.preparation!.some(proof => preparationMatchesUpload(proof, slot.client_file_id, slot.expected_bytes, slot.expected_sha256)))))
      throw new Error("photo_preparation_invalid");
    for (const slot of s.slots) {
      this.stage = "image";
      this.change({message: "checkingImage", messageParams: {number: slot.ordinal + 1, count: s.slots.length}});
      await completePublicationImage({actor: this.deps.actor, attemptId: s.attempt_id,
        requestKey: journal.requestKey, slot, uploadOrigin: this.uploadOrigin, signal: this.abort.signal}, {
        readJournal: () => publicationImageJournal(this.journal()), writeJournal: value => {
          const latest = this.journal(); if (latest.requestKey !== value.requestKey) throw new Error("context_changed");
          this.deps.writeJournal({...latest, dispatched: value.dispatched});
        },
        readBytes: () => this.files.get(slot.client_file_id),
        request: (action, body, signal) => this.effects.request(action, body, signal),
        putPart: (url, headers, bytes, signal) => this.effects.putPart(url, headers, bytes, signal),
        checkContext: () => this.checkGeneration(g),
        onUpload: () => this.change({message: "uploadingImage", messageParams: {number: slot.ordinal + 1, count: s.slots.length}}),
      });
      this.checkGeneration(g);
    }
    this.change({message: "confirmingPublication"});
    let r: FinalReceipt;
    try {
      this.stage = "publish";
      const result = await this.effects.request("publish", {...this.args(journal), attemptId: s.attempt_id, expectedPrice: s.payload.price}, this.abort.signal);
      this.checkGeneration(g);
      r = receipt(result, {identityId: this.deps.actor.identityId, userId: this.deps.actor.userId, attemptId: s.attempt_id, requestKey: journal.requestKey}, Object.hasOwn(uploadRecord(result), "replayed"));
    } catch (error) {
      this.checkGeneration(g);
      if (error instanceof Error && error.message === "context_changed") throw error;
      this.change({message: "checkingPublication"});
      // Only a receipt bound to this exact intent can confirm the result. An
      // open/missing reply remains uncertain; this path never calls complete(),
      // prepares another intent, repeats a PUT or clears the durable journal.
      const pending = await readOrdinaryPublicationResult(
        signal => this.status(g, journal, signal, s.attempt_id), this.abort.signal);
      if (pending) throw new Error("outcome_unknown");
      return;
    }
    this.rememberTerminal(g, journal, r);
    this.change({receipt: r, phase: r.state === "published" ? "published" : "closed", message: r.state === "published" ? "published" : "listingRemoved"});
  }
  cancel(): Promise<void> {
    return this.run(async g => {
      const j = this.journal();
      this.stage = "cancel";
      const value = await this.effects.request("cancel", this.args(j), this.abort.signal); this.checkGeneration(g);
      const result = publicationJourney(value, this.deps.actor, j.requestKey);
      // Publication may have committed before the cancellation's actor lock.
      // Its exact receipt wins; cancellation must not misreport it as removed.
      if (result.receipt?.state === "published") {
        this.rememberTerminal(g, j, result.receipt);
        this.change({phase: "published", snapshot: result.snapshot, receipt: result.receipt, message: "published"}); return;
      }
      if (!result.intentClosed) throw new Error("outcome_unknown");
      if (result.snapshot && (result.snapshot.state === "open"
        || !result.receipt && ["published", "deleted"].includes(result.snapshot.state))) throw new Error("publication_response");
      this.rememberTerminal(g, j, result.receipt);
      this.change({phase: "closed", snapshot: result.snapshot, receipt: result.receipt,
        message: "attemptClosedCleanup"});
    }, false, "cancel");
  }
  async reset(onReset?: (requestKey: string, editorBinding?: EditableDraftBinding) => void | Promise<void>): Promise<string | null> {
    if (this.operation || this.abort.signal.aborted || !this.terminalRequestKey
      || !["published", "closed"].includes(this.view.phase)) return null;
    const expected = this.terminalRequestKey, generation = this.generation;
    let cleared: string | null = null;
    // The same actor lock used by start/resume makes compare-and-clear atomic
    // across tabs. A newer journal belongs to a different attempt and is retained.
    const work = this.deps.withLock(async () => {
      this.checkGeneration(generation);
      const latest = this.deps.readJournal();
      let editorBinding: EditableDraftBinding | undefined;
      if (latest) {
        const journal = this.journal();
        if (journal.requestKey !== expected) {
          const snapshot = await this.status(generation, journal);
          if (snapshot) this.change({phase: "resume", message: "anotherAttemptOpen"});
          return;
        }
        editorBinding = journal.version === 2 ? journal.editorBinding : undefined;
      }
      // Retire only the bound editable revision before discarding its journal.
      // A local storage failure must not make an older published form reappear.
      await onReset?.(expected, editorBinding);
      this.checkGeneration(generation);
      const afterReset = this.deps.readJournal();
      if (afterReset && (!latest || this.journal().requestKey !== expected)) {
        const snapshot = await this.status(generation, this.journal());
        if (snapshot) this.change({phase: "resume", message: "anotherAttemptOpen"});
        return;
      }
      if (afterReset) {
        this.deps.clearJournal();
      }
      this.checkGeneration(generation);
      this.clearTiming(); this.files.clear(); this.photoPreparation.clear(); this.remoteIntent = false; this.terminalRequestKey = null;
      this.automaticReadAfter = null;
      // Editing reopens after both the exact cache retirement and journal clear.
      cleared = expected; this.change(initial());
    }).catch(() => {
      if (generation === this.generation && !this.abort.signal.aborted)
        this.change({message: "nextListingFailed"});
    });
    this.operation = work.finally(() => { this.operation = null; });
    await this.operation;
    return generation === this.generation && !this.abort.signal.aborted ? cleared : null;
  }
}
