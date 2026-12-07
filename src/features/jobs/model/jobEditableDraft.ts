import type { JobActor } from "../../../entities/job/model/types";
import { parseOfferLocationSuggestion, type OfferLocationDraft } from "../../../entities/location/model/offerLocation";
import { parseSelectedLocation } from "../../../entities/location/model/location";
import { bindEditableDraftBinding, createEditableDraftStore, type EditableDraftBinding,
  type EditableDraftData, type EditableDraftStore } from "../../../shared/drafts/editableDraftStore";
import { EMPTY_JOB_FORM, type JobForm } from "./jobForm";

export type JobEditableValue = Readonly<{form: JobForm; location: OfferLocationDraft}>;
type DraftStatus = "loading" | "ready" | "saving" | "saved" | "unavailable" | "conflict";
export type JobEditableDraftView = Readonly<{ready: boolean; initial: JobEditableValue | null; status: DraftStatus}>;
const fail = (): never => {throw new Error("editable_draft_unavailable");};
const exact = (value: unknown, keys: readonly string[]): Record<string, unknown> => {
  if (!value || typeof value !== "object" || Array.isArray(value)
    || Object.keys(value).length !== keys.length || Object.keys(value).some(key => !keys.includes(key))) return fail();
  return value as Record<string, unknown>;
};
const text = (value: unknown, max: number): string => typeof value === "string" && value.length <= max ? value : fail();
const country = (value: unknown): string | null => value === null || typeof value === "string" && /^[A-Z]{2}$/.test(value) ? value : fail();
function parseValue(value: unknown): JobEditableValue {
  const saved = exact(value, ["version", "form", "location"]);
  if (saved.version !== 1) return fail();
  const rawForm = exact(saved.form, Object.keys(EMPTY_JOB_FORM));
  // Keep the user's 13 raw strings, including an incomplete pay entry. Only
  // the existing submit parser decides whether they form publishable content.
  const form = Object.fromEntries(Object.entries(rawForm).map(([key, value]) => [key, text(value, key === "description" ? 65536 : 4096)])) as JobForm;
  const r = exact(saved.location, ["countryCode", "countryQuery", "placeQuery", "mode", "selection", "savedLocation", "initialized", "baseline"]);
  const base = exact(r.baseline, ["countryCode", "countryQuery", "placeQuery"]);
  if (!["keep", "editing", "select", "clear"].includes(String(r.mode)) || typeof r.initialized !== "boolean") return fail();
  const selection = r.selection === null ? null : parseOfferLocationSuggestion(r.selection);
  const savedLocation = r.savedLocation === null ? null : parseSelectedLocation(r.savedLocation);
  if (r.savedLocation !== null && !savedLocation || r.mode === "select" && !selection) return fail();
  const location: OfferLocationDraft = Object.freeze({countryCode: country(r.countryCode), countryQuery: text(r.countryQuery, 256),
    placeQuery: text(r.placeQuery, 256), mode: r.mode as OfferLocationDraft["mode"], selection, savedLocation, initialized: r.initialized,
    baseline: Object.freeze({countryCode: country(base.countryCode), countryQuery: text(base.countryQuery, 256), placeQuery: text(base.placeQuery, 256)})});
  return Object.freeze({form: Object.freeze(form), location});
}
export function captureJobEditableDraft(value: JobEditableValue, binding: EditableDraftBinding): EditableDraftData {
  const captured = parseValue({version: 1, ...value});
  return Object.freeze({...bindEditableDraftBinding(binding), fields: JSON.stringify({version: 1, ...captured}), photos: []});
}
export function restoreJobEditableDraft(value: EditableDraftData): JobEditableValue {
  bindEditableDraftBinding({draftId: value.draftId, contentRevision: value.contentRevision});
  if (value.photos.length || value.fields.length > 131072) return fail();
  return parseValue(JSON.parse(value.fields));
}
const sameBinding = (a: EditableDraftBinding | null | undefined, b: EditableDraftBinding) =>
  !!a && a.draftId === b.draftId && a.contentRevision === b.contentRevision;
type Markers = {has: (binding: EditableDraftBinding) => boolean; put: (binding: EditableDraftBinding) => boolean; remove: (binding: EditableDraftBinding) => void};
function browserMarkers(actor: JobActor): Markers {
  const key = (binding: EditableDraftBinding) => `selqiro-job-draft-retired-v1/${actor.userId}/${actor.identityId}/${binding.draftId}/${binding.contentRevision}`;
  return {has: binding => {const raw = localStorage.getItem(key(binding)); return raw !== null && sameBinding(bindEditableDraftBinding(JSON.parse(raw)), binding);},
    put: binding => {try {const raw = JSON.stringify(binding); localStorage.setItem(key(binding), raw); return localStorage.getItem(key(binding)) === raw;} catch {return false;}},
    remove: binding => {try {localStorage.removeItem(key(binding));} catch { /* The exact marker can safely remain. */ }}};
}

/** One actor's unsent create form. CAS tombstones defeat delayed writes from
 * another tab; this controller never evicts or overwrites an unknown revision. */
