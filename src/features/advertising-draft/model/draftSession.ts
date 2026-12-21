import type { EditableDraftData, EditableDraftPhoto, EditableDraftRecord, EditableDraftStore } from "../../../shared/drafts/editableDraftStore";
import { EDITABLE_DRAFT_LIMITS } from "../../../shared/drafts/editableDraftStore";
import {
  EMPTY_ADVERTISING_DRAFT_FIELDS, parseAdvertisingDraftFields, serializeAdvertisingDraftFields,
  type AdvertisingDraftFields,
} from "./creative";
import {DEFAULT_AD_DRAFT_IMAGE_FIT} from "../../../entities/advertising-draft/model/presentation";

export type AdvertisingSavedVersion = Readonly<{revision: string; draftId: string; contentRevision: string}>;
export type AdvertisingDraftState = Readonly<{
  phase: "loading" | "ready" | "saving" | "blocked";
  fields: AdvertisingDraftFields;
  photo: EditableDraftPhoto | null;
  mobilePhoto: EditableDraftPhoto | null;
  dirty: boolean;
  savedAt: number | null;
  error: "loadFailed" | "saveFailed" | "imageSaveFailed" | "mobileImageSaveFailed" | "conflict" | "outcomeUnknown" | "invalidDraft" | null;
}>;
type Options = Readonly<{ store: EditableDraftStore; canAct: () => boolean; uuid?: () => string }>;
const empty = (phase: AdvertisingDraftState["phase"]): AdvertisingDraftState => Object.freeze({
  phase, fields: EMPTY_ADVERTISING_DRAFT_FIELDS, photo: null, mobilePhoto: null, dirty: false, savedAt: null, error: null,
});
const invalid = () => new Error("advertising_draft_invalid");
const uuid = (value: unknown): value is string => typeof value === "string"
  && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value)
  && value !== "00000000-0000-0000-0000-000000000000";
const exact = (value: unknown, keys: readonly string[]): value is Record<string, unknown> => !!value
  && typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === keys.length
  && Object.keys(value).every(key => keys.includes(key));

function bindPhoto(value: unknown): EditableDraftPhoto | null {
  if (value === null) return null;
  if (!exact(value, ["id", "name", "type", "lastModified", "bytes"]) || !uuid(value.id)
    || typeof value.name !== "string" || value.name.length > 1024
    || !["image/jpeg", "image/png", "image/webp"].includes(String(value.type))
    || !Number.isSafeInteger(value.lastModified) || Number(value.lastModified) < 0
    || !(value.bytes instanceof Blob) || value.bytes.type !== value.type
    || value.bytes.size < 1 || value.bytes.size > EDITABLE_DRAFT_LIMITS.photoBytes) throw invalid();
  return Object.freeze({id: value.id, name: value.name, type: value.type as string,
    lastModified: Number(value.lastModified), bytes: value.bytes});
}

function bindRecord(value: unknown): EditableDraftRecord | null {
  if (value === null) return null;
  if (!exact(value, ["revision", "savedAt", "draft"]) || !uuid(value.revision)
    || !Number.isSafeInteger(value.savedAt) || Number(value.savedAt) < 0
    || !Number.isFinite(new Date(Number(value.savedAt)).getTime())) throw invalid();
  if (value.draft === null) return Object.freeze({revision: value.revision, savedAt: Number(value.savedAt), draft: null});
  const draft = value.draft;
  if (!exact(draft, ["draftId", "contentRevision", "fields", "photos"]) || !uuid(draft.draftId)
    || !uuid(draft.contentRevision) || !parseAdvertisingDraftFields(draft.fields)
    || !Array.isArray(draft.photos) || draft.photos.length > 2) throw invalid();
  const photos = draft.photos.map(photo => {
    const bound = bindPhoto(photo); if (!bound) throw invalid(); return bound;
  });
  if (new Set(photos.map(photo => photo.id)).size !== photos.length) throw invalid();
  return Object.freeze({revision: value.revision, savedAt: Number(value.savedAt),
    draft: Object.freeze({draftId: draft.draftId, contentRevision: draft.contentRevision,
      fields: draft.fields as string, photos: Object.freeze(photos)})});
}

