import { ServicePublicationPhotoCache } from "./servicePublicationPhotoCache";
import { ServicePublicationTiming } from "./servicePublicationTiming";
import { servicePublicationTimingEffects, servicePublicationTimingOutcome } from "./servicePublicationTimingEffects";
import { isUncertainServicePublish, readServicePublicationAfterUnknown } from "./servicePublicationOutcomeRecovery";
import { completePublicationImage, publicationImageUploadOrigin } from "../../listing/api/completePublicationImage";
import { restorePublicationFile, type PublicationFilePreparation } from "../../listing/model/publicationFilePreparation";
import { PublicationPhotoPreparationQueue } from "../../listing/model/publicationPhotoPreparationQueue";
import { isUploadUuid } from "../../listing/model/privatePublicationUpload";
import { measurePhotoTask } from "../../listing/model/photoPerformance";
import { bindServiceOwnerSnapshot, bindServicePublicationResult, type ServicePublicationResult, type ServiceGalleryIntent, type ServiceOwnerSnapshot } from "./servicePublication";
import { bindServiceExpectedLocation, bindServiceOwnerLocationEnvelope, bindServicePublicationIntent,
  hasServiceOfferLocation } from "./serviceOfferLocation";
import { sameSelectedLocation } from "../../location/model/location";
import type { EditableDraftBinding, EditableDraftSubmission } from "../../../shared/drafts/editableDraftStore";
import { awaitBoundedRead } from "../../../shared/async/awaitBoundedRead";
import { PUBLICATION_STATUS_READ_BUDGET } from "../../../shared/config/publicationStatusReadBudget";
import { PublicationRecoveryError, publicationRecoveryDetail, type PublicationRecoveryDetail } from "../../listing/model/publicationRecovery";
import { publicationStatusTransportFailure } from "../../listing/model/publicationStatusFailure";

export type { ServiceSelectedImage, ServicePublicationStart, ServicePublicationJournal, ServicePublicationReset,
  ServicePublicationPhase, ServicePublicationView, ServicePublicationDeps } from "./servicePublicationSessionState";
export { servicePublicationReadbackMatches } from "./servicePublicationReadback";
import { servicePublicationReadbackMatches } from "./servicePublicationReadback";
import { bindServicePublicationJournal, captureServicePublicationStart, initialServicePublicationView as initial,
  servicePublicationFailurePatch, type ServicePublicationDeps, type ServicePublicationView, type ServicePublicationJournal,
  type ServicePublicationStart, type ServicePublicationReset } from "./servicePublicationSessionState";

/** One immutable create/update intent. An uncertain PUT is verified, never sent
 * again. A lost prepare is reconciled by request key before any retry. */
