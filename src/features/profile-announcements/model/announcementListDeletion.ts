import type { AnnouncementPost, AnnouncementSaveInput } from "../../../entities/profile-announcement/model/protocol";
import type { ConversationActorContext } from "../../listing-conversation/model/useConversationActor";
import type { AnnouncementClient } from "../api/announcementClient";
import { confirmsAnnouncementSave } from "./announcementEditorSession";
import type { AnnouncementMessage } from "./messages";

type Attempt = Omit<AnnouncementSaveInput, "expectedUserId" | "expectedIdentityId">;
export type AnnouncementListDeletionView = Readonly<{
  phase: "idle" | "confirming" | "removing" | "uncertain" | "checking" | "conflict";
  target: AnnouncementPost | null; visible: boolean; message: AnnouncementMessage | null;
}>;
export const idleAnnouncementDeletion: AnnouncementListDeletionView = Object.freeze({phase: "idle", target: null, visible: false, message: null});
type Options = Readonly<{
  getActor: () => ConversationActorContext | null; current: () => boolean;
  client: Pick<AnnouncementClient, "read" | "save">; newId: () => string; refresh: () => void;
}>;

/** A confirmation captures one row revision and one owner lease. The existing
 * removal command performs server-side photo detachment; this class never
 * deletes media separately or repeats an uncertain write. */
export class AnnouncementListDeletion {
  private view = idleAnnouncementDeletion;
  private pending: Attempt | null = null;
  private retired = false;
  private active = false;
  private listeners = new Set<() => void>();
  constructor(private readonly options: Options) {}
  getSnapshot = () => this.view;
  subscribe = (listener: () => void) => {this.listeners.add(listener); return () => {this.listeners.delete(listener);};};
  retire = () => {this.retired = true; this.listeners.clear();};
  private current = () => !this.retired && this.options.current();
  private emit = (patch: Partial<AnnouncementListDeletionView>) => {
    if (!this.current()) return;
    this.view = Object.freeze({...this.view, ...patch}); this.listeners.forEach(listener => listener());
  };
  private owns = (actor: ConversationActorContext, post: AnnouncementPost) => !actor.signal.aborted
    && actor.expectedUserId === post.userId && actor.expectedIdentityId === post.identityId;
  request = (post: AnnouncementPost) => {
    const actor = this.options.getActor();
    if (!this.current() || !actor || !this.owns(actor, post) || this.active || this.pending || post.state === "removed") return;
    const target = Object.freeze({...post, photos: Object.freeze(post.photos.map(photo => Object.freeze({...photo})))});
    this.emit({phase: "confirming", target, visible: true, message: null});
  };
  close = () => {
    if (this.active) return;
    // Closing an uncertain dialog does not unlock another mutation.
    if (this.pending) this.emit({visible: false});
    else this.emit(idleAnnouncementDeletion);
  };
  private complete = () => {
    this.pending = null;
    this.emit({...idleAnnouncementDeletion, message: "removedSaved"});
    if (this.current()) this.options.refresh();
  };
  private conflict = () => {
    this.pending = null;
    this.emit({phase: "conflict", message: "conflict"});
    if (this.current()) this.options.refresh();
  };
  confirm = async () => {
    const actor = this.options.getActor(), target = this.view.target;
    if (!this.current() || !actor || !target || !this.owns(actor, target) || this.active || this.pending || this.view.phase !== "confirming") return;
    const attempt: Attempt = Object.freeze({announcementId: target.id, expectedRevision: target.revision,
      nextRevision: this.options.newId(), state: "removed", text: target.text, assetIds: Object.freeze([])});
    this.pending = attempt; this.active = true; this.emit({phase: "removing", message: null});
    try {
      const result = await this.options.client.save(actor, attempt);
      if (!this.current()) return;
      if (actor.signal.aborted) this.emit({phase: "uncertain", message: "unknown"});
      else if (result.outcome === "conflict") this.conflict();
      else if (confirmsAnnouncementSave(result.post, attempt)) this.complete();
      else this.emit({phase: "uncertain", message: "unknown"});
    } catch {this.emit({phase: "uncertain", message: "unknown"});}
    finally {this.active = false;}
  };
  check = async () => {
    const actor = this.options.getActor(), target = this.view.target, attempt = this.pending;
    if (!this.current() || !actor || !target || !attempt || !this.owns(actor, target) || this.active || this.view.phase !== "uncertain") return;
    this.active = true; this.emit({phase: "checking", visible: true, message: null});
    try {
      const result = await this.options.client.read(actor, target.id);
      if (!this.current()) return;
      if (actor.signal.aborted) this.emit({phase: "uncertain", message: "unknown"});
      else if (confirmsAnnouncementSave(result.post, attempt)) this.complete();
      // Another revision must be reviewed and confirmed afresh. A read does
      // not authorize deletion of the newly observed version.
      else this.conflict();
    } catch {this.emit({phase: "uncertain", message: "unknown"});}
    finally {this.active = false;}
  };
}
