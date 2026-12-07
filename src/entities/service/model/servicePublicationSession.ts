import { completePublicationImage, publicationImageUploadOrigin, type PublicationImageJournal } from "../../listing/api/completePublicationImage";
import { bindFilePreparations, preparationMatchesUpload, restorePublicationFile,
  type PublicationFilePreparation, type PrepareListingPhoto } from "../../listing/model/publicationFilePreparation";
import { PublicationPhotoPreparationQueue } from "../../listing/model/publicationPhotoPreparationQueue";
import type { PublicationActor } from "../../listing/model/publicationJourney";
import { isUploadUuid } from "../../listing/model/privatePublicationUpload";
import { measurePhotoTask } from "../../listing/model/photoPerformance";
import { bindServiceOwnerSnapshot, bindServicePublicationResult, type ServicePolicySnapshot,
  type ServicePrepareCommand, type ServicePublicationResult, type ServiceGalleryIntent, type ServicePublicationContent, type ServiceOwnerSnapshot } from "./servicePublication";
import { bindServiceExpectedLocation, bindServiceOwnerLocationEnvelope, bindServicePublicationIntent,
  hasServiceOfferLocation, type ServicePublicationIntent } from "./serviceOfferLocation";
import { sameSelectedLocation, type SelectedLocation } from "../../location/model/location";
import type { OfferLocationCommand } from "../../location/model/offerLocation";
import type { ServiceDraftPhotoStore } from "../api/serviceDraftPhotoStore";
import type { UploadCleanupReport } from "../../listing/model/uploadCleanupReport";
import { readServiceCleanupReport } from "./serviceCleanupFailure";
import { bindEditableDraftBinding, type EditableDraftBinding, type EditableDraftSubmission } from "../../../shared/drafts/editableDraftStore";
import { awaitBoundedRead } from "../../../shared/async/awaitBoundedRead";
import { PUBLICATION_STATUS_READ_BUDGET } from "../../../shared/config/publicationStatusReadBudget";
import { PublicationRecoveryError, publicationRecoveryDetail, type PublicationRecoveryDetail } from "../../listing/model/publicationRecovery";
import { publicationStatusTransportFailure } from "../../listing/model/publicationStatusFailure";

export type ServiceSelectedImage = Readonly<{imageId: string; isPrimary: boolean} | {file: Blob; isPrimary: boolean}>;
export type ServicePublicationStart = Readonly<{
  content: ServicePublicationContent; expectedRevision: string | null;
  gallery: readonly ServiceSelectedImage[];
  policySnapshot: readonly ServicePolicySnapshot[];
  location?: OfferLocationCommand; expectedLocation?: SelectedLocation | null;
}>;
export type ServicePublicationJournal = PublicationImageJournal & {
  command: ServicePublicationIntent; attemptId: string | null; preparation: readonly PublicationFilePreparation[];
  expectedLocation?: SelectedLocation | null;
  locationRecovery?: "rejected" | "editing";
  draftRecovery?: true;
  /** Browser-only editable content ownership and historical final observation. */
  editorBinding?: EditableDraftBinding;
  terminal?: Readonly<{version: 1; result: ServicePublicationResult}>;
};
export type ServicePublicationReset = (key: string, editorBinding?: EditableDraftBinding) => void | Promise<void>;
export type ServicePublicationPhase = "editing" | "busy" | "resume" | "needs_files" | "unknown" | "needs_attention" | "published" | "closed";
export type ServicePublicationView = Readonly<{
  phase: ServicePublicationPhase; message: string; result: ServicePublicationResult | null;
  confirmed: ServiceOwnerSnapshot | null; currentImage: number | null; intent: ServicePublicationIntent | null;
  recoveryDraft?: boolean;
  restoredPhotos?: readonly Readonly<{clientFileId: string; bytes: Blob}>[];
  photoStorageUnavailable?: boolean;
  cleanupReport?: UploadCleanupReport | null;
  recovery?: PublicationRecoveryDetail | null;
  editorBinding?: EditableDraftBinding | null;
}>;
export type ServicePublicationDeps = {
  actor: PublicationActor; serviceId: string | null; projectOrigin: string; storageOrigin?: string;
  readJournal: () => ServicePublicationJournal | null; writeJournal: (journal: ServicePublicationJournal) => void;
  clearJournal: () => void; withLock: <T>(work: () => Promise<T>) => Promise<T>;
  request: (action: string, body: object, signal: AbortSignal) => Promise<unknown>;
  putPart: (url: string, headers: Record<string, string>, bytes: Blob, signal: AbortSignal) => Promise<void>;
  uuid: () => string; digest: (bytes: Blob) => Promise<string>; preparePhoto?: PrepareListingPhoto;
  canAct: () => boolean;
  photoStore?: ServiceDraftPhotoStore;
};
const initial = (): ServicePublicationView => ({phase: "editing", message: "", result: null, confirmed: null, currentImage: null, intent: null,
  recoveryDraft: false, restoredPhotos: [], photoStorageUnavailable: false, cleanupReport: null, recovery: null, editorBinding: null});
