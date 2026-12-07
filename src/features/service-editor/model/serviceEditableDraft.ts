import type { PublicationActor } from "../../../entities/listing/model/publicationJourney";
import { isUploadUuid } from "../../../entities/listing/model/privatePublicationUpload";
import { newOfferLocationDraft, parseOfferLocationSuggestion, type OfferLocationDraft } from "../../../entities/location/model/offerLocation";
import { parseSelectedLocation } from "../../../entities/location/model/location";
import { bindEditableDraftBinding, type EditableDraftBinding, type EditableDraftData, type EditableDraftStore } from "../../../shared/drafts/editableDraftStore";
import { serviceEditorForm, type ServiceEditorForm } from "./serviceEditorForm";

export type ServiceEditablePhoto = Readonly<{key: string; file: Blob; isPrimary: boolean}>;
export type ServiceEditableValue = Readonly<{form: ServiceEditorForm; photos: readonly ServiceEditablePhoto[]; location: OfferLocationDraft;
  locationManualChange: boolean}>;
export type ServiceDraftSaveState = "loading" | "idle" | "saving" | "saved" | "unavailable" | "conflict";
export type ServiceEditableSnapshot = Readonly<{value: ServiceEditableValue; state: ServiceDraftSaveState;
  restored: boolean; binding: EditableDraftBinding | null}>;
const unavailable = (): never => {throw new Error("editable_draft_unavailable");};
const exact = (value: unknown, keys: readonly string[]): Record<string, unknown> => {
  if (!value || typeof value !== "object" || Array.isArray(value)
    || Object.keys(value).length !== keys.length || Object.keys(value).some(key => !keys.includes(key))) return unavailable();
  return value as Record<string, unknown>;
};
const text = (value: unknown, max = 16384): string => typeof value === "string" && value.length <= max ? value : unavailable();
const country = (value: unknown): string | null => value === null || typeof value === "string" && /^[A-Z]{2}$/.test(value) ? value : unavailable();
function form(value: unknown): ServiceEditorForm {
  const keys = ["title", "description", "category", "subcategory", "priceType", "priceAmount", "currency", "country", "city", "location"];
  const r = exact(value, keys);
  if (!["fixed", "from", "hourly", "contact"].includes(String(r.priceType))) return unavailable();
  return Object.freeze(Object.fromEntries(keys.map(key => [key, text(r[key])])) as ServiceEditorForm);
}
function location(value: unknown): OfferLocationDraft {
  const r = exact(value, ["countryCode", "countryQuery", "placeQuery", "mode", "selection", "savedLocation", "initialized", "baseline"]);
  const base = exact(r.baseline, ["countryCode", "countryQuery", "placeQuery"]);
  if (!["keep", "editing", "select", "clear"].includes(String(r.mode)) || typeof r.initialized !== "boolean") return unavailable();
  const selection = r.selection === null ? null : parseOfferLocationSuggestion(r.selection);
  const savedLocation = r.savedLocation === null ? null : parseSelectedLocation(r.savedLocation);
  if (r.mode === "select" && !selection || r.savedLocation !== null && !savedLocation) return unavailable();
  // A saved place suggestion keeps its original expiry; local restoration is not a new server proof.
  return {countryCode: country(r.countryCode), countryQuery: text(r.countryQuery, 256), placeQuery: text(r.placeQuery, 256),
    mode: r.mode as OfferLocationDraft["mode"], selection, savedLocation, initialized: r.initialized,
    baseline: {countryCode: country(base.countryCode), countryQuery: text(base.countryQuery, 256), placeQuery: text(base.placeQuery, 256)}};
}
export const newServiceEditableValue = (currency = "EUR"): ServiceEditableValue => ({form: {...serviceEditorForm(), currency}, photos: [], location: newOfferLocationDraft(), locationManualChange: false});
export const sameServiceDraftBinding = (a: EditableDraftBinding | null | undefined, b: EditableDraftBinding | null | undefined) =>
  !!a && !!b && a.draftId === b.draftId && a.contentRevision === b.contentRevision;
