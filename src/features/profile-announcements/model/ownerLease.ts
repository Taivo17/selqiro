import type { ConversationActorContext } from "../../listing-conversation/model/useConversationActor";

export type AnnouncementOwner = Readonly<{key: string; userId: string; identityId: string; generation: number}>;
export type PhotoSelectionPermission = () => "ready" | "pending" | "revoked";

/** Focus revalidation suspends the same owner. Explicit identity/account
 * changes revoke the lease, including an open native photo picker. */
export class AnnouncementOwnerLease {
  private owner: AnnouncementOwner | null = null;
  private actor: ConversationActorContext | null = null;
  private generation = 0;
  private listeners = new Set<() => void>();
  subscribe = (listener: () => void) => {this.listeners.add(listener); return () => {this.listeners.delete(listener);};};
  private changed = () => {this.listeners.forEach(listener => listener());};
  getOwner = () => this.owner;
  getActor = () => this.actor && !this.actor.signal.aborted ? this.actor : null;
  suspend = () => {this.actor = null;};
  revoke = () => {this.generation += 1; this.owner = null; this.actor = null; this.changed();};
  bind = (actor: ConversationActorContext) => {
    if (actor.signal.aborted) {this.suspend(); return this.owner;}
    const key = actor.expectedUserId + ":" + actor.expectedIdentityId;
    if (!this.owner || this.owner.key !== key) {
      this.revoke();
      this.owner = Object.freeze({key, userId: actor.expectedUserId, identityId: actor.expectedIdentityId, generation: this.generation});
      this.changed();
    }
    this.actor = actor;
    return this.owner;
  };
  current = (owner: AnnouncementOwner) => this.owner === owner;
  captureSelection = (owner: AnnouncementOwner): PhotoSelectionPermission | null => {
    if (!this.current(owner) || !this.getActor()) return null;
    return () => !this.current(owner) ? "revoked" : this.getActor() ? "ready" : "pending";
  };
}
