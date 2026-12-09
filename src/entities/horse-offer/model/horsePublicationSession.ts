import type { OfferLocationCommand } from "../../location/model/offerLocation";
import { completePublicationImage, publicationImageUploadOrigin, type PublicationImageJournal } from "../../listing/api/completePublicationImage";
import { bindFilePreparations, preparePublicationFile, preparationMatchesUpload, restorePublicationFile,
  type PublicationFilePreparation, type PrepareListingPhoto } from "../../listing/model/publicationFilePreparation";
import type { PublicationActor } from "../../listing/model/publicationJourney";
import { isUploadUuid } from "../../listing/model/privatePublicationUpload";
import { measurePhotoTask } from "../../listing/model/photoPerformance";
import type { SaveMyHorseOfferDraftInput } from "./types";
import type { OwnerHorseOfferEditSnapshot } from "./editSnapshot";
import { bindHorseOwnerSnapshot, bindHorsePrepare, bindHorsePublicationResult, type HorsePolicySnapshot,
  type HorsePrepareCommand, type HorsePublicationResult, type HorseGalleryIntent, type HorseConfirmationSelection } from "./publication";
import { buildHorseOfferDraftSaveInput } from "../../../features/listing-create/model/horseOfferDraftSave";
import { prepareOwnerHorseDraftForm } from "../../../features/horse-offer-edit/model/ownerHorseDraftForm";
import { HorsePublicationTiming, type HorsePublicationTimingObserver } from "./horsePublicationTiming";
import type { HorsePublicationTimingOutcome } from "./horsePublicationTimingReport";
import { horsePublicationTimingEffects, horsePublicationTimingOutcome } from "./horsePublicationTimingEffects";
import { PublicationPhotoPreparationQueue } from "../../listing/model/publicationPhotoPreparationQueue";

export type HorseSelectedImage = Readonly<{imageId: string; isPrimary: boolean} | {file: Blob; isPrimary: boolean}>;
export type HorsePublicationStart = Readonly<{
  content: SaveMyHorseOfferDraftInput; expectedRevision: string | null;
  gallery: readonly HorseSelectedImage[]; confirmations: HorseConfirmationSelection;
  policySnapshot: readonly HorsePolicySnapshot[]; location?: OfferLocationCommand;
}>;
export type HorsePublicationJournal = PublicationImageJournal & {
  command: HorsePrepareCommand; attemptId: string | null; preparation: readonly PublicationFilePreparation[];
};
export type HorsePublicationPhase = "editing" | "busy" | "resume" | "needs_files" | "unknown" | "needs_attention" | "published" | "closed";
export type HorsePublicationView = Readonly<{
  phase: HorsePublicationPhase; message: string; result: HorsePublicationResult | null;
  confirmed: OwnerHorseOfferEditSnapshot | null; currentImage: number | null; intent: HorsePrepareCommand | null;
}>;
export type HorsePublicationDeps = {
  actor: PublicationActor; offerId: string | null; projectOrigin: string; storageOrigin?: string;
  readJournal: () => HorsePublicationJournal | null; writeJournal: (journal: HorsePublicationJournal) => void;
  clearJournal: () => void; withLock: <T>(work: () => Promise<T>) => Promise<T>;
  request: (action: string, body: object, signal: AbortSignal, timing?: HorsePublicationTimingObserver) => Promise<unknown>;
  putPart: (url: string, headers: Record<string, string>, bytes: Blob, signal: AbortSignal) => Promise<void>;
  uuid: () => string; digest: (bytes: Blob) => Promise<string>; preparePhoto?: PrepareListingPhoto;
  canAct: () => boolean;
  timingClock?: () => number;
  canObserveTiming?: () => boolean;
  /** Create-form local work only. Owner editing and recovery never warm photos. */
  canWarmPhoto?: (selected: Blob) => boolean;
};
const initial = (): HorsePublicationView => ({phase: "editing", message: "", result: null, confirmed: null, currentImage: null, intent: null});
const normalized = (value: unknown) => typeof value === "string" ? value.trim() || null : value;

/** A success message requires the committed horse and its ordered gallery, not
 * merely a successful HTTP request or an uploaded private object. */