export function captureServiceEditableDraft(value: ServiceEditableValue, binding: EditableDraftBinding): EditableDraftData {
  if (!Array.isArray(value.photos) || value.photos.length > 10 || typeof value.locationManualChange !== "boolean") return unavailable();
  const ids = new Set<string>(); let size = 0;
  const photos = value.photos.map(photo => {
    if (!isUploadUuid(photo.key) || ids.has(photo.key) || !(photo.file instanceof Blob) || !photo.file.size
      || photo.file.size > 25 * 1024 * 1024 || typeof photo.isPrimary !== "boolean") return unavailable();
    ids.add(photo.key); size += photo.file.size;
    const file = photo.file as File;
    return {id: photo.key, name: typeof file.name === "string" ? file.name : "service-photo",
      type: photo.file.type, lastModified: Number.isSafeInteger(file.lastModified) && file.lastModified >= 0 ? file.lastModified : 0,
      bytes: photo.file.slice(0, photo.file.size, photo.file.type)};
  });
  if (size > 100 * 1024 * 1024 || value.photos.length && value.photos.filter(photo => photo.isPrimary).length !== 1) return unavailable();
  return {...bindEditableDraftBinding(binding), fields: JSON.stringify({version: 1, form: form(value.form), location: location(value.location), locationManualChange: value.locationManualChange,
    gallery: value.photos.map(photo => ({key: photo.key, isPrimary: photo.isPrimary}))}), photos};
}
export function restoreServiceEditableDraft(value: EditableDraftData): ServiceEditableValue {
  const r = exact(JSON.parse(value.fields), ["version", "form", "location", "locationManualChange", "gallery"]);
  if (r.version !== 1 || !Array.isArray(r.gallery) || r.gallery.length !== value.photos.length || r.gallery.length > 10) return unavailable();
  const ids = new Set<string>();
  const photos = r.gallery.map((item, index) => {
    const row = exact(item, ["key", "isPrimary"]), stored = value.photos[index];
    if (!isUploadUuid(row.key) || ids.has(row.key) || row.key !== stored.id || typeof row.isPrimary !== "boolean") return unavailable();
    ids.add(row.key);
    const file = new File([stored.bytes], stored.name, {type: stored.type, lastModified: stored.lastModified});
    return {key: row.key as string, file, isPrimary: row.isPrimary};
  });
  if (typeof r.locationManualChange !== "boolean") return unavailable();
  const restored = {form: form(r.form), location: location(r.location), photos, locationManualChange: r.locationManualChange};
  captureServiceEditableDraft(restored, {draftId: value.draftId, contentRevision: value.contentRevision});
  return restored;
}

