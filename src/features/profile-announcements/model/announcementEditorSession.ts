import { ANNOUNCEMENT_LIMITS as L, AnnouncementError, type AnnouncementPost, type AnnouncementPhotoReceipt,
  type AnnouncementSaveInput, type AnnouncementState } from "../../../entities/profile-announcement/model/protocol";
import type { AnnouncementClient } from "../api/announcementClient";
import type { ConversationActorContext } from "../../listing-conversation/model/useConversationActor";
import type { AnnouncementMessage } from "./messages";
import type { PhotoSelectionPermission } from "./ownerLease";
import { AnnouncementPhotoTooLarge, validAnnouncementFile, type PreparedAnnouncementPhoto } from "./photoPreparation";

export type EditorPhoto = Readonly<{id: string; file: File | null; status: "local" | "ready" | "unknown"; width: number | null; height: number | null}>;
export type AnnouncementEditorView = Readonly<{id: string; phase: "loading" | "editing" | "saving" | "uploading" | "checking" | "uncertain" | "conflict" | "unavailable" | "removed";
  post: AnnouncementPost | null; text: string; photos: readonly EditorPhoto[]; message: AnnouncementMessage | null}>;
type SaveAttempt = Omit<AnnouncementSaveInput, "expectedUserId" | "expectedIdentityId">;
type Options = Readonly<{announcementId?: string; getActor: () => ConversationActorContext | null; current: () => boolean;
  captureSelection: () => PhotoSelectionPermission | null; client: AnnouncementClient; newId: () => string;
  preparePhoto: (file: File, signal: AbortSignal) => Promise<PreparedAnnouncementPhoto>}>;
const sameAssets = (post: AnnouncementPost, ids: readonly string[]) => post.photos.length === ids.length && post.photos.every((photo, index) => photo.id === ids[index]);
export const confirmsAnnouncementSave = (post: AnnouncementPost | null, attempt: SaveAttempt) => !!post
  && post.id === attempt.announcementId && post.revision === attempt.nextRevision && post.state === attempt.state
  && post.text === attempt.text.trim() && sameAssets(post, attempt.assetIds);

/** One editor belongs to one owner lease and one stable announcement ID.
 * An uncertain write locks subsequent writes until an explicit read. */