export class ServicePublicationSession {
  private abort = new AbortController();
  private operation: Promise<void> | null = null;
  private listeners = new Set<() => void>();
  private readonly photoCache: ServicePublicationPhotoCache;
  private readonly timing = new ServicePublicationTiming();
  private readonly effects: ReturnType<typeof servicePublicationTimingEffects>;
  private terminal: string | null = null;
  private automaticReadAfter: {requestKey: string; time: number} | null = null;
  private failedRead: PublicationRecoveryDetail | null = null;
  private readonly uploadOrigin: string;
  private readonly photoPreparation: PublicationPhotoPreparationQueue;
  private view: ServicePublicationView = initial();
  constructor(private readonly deps: ServicePublicationDeps) {
    this.uploadOrigin = publicationImageUploadOrigin(deps.projectOrigin, deps.storageOrigin);
    const effects = this.effects = servicePublicationTimingEffects(deps, this.timing);
    this.photoPreparation = new PublicationPhotoPreparationQueue({...deps, digest: effects.digest},
      {createTrace: this.timing.createPhotoPreparationTrace});
    this.photoCache = new ServicePublicationPhotoCache({digest: effects.digest, get photoStore() {return effects.photoStore;},
      sameJournal: j => this.sameJournal(j), check: this.check, change: patch => this.change(patch)});
  }
  getSnapshot = () => this.view;
  getTimingSnapshot = this.timing.getSnapshot;
  subscribeTiming = this.timing.subscribe;
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  invalidate() { this.abort.abort(); this.timing.invalidate(); this.photoCache.files.clear(); this.photoPreparation.clear(); this.listeners.clear(); }
  /** Optional local work only. The immutable command and every byte proof are
   * still created by the explicit save after the actor and draft are checked. */
  warmPhotos(selected: readonly Blob[]) {
    if (!this.abort.signal.aborted && this.deps.canAct() && !this.operation && this.view.phase === "editing")
      this.photoPreparation.warm(selected);
  }
  private change(patch: Partial<ServicePublicationView>) {
    this.view = Object.freeze({...this.view, ...patch}); for (const fn of this.listeners) fn();
  }
  private check = () => { if (this.abort.signal.aborted || !this.deps.canAct()) throw new Error("context_changed"); };
  private sameJournal(j: ServicePublicationJournal) {
    this.check(); const latest = this.journal();
    if (latest.requestKey !== j.requestKey || JSON.stringify(latest.command) !== JSON.stringify(j.command)) throw new Error("context_changed");
  }
  private journal(): ServicePublicationJournal {
    return bindServicePublicationJournal(this.deps.readJournal(), this.deps.actor, this.deps.serviceId);
  }
  private async prepare(j: ServicePublicationJournal) {
    try {
      return await this.effects.request(hasServiceOfferLocation(j.command) ? "prepare-with-location" : "prepare", j.command, this.abort.signal);
    } catch (error) {
      if (error instanceof Error && error.message === "location_expired" && hasServiceOfferLocation(j.command)
        && j.command.location.action === "select" && !j.attemptId && !j.dispatched.length) {
        this.check(); const latest = this.journal();
        if (latest.requestKey !== j.requestKey || JSON.stringify(latest.command) !== JSON.stringify(j.command)) throw new Error("context_changed");
        this.deps.writeJournal({...latest, locationRecovery: "rejected"});
      }
      throw error;
    }
  }
  private recovery(j: ServicePublicationJournal, result: ServicePublicationResult): boolean {
    if (j.draftRecovery && result.state === "cancelled") {
      this.change({...initial(), intent: j.command, recoveryDraft: true, message: "draftRestored",
        editorBinding: j.editorBinding ?? null,
        restoredPhotos: this.photoCache.views(j), photoStorageUnavailable: this.view.photoStorageUnavailable}); return true;
    }
    if (!j.locationRecovery || !["not_found", "cancelled"].includes(result.state)) return false;
    if (j.locationRecovery === "editing" && result.state === "cancelled")
      this.change({...initial(), intent: j.command, recoveryDraft: true, message: "reselectLocation",
        editorBinding: j.editorBinding ?? null,
        restoredPhotos: this.photoCache.views(j), photoStorageUnavailable: this.view.photoStorageUnavailable});
    else this.change({phase: "needs_attention", intent: j.command, message: "locationExpired"});
    return true;
  }
  private hasJournal() { try { return this.deps.readJournal() !== null; } catch { return true; } }
  private scope(j: ServicePublicationJournal) { return {expectedUserId: this.deps.actor.userId,
    expectedIdentityId: this.deps.actor.identityId, requestKey: j.requestKey, attemptId: j.attemptId}; }
  private displayedIntent() {
    const intent = this.view.intent;
    return intent ? {requestKey: intent.requestKey, command: JSON.stringify(intent),
      attemptId: this.view.result?.request_key === intent.requestKey ? this.view.result.attempt_id : null} : null;
  }
  private displayedJournal(expected: ReturnType<ServicePublicationSession["displayedIntent"]>) {
    const j = this.journal();
    if (!expected || j.requestKey !== expected.requestKey || JSON.stringify(j.command) !== expected.command
      || expected.attemptId !== null && j.attemptId !== expected.attemptId) throw new Error("context_changed");
    return j;
  }
  private rememberTerminal(j: ServicePublicationJournal, result: ServicePublicationResult) {
    this.check();
    // A verified server receipt remains final if the browser cache fails. An
    // observed replacement intent must never receive this older observation.
    let raw: ServicePublicationJournal | null;
    try {raw = this.deps.readJournal();} catch {this.terminal = j.requestKey; return;}
    if (raw && isUploadUuid(raw.requestKey) && raw.requestKey !== j.requestKey) throw new Error("context_changed");
    let latest: ServicePublicationJournal;
    try {latest = this.journal();} catch {this.terminal = j.requestKey; return;}
    if (latest.requestKey !== j.requestKey || JSON.stringify(latest.command) !== JSON.stringify(j.command)
      || latest.attemptId !== null && latest.attemptId !== result.attempt_id) throw new Error("context_changed");
    if (latest.terminal && JSON.stringify(latest.terminal.result) === JSON.stringify(result)) {this.terminal = j.requestKey; return;}
    try {this.deps.writeJournal({...latest, attemptId: result.attempt_id, terminal: {version: 1, result}});}
    catch { /* The original journal and confirmed in-memory result remain. */ }
    this.terminal = j.requestKey;
  }
  private async status(j: ServicePublicationJournal) {
    try {
      return await this.readResult(await awaitBoundedRead(signal => this.effects.request("status", this.scope(j), signal),
        this.abort.signal, PUBLICATION_STATUS_READ_BUDGET.totalMs, {
          aborted: () => new Error("context_changed"),
          timeout: () => new PublicationRecoveryError("outcome_unknown", {code: "status_timeout", stage: "status",
            statusReport: publicationStatusTransportFailure("read_deadline")}),
        }), j);
    } catch (error) {
      const detail = publicationRecoveryDetail(error, "status");
      this.failedRead = detail;
      if (["unknown", "network_failure", "service_unavailable", "auth_timeout", "status_timeout", "lock_busy"].includes(detail.code))
        this.automaticReadAfter = {requestKey: j.requestKey, time: Date.now() + PUBLICATION_STATUS_READ_BUDGET.automaticCooldownMs};
      throw error;
    }
  }
  private cooling(j: ServicePublicationJournal) {
    return this.automaticReadAfter?.requestKey === j.requestKey && Date.now() < this.automaticReadAfter.time;
  }
  canAutomaticallyInspect = (): boolean => {
    if (this.operation || this.abort.signal.aborted || this.view.phase !== "unknown"
      || !["unknown", "network_failure", "service_unavailable", "auth_timeout", "status_timeout", "lock_busy"].includes(this.view.recovery?.code ?? "")) return false;
    try {const j = this.journal(); return !j.terminal && !this.cooling(j);} catch {return false;}
  };
  private async readResult(value: unknown, j: ServicePublicationJournal) {
    this.check();
    const result = bindServicePublicationResult(value, j.command, j.attemptId);
    if (result.attempt_id && !j.attemptId && !["published", "cancelled"].includes(result.state)) {
      const latest = this.journal(); if (latest.requestKey !== j.requestKey) throw new Error("context_changed");
      try {this.deps.writeJournal({...latest, attemptId: result.attempt_id});}
      catch (error) {if (!["published", "cancelled"].includes(result.state)) throw error;}
    }
    this.change({result, intent: j.command, confirmed: null, editorBinding: j.editorBinding ?? null});
    if (result.state === "published") {
      // The exact actor/request/attempt-bound receipt proves the final commit.
      // A separate display read must not turn it back into an unfinished write.
      // Keep the journal until the user leaves this result or starts a new form.
      this.rememberTerminal(j, result);
      // Local cache cleanup cannot hold a verified result hostage. Its key is
      // exact and independent of the editable-original-photo store.
      void this.photoCache.forget(j.requestKey).catch(() => {});
      if (j.command.serviceId === null) {
        // A newly published service has no form to rebase. Its canonical edit
        // page will load owner data when requested; that read is independent
        // of this final publication receipt and must not hold the next form.
        this.change({phase: "published", message: "published", currentImage: null});
        return result;
      }
      const withLocation = hasServiceOfferLocation(j.command);
      const data = await this.effects.request(withLocation ? "owner-read-with-location" : "owner-read", {expectedUserId: this.deps.actor.userId,
        expectedIdentityId: this.deps.actor.identityId, serviceId: result.service_id}, this.abort.signal);
      this.check();
      const confirmed = (withLocation ? bindServiceOwnerLocationEnvelope : bindServiceOwnerSnapshot)(data, this.deps.actor, result.service_id!);
      if (!confirmed || BigInt(confirmed.editRevision) < BigInt(result.edit_revision!)) throw new Error("outcome_unknown");
      const later = BigInt(confirmed.editRevision) > BigInt(result.edit_revision!);
      if (!later && (!servicePublicationReadbackMatches(j.command, result, confirmed)
        || withLocation && !sameSelectedLocation(j.expectedLocation ?? null, confirmed.location ?? null))) throw new Error("outcome_unknown");
      this.change({phase: "published", message: later ? "changedAfterSave" : j.command.serviceId ? "changesSaved" : "published",
        confirmed, currentImage: null});
    } else if (result.state === "cancelled") {
      this.rememberTerminal(j, result); this.change({phase: "closed", message: "cancelled", currentImage: null});
    }
    return result;
  }
  private run(work: () => Promise<void>, total = false): Promise<void> {
    if (this.operation) return this.operation;
    if (this.abort.signal.aborted) return Promise.resolve();
    this.failedRead = null;
    this.change({phase: "busy", message: "checking", currentImage: null, cleanupReport: null, recovery: null});
    const operation = Promise.resolve().then(() => this.deps.withLock(async () => {
      this.check(); await (total ? measurePhotoTask("total", work) : work());
    })).catch(error => {
      if (this.abort.signal.aborted) return;
      this.change(servicePublicationFailurePatch(error, this.failedRead, this.view, this.terminal, () => this.hasJournal()));
    });
    this.operation = operation.finally(() => { this.operation = null; }); return this.operation;
  }
  inspect = (options: {automatic?: boolean} = {}): Promise<void> => {
    if (this.operation) return this.operation;
    if (!this.hasJournal()) {
      // Another tab may retire the same completed edit while its verified
      // snapshot is still being adopted here. Keep the handoff observable.
      if (this.view.phase === "published" && (this.view.confirmed
        || !this.deps.serviceId && this.view.result?.state === "published")) return Promise.resolve();
      this.change(initial()); return Promise.resolve();
    }
    if (options.automatic) {try {const j = this.journal(); if (!j.terminal && this.cooling(j)) return Promise.resolve();} catch { /* Show the existing journal failure below. */ }}
    return this.run(async () => {
      this.photoPreparation.clear();
      const j = this.journal();
      if (this.view.intent?.requestKey !== j.requestKey) {
        this.timing.clear(); this.terminal = null; this.change({intent: j.command, result: null, confirmed: null, recoveryDraft: false, editorBinding: j.editorBinding ?? null});
      }
      if (j.terminal) {
        const result = await this.readResult(j.terminal.result, j);
        if (j.draftRecovery || j.locationRecovery) {await this.photoCache.restore(j); this.recovery(j, result);}
        return;
      }
      await this.photoCache.restore(j);
      const result = await this.status(j);
      if (!this.recovery(j, result) && ["prepared", "not_found"].includes(result.state)) this.change({phase: "resume", message: "resume"});
    });
  };
  start(input: ServicePublicationStart, onIntentCreated?: EditableDraftSubmission, persistDraft?: () => Promise<void>): Promise<void> {
    if (this.operation) return this.operation;
    if (this.abort.signal.aborted || !this.deps.canAct()) return Promise.resolve();
    const finishTiming = this.timing.begin("start");
    // Capture every scalar and Blob synchronously, before the cross-tab lock.
    let captured: ServicePublicationStart, editorBinding: EditableDraftBinding | undefined;
    try {
      ({captured, editorBinding} = captureServicePublicationStart(input, onIntentCreated, photos => {
        // Same synchronous input boundary, before capture may enqueue/retry a
        // file and before any draft persistence, lock or transport can await.
        let observe: ReturnType<ServicePublicationTiming["capturePhotoPreparation"]>;
        try { observe = this.timing.capturePhotoPreparation(this.photoPreparation.inspect(photos)); } catch { /* Optional evidence. */ }
        return this.photoPreparation.capture(photos, observe);
      }));
    } catch { this.change({message: "checkImages", cleanupReport: null}); finishTiming("refused"); return Promise.resolve(); }
    return this.run(async () => {
      if (persistDraft) await this.timing.measure("draft_store", persistDraft); this.check();
      let replacedJournal: ServicePublicationJournal | null = null;
      if (this.hasJournal()) {
        const j = this.journal(), result = j.terminal ? await this.readResult(j.terminal.result, j) : await this.status(j);
        if (!(j.draftRecovery || j.locationRecovery === "editing") || result.state !== "cancelled") {
          this.photoPreparation.clear();
          if (!this.recovery(j, result) && ["prepared", "not_found"].includes(result.state)) this.change({phase: "resume", message: "resume"}); return;
        }
        replacedJournal = j;
      }
      this.change({phase: "busy", message: "checking"});
      const requestKey = this.deps.uuid(), preparation: PublicationFilePreparation[] = [], gallery: ServiceGalleryIntent[] = [];
      const preparedFiles = new Map<string, Blob>();
      for (const image of captured.gallery) {
        if ("imageId" in image) { gallery.push(image); continue; }
        this.change({message: "preparingPhotos"});
        const prepared = await this.timing.measure("preparation", () => this.photoPreparation.prepare(image.file, this.deps.uuid(), {signal: this.abort.signal, checkContext: this.check}));
        this.check(); this.timing.prepared(image.file.size, prepared.bytes.size); preparation.push(prepared.preparation); preparedFiles.set(prepared.preparation.clientFileId, prepared.bytes);
        gallery.push({clientFileId: prepared.preparation.clientFileId, byteLength: prepared.preparation.uploadBytes,
          sha256: prepared.preparation.uploadSha256, isPrimary: image.isPrimary});
      }
      this.photoPreparation.clear();
      const command = bindServicePublicationIntent({expectedUserId: this.deps.actor.userId, expectedIdentityId: this.deps.actor.identityId,
        requestKey, serviceId: this.deps.serviceId, expectedRevision: captured.expectedRevision,
        content: captured.content, gallery, policySnapshot: captured.policySnapshot,
        ...(Object.hasOwn(captured, "location") ? {location: captured.location} : {})}, this.deps.actor, this.deps.serviceId);
      const j: ServicePublicationJournal = {version: 1, requestKey, dispatched: [], command, attemptId: null, preparation,
        ...(editorBinding ? {editorBinding} : {}),
        ...(hasServiceOfferLocation(command) ? {expectedLocation: bindServiceExpectedLocation(command, captured.expectedLocation)} : {})};
      if (replacedJournal) this.sameJournal(replacedJournal);
      else if (this.hasJournal()) throw new Error("context_changed");
      this.deps.writeJournal(j); // Exact content/policies and byte proofs BEFORE any server mutation.
      this.photoCache.files = preparedFiles; this.photoCache.requestKey = requestKey;
      this.change({intent: j.command, recoveryDraft: false, editorBinding: j.editorBinding ?? null});
      onIntentCreated?.(requestKey); this.check();
      if (replacedJournal) await this.photoCache.forget(replacedJournal.requestKey);
      await this.photoCache.persist(j);
      const result = await this.readResult(await this.prepare(j), j);
      if (result.state === "prepared") await this.complete(this.journal(), result);
    }, true).finally(() => finishTiming(servicePublicationTimingOutcome(this.view, () => !this.abort.signal.aborted && this.deps.canAct())));
  }
  resume = (selected: readonly Blob[] = []): Promise<void> => {
    const finishTiming = !this.operation && !this.abort.signal.aborted ? this.timing.begin("resume") : () => {};
    let captured: Blob[];
    try {
      captured = Array.from(selected, file => {
        if (!(file instanceof Blob) || !file.size || file.size > 25 * 1024 * 1024) throw new Error("images_invalid");
        return file.slice(0, file.size, file.type);
      });
      if (captured.length > 10) throw new Error("images_invalid");
    } catch { this.change({message: "checkImages", cleanupReport: null}); finishTiming("refused"); return Promise.resolve(); }
    return this.run(async () => {
      this.photoPreparation.clear();
      await this.photoPreparation.waitForIdle({signal: this.abort.signal, checkContext: this.check});
      let j = this.journal();
      await this.photoCache.restore(j);
      let result = j.terminal ? await this.readResult(j.terminal.result, j) : await this.status(j);
      if (this.recovery(j, result)) return;
      if (result.state === "not_found") {
        // Same immutable request; cancelled intents have durable tombstones and
        // cannot be resurrected by this explicit reconciliation path.
        result = await this.readResult(await this.prepare(j), j);
      }
      if (result.state !== "prepared") return;
      j = this.journal();
      const waiting = result.slots.filter(slot => !j.dispatched.includes(slot.slot_id));
      for (const bytes of waiting.length ? captured : []) {
        const hash = await this.effects.digest(bytes); this.check();
        for (const slot of waiting) {
          const proof = j.preparation.find(p => p.clientFileId === slot.client_file_id)!;
          if (proof.originalBytes !== bytes.size || proof.originalSha256 !== hash) continue;
          const prepared = await this.timing.measure("preparation", () => restorePublicationFile(bytes, proof,
            {...this.deps, digest: this.effects.digest, preparePhoto: this.effects.prepareRecoveryPhoto},
            {signal: this.abort.signal, checkContext: this.check}, hash)); this.check();
          this.timing.prepared(bytes.size, prepared.size); this.photoCache.files.set(slot.client_file_id, prepared);
        }
      }
      if (captured.length) await this.photoCache.persist(j);
      await this.complete(j, result);
    }, true).finally(() => finishTiming(servicePublicationTimingOutcome(this.view, () => !this.abort.signal.aborted && this.deps.canAct())));
  };
  private async complete(j: ServicePublicationJournal, result: ServicePublicationResult) {
    for (const slot of result.slots) {
      this.change({message: "checkingPhoto", currentImage: slot.ordinal + 1});
      await completePublicationImage({actor: this.deps.actor, attemptId: result.attempt_id!, requestKey: j.requestKey,
        slot, uploadOrigin: this.uploadOrigin, signal: this.abort.signal}, {
        readJournal: () => this.journal(), writeJournal: value => {
          const latest = this.journal(); if (latest.requestKey !== value.requestKey) throw new Error("context_changed");
          this.deps.writeJournal({...latest, dispatched: value.dispatched});
        }, readBytes: () => this.photoCache.files.get(slot.client_file_id), request: this.effects.request, putPart: this.effects.putPart,
        checkContext: this.check, onUpload: () => this.change({message: "uploadingPhoto"}),
      }); this.check();
    }
    this.change({message: "confirming", currentImage: null});
    const finalJournal = this.journal();
    try {await this.readResult(await this.effects.request("publish", this.scope(finalJournal), this.abort.signal), finalJournal);}
    catch (error) {
      this.check();
      if (this.view.result?.state === "published" || !isUncertainServicePublish(error)) throw error;
      // Exactly one read after an uncertain final reply. This branch cannot
      // prepare an attempt, upload again, repeat publish or clear its journal.
      this.change({message: "checking"});
      await readServicePublicationAfterUnknown(error, () => this.status(finalJournal), this.check);
    }
  }
  /** Only a definitive expired first prepare can become an editable draft.
   * A durable server cancellation fences every late replay of that old key. The
   * local command remains until a fresh intent replaces it, including remounts. */
  reselectLocation = (): Promise<void> => {
    const expected = this.displayedIntent();
    return this.run(async () => {
    const j = this.displayedJournal(expected);
    if (!j.locationRecovery) throw new Error("context_changed");
    await this.photoCache.restore(j);
    const result = await this.readResult(await this.effects.request("cancel", this.scope(j), this.abort.signal), j);
    if (result.state === "published") return;
    if (result.state !== "cancelled") throw new Error("outcome_unknown");
    const latest = this.journal();
    if (latest.requestKey !== j.requestKey || JSON.stringify(latest.command) !== JSON.stringify(j.command)) throw new Error("context_changed");
    this.deps.writeJournal({...latest, locationRecovery: "editing"}); this.terminal = null;
    this.recovery({...latest, locationRecovery: "editing"}, result);
    });
  };
  /** Return an unfinished immutable command to an editable draft only after
   * the server has durably fenced its old key against every late publication. */
  revise = (): Promise<void> => {
    const expected = this.displayedIntent();
    return this.run(async () => {
    const j = this.displayedJournal(expected);
    await this.photoCache.restore(j);
    // Remember the user's wish to continue this draft before cancellation is
    // sent. If its reply is lost, a later cancelled status can still restore
    // the original fields. This marker alone never unlocks an unknown write.
    this.deps.writeJournal({...j, draftRecovery: true});
    const result = await this.readResult(await this.effects.request("cancel", this.scope(j), this.abort.signal), j);
    if (result.state === "published") return;
    if (result.state !== "cancelled") throw new Error("outcome_unknown");
    const latest = this.journal();
    if (latest.requestKey !== j.requestKey || JSON.stringify(latest.command) !== JSON.stringify(j.command)) throw new Error("context_changed");
    this.terminal = null;
    this.recovery({...latest, draftRecovery: true}, result);
    });
  };
  cancel = (): Promise<void> => {
    const expected = this.displayedIntent();
    return this.run(async () => {
    const j = this.displayedJournal(expected);
    const result = await this.readResult(await this.effects.request("cancel", this.scope(j), this.abort.signal), j);
    if (!["cancelled", "published"].includes(result.state)) throw new Error("outcome_unknown");
    });
  };
  /** Clearing a form cancels only its unfinished request. A publication that
   * won the race stays visible as a saved result and is never deleted. */
  discard = async (onReset?: ServicePublicationReset): Promise<void> => {
    const expected = this.displayedIntent();
    if (this.operation || !expected) return;
    await this.cancel();
    if (this.view.phase === "closed" && this.view.intent?.requestKey === expected.requestKey
      && JSON.stringify(this.view.intent) === expected.command) await this.reset(onReset);
  };
  /** The owner editor acknowledges the verified snapshot only after its form
   * and revision are ready together (or it has preserved an unrelated draft).
   * Published is emitted before run() releases its lock, so await that operation
   * instead of dropping this handoff like a manual reset during busy work. */
  finishEdit = async (confirmed: ServiceOwnerSnapshot, preserveDraft = false): Promise<void> => {
    const expected = this.terminal, intent = this.view.intent, result = this.view.result;
    if (!this.deps.serviceId || !expected || !intent || !result || this.view.phase !== "published"
      || this.view.confirmed !== confirmed || result.state !== "published") return;
    if (this.operation) await this.operation;
    if (this.abort.signal.aborted || this.terminal !== expected || this.view.phase !== "published"
      || this.view.confirmed !== confirmed || this.view.intent !== intent || this.view.result !== result) return;
    const message = preserveDraft ? "savedElsewhere" : this.view.message;
    return this.run(async () => {
      // Only this exact terminal intent can be retired. A later tab's request
      // must remain available for reconciliation, even if it targets this service.
      if (this.terminal !== expected || this.view.confirmed !== confirmed
        || this.view.intent !== intent || this.view.result !== result) throw new Error("context_changed");
      if (this.deps.readJournal() !== null) {
        let journal: ServicePublicationJournal;
        try {journal = this.journal();} catch (error) {this.terminal = null; throw error;}
        if (journal.requestKey !== expected || journal.attemptId !== result.attempt_id
          || JSON.stringify(journal.command) !== JSON.stringify(intent)) throw new Error("context_changed");
        this.deps.clearJournal();
      }
      await this.photoCache.forget(expected);
      this.timing.clear(); this.photoCache.files.clear(); this.photoPreparation.clear(); this.photoCache.requestKey = null; this.terminal = null;
      this.change({...initial(), message});
    });
  };
  reset = (onReset?: ServicePublicationReset): Promise<void> => {
    if (this.operation || !this.terminal || !["published", "closed"].includes(this.view.phase)) return Promise.resolve();
    if (this.view.phase === "published" && this.deps.serviceId && !this.view.confirmed) return Promise.resolve();
    const expected = this.terminal, intent = this.view.intent, result = this.view.result;
    this.timing.clear();
    return this.run(async () => {
      if (this.terminal !== expected || this.view.intent !== intent || this.view.result !== result || !intent || !result)
        throw new Error("context_changed");
      let editorBinding = this.view.editorBinding ?? undefined;
      if (this.deps.readJournal() !== null) {
        let j: ServicePublicationJournal;
        try { j = this.journal(); }
        catch (error) {
          this.terminal = null; this.change({result: null, confirmed: null, intent: null, recoveryDraft: false}); throw error;
        }
        if (j.requestKey !== expected || j.attemptId !== result.attempt_id || JSON.stringify(j.command) !== JSON.stringify(intent)) {
          // A newer tab owns this slot now. Inspect its exact request without
          // cancelling it, clearing it or leaving an inert old success button.
          this.terminal = null; this.change({intent: j.command, result: null, confirmed: null, recoveryDraft: false});
          await this.photoCache.restore(j);
          const current = j.terminal ? await this.readResult(j.terminal.result, j) : await this.status(j);
          if (!this.recovery(j, current) && ["prepared", "not_found"].includes(current.state)) this.change({phase: "resume", message: "resume"});
          return;
        }
        editorBinding = j.editorBinding ?? editorBinding;
      }
      await onReset?.(expected, editorBinding); this.check();
      // Retirement can await IndexedDB. A journal created/replaced during that
      // wait must remain visible, including when there was initially no journal.
      if (this.deps.readJournal() !== null) {
        const latest = this.journal();
        if (latest.requestKey !== expected || latest.attemptId !== result.attempt_id
          || JSON.stringify(latest.command) !== JSON.stringify(intent)) {
          this.terminal = null; this.change({intent: latest.command, result: null, confirmed: null, recoveryDraft: false});
          await this.photoCache.restore(latest);
          const current = latest.terminal ? await this.readResult(latest.terminal.result, latest) : await this.status(latest);
          if (!this.recovery(latest, current) && ["prepared", "not_found"].includes(current.state)) this.change({phase: "resume", message: "resume"});
          return;
        }
        this.deps.clearJournal();
      }
      await this.photoCache.forget(expected);
      this.timing.clear(); this.photoCache.files.clear(); this.photoPreparation.clear(); this.photoCache.requestKey = null; this.terminal = null; this.change(initial());
    });
  };
}