/** Local editable content, separate from the immutable publication journal and prepared uploads. */
export class ServiceEditableDraft {
  private snapshot: ServiceEditableSnapshot = {value: newServiceEditableValue(), state: "loading", restored: false, binding: null};
  private listeners = new Set<() => void>();
  private closed = false;
  private loaded = false;
  private revision: string | null = null;
  private sequence = 0;
  private restoring: Promise<void> | null = null;
  private saving: Promise<void> | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private pending: {sequence: number; data: EditableDraftData | null} | null = null;
  private retired = new Map<number, EditableDraftBinding>();
  private readonly store: EditableDraftStore;
  constructor(readonly actor: PublicationActor, private readonly options: {
    canAct: () => boolean; store: (canAct: () => boolean) => EditableDraftStore; uuid?: () => string;
    storage?: Pick<Storage, "getItem" | "setItem"> & Partial<Pick<Storage, "removeItem">>;
  }) { this.store = options.store(() => !this.closed && options.canAct()); }
  getSnapshot = () => this.snapshot;
  subscribe = (listener: () => void) => {this.listeners.add(listener); return () => {this.listeners.delete(listener);};};
  private valid = () => !this.closed && this.options.canAct();
  private uuid = () => (this.options.uuid ?? (() => crypto.randomUUID()))();
  private changeState(patch: Partial<ServiceEditableSnapshot>) {
    if (!this.valid()) return;
    this.snapshot = Object.freeze({...this.snapshot, ...patch}); for (const listener of this.listeners) listener();
  }
  private storage = () => this.options.storage ?? (typeof localStorage === "undefined" ? null : localStorage);
  private retirementKey = (binding: EditableDraftBinding) =>
    `selqiro-service-create-draft-retired-v1/${this.actor.userId}/${this.actor.identityId}/${binding.draftId}/${binding.contentRevision}`;
  private isRetired(binding: EditableDraftBinding) {
    const raw = this.storage()?.getItem(this.retirementKey(binding));
    return !!raw && sameServiceDraftBinding(binding, bindEditableDraftBinding(JSON.parse(raw)));
  }
  restore = (): Promise<void> => {
    if (!this.valid() || this.loaded) return Promise.resolve();
    if (this.restoring) return this.restoring;
    const sequence = this.sequence;
    const work = (async () => {
      try {
        const record = await this.store.read(); if (!this.valid()) return;
        const data = record?.draft, retired = !!data && this.isRetired(data);
        if (data && !retired && (this.sequence !== sequence || this.sequence > 0)) {this.changeState({state: "conflict"}); return;}
        this.revision = record?.revision ?? null; this.loaded = true;
        if (data && !retired) this.changeState({value: restoreServiceEditableDraft(data), state: "saved", restored: true,
          binding: bindEditableDraftBinding({draftId: data.draftId, contentRevision: data.contentRevision})});
        else {
          this.changeState({state: "idle", binding: this.snapshot.binding ?? {draftId: this.uuid(), contentRevision: this.uuid()}});
          if (data && retired && this.sequence === sequence) {
            this.retired.set(++this.sequence, data); this.pending = {sequence: this.sequence, data: null};
          }
          if (this.pending) await this.flush();
        }
      } catch {if (this.valid()) {this.loaded = false; this.changeState({state: "unavailable"});}}
    })();
    this.restoring = work.finally(() => {this.restoring = null;}); return this.restoring;
  };
  change = (value: ServiceEditableValue, immediate = false): void => {
    if (!this.valid()) return;
    const binding = {draftId: this.snapshot.binding?.draftId ?? this.uuid(), contentRevision: this.uuid()};
    const sequence = ++this.sequence;
    this.changeState({value, binding});
    try {this.pending = {sequence, data: captureServiceEditableDraft(value, binding)};}
    catch {this.pending = null; this.changeState({state: "unavailable"}); return;}
    if (!this.loaded || this.snapshot.state === "conflict") return;
    this.changeState({state: "saving"});
    if (this.timer) clearTimeout(this.timer);
    if (immediate) void this.flush();
    else this.timer = setTimeout(() => {this.timer = null; void this.flush();}, 300);
  };
  flush = (): Promise<void> => {
    if (this.timer) {clearTimeout(this.timer); this.timer = null;}
    if (!this.valid() || !this.loaded || this.snapshot.state === "conflict") return Promise.resolve();
    if (this.saving) return this.saving;
    const work = (async () => {
      while (this.pending && this.valid()) {
        const job = this.pending; this.pending = null;
        try {
          const saved = await this.store.compareAndWrite(this.revision, job.data); if (!this.valid()) return;
          this.revision = saved.revision;
          for (const [sequence, binding] of this.retired) if (sequence <= job.sequence) {
            try {this.storage()?.removeItem?.(this.retirementKey(binding));} catch { /* Exact old marker may remain. */ }
            this.retired.delete(sequence);
          }
          if (job.sequence === this.sequence) this.changeState({state: job.data ? "saved" : "idle"});
        } catch (error) {
          if (!this.valid()) return;
          this.pending ??= job;
          this.changeState({state: error instanceof Error && error.message === "editable_draft_conflict" ? "conflict" : "unavailable"}); return;
        }
      }
    })();
    this.saving = work.finally(() => {this.saving = null;}); return this.saving;
  };
  retry = async () => {if (!this.loaded) await this.restore(); if (this.snapshot.state !== "conflict") await this.flush();};
  /** Only a command bound before its first await can retire this exact editable revision. */
  retire = async (binding: EditableDraftBinding | undefined, fresh = newServiceEditableValue()): Promise<boolean> => {
    if (!this.valid() || !sameServiceDraftBinding(binding, this.snapshot.binding) || !binding) return false;
    let marked = false;
    try {const storage = this.storage(); if (storage) {
      const value = JSON.stringify(binding); storage.setItem(this.retirementKey(binding), value);
      marked = storage.getItem(this.retirementKey(binding)) === value;
    }} catch { /* CAS can still commit. */ }
    const sequence = ++this.sequence; this.retired.set(sequence, binding);
    this.pending = {sequence, data: null};
    this.changeState({state: !this.loaded ? "unavailable" : this.snapshot.state === "conflict" ? "conflict" : "saving"});
    await this.flush();
    if (!this.valid()) throw new Error("context_changed");
    if (this.retired.has(sequence) && !marked && !this.isRetired(binding)) throw new Error("editable_draft_unavailable");
    // A user edit made while the bounded store operation was pending owns its
    // newer revision. Retiring the old revision must not erase that edit.
    if (this.sequence === sequence && sameServiceDraftBinding(binding, this.snapshot.binding))
      this.changeState({value: fresh, restored: false, binding: {draftId: this.uuid(), contentRevision: this.uuid()}});
    return true;
  };
  close() {this.closed = true; if (this.timer) clearTimeout(this.timer); this.pending = null; this.listeners.clear();}
}