/** Private explicit saves through a bound store. This class has no publication,
 * payment or ownership-verification authority. A
 * session belongs to one fixed owner context and cannot be revived after loss. */
export class AdvertisingDraftSession {
  private state = empty("loading");
  private listeners = new Set<() => void>();
  private baseRevision: string | null | undefined;
  private savedVersion: AdvertisingSavedVersion | null = null;
  private draftId: string | null = null;
  private editVersion = 0;
  private operation = 0;
  private pending: "load" | "save" | "discard" | null = null;
  private revoked = false;
  private disposed = false;

  constructor(private readonly options: Options) {}

  getState = (): AdvertisingDraftState => {
    this.checkContext(false); return this.state;
  };

  /** Exact persisted content only. Local edits, unresolved writes, deleted drafts
   * and revoked contexts cannot be submitted using this binding. */
  getSavedVersion = (): AdvertisingSavedVersion | null => {
    if (!this.checkContext(false) || this.state.phase !== "ready" || this.state.dirty) return null;
    return this.savedVersion;
  };

  subscribe = (listener: () => void): (() => void) => {
    if (!this.disposed) this.listeners.add(listener);
    return () => {this.listeners.delete(listener);};
  };

  private publish(state: AdvertisingDraftState) {
    this.state = Object.freeze(state);
    for (const listener of this.listeners) listener();
  }

  private checkContext(notify = true): boolean {
    if (this.disposed || this.revoked) return false;
    let allowed = false;
    try {allowed = this.options.canAct();} catch { /* Treat unavailable context as revoked. */ }
    if (allowed) return true;
    this.revoked = true; this.operation++; this.baseRevision = undefined; this.savedVersion = null; this.draftId = null;
    if (notify) this.publish(empty("blocked")); else this.state = empty("blocked");
    return false;
  }

  private current(operation: number): boolean {
    return this.checkContext() && operation === this.operation;
  }

  load = async (): Promise<void> => {
    if (!this.checkContext() || this.pending) return;
    this.pending = "load"; const operation = ++this.operation;
    this.baseRevision = undefined; this.savedVersion = null; this.draftId = null; this.editVersion++;
    this.publish(empty("loading"));
    try {
      const result = await this.options.store.read();
      if (!this.current(operation)) return;
      let record: EditableDraftRecord | null;
      try {record = bindRecord(result);} catch {
        this.publish({...empty("blocked"), error: "invalidDraft"}); return;
      }
      this.baseRevision = record?.revision ?? null; this.draftId = record?.draft?.draftId ?? null;
      this.savedVersion = record?.draft ? Object.freeze({revision: record.revision,
        draftId: record.draft.draftId, contentRevision: record.draft.contentRevision}) : null;
      this.publish({...empty("ready"),
        fields: record?.draft ? parseAdvertisingDraftFields(record.draft.fields)! : EMPTY_ADVERTISING_DRAFT_FIELDS,
        photo: record?.draft?.photos[0] ?? null, mobilePhoto: record?.draft?.photos[1] ?? null,
        savedAt: record?.draft ? record.savedAt : null});
    } catch {
      if (this.current(operation)) this.publish({...empty("blocked"), error: "loadFailed"});
    } finally {if (operation === this.operation) this.pending = null;}
  };

  change = <Field extends keyof AdvertisingDraftFields>(field: Field, value: AdvertisingDraftFields[Field]): void => {
    if (!this.checkContext() || this.pending === "load" || this.pending === "discard"
      || this.baseRevision === undefined) return;
    if (!Object.hasOwn(EMPTY_ADVERTISING_DRAFT_FIELDS, field)) return;
    if (this.state.fields[field] === value) return;
    let fields: AdvertisingDraftFields;
    const resetPlace = field === "countryCode" || field === "scope" && value === "country";
    try {fields = parseAdvertisingDraftFields(serializeAdvertisingDraftFields({...this.state.fields, [field]: value,
      ...(resetPlace ? {centerId: ""} : {})}))!;}
    catch {this.publish({...this.state, error: ["conflict", "outcomeUnknown"].includes(this.state.error ?? "") ? this.state.error : "invalidDraft"}); return;}
    this.editVersion++;
    this.publish({...this.state, fields, dirty: true, error: ["conflict", "outcomeUnknown"].includes(this.state.error ?? "") ? this.state.error : null});
  };