export class AnnouncementEditorSession {
  private view: AnnouncementEditorView;
  private listeners = new Set<() => void>();
  private active = false;
  private loadQueued = false;
  private retired = false;
  private pendingSave: SaveAttempt | null = null;
  private pendingPhoto: string | null = null;
  private picker: {permission: PhotoSelectionPermission; files: readonly File[] | null} | null = null;
  constructor(private readonly options: Options) {
    this.view = Object.freeze({id: options.announcementId ?? options.newId(), phase: options.announcementId ? "loading" : "editing",
      post: null, text: "", photos: [], message: null});
  }
  getSnapshot = () => this.view;
  subscribe = (listener: () => void) => {this.listeners.add(listener); return () => {this.listeners.delete(listener);};};
  private current = () => !this.retired && this.options.current();
  private emit = (patch: Partial<AnnouncementEditorView>) => {
    if (!this.current()) return;
    this.view = Object.freeze({...this.view, ...patch}); this.listeners.forEach(listener => listener());
  };
  retire = () => {this.retired = true; this.picker = null; this.listeners.clear();};
  setText = (text: string) => {if (!this.active && this.view.phase === "editing") this.emit({text, message: null});};
  removePhoto = (id: string) => {
    if (this.active) return;
    if (this.view.phase === "uncertain" && this.pendingPhoto === id && !this.pendingSave) {
      // Abandon only this local selection; no claim is made about remote upload
      // rollback. An eventual old receipt stays private and unattached.
      this.pendingPhoto = null;
      this.emit({photos: this.view.photos.filter(photo => photo.id !== id), phase: "editing", message: "photoRemoved"});
    } else if (this.view.phase === "editing") this.emit({photos: this.view.photos.filter(photo => photo.id !== id), message: null});
  };
  movePhoto = (id: string, direction: -1 | 1) => {
    if (this.active || this.view.phase !== "editing") return;
    const photos = [...this.view.photos], from = photos.findIndex(photo => photo.id === id), to = from + direction;
    if (from < 0 || to < 0 || to >= photos.length) return;
    [photos[from], photos[to]] = [photos[to], photos[from]]; this.emit({photos});
  };
  openPicker = () => {
    this.picker = null;
    if (this.active || this.view.phase !== "editing" || this.view.photos.length >= L.photos) return false;
    const permission = this.options.captureSelection();
    if (!permission || permission() !== "ready") return false;
    this.picker = {permission, files: null}; return true;
  };
  selectFiles = (files: readonly File[]) => {
    if (!files.length) {this.picker = null; return;}
    if (this.picker) {this.picker.files = [...files]; this.settlePicker();}
  };
  settlePicker = () => {
    const picker = this.picker;
    if (!picker) return;
    if (!this.current() || picker.permission() === "revoked" || this.active || this.view.phase !== "editing") {this.picker = null; return;}
    if (picker.permission() !== "ready" || !picker.files) return;
    this.picker = null;
    const valid = picker.files.filter(validAnnouncementFile), available = L.photos - this.view.photos.length;
    const photos = valid.slice(0, available).map(file => ({id: this.options.newId(), file, status: "local" as const, width: null, height: null}));
    this.emit({photos: [...this.view.photos, ...photos], message: valid.length !== picker.files.length || valid.length > available ? "invalidPhoto" : null});
  };
  private adopt = (post: AnnouncementPost | null, message: AnnouncementMessage) => {
    this.emit({post, text: post?.text ?? this.view.text,
      photos: post ? post.photos.map(photo => ({...photo, file: null, status: "ready" as const})) : this.view.photos,
      phase: post?.state === "removed" ? "removed" : "editing", message});
  };
  resolveConflict = (choice: "saved" | "local") => {
    if (!this.current() || !this.options.getActor() || this.active || this.view.phase !== "conflict") return;
    if (choice === "saved" && this.view.post) this.adopt(this.view.post, "loadedSaved");
    else if (choice === "local") this.emit({phase: "editing", message: "keptChanges"});
  };
  load = async () => {
    const actor = this.options.getActor();
    if (!actor || !this.current()) return;
    if (this.active) {if (this.view.phase === "loading") this.loadQueued = true; return;}
    this.loadQueued = false;
    this.active = true; this.emit({phase: "loading", message: null});
    try {
      const read = await this.options.client.read(actor, this.view.id);
      if (!this.current() || actor.signal.aborted) return;
      if (!read.post) this.emit({phase: "unavailable", message: "notFound"});
      else this.adopt(read.post, "checked");
    } catch {this.emit({phase: "unavailable", message: "readError"});}
    finally {
      this.active = false;
      const latest = this.options.getActor();
      if (this.current() && latest && latest !== actor && (this.loadQueued || actor.signal.aborted)) {
        this.loadQueued = false;
        // A focus refresh can finish before the aborted earlier read settles.
        // Resume the latest owner's read once; mutations are never retried.
        void this.load();
      }
    }
  };
  private write = async (actor: ConversationActorContext, state: AnnouncementState, assetIds: readonly string[]) => {
    const attempt: SaveAttempt = Object.freeze({announcementId: this.view.id, expectedRevision: this.view.post?.revision ?? null,
      nextRevision: this.options.newId(), text: state === "removed" && this.view.post ? this.view.post.text : this.view.text.trim(), state, assetIds: Object.freeze([...assetIds])});
    this.pendingSave = attempt; this.emit({phase: "saving", message: null});
    try {
      const result = await this.options.client.save(actor, attempt);
      if (!this.current()) return false;
      if (actor.signal.aborted || result.outcome === "conflict" || !confirmsAnnouncementSave(result.post, attempt)) {
        this.emit({phase: "uncertain", message: result.outcome === "conflict" ? "conflict" : "unknown"}); return false;
      }
      this.pendingSave = null; this.emit({post: result.post}); return true;
    } catch {this.emit({phase: "uncertain", message: "unknown"}); return false;}
  };
  private readyPhoto = (receipt: AnnouncementPhotoReceipt) => {
    if (receipt.status !== "ready" || receipt.width === null || receipt.height === null) return false;
    this.emit({photos: this.view.photos.map(photo => photo.id === receipt.assetId
      ? {...photo, status: "ready", width: receipt.width, height: receipt.height} : photo)});
    this.pendingPhoto = null; return true;
  };
  save = async (state: AnnouncementState) => {
    const actor = this.options.getActor();
    if (!actor || !this.current() || this.active || this.view.phase !== "editing") return;
    if (state === "removed" && !this.view.post) return;
    if (state !== "removed" && (!this.view.text.trim() || this.view.text.length > L.text || this.view.text.includes("\u0000"))) {this.emit({message: "invalidText"}); return;}
    this.picker = null; this.active = true;
    const previousState = this.view.post?.state;
    try {
      if (state !== "removed" && !this.view.post) {
        if (!await this.write(actor, "draft", [])) return;
      }
      for (const original of state === "removed" ? [] : [...this.view.photos]) {
        if (!this.current() || actor.signal.aborted) {this.emit({phase: "editing", message: "ownerPending"}); return;}
        if (original.status === "ready") continue;
        if (!original.file || original.status === "unknown" || !this.view.post) {this.emit({phase: "uncertain", message: "photoUnknown"}); return;}
        this.emit({phase: "uploading", message: null});
        let prepared: PreparedAnnouncementPhoto;
        try {prepared = await this.options.preparePhoto(original.file, actor.signal);}
        catch (error) {this.emit({phase: "editing", message: error instanceof AnnouncementPhotoTooLarge ? "photoTooLarge" : "imageError"}); return;}
        if (!this.current() || actor.signal.aborted) {this.emit({phase: "editing", message: "ownerPending"}); return;}
        this.pendingPhoto = original.id;
        // Guard the asset before dispatch. The presentation also reads phase,
        // so an in-flight request is not displayed as an uncertain failure.
        this.emit({photos: this.view.photos.map(photo => photo.id === original.id ? {...photo, status: "unknown"} : photo)});
        try {
          const receipt = await this.options.client.upload(actor, {announcementId: this.view.id, expectedRevision: this.view.post.revision,
            assetId: original.id, ...prepared});
          if (!this.current()) return;
          if (actor.signal.aborted || !this.readyPhoto(receipt)) {this.emit({phase: "uncertain", message: "photoPending"}); return;}
        } catch {this.emit({phase: "uncertain", message: "photoUnknown"}); return;}
      }
      if (!this.current() || actor.signal.aborted) {this.emit({phase: "editing", message: "ownerPending"}); return;}
      const assets = state === "removed" ? [] : this.view.photos.map(photo => photo.id);
      if (await this.write(actor, state, assets)) {
        const message = state === "removed" ? "removedSaved" : state === "draft" ? "saved" : previousState === "published" ? "changed" : "publishedSaved";
        this.adopt(this.view.post, message);
      }
    } finally {this.active = false;}
  };
  check = async () => {
    const actor = this.options.getActor();
    if (!actor || !this.current() || this.active || this.view.phase !== "uncertain") return;
    this.active = true; this.emit({phase: "checking", message: null});
    try {
      if (this.pendingPhoto) {
        const receipt = await this.options.client.verify(actor, this.view.id, this.pendingPhoto);
        if (!this.current() || actor.signal.aborted) return;
        if (this.readyPhoto(receipt)) this.emit({phase: "editing", message: "checked"});
        else this.emit({phase: "uncertain", message: "photoPending"});
      } else {
        const result = await this.options.client.read(actor, this.view.id);
        if (!this.current() || actor.signal.aborted) return;
        const attempt = this.pendingSave;
        if (attempt && confirmsAnnouncementSave(result.post, attempt)) {
          this.pendingSave = null;
          // A first draft checkpoint may precede pending local photo uploads.
          const localPhotos = this.view.photos.filter(photo => photo.file && !attempt.assetIds.includes(photo.id));
          if (localPhotos.length && attempt.state === "draft") this.emit({post: result.post, phase: "editing", message: "checked"});
          else this.adopt(result.post, attempt.state === "removed" ? "removedSaved" : attempt.state === "published" ? "publishedSaved" : "saved");
        } else {
          this.pendingSave = null;
          // Keep edited text/files separate from the newly read saved version.
          // The owner must explicitly choose which version to continue with.
          this.emit({post: result.post, phase: result.post?.state === "removed" ? "removed" : "conflict", message: "conflict"});
        }
      }
    } catch (error) {
      this.emit({phase: "uncertain", message: error instanceof AnnouncementError && error.code === "image_busy" ? "photoPending" : "unknown"});
    } finally {
      if (this.current() && this.getSnapshot().phase === "checking") this.emit({phase: "uncertain", message: "unknown"});
      this.active = false;
    }
  };
}