export function horsePublicationReadbackMatches(command: HorsePrepareCommand, result: HorsePublicationResult,
  snapshot: OwnerHorseOfferEditSnapshot): boolean {
  const statusMatches = command.offerId === null ? snapshot.detail.status === "published"
    : ["published", "paused", "closed"].includes(snapshot.detail.status);
  if (!statusMatches || snapshot.detail.offerId !== result.horse_offer_id
    || snapshot.editRevision !== result.edit_revision || snapshot.detail.offerType !== command.content.offerType) return false;
  const form = prepareOwnerHorseDraftForm(snapshot.detail);
  if (!form) return false;
  const actual = {...buildHorseOfferDraftSaveInput(form), locationText: snapshot.detail.locationText,
    horseLat: snapshot.detail.horseLat, horseLng: snapshot.detail.horseLng};
  for (const key of Object.keys(command.content) as (keyof SaveMyHorseOfferDraftInput)[]) {
    if (key !== "offerId" && normalized(actual[key]) !== normalized(command.content[key])) return false;
  }
  const images = snapshot.detail.images;
  if (images.length !== command.gallery.length) return false;
  return command.gallery.every((expected, ordinal) => {
    const image = images[ordinal];
    if (!image || image.sortOrder !== ordinal || image.isPrimary !== expected.isPrimary) return false;
    if ("imageId" in expected) return image.id === expected.imageId;
    try {
      const path = new URL(image.originalUrl, "https://selqiro.invalid").pathname;
      return path === `/api/v2/horse-owner-media/${result.attempt_id}/${ordinal}`
        || path === `/api/v2/horse-media/${result.attempt_id}/${ordinal}`;
    } catch { return false; }
  });
}

/** One immutable create/update intent. An uncertain PUT is verified, never sent
 * again. A lost prepare is reconciled by request key before any retry. */
