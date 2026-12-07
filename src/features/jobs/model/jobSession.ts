import { jobClient } from "../../../entities/job/api/jobClient";
import { parseJobIntent } from "../../../entities/job/model/jobIntent";
import { sameJobValue } from "../../../entities/job/model/jobContent";
import { JobError, type JobActor, type JobContent, type JobIntent, type OwnerJob, type ShownJobPolicy } from "../../../entities/job/model/types";
import { hasJobLocation, type JobWriteResult, type OwnerJobWithLocation } from "../../../entities/job/model/jobLocation";
import type { SelectedLocation } from "../../../entities/location/model/location";
import type { OfferLocationCommand } from "../../../entities/location/model/offerLocation";
import { parseJobPending, type JobPending, type JobPendingStore } from "./jobPending";
import type { JobMessageKey } from "./jobMessages";
import { parseJobMutation } from "../../../entities/job/model/jobParsers";
import { bindEditableDraftBinding, type EditableDraftBinding } from "../../../shared/drafts/editableDraftStore";

export type JobSessionView = Readonly<{phase: "editing" | "writing" | "checking" | "uncertain" | "retryable" | "continue" | "published" | "blocked" | "retired";
  job: OwnerJob | null; location?: SelectedLocation | null; pending: JobIntent | null; message: JobMessageKey | null; completion: number;
  createGeneration?: number; resetting?: boolean}>;
type Client = Omit<typeof jobClient, "ownerLocation"> & Partial<Pick<typeof jobClient, "ownerLocation">>;
type Options = {actor: JobActor; scope: string; initial?: OwnerJob | null; store: JobPendingStore;
  initialLocation?: SelectedLocation | null; token?: () => string | null;
  canAct: () => boolean; signal: () => AbortSignal | null; client?: Client; uuid?: () => string};