const normalized = (value: unknown) => typeof value === "string" ? value.trim() || null : value;

/** An editable saved snapshot must match the committed content and gallery.
 * Publication itself is already proved by the separately bound atomic receipt. */
export function servicePublicationReadbackMatches(command: ServicePrepareCommand, result: ServicePublicationResult,
  snapshot: ServiceOwnerSnapshot): boolean {
  const statusMatches = command.serviceId === null ? snapshot.service.status === "published"
    : ["published", "archived"].includes(snapshot.service.status);
  if (!statusMatches || snapshot.service.id !== result.service_id || snapshot.editRevision !== result.edit_revision) return false;
  const actual = snapshot.service;
  for (const key of Object.keys(command.content) as (keyof ServicePublicationContent)[]) {
    if (key !== "serviceId" && normalized(actual[key]) !== normalized(command.content[key])) return false;
  }
  const images = snapshot.images;
  if (images.length !== command.gallery.length) return false;
  return command.gallery.every((expected, ordinal) => {
    const image = images[ordinal];
    if (!image || image.sortOrder !== ordinal || image.isPrimary !== expected.isPrimary) return false;
    if ("imageId" in expected) return image.id === expected.imageId;
    try {
      const path = new URL(image.url, "https://selqiro.invalid").pathname;
      return path === `/api/v2/service-owner-media/${result.attempt_id}/${ordinal}`
        || path === `/api/v2/service-media/${result.attempt_id}/${ordinal}`;
    } catch { return false; }
  });
}

/** One immutable create/update intent. An uncertain PUT is verified, never sent
 * again. A lost prepare is reconciled by request key before any retry. */