export class HorsePublicationSession {
  private abort = new AbortController();
  private operation: Promise<void> | null = null;
  private listeners = new Set<() => void>();
  private files = new Map<string, Blob>();
  private terminal: string | null = null;
  private readonly uploadOrigin: string;
  private readonly timing: HorsePublicationTiming;
  private readonly effects: ReturnType<typeof horsePublicationTimingEffects>;
  private readonly photoPreparation: PublicationPhotoPreparationQueue;
  private preparationObserver: ReturnType<HorsePublicationTiming["capturePhotoPreparation"]>;
  private capturingPhotos = false;
  private timingRequestKey: string | null = null;
  private view: HorsePublicationView = initial();
  constructor(private readonly deps: HorsePublicationDeps) {
    this.uploadOrigin = publicationImageUploadOrigin(deps.projectOrigin, deps.storageOrigin);
    this.timing = new HorsePublicationTiming(deps.timingClock);
    this.effects = horsePublicationTimingEffects(deps, this.timing);
    this.photoPreparation = new PublicationPhotoPreparationQueue({...deps, digest: this.effects.digest},
      {createTrace: this.timing.createPhotoPreparationTrace}, selected => {
        this.check();
        return this.capturingPhotos || !!this.operation || !!this.deps.canWarmPhoto?.(selected);
      });
  }
  getSnapshot = () => this.view;
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  getTimingSnapshot = () => this.timing.getSnapshot();
  subscribeTiming = (listener: () => void) => this.timing.subscribe(listener);
  /** The create action calls this before content/submission capture. Direct
   * session callers use the same fallback boundary. Existing segments retain
   * their first owner, so nested start/resume cannot replace or finish them. */
  beginTiming(action: "start" | "resume", selected: readonly Blob[] = []): (outcome?: HorsePublicationTimingOutcome) => void {
    if (this.operation || this.abort.signal.aborted || this.timing.isActive()) return () => {};
    try {if (this.deps.canObserveTiming && !this.deps.canObserveTiming()) return () => {};} catch {return () => {};}
    let finish: (outcome: HorsePublicationTimingOutcome) => void = () => {};
    try {
      finish = this.timing.begin(action); this.timingRequestKey = null;
      this.preparationObserver = action === "start" ? this.timing.capturePhotoPreparation(
        this.deps.offerId === null ? this.photoPreparation.inspect(selected) : {atStart: {
          selected: selected.length, ready: 0, working: 0, queued: 0, failed: 0, untracked: selected.length,
        }, traces: [], limited: false}) : undefined;
    } catch { /* Optional evidence cannot control capture or publication. */ }
    return outcome => {try {
      if (this.deps.canObserveTiming && !this.deps.canObserveTiming()) {this.clearTiming(); return;}
      finish(outcome ?? horsePublicationTimingOutcome(this.view, () => !this.abort.signal.aborted && this.deps.canAct()));}
      catch { /* Preserve the original outcome. */ }};
  }
  private finishTimingOperation(operation: Promise<void>, finish: () => void) {
    void operation.then(finish, finish); return operation;
  }
  private clearTiming() {this.timing.clear(); this.preparationObserver = undefined; this.timingRequestKey = null;}
  invalidate() { this.abort.abort(); this.timing.invalidate(); this.preparationObserver = undefined;
    this.photoPreparation.clear(); this.files.clear(); this.listeners.clear(); }
  warmPhotos(selected: readonly Blob[]): void {
    if (this.deps.offerId !== null || this.operation || this.view.phase !== "editing" || this.hasJournal()) return;
    try {
      this.check();
      if (!selected.every(file => this.deps.canWarmPhoto?.(file))) {this.photoPreparation.clear(); return;}
      this.photoPreparation.warm(selected);
    } catch { this.photoPreparation.clear(); }
  }
  /** Clear optional work when the form becomes inactive; an explicit immutable
   * publication keeps its captured queue until it finishes. */
  pausePhotoPreparation(): void {
    if (!this.operation && this.view.phase === "editing") this.photoPreparation.clear();
  }
  private change(patch: Partial<HorsePublicationView>) {
    this.view = Object.freeze({...this.view, ...patch}); for (const fn of this.listeners) fn();
  }
  private check = () => { if (this.abort.signal.aborted || !this.deps.canAct()) throw new Error("context_changed"); };
  private journal(): HorsePublicationJournal {
    const j = this.deps.readJournal();
    if (!j || j.version !== 1 || !isUploadUuid(j.requestKey) || (j.attemptId !== null && !isUploadUuid(j.attemptId))
      || !Array.isArray(j.dispatched) || j.dispatched.length > 10 || !j.dispatched.every(isUploadUuid)
      || new Set(j.dispatched).size !== j.dispatched.length) throw new Error("journal_missing");
    const command = bindHorsePrepare(j.command, this.deps.actor, this.deps.offerId);
    if (command.requestKey !== j.requestKey) throw new Error("journal_missing");
    const preparation = bindFilePreparations(j.preparation);
    const images = command.gallery.filter(image => "clientFileId" in image);
    if (preparation.length !== images.length || images.some(image => !("clientFileId" in image)
      || !preparation.some(p => preparationMatchesUpload(p, image.clientFileId, image.byteLength, image.sha256)))) throw new Error("journal_missing");
    if (this.timingRequestKey && this.timingRequestKey !== j.requestKey) this.clearTiming();
    return {...j, command, preparation};
  }
  private hasJournal() { try { return this.deps.readJournal() !== null; } catch { return true; } }
  /** Only a fresh create form may adopt an optional profile locality. A journal
   * appearing in another tab blocks a late hint before its storage event runs. */
  canPrefillLocation(): boolean {
    if (this.deps.offerId !== null || this.view.phase !== "editing" || this.view.intent !== null || this.hasJournal()) return false;
    try {this.check(); return true;} catch {return false;}
  }
  private scope(j: HorsePublicationJournal) { return {expectedUserId: this.deps.actor.userId,
    expectedIdentityId: this.deps.actor.identityId, requestKey: j.requestKey, attemptId: j.attemptId}; }
  private async readResult(value: unknown, j: HorsePublicationJournal) {
    this.check();
    if (this.timing.isActive() && !this.timingRequestKey) this.timingRequestKey = j.requestKey;
    const result = bindHorsePublicationResult(value, j.command, j.attemptId);
    if (result.attempt_id && !j.attemptId) {
      const latest = this.journal(); if (latest.requestKey !== j.requestKey) throw new Error("context_changed");
      this.effects.writeJournal({...latest, attemptId: result.attempt_id});
    }
    this.change({result, intent: j.command});
    if (result.state === "published") {
      const data = await this.effects.request("owner-read", {expectedUserId: this.deps.actor.userId,
        expectedIdentityId: this.deps.actor.identityId, offerId: result.horse_offer_id}, this.abort.signal);
      this.check();
      const confirmed = bindHorseOwnerSnapshot(data, this.deps.actor, result.horse_offer_id!);
      if (!confirmed || BigInt(confirmed.editRevision) < BigInt(result.edit_revision!)) throw new Error("outcome_unknown");
      const later = BigInt(confirmed.editRevision) > BigInt(result.edit_revision!);
      if (!later && !horsePublicationReadbackMatches(j.command, result, confirmed)) throw new Error("outcome_unknown");
      this.terminal = j.requestKey;
      this.change({phase: "published", message: later ? "changedAfterSave" : j.command.offerId ? "changesSaved" : "published",
        confirmed, currentImage: null});
    } else if (result.state === "cancelled") {
      this.terminal = j.requestKey; this.change({phase: "closed", message: "cancelled", currentImage: null});
    }
    return result;
  }
  private run(work: () => Promise<void>, total = false): Promise<void> {
    if (this.operation) return this.operation;
    if (this.abort.signal.aborted) return Promise.resolve();
    this.change({phase: "busy", message: "checking", currentImage: null});
    const operation = Promise.resolve().then(() => this.deps.withLock(async () => {
      this.check(); await (total ? measurePhotoTask("total", work) : work());
    })).catch(error => {
      if (this.abort.signal.aborted) return;
      const code = error instanceof Error ? error.message : "outcome_unknown";
      const messages: Record<string, string> = {files_required: "samePhotos", image_rejected: "imageRejected",
        image_processor_unavailable: "imageUnavailable", photo_preparation_changed: "samePhotos",
        revision_conflict: "conflict", details_rejected: "rejected", location_reselect: "locationReselect", context_changed: "contextChanged",
        temporarily_limited: "limited", storage_limited: "storageLimited", policies_changed: "policiesChanged", busy_elsewhere: "busyElsewhere", confirmations_required: "confirmationsRequired",
        policies_required: "policiesRequired", details_invalid: "checkDetails", images_invalid: "checkImages"};
      const phase = !this.hasJournal() ? "editing" : code === "files_required" ? "needs_files"
        : ["image_rejected", "image_processor_unavailable", "photo_preparation_changed", "revision_conflict", "details_rejected", "location_reselect", "policies_changed"].includes(code)
          ? "needs_attention" : "unknown";
      this.change({phase, message: messages[code] || (this.hasJournal() ? "unknown" : "checkDetails"), currentImage: null});
    });
    this.operation = operation.finally(() => { this.operation = null; }); return this.operation;
  }
  inspect = (): Promise<void> => {
    if (this.operation) return this.operation;
    if (!this.hasJournal()) {
      // Another tab may retire the same completed edit while its verified
      // snapshot is still being adopted here. Keep the handoff observable.
      if (this.deps.offerId && this.view.phase === "published" && this.view.confirmed) return Promise.resolve();
      this.clearTiming(); this.change(initial()); return Promise.resolve();
    }
    this.photoPreparation.clear();
    return this.run(async () => {
      const j = this.journal();
      const result = await this.readResult(await this.effects.request("status", this.scope(j), this.abort.signal), j);
      if (["prepared", "not_found"].includes(result.state)) this.change({phase: "resume", message: "resume"});
    });
  };
  start(input: HorsePublicationStart, onIntentCreated?: (key: string) => void): Promise<void> {
    if (this.operation) return this.operation;
    let selected: Blob[] = [];
    try {selected = input.gallery.filter(image => "file" in image).map(image => (image as {file: Blob}).file);}
    catch { /* The established capture boundary below owns invalid input. */ }
    const finishTiming = this.beginTiming("start", selected);
    // Capture every scalar and Blob synchronously, before the cross-tab lock.
    let captured: HorsePublicationStart;
    try {
      if (!Array.isArray(input.gallery) || input.gallery.length > 10
        || Object.keys(input.gallery).length !== input.gallery.length
        || Object.keys(input.gallery).some((key, index) => key !== String(index))) throw new Error("images_invalid");
      captured = {...JSON.parse(JSON.stringify({...input, gallery: []})), gallery: input.gallery.map(image => {
        if ("imageId" in image) return {...image};
        if (!(image.file instanceof Blob) || image.file.size < 1 || image.file.size > 25 * 1024 * 1024) throw new Error("images_invalid");
        return {file: image.file.slice(0, image.file.size, image.file.type), isPrimary: image.isPrimary};
      })};
      if (captured.gallery.length > 10 || captured.gallery.reduce((n, image) => n + ("file" in image ? image.file.size : 0), 0) > 100 * 1024 * 1024)
        throw new Error("images_invalid");
      if (this.deps.offerId === null && !this.hasJournal()) {
        // Consume this queue's immutable snapshot, not an unrelated Blob slice
        // which would repeat the codec work. Preserve mixed-gallery ordering.
        this.capturingPhotos = true;
        const snapshots = this.photoPreparation.capture(selected, this.preparationObserver);
        let next = 0;
        captured = {...captured, gallery: captured.gallery.map(image => "file" in image
          ? {file: snapshots[next++], isPrimary: image.isPrimary} : image)};
      }
    } catch { this.change({message: "checkImages"}); finishTiming("refused"); return Promise.resolve(); }
    finally { this.capturingPhotos = false; }
    return this.finishTimingOperation(this.run(async () => {
      if (this.hasJournal()) {
        this.photoPreparation.clear();
        const j = this.journal(), result = await this.readResult(await this.effects.request("status", this.scope(j), this.abort.signal), j);
        if (["prepared", "not_found"].includes(result.state)) this.change({phase: "resume", message: "resume"}); return;
      }
      const requestKey = this.deps.uuid(), preparation: PublicationFilePreparation[] = [], gallery: HorseGalleryIntent[] = [];
      for (const image of captured.gallery) {
        if ("imageId" in image) { gallery.push(image); continue; }
        this.change({message: "preparingPhotos"});
        const prepared = await this.timing.measure("preparation", () => this.deps.offerId === null
          ? this.photoPreparation.prepare(image.file, this.deps.uuid(), {signal: this.abort.signal, checkContext: this.check})
          : preparePublicationFile(image.file, this.deps.uuid(), {...this.deps, digest: this.effects.digest,
            preparePhoto: this.effects.preparePhoto}, {signal: this.abort.signal, checkContext: this.check}));
        this.check(); this.timing.prepared(image.file.size, prepared.bytes.size); preparation.push(prepared.preparation); this.files.set(prepared.preparation.clientFileId, prepared.bytes);
        gallery.push({clientFileId: prepared.preparation.clientFileId, byteLength: prepared.preparation.uploadBytes,
          sha256: prepared.preparation.uploadSha256, isPrimary: image.isPrimary});
      }
      const command = bindHorsePrepare({expectedUserId: this.deps.actor.userId, expectedIdentityId: this.deps.actor.identityId,
        requestKey, offerId: this.deps.offerId, expectedRevision: captured.expectedRevision,
        content: captured.content, gallery, confirmations: captured.confirmations, policySnapshot: captured.policySnapshot,
        ...(captured.location ? {location: captured.location} : {})}, this.deps.actor, this.deps.offerId);
      const j: HorsePublicationJournal = {version: 1, requestKey, dispatched: [], command, attemptId: null, preparation};
      this.effects.writeJournal(j); this.timingRequestKey = j.requestKey; // Exact content/policies and byte proofs BEFORE any server mutation.
      this.change({intent: j.command});
      onIntentCreated?.(requestKey); this.check();
      const result = await this.readResult(await this.effects.request("prepare", command, this.abort.signal), j);
      if (result.state === "prepared") await this.complete(this.journal(), result);
    }, true), () => finishTiming());
  }
  resume = (selected: readonly Blob[] = []): Promise<void> => {
    const finishTiming = this.beginTiming("resume");
    let captured: Blob[];
    try {
      captured = Array.from(selected, file => {
        if (!(file instanceof Blob) || !file.size || file.size > 25 * 1024 * 1024) throw new Error("images_invalid");
        return file.slice(0, file.size, file.type);
      });
      if (captured.length > 10) throw new Error("images_invalid");
    } catch { this.change({message: "checkImages"}); finishTiming("refused"); return Promise.resolve(); }
    return this.finishTimingOperation(this.run(async () => {
      this.photoPreparation.clear();
      await this.photoPreparation.waitForIdle({signal: this.abort.signal, checkContext: this.check}); this.check();
      let j = this.journal();
      let result = await this.readResult(await this.effects.request("status", this.scope(j), this.abort.signal), j);
      if (result.state === "not_found") {
        // Same immutable request; cancelled intents have durable tombstones and
        // cannot be resurrected by this explicit reconciliation path.
        result = await this.readResult(await this.effects.request("prepare", j.command, this.abort.signal), j);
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
            {...this.deps, digest: this.effects.digest, preparePhoto: this.effects.preparePhoto},
            {signal: this.abort.signal, checkContext: this.check}, hash)); this.check();
          this.timing.prepared(bytes.size, prepared.size); this.files.set(slot.client_file_id, prepared);
        }
      }
      await this.complete(j, result);
    }, true), () => finishTiming());
  };
  private async complete(j: HorsePublicationJournal, result: HorsePublicationResult) {
    for (const slot of result.slots) {
      this.change({message: "checkingPhoto", currentImage: slot.ordinal + 1});
      await completePublicationImage({actor: this.deps.actor, attemptId: result.attempt_id!, requestKey: j.requestKey,
        slot, uploadOrigin: this.uploadOrigin, signal: this.abort.signal}, {
        readJournal: () => this.journal(), writeJournal: value => {
          const latest = this.journal(); if (latest.requestKey !== value.requestKey) throw new Error("context_changed");
          this.effects.writeJournal({...latest, dispatched: value.dispatched});
        }, readBytes: () => this.files.get(slot.client_file_id), request: this.effects.request, putPart: this.effects.putPart,
        checkContext: this.check, onUpload: () => this.change({message: "uploadingPhoto"}),
      }); this.check();
    }
    this.change({message: "confirming", currentImage: null});
    await this.readResult(await this.effects.request("publish", this.scope(this.journal()), this.abort.signal), this.journal());
  }
  cancel = (): Promise<void> => this.run(async () => {
    this.photoPreparation.clear();
    const j = this.journal();
    const result = await this.readResult(await this.effects.request("cancel", this.scope(j), this.abort.signal), j);
    if (!["cancelled", "published"].includes(result.state)) throw new Error("outcome_unknown");
  });
  /** The owner editor acknowledges the verified snapshot only after its form
   * and revision are ready together (or it has preserved an unrelated draft).
   * Published is emitted before run() releases its lock, so await that operation
   * instead of dropping this handoff like a manual reset during busy work. */
  finishEdit = async (confirmed: OwnerHorseOfferEditSnapshot, preserveDraft = false): Promise<void> => {
    const expected = this.terminal, intent = this.view.intent, result = this.view.result;
    if (!this.deps.offerId || !expected || !intent || !result || this.view.phase !== "published"
      || this.view.confirmed !== confirmed || result.state !== "published") return;
    if (this.operation) await this.operation;
    if (this.abort.signal.aborted || this.terminal !== expected || this.view.phase !== "published"
      || this.view.confirmed !== confirmed || this.view.intent !== intent || this.view.result !== result) return;
    const message = preserveDraft ? "savedElsewhere" : this.view.message;
    return this.run(async () => {
      // Only this exact terminal intent can be retired. A later tab's request
      // must remain available for reconciliation, even if it targets this horse.
      if (this.terminal !== expected || this.view.confirmed !== confirmed
        || this.view.intent !== intent || this.view.result !== result) throw new Error("context_changed");
      if (this.deps.readJournal() !== null) {
        const journal = this.journal();
        if (journal.requestKey !== expected || journal.attemptId !== result.attempt_id
          || JSON.stringify(journal.command) !== JSON.stringify(intent)) throw new Error("context_changed");
        this.deps.clearJournal();
      }
      this.files.clear(); this.photoPreparation.clear(); this.terminal = null;
      this.change({...initial(), message});
    });
  };
  reset = (onReset?: (key: string) => void): Promise<void> => {
    if (this.operation || !this.terminal || !["published", "closed"].includes(this.view.phase)) return Promise.resolve();
    const expected = this.terminal;
    return this.run(async () => {
      const j = this.journal(); if (j.requestKey !== expected) throw new Error("context_changed");
      this.deps.clearJournal(); this.clearTiming(); this.files.clear(); this.photoPreparation.clear(); this.terminal = null; onReset?.(expected); this.change(initial());
    });
  };
}