/** One immutable intent at a time. Receipt reads never dispatch a write. */
export class JobSession {
  private view: JobSessionView;
  private work: JobPending | null = null;
  private listeners = new Set<() => void>();
  private live = true;
  private ticket = 0;
  private restoredChecked = false;
  private client: Client;
  constructor(private readonly options: Options) {
    this.client = options.client ?? jobClient;
    this.view = {phase: "editing", job: options.initial ?? null, location: options.initialLocation ?? null, pending: null, message: null, completion: 0};
    try {this.work = parseJobPending(options.store.read(), options.actor, options.scope);
      if (this.work?.confirmedPublication) this.view = {...this.view, phase: "published", job: this.work.confirmedPublication.job, message: "publicationRecorded"};
      else if (this.work?.intent) this.view = {...this.view, phase: this.work.reselectionRequired ? "editing" : "uncertain",
        pending: this.work.intent, message: this.work.reselectionRequired ? "selectionExpired" : "pendingAction"};
    } catch {this.view = {...this.view, phase: "blocked", message: "storageError"};}
  }
  getSnapshot = () => this.view;
  getActor = () => this.options.actor;
  isCreate = () => this.options.scope === "new";
  canUseDraft = () => this.live && this.options.canAct();
  hasRecovery = () => !!this.work?.intent;
  getEditorBinding = () => this.work?.editorBinding;
  canStoreCreateDraft = () => this.isCreate() && this.canEditContent() && !this.view.job;
  canEditContent = () => this.live && this.options.canAct() && this.view.phase === "editing";
  canRememberCurrency = () => this.canEditContent() && this.options.scope === "new" && !this.view.job;
  canPrefillLocation = () => this.live && this.options.canAct() && this.options.scope === "new" && !this.work && !this.view.job && this.view.phase === "editing";
  needsLocationReselection(location?: OfferLocationCommand) {
    const previous = this.work?.intent;
    return !!this.work?.reselectionRequired && (!location || location.action === "select" && previous?.operation === "save"
      && previous.input.location?.action === "select" && location.selection.proof === previous.input.location.selection.proof);
  }
  subscribe = (listener: () => void) => {this.listeners.add(listener); return () => {this.listeners.delete(listener);};};
  getJobId = () => this.work?.jobId ?? this.view.job?.job_id ?? (this.options.scope === "new" ? null : this.options.scope);
  private emit(patch: Partial<JobSessionView>) {if (!this.live) return; this.view = Object.freeze({...this.view, ...patch}); for (const fn of this.listeners) fn();}
  private current(ticket: number) {return this.live && ticket === this.ticket && this.options.canAct();}
  private persist(work: JobPending | null) {
    try {if (work) this.options.store.write(work); else this.options.store.clear(); this.work = work; return true;}
    catch {this.emit({phase: "blocked", message: "storageError"}); return false;}
  }
  private intent(request: Omit<JobIntent, "actor" | "requestKey">, key?: string): JobIntent {
    return parseJobIntent({...request, actor: this.options.actor, requestKey: key ?? (this.options.uuid ?? (() => crypto.randomUUID()))()}, this.options.actor);
  }
  /** A same-identity focus check retains the draft and pending action, and hides late completions. */
  suspend() {++this.ticket;
    if (this.view.resetting) this.emit({resetting: false});
    if (["writing", "checking"].includes(this.view.phase)) this.emit({phase: this.work?.intent ? "uncertain" : "blocked", message: "unknown"});}
  adopt(job: OwnerJob, location: SelectedLocation | null = null) {
    if (!this.live || this.view.phase === "published" || job.actor_user_id !== this.options.actor.userId || job.identity_id !== this.options.actor.identityId) return;
    this.emit({job, location});
  }
  private async owner(id: string, signal: AbortSignal): Promise<OwnerJobWithLocation> {
    if (this.client.ownerLocation) return this.client.ownerLocation(this.options.actor, id, signal);
    return {job: await this.client.owner(this.options.actor, id, signal), location: null};
  }
  async reload() {
    if (!this.live || !this.options.canAct() || ["writing", "checking", "published"].includes(this.view.phase)) return;
    if (this.work?.intent) {if (!this.work.reselectionRequired) await this.check(); return;}
    const id = this.getJobId(), signal = this.options.signal(); if (!signal) return;
    if (!id) {this.emit({phase: "editing", message: null}); return;}
    const ticket = ++this.ticket; this.emit({phase: "checking", message: "checking"});
    try {const current = await this.owner(id, signal);
      if (this.current(ticket)) this.emit({...current, phase: "editing", message: null, completion: this.view.completion + 1});
    } catch (error) {if (this.current(ticket)) this.emit({phase: "blocked", message: error instanceof JobError && error.kind === "forbidden" ? "forbidden" : "loadError"});}
  }
  async submit(content: JobContent, policies: readonly ShownJobPolicy[], location?: OfferLocationCommand, editorBinding?: EditableDraftBinding) {
    if (!this.live || !this.options.canAct() || this.view.phase !== "editing" || this.work?.intent && !this.work.reselectionRequired) return;
    if (this.needsLocationReselection(location)) {this.emit({message: "selectionExpired"}); return;}
    const job = this.view.job, firstPublication = !job || job.status === "draft";
    if (!policies.length) {this.emit({message: "policyChanged"}); return;}
    const intent = this.intent({operation: "save", input: {job_id: job?.job_id ?? this.getJobId(), expected_revision: job?.edit_revision ?? null,
      content, policy_snapshot: firstPublication ? [] : policies, ...(location === undefined ? {} : {location})}});
    const next = firstPublication ? {requestKey: (this.options.uuid ?? (() => crypto.randomUUID()))(), policies} : null;
    await this.start(intent, next, editorBinding);
  }
  async status(status: "published" | "paused" | "closed") {
    const job = this.view.job;
    if (!job || job.status === "draft" || job.status === status || this.view.phase !== "editing" || this.work?.intent) return;
    await this.start(this.intent({operation: "status", input: {job_id: job.job_id, expected_revision: job.edit_revision, expected_status: job.status, status}}), null);
  }
  async renew() {
    const job = this.view.job;
    if (!job || !job.active_until || job.status === "draft" || this.view.phase !== "editing" || this.work?.intent) return;
    await this.start(this.intent({operation: "renew", input: {job_id: job.job_id, expected_revision: job.edit_revision, expected_active_until: job.active_until}}), null);
  }
  private async start(intent: JobIntent, publishNext: JobPending["publishNext"], editorBinding?: EditableDraftBinding) {
    if (!this.live || !this.options.canAct() || this.view.phase !== "editing") return;
    const capturedBinding = editorBinding ?? this.work?.editorBinding;
    const binding = capturedBinding && this.isCreate() ? bindEditableDraftBinding(capturedBinding) : undefined;
    const work: JobPending = {version: binding ? 3 : hasJobLocation(intent) ? 2 : 1, actor: this.options.actor, scope: this.options.scope,
      jobId: this.getJobId(), intent, publishNext, ...(binding ? {editorBinding: binding} : {})};
    if (!this.persist(work)) return;
    this.emit({pending: intent}); await this.dispatch(true);
  }
  private async dispatch(continueImmediately: boolean) {
    const intent = this.work?.intent, signal = this.options.signal();
    if (!this.live || !this.options.canAct() || !intent || !signal || this.work?.reselectionRequired) return;
    const ticket = ++this.ticket; let acknowledged = false; this.emit({phase: "writing", message: "saving"});
    try {const result = await this.client.write(intent, signal, this.options.token?.() ?? null); acknowledged = true;
      if (this.current(ticket)) await this.accept(result, continueImmediately, ticket, signal);
    } catch (error) {
      if (!this.current(ticket)) return;
      const known = !acknowledged && error instanceof JobError && error.kind !== "unknown";
      if (known) {
        if (error.kind === "selectionExpired" && this.work && intent.operation === "save" && intent.input.location?.action === "select") {
          if (this.persist({...this.work, version: this.work.editorBinding ? 3 : 2, reselectionRequired: true}))
            this.emit({pending: intent, phase: "editing", message: "selectionExpired"});
          return;
        }
        const retained = this.getJobId();
        const editorBinding = this.work?.editorBinding;
        if (!this.persist(retained && this.options.scope === "new" ? {version: editorBinding ? 3 : 1, actor: this.options.actor, scope: "new", jobId: retained,
          intent: null, publishNext: null, ...(editorBinding ? {editorBinding} : {})} : null)) return;
        this.emit({pending: null, phase: error.kind === "conflict" || error.kind === "forbidden" ? "blocked" : "editing", message: error.kind === "policy" ? "policyChanged" : error.kind});
      } else this.emit({phase: "uncertain", message: "unknown"});
    }
  }
  private async accept(result: JobWriteResult, continueImmediately: boolean, ticket: number, signal: AbortSignal) {
    const saved = this.work; if (!saved?.intent) return;
    if (saved.publishNext) {
      const next = this.intent({operation: "publish", input: {job_id: result.job.job_id, expected_revision: result.job.edit_revision,
        policy_snapshot: saved.publishNext.policies}}, saved.publishNext.requestKey);
      if (!this.persist({...saved, jobId: result.job.job_id, intent: next, publishNext: null})) return;
      this.emit({job: result.job, ...(result.schema_version === 2 ? {location: result.location} : {}), pending: next, phase: "continue", message: "continuePublish"});
      if (continueImmediately) await this.dispatch(true);
      return;
    }
    if (saved.intent.operation === "publish" && this.isCreate()) {
      this.rememberPublication(result, saved); return;
    }
    // The receipt is historical. Only a separate owner read supplies current details.
    const current = await this.owner(result.job.job_id, signal);
    if (!this.current(ticket)) return;
    if (!this.persist(null)) return;
    const exact = current.job.edit_revision === result.job.edit_revision && sameJobValue(current.job.content, result.job.content) && current.job.status === result.job.status
      && (result.schema_version === 1 || sameJobValue(current.location, result.location));
    this.emit({...current, pending: null, phase: "editing", completion: this.view.completion + 1,
      message: !exact ? "changedElsewhere" : !result.changed ? "nothingChanged" : result.operation === "publish" ? "published" : result.operation === "renew" ? "renewed" : result.operation === "status" ? "stateChanged" : "saved"});
  }
  /** This observation proves the named publication happened. It does not
   * supply current edit authority or promise perpetual public visibility. */
  private rememberPublication(result: JobWriteResult, saved: JobPending) {
    if (saved.intent?.operation !== "publish") return;
    const confirmedPublication = parseJobMutation(result, saved.intent);
    const confirmed: JobPending = {...saved, version: 3, confirmedPublication};
    let mayCache = false;
    try {
      const current = parseJobPending(this.options.store.read(), this.options.actor, this.options.scope);
      // Never replace another action, including one created during an await.
      if (current && (!sameJobValue(current.intent, saved.intent)
        || !sameJobValue(current.editorBinding ?? null, saved.editorBinding ?? null))) {this.emit({phase: "blocked", message: "storageError"}); return;}
      mayCache = current !== null;
    } catch { /* The verified in-memory result survives unavailable local storage. */ }
    if (mayCache) {try {this.options.store.write(confirmed);} catch { /* Keep the server confirmation. */ }}
    this.work = confirmed;
    this.emit({job: confirmedPublication.job, pending: null, phase: "published", message: "published"});
  }
  /** At most one automatic read per mounted recovery session; never a write. */
  async restore() {
    if (this.restoredChecked || !this.options.canAct() || !this.work?.intent || this.work.confirmedPublication
      || this.work.reselectionRequired || !["uncertain", "retryable"].includes(this.view.phase)) return;
    this.restoredChecked = true; await this.check();
  }
  /** Clearing a known completed local action is separate from changing SQL.
   * A captured editable revision is retired before the exact action is cleared. */
  async next(retireDraft: (binding: EditableDraftBinding) => Promise<void>): Promise<boolean> {
    const saved = this.work;
    if (!this.isCreate() || !this.live || !this.options.canAct() || this.view.phase !== "published"
      || this.view.resetting || !saved?.confirmedPublication || saved.intent?.operation !== "publish") return false;
    const ticket = ++this.ticket;
    const sameSaved = () => {
      const current = parseJobPending(this.options.store.read(), this.options.actor, this.options.scope);
      return current === null || !!current.intent && sameJobValue(current.intent, saved.intent)
        && sameJobValue(current.editorBinding ?? null, saved.editorBinding ?? null);
    };
    this.emit({resetting: true});
    try {
      if (!sameSaved()) throw new Error("job_storage_changed");
      if (saved.editorBinding) await retireDraft(saved.editorBinding);
      if (!this.current(ticket)) return false;
      // Retirement can await IndexedDB. A later action must still win.
      if (!sameSaved()) throw new Error("job_storage_changed");
      this.options.store.clear(); this.work = null; this.restoredChecked = false;
      this.emit({phase: "editing", job: null, location: null, pending: null, message: null, resetting: false,
        completion: this.view.completion + 1, createGeneration: (this.view.createGeneration ?? 0) + 1});
      return true;
    } catch {if (this.current(ticket)) this.emit({message: "nextDraftError"}); return false;}
    finally {if (this.current(ticket)) this.emit({resetting: false});}
  }
  async check() {
    const intent = this.work?.intent, signal = this.options.signal();
    if (!this.live || !this.options.canAct() || !intent || !signal || this.work?.reselectionRequired || ["writing", "checking", "published"].includes(this.view.phase)) return;
    const ticket = ++this.ticket; this.emit({phase: "checking", message: "checking"});
    try {const receipt = await this.client.receipt(intent, signal);
      if (!this.current(ticket)) return;
      if (receipt.found && receipt.result) await this.accept(receipt.result, false, ticket, signal);
      else this.emit({phase: "retryable", message: "notFoundRequest"});
    } catch {if (this.current(ticket)) this.emit({phase: "uncertain", message: "unknownRead"});}
  }
  async retrySame() {if (["retryable", "continue"].includes(this.view.phase)) await this.dispatch(false);}
  retire() {if (!this.live) return; ++this.ticket; this.emit({phase: "retired", job: null, location: null, pending: null, message: "forbidden"}); this.live = false;}
}