export class JobEditableDraft {
  private view: JobEditableDraftView = {ready: false, initial: null, status: "loading"};
  private readonly store: EditableDraftStore;
  private readonly markers: Markers;
  private readonly uuid: () => string;
  private listeners = new Set<() => void>();
  private live = true;
  private loading: Promise<void> | null = null;
  private saving: Promise<void> | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private revision: string | null = null;
  private writable = false;
  private detached = false;
  private binding: EditableDraftBinding | null = null;
  private pending: EditableDraftData | null = null;
  private capturedFields: string | null = null;
  private sequence = 0;
  constructor(private readonly options: {actor: JobActor; canAct: () => boolean; store?: EditableDraftStore; uuid?: () => string; markers?: Markers;
    recoveryBinding?: EditableDraftBinding | null}) {
    this.uuid = options.uuid ?? (() => crypto.randomUUID());
    this.store = options.store ?? createEditableDraftStore(options.actor, {namespace: "job-create", canAct: () => this.allowed()});
    this.markers = options.markers ?? browserMarkers(options.actor);
  }
  private allowed = () => this.live && this.options.canAct();
  getSnapshot = () => this.view;
  activate() {this.live = true;}
  subscribe = (fn: () => void) => {this.listeners.add(fn); return () => {this.listeners.delete(fn);};};
  private emit(patch: Partial<JobEditableDraftView>) {if (!this.live) return; this.view = Object.freeze({...this.view, ...patch}); this.listeners.forEach(fn => fn());}
  async load(): Promise<void> {
    if (this.view.ready || !this.allowed()) return;
    if (this.loading) return this.loading;
    this.loading = (async () => {
      try {
        const record = await this.store.read(); if (!this.allowed()) return;
        this.revision = record?.revision ?? null;
        const draft = record?.draft;
        if (draft) {
          const value = restoreJobEditableDraft(draft);
          if (this.options.recoveryBinding !== undefined && (!this.options.recoveryBinding || !sameBinding(draft, this.options.recoveryBinding))) {
            // This form is restoring an older immutable action. It must not
            // adopt a newer tab's draft binding and autosave old inputs over it.
            this.detached = true; this.emit({ready: true, status: "conflict"}); return;
          }
          if (this.markers.has(draft)) {
            // A successful publication retired only this content revision.
            const removed = await this.store.compareAndWrite(this.revision, null); if (!this.allowed()) return;
            this.revision = removed.revision; this.markers.remove(draft);
          } else {
            this.binding = bindEditableDraftBinding({draftId: draft.draftId, contentRevision: draft.contentRevision});
            this.capturedFields = draft.fields; this.writable = true;
            this.emit({ready: true, initial: value, status: "saved"}); return;
          }
        }
        this.writable = true; this.emit({ready: true, status: "ready"});
      } catch {if (this.allowed()) this.emit({ready: true, status: "unavailable"});}
    })();
    try {await this.loading;} finally {this.loading = null;}
  }
  update(value: JobEditableValue): EditableDraftBinding | undefined {
    if (!this.allowed() || !this.view.ready) return undefined;
    if (this.detached) return undefined;
    const binding = this.binding ?? {draftId: this.uuid(), contentRevision: this.uuid()};
    let data: EditableDraftData;
    try {data = captureJobEditableDraft(value, binding);} catch {this.writable = false; this.emit({status: "unavailable"}); return undefined;}
    if (data.fields === this.capturedFields) return this.binding ?? binding;
    this.binding = {...binding, contentRevision: this.uuid()}; this.capturedFields = data.fields;
    this.pending = {...data, ...this.binding}; ++this.sequence;
    if (this.timer) clearTimeout(this.timer);
    if (this.writable) {
      this.emit({status: "saving"}); this.timer = setTimeout(() => {this.timer = null; void this.flush();}, 300);
    }
    return this.binding;
  }
  async flush(): Promise<void> {
    if (this.timer) {clearTimeout(this.timer); this.timer = null;}
    if (this.saving) {await this.saving; if (this.pending && this.writable && this.allowed()) await this.flush(); return;}
    if (!this.pending || !this.writable || !this.allowed()) return;
    const data = this.pending, sequence = this.sequence;
    this.saving = (async () => {
      try {
        const record = await this.store.compareAndWrite(this.revision, data); if (!this.allowed()) return;
        this.revision = record.revision;
        if (sequence === this.sequence) {this.pending = null; this.emit({status: "saved"});}
      } catch (error) {
        this.writable = false;
        if (this.allowed()) this.emit({status: error instanceof Error && error.message === "editable_draft_conflict" ? "conflict" : "unavailable"});
      }
    })();
    try {await this.saving;} finally {this.saving = null;}
    if (this.pending && this.writable && this.allowed()) await this.flush();
  }
  async retire(binding: EditableDraftBinding): Promise<void> {
    bindEditableDraftBinding(binding); if (!this.allowed()) throw new Error("context_changed");
    await this.flush(); if (!this.allowed()) throw new Error("context_changed");
    const marked = this.markers.put(binding);
    try {
      const current = await this.store.read(); if (!this.allowed()) throw new Error("context_changed");
      if (current?.draft && sameBinding(current.draft, binding)) {
        await this.store.compareAndWrite(current.revision, null); if (!this.allowed()) throw new Error("context_changed");
      }
      // A newer content revision belongs to its editor and is deliberately kept.
      this.markers.remove(binding);
    } catch (error) {
      if (!this.allowed() || !marked) throw error;
      // When IndexedDB is unavailable, the exact marker prevents resurrection
      // on return. It is not a deletion of another draft or a server action.
    }
    if (sameBinding(this.binding, binding)) {this.pending = null; this.writable = false;}
  }
  close() {this.live = false; if (this.timer) clearTimeout(this.timer); this.timer = null; this.listeners.clear();}
}