  setPhoto = (value: EditableDraftPhoto | null, resetFit = true): void => {
    if (!this.checkContext() || this.pending === "load" || this.pending === "discard"
      || this.baseRevision === undefined) return;
    let photo: EditableDraftPhoto | null;
    try {photo = bindPhoto(value); if (photo && photo.id === this.state.mobilePhoto?.id) throw invalid();} catch {
      this.publish({...this.state, error: ["conflict", "outcomeUnknown"].includes(this.state.error ?? "") ? this.state.error : "invalidDraft"}); return;
    }
    if (photo === null && this.state.photo === null) return;
    this.editVersion++;
    const fields = resetFit ? Object.freeze({...this.state.fields, presentation: Object.freeze({...this.state.fields.presentation,
      desktop: DEFAULT_AD_DRAFT_IMAGE_FIT,
      mobile: photo && this.state.mobilePhoto ? this.state.fields.presentation.mobile : DEFAULT_AD_DRAFT_IMAGE_FIT})}) : this.state.fields;
    this.publish({...this.state, fields, photo, mobilePhoto: photo ? this.state.mobilePhoto : null,
      dirty: true, error: ["conflict", "outcomeUnknown"].includes(this.state.error ?? "") ? this.state.error : null});
  };

  /** The optional phone image never replaces the primary image's role. */
  setMobilePhoto = (value: EditableDraftPhoto | null, resetFit = true): void => {
    if (!this.checkContext() || this.pending === "load" || this.pending === "discard" || this.baseRevision === undefined) return;
    let mobilePhoto: EditableDraftPhoto | null;
    try {
      mobilePhoto = bindPhoto(value);
      if (mobilePhoto && (!this.state.photo || mobilePhoto.id === this.state.photo.id)) throw invalid();
    } catch {this.publish({...this.state, error: ["conflict", "outcomeUnknown"].includes(this.state.error ?? "") ? this.state.error : "invalidDraft"}); return;}
    if (!mobilePhoto && !this.state.mobilePhoto) return;
    this.editVersion++;
    const fields = resetFit ? Object.freeze({...this.state.fields, presentation: Object.freeze({...this.state.fields.presentation,
      mobile: DEFAULT_AD_DRAFT_IMAGE_FIT})}) : this.state.fields;
    this.publish({...this.state, fields, mobilePhoto, dirty: true,
      error: ["conflict", "outcomeUnknown"].includes(this.state.error ?? "") ? this.state.error : null});
  };

  /** Deliberately copies an old browser draft into the working form. The current
   * server revision stays authoritative and the browser original is untouched. */
  importDraft = (value: EditableDraftRecord): void => {
    if (!this.writable()) return;
    try {
      const record = bindRecord(value);
      if (!record?.draft) throw invalid();
      const fields = parseAdvertisingDraftFields(record.draft.fields)!;
      const photos = record.draft.photos.map(original => {
        const id = (this.options.uuid ?? (() => crypto.randomUUID()))();
        if (!uuid(id)) throw invalid();
        return Object.freeze({...original, id});
      });
      if (new Set(photos.map(photo => photo.id)).size !== photos.length) throw invalid();
      this.editVersion++;
      this.publish({...this.state, fields, photo: photos[0] ?? null, mobilePhoto: photos[1] ?? null, dirty: true, error: null});
    } catch {this.publish({...this.state, error: "invalidDraft"});}
  };

  private writable(): boolean {
    return this.checkContext() && !this.pending && this.baseRevision !== undefined && this.state.phase === "ready";
  }

  private writeFailed(error: unknown) {
    const conflict = error instanceof Error && error.message === "editable_draft_conflict";
    const unknown = error instanceof Error && error.message === "advertising_draft_outcome_unknown";
    const image = error instanceof Error && error.message === "advertising_image_save_failed";
    const mobileImage = error instanceof Error && error.message === "advertising_mobile_image_save_failed";
    this.publish({...this.state, phase: conflict || unknown ? "blocked" : "ready", error: conflict ? "conflict" : unknown ? "outcomeUnknown" : image ? "imageSaveFailed" : mobileImage ? "mobileImageSaveFailed" : "saveFailed"});
  }