export class ServicePublicationSession {
  private abort = new AbortController();
  private operation: Promise<void> | null = null;
  private listeners = new Set<() => void>();
  private files = new Map<string, Blob>();
  private filesRequest: string | null = null;
  private terminal: string | null = null;
  private automaticReadAfter: {requestKey: string; time: number} | null = null;
  private failedRead: PublicationRecoveryDetail | null = null;
  private readonly uploadOrigin: string;
  private readonly photoPreparation: PublicationPhotoPreparationQueue;
  private view: ServicePublicationView = initial();
  constructor(private readonly deps: ServicePublicationDeps) {
    this.uploadOrigin = publicationImageUploadOrigin(deps.projectOrigin, deps.storageOrigin);
    this.photoPreparation = new PublicationPhotoPreparationQueue(deps);
  }
  getSnapshot = () => this.view;
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  invalidate() { this.abort.abort(); this.files.clear(); this.photoPreparation.clear(); this.listeners.clear(); }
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
  private photoViews(j: ServicePublicationJournal) {
    return j.preparation.flatMap(proof => {
      const bytes = this.filesRequest === j.requestKey ? this.files.get(proof.clientFileId) : undefined;
      return bytes ? [Object.freeze({clientFileId: proof.clientFileId, bytes})] : [];
    });
  }
  private async restorePhotos(j: ServicePublicationJournal) {
    this.sameJournal(j);
    if (this.filesRequest !== j.requestKey) {this.files.clear(); this.filesRequest = j.requestKey;}
    let unavailable = false;
    if (j.preparation.some(proof => !this.files.has(proof.clientFileId))) {
      try {
        if (!this.deps.photoStore) throw new Error("draft_photos_unavailable");
        const photos = await this.deps.photoStore.read(j.requestKey); this.sameJournal(j);
        if (!Array.isArray(photos) || photos.length > 10) throw new Error("draft_photos_unavailable");
        for (const photo of photos) {
          const proof = bindFilePreparations([photo.preparation])[0];
          const expected = j.preparation.find(item => item.clientFileId === proof.clientFileId);
          if (!expected || JSON.stringify(proof) !== JSON.stringify(expected) || !(photo.bytes instanceof Blob)
            || photo.bytes.size !== expected.uploadBytes || this.files.has(proof.clientFileId)) continue;
          // IndexedDB is a recovery cache, never a proof of selected bytes.
          // The immutable journal hash binds every restored Blob again.
          const hash = await this.deps.digest(photo.bytes); this.sameJournal(j);
          if (hash === expected.uploadSha256) this.files.set(proof.clientFileId, photo.bytes);
        }
      } catch {this.sameJournal(j); unavailable = true;}
    }
    const restoredPhotos = this.photoViews(j);
    this.change({restoredPhotos, photoStorageUnavailable: unavailable || restoredPhotos.length < j.preparation.length});
  }
  private async persistPhotos(j: ServicePublicationJournal) {
    this.sameJournal(j);
    const photos = j.preparation.flatMap(preparation => {
      const bytes = this.filesRequest === j.requestKey ? this.files.get(preparation.clientFileId) : undefined;
      return bytes ? [{preparation, bytes}] : [];
    });
    let unavailable = photos.length < j.preparation.length;
    if (photos.length) {
      try {
        if (!this.deps.photoStore) throw new Error("draft_photos_unavailable");
        await this.deps.photoStore.write(j.requestKey, photos);
      } catch {unavailable = true;}
    }
    this.sameJournal(j); this.change({restoredPhotos: this.photoViews(j), photoStorageUnavailable: unavailable});
  }
  private async forgetPhotos(requestKey: string) {
    // Only the exact retired request is removed, never an identity's whole
    // cache. A local deletion failure cannot undo a proved server result.
    try {await this.deps.photoStore?.clear(requestKey);} catch { /* Later cache writes prune expired records. */ }
    this.check();
  }
  private journal(): ServicePublicationJournal {
    const j = this.deps.readJournal();
    if (!j || j.version !== 1 || !isUploadUuid(j.requestKey) || (j.attemptId !== null && !isUploadUuid(j.attemptId))
      || !Array.isArray(j.dispatched) || j.dispatched.length > 10 || !j.dispatched.every(isUploadUuid)
      || new Set(j.dispatched).size !== j.dispatched.length) throw new Error("journal_missing");
    const command = bindServicePublicationIntent(j.command, this.deps.actor, this.deps.serviceId);
    if (command.requestKey !== j.requestKey) throw new Error("journal_missing");
    const expectedLocation = hasServiceOfferLocation(command) ? bindServiceExpectedLocation(command, j.expectedLocation) : undefined;
    if (!hasServiceOfferLocation(command) && Object.hasOwn(j, "expectedLocation")) throw new Error("journal_missing");
    if (Object.hasOwn(j, "locationRecovery") && (!hasServiceOfferLocation(command) || command.location.action !== "select"
      || !["rejected", "editing"].includes(j.locationRecovery!))) throw new Error("journal_missing");
    if (Object.hasOwn(j, "draftRecovery") && j.draftRecovery !== true) throw new Error("journal_missing");
    const editorBinding = Object.hasOwn(j, "editorBinding") ? bindEditableDraftBinding(j.editorBinding) : undefined;
    let terminal: ServicePublicationJournal["terminal"];
    if (Object.hasOwn(j, "terminal")) {
      const saved = j.terminal;
      if (!saved || Object.keys(saved).sort().join(",") !== "result,version" || saved.version !== 1) throw new Error("journal_missing");
      const result = bindServicePublicationResult(saved.result, command, j.attemptId);
      if (!["published", "cancelled"].includes(result.state)) throw new Error("journal_missing");
      terminal = Object.freeze({version: 1, result});
    }
    const preparation = bindFilePreparations(j.preparation);
    const images = command.gallery.filter(image => "clientFileId" in image);
    if (preparation.length !== images.length || images.some(image => !("clientFileId" in image)
      || !preparation.some(p => preparationMatchesUpload(p, image.clientFileId, image.byteLength, image.sha256)))) throw new Error("journal_missing");
    return {...j, command, preparation, ...(editorBinding ? {editorBinding} : {}), ...(terminal ? {terminal} : {}),
      ...(hasServiceOfferLocation(command) ? {expectedLocation} : {})};
  }
  private async prepare(j: ServicePublicationJournal) {
    try {
      return await this.deps.request(hasServiceOfferLocation(j.command) ? "prepare-with-location" : "prepare", j.command, this.abort.signal);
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
        restoredPhotos: this.photoViews(j), photoStorageUnavailable: this.view.photoStorageUnavailable}); return true;
    }
    if (!j.locationRecovery || !["not_found", "cancelled"].includes(result.state)) return false;
    if (j.locationRecovery === "editing" && result.state === "cancelled")
      this.change({...initial(), intent: j.command, recoveryDraft: true, message: "reselectLocation",
        editorBinding: j.editorBinding ?? null,
        restoredPhotos: this.photoViews(j), photoStorageUnavailable: this.view.photoStorageUnavailable});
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
      return await this.readResult(await awaitBoundedRead(signal => this.deps.request("status", this.scope(j), signal),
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
      void this.forgetPhotos(j.requestKey).catch(() => {});
      if (j.command.serviceId === null) {
        // A newly published service has no form to rebase. Its canonical edit
        // page will load owner data when requested; that read is independent
        // of this final publication receipt and must not hold the next form.
        this.change({phase: "published", message: "published", currentImage: null});
        return result;
      }
      const withLocation = hasServiceOfferLocation(j.command);
      const data = await this.deps.request(withLocation ? "owner-read-with-location" : "owner-read", {expectedUserId: this.deps.actor.userId,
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
      const code = error instanceof Error ? error.message : "outcome_unknown";
      const recovery = this.failedRead ?? publicationRecoveryDetail(error);
      const messages: Record<string, string> = {files_required: "samePhotos", image_rejected: "imageRejected",
        image_processor_unavailable: "imageUnavailable", photo_preparation_changed: "samePhotos",
        revision_conflict: "conflict", details_rejected: "rejected", context_changed: "contextChanged",
        temporarily_limited: "limited", storage_limited: "storageLimited", open_attempts: "openAttemptsLimited",
        daily_attempts: "dailyAttemptsLimited", retained_capacity: "storageLimited", policies_changed: "policiesChanged", busy_elsewhere: "busyElsewhere",
        policies_required: "policiesRequired", details_invalid: "checkDetails", images_invalid: "checkImages",
        location_expired: "locationExpired"};
      const phase = !this.hasJournal() ? "editing" : code === "files_required" ? "needs_files"
        : ["image_rejected", "image_processor_unavailable", "photo_preparation_changed", "revision_conflict", "details_rejected", "policies_changed", "location_expired"].includes(code)
          ? "needs_attention" : "unknown";
      // Owner readback is required before editing an existing service, but is
      // not a condition for retiring a completed create and adding another one.
      const readbackPending = this.view.result?.state === "published" && code !== "context_changed"
        && this.terminal === this.view.intent?.requestKey;
      this.change({phase: readbackPending ? "published" : phase, message: readbackPending ? "publishedReadUnavailable"
        : recovery.code === "status_timeout" ? "statusTimeout" : recovery.code === "auth_timeout" ? "authTimeout"
          : messages[code] || (this.hasJournal() ? "unknown" : "checkDetails"), currentImage: null,
        recovery: readbackPending ? null : recovery,
        cleanupReport: !readbackPending && ["retained_capacity", "outcome_unknown"].includes(code)
          ? readServiceCleanupReport(error) : null});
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
        this.terminal = null; this.change({intent: j.command, result: null, confirmed: null, recoveryDraft: false, editorBinding: j.editorBinding ?? null});
      }
      if (j.terminal) {
        const result = await this.readResult(j.terminal.result, j);
        if (j.draftRecovery || j.locationRecovery) {await this.restorePhotos(j); this.recovery(j, result);}
        return;
      }
      await this.restorePhotos(j);
      const result = await this.status(j);
      if (!this.recovery(j, result) && ["prepared", "not_found"].includes(result.state)) this.change({phase: "resume", message: "resume"});
    });
  };
  start(input: ServicePublicationStart, onIntentCreated?: EditableDraftSubmission, persistDraft?: () => Promise<void>): Promise<void> {
    if (this.operation) return this.operation;
    if (this.abort.signal.aborted || !this.deps.canAct()) return Promise.resolve();
    // Capture every scalar and Blob synchronously, before the cross-tab lock.
    let captured: ServicePublicationStart, editorBinding: EditableDraftBinding | undefined;
    try {
      if (input.gallery.length > 10) throw new Error("images_invalid");
      const originals = this.photoPreparation.capture(input.gallery.flatMap(image => "imageId" in image ? [] : [image.file]));
      let photoIndex = 0;
      captured = {...JSON.parse(JSON.stringify({...input, gallery: []})), gallery: input.gallery.map(image => {
        if ("imageId" in image) return {...image};
        return {file: originals[photoIndex++], isPrimary: image.isPrimary};
      })};
      editorBinding = onIntentCreated?.editorBinding ? bindEditableDraftBinding(onIntentCreated.editorBinding) : undefined;
    } catch { this.change({message: "checkImages", cleanupReport: null}); return Promise.resolve(); }
    return this.run(async () => {
      await persistDraft?.(); this.check();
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
        const prepared = await this.photoPreparation.prepare(image.file, this.deps.uuid(), {signal: this.abort.signal, checkContext: this.check});
        this.check(); preparation.push(prepared.preparation); preparedFiles.set(prepared.preparation.clientFileId, prepared.bytes);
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
      this.files = preparedFiles; this.filesRequest = requestKey;
      this.change({intent: j.command, recoveryDraft: false, editorBinding: j.editorBinding ?? null});
      onIntentCreated?.(requestKey); this.check();
      if (replacedJournal) await this.forgetPhotos(replacedJournal.requestKey);
      await this.persistPhotos(j);
      const result = await this.readResult(await this.prepare(j), j);
      if (result.state === "prepared") await this.complete(this.journal(), result);
    }, true);
  }
  resume = (selected: readonly Blob[] = []): Promise<void> => {
    let captured: Blob[];
    try {
      captured = Array.from(selected, file => {
        if (!(file instanceof Blob) || !file.size || file.size > 25 * 1024 * 1024) throw new Error("images_invalid");
        return file.slice(0, file.size, file.type);
      });
      if (captured.length > 10) throw new Error("images_invalid");
    } catch { this.change({message: "checkImages", cleanupReport: null}); return Promise.resolve(); }
    return this.run(async () => {
      this.photoPreparation.clear();
      await this.photoPreparation.waitForIdle({signal: this.abort.signal, checkContext: this.check});
      let j = this.journal();
      await this.restorePhotos(j);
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
        const hash = await this.deps.digest(bytes); this.check();
        for (const slot of waiting) {
          const proof = j.preparation.find(p => p.clientFileId === slot.client_file_id)!;
          if (proof.originalBytes !== bytes.size || proof.originalSha256 !== hash) continue;
          this.files.set(slot.client_file_id, await restorePublicationFile(bytes, proof, this.deps,
            {signal: this.abort.signal, checkContext: this.check}, hash)); this.check();
        }
      }
      if (captured.length) await this.persistPhotos(j);
      await this.complete(j, result);
    }, true);
  };
  private async complete(j: ServicePublicationJournal, result: ServicePublicationResult) {
    for (const slot of result.slots) {
      this.change({message: "checkingPhoto", currentImage: slot.ordinal + 1});
      await completePublicationImage({actor: this.deps.actor, attemptId: result.attempt_id!, requestKey: j.requestKey,
        slot, uploadOrigin: this.uploadOrigin, signal: this.abort.signal}, {
        readJournal: () => this.journal(), writeJournal: value => {
          const latest = this.journal(); if (latest.requestKey !== value.requestKey) throw new Error("context_changed");
          this.deps.writeJournal({...latest, dispatched: value.dispatched});
        }, readBytes: () => this.files.get(slot.client_file_id), request: this.deps.request, putPart: this.deps.putPart,
        checkContext: this.check, onUpload: () => this.change({message: "uploadingPhoto"}),
      }); this.check();
    }
    this.change({message: "confirming", currentImage: null});
    const finalJournal = this.journal();
    try {await this.readResult(await this.deps.request("publish", this.scope(finalJournal), this.abort.signal), finalJournal);}
    catch (error) {
      this.check();
      if (this.view.result?.state === "published" || error instanceof Error
        && !["outcome_unknown", "aborted", "invalid_response"].includes(error.message)) throw error;
      // Exactly one read after an uncertain final reply. This branch cannot
      // prepare an attempt, upload again, repeat publish or clear its journal.
      this.change({message: "checking"});
      const observed = await this.status(finalJournal);
      if (!["published", "cancelled"].includes(observed.state)) throw new Error("outcome_unknown");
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
    await this.restorePhotos(j);
    const result = await this.readResult(await this.deps.request("cancel", this.scope(j), this.abort.signal), j);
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
    await this.restorePhotos(j);
    // Remember the user's wish to continue this draft before cancellation is
    // sent. If its reply is lost, a later cancelled status can still restore
    // the original fields. This marker alone never unlocks an unknown write.
    this.deps.writeJournal({...j, draftRecovery: true});
    const result = await this.readResult(await this.deps.request("cancel", this.scope(j), this.abort.signal), j);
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
    const result = await this.readResult(await this.deps.request("cancel", this.scope(j), this.abort.signal), j);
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
      await this.forgetPhotos(expected);
      this.files.clear(); this.photoPreparation.clear(); this.filesRequest = null; this.terminal = null;
      this.change({...initial(), message});
    });
  };
  reset = (onReset?: ServicePublicationReset): Promise<void> => {
    if (this.operation || !this.terminal || !["published", "closed"].includes(this.view.phase)) return Promise.resolve();
    if (this.view.phase === "published" && this.deps.serviceId && !this.view.confirmed) return Promise.resolve();
    const expected = this.terminal, intent = this.view.intent, result = this.view.result;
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
          await this.restorePhotos(j);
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
          await this.restorePhotos(latest);
          const current = latest.terminal ? await this.readResult(latest.terminal.result, latest) : await this.status(latest);
          if (!this.recovery(latest, current) && ["prepared", "not_found"].includes(current.state)) this.change({phase: "resume", message: "resume"});
          return;
        }
        this.deps.clearJournal();
      }
      await this.forgetPhotos(expected);
      this.files.clear(); this.photoPreparation.clear(); this.filesRequest = null; this.terminal = null; this.change(initial());
    });
  };
}