  save = async (): Promise<void> => {
    if (!this.writable() || !this.state.dirty) return;
    let draft: EditableDraftData;
    try {
      const nextId = this.options.uuid ?? (() => crypto.randomUUID());
      const draftId = this.draftId ?? nextId(), contentRevision = nextId();
      if (!uuid(draftId) || !uuid(contentRevision)) throw invalid();
      const photo = bindPhoto(this.state.photo), mobilePhoto = bindPhoto(this.state.mobilePhoto);
      if (mobilePhoto && (!photo || photo.id === mobilePhoto.id)) throw invalid();
      draft = Object.freeze({draftId, contentRevision, fields: serializeAdvertisingDraftFields(this.state.fields),
        photos: Object.freeze(photo ? mobilePhoto ? [photo, mobilePhoto] : [photo] : [])});
      // Private image reservations bind to this ID before the metadata save.
      // Keep it stable after a known failure so an explicit retry can reuse
      // the same owned asset instead of orphaning it under another draft.
      this.draftId = draftId;
    } catch {this.publish({...this.state, error: "saveFailed"}); return;}
    const edited = this.editVersion, operation = ++this.operation, base = this.baseRevision!;
    this.pending = "save"; this.publish({...this.state, phase: "saving", error: null});
    try {
      const result = await this.options.store.compareAndWrite(base, draft);
      if (!this.current(operation)) return;
      const record = bindRecord(result);
      if (!record?.draft || record.draft.draftId !== draft.draftId
        || record.draft.contentRevision !== draft.contentRevision || record.draft.fields !== draft.fields
        || record.draft.photos.length !== draft.photos.length
        || record.draft.photos.some((photo, index) => photo.id !== draft.photos[index].id)) throw invalid();
      this.baseRevision = record.revision; this.draftId = draft.draftId;
      this.savedVersion = Object.freeze({revision: record.revision, draftId: draft.draftId, contentRevision: draft.contentRevision});
      this.publish({...this.state, phase: "ready", dirty: edited !== this.editVersion, savedAt: record.savedAt, error: null});
    } catch (error) {if (this.current(operation)) this.writeFailed(error);}
    finally {if (operation === this.operation) this.pending = null;}
  };

  /** Deliberate user retry creates a new upload identity. An older uncertain
   * image upload is never resent under its existing ID. */
  retryPhotoSave = async (): Promise<void> => {
    if (!this.writable() || !["imageSaveFailed", "mobileImageSaveFailed"].includes(this.state.error ?? "")) return;
    const mobile = this.state.error === "mobileImageSaveFailed", photo = mobile ? this.state.mobilePhoto : this.state.photo;
    if (!photo) return;
    const id = (this.options.uuid ?? (() => crypto.randomUUID()))();
    if (!uuid(id)) return;
    if (mobile) this.setMobilePhoto({...photo, id}, false); else this.setPhoto({...photo, id}, false);
    await this.save();
  };

  discard = async (): Promise<void> => {
    if (!this.writable()) return;
    const operation = ++this.operation, base = this.baseRevision!;
    this.pending = "discard"; this.publish({...this.state, phase: "saving", error: null});
    try {
      const result = await this.options.store.compareAndWrite(base, null);
      if (!this.current(operation)) return;
      const record = bindRecord(result); if (!record || record.draft !== null) throw invalid();
      this.baseRevision = record.revision; this.savedVersion = null; this.draftId = null; this.editVersion++;
      this.publish(empty("ready"));
    } catch (error) {if (this.current(operation)) this.writeFailed(error);}
    finally {if (operation === this.operation) this.pending = null;}
  };

  dispose = (): void => {
    this.disposed = true; this.operation++; this.baseRevision = undefined; this.savedVersion = null; this.draftId = null;
    this.state = empty("blocked"); this.listeners.clear();
  };
}
