import type { ConversationActorContext } from "../../listing-conversation/model/useConversationActor";

export type AdvertisingDraftOwner = Readonly<{key: string; userId: string; identityId: string; generation: number}>;
export type AdvertisingPhotoPermission = () => "ready" | "pending" | "revoked";

/** Local draft context, not server authorization. Revalidation may suspend the
 * same owner; logout or an explicit identity change revokes pending selections. */
export class AdvertisingDraftOwnerLease {
  private owner: AdvertisingDraftOwner | null = null;
  private actor: ConversationActorContext | null = null;
  private generation = 0;
  private listeners = new Set<() => void>();
  subscribe = (listener: () => void) => {this.listeners.add(listener); return () => {this.listeners.delete(listener);};};
  getOwner = () => this.owner;
  getActor = () => this.actor && !this.actor.signal.aborted ? this.actor : null;
  private notify = () => {this.listeners.forEach(listener => listener());};
  suspend = () => {if (this.actor) {this.actor = null; this.notify();}};
  revoke = () => {
    this.generation += 1; this.owner = null; this.actor = null;
    this.notify();
  };
  /** Storage is an invalidation hint only. The same stored user may keep an
   * unseen draft while the existing actor hook verifies auth again. Nothing
   * in this value grants a ready actor or authorizes a server operation. */
  authStorageChanged = (value: string | null) => {
    let sameUser = false;
    if (this.owner && typeof value === "string" && value.length <= 65536) {
      try {
        const session: unknown = JSON.parse(value);
        sameUser = !!session && typeof session === "object" && !Array.isArray(session)
          && "user" in session && !!session.user && typeof session.user === "object"
          && "id" in session.user && session.user.id === this.owner.userId;
      } catch { /* Missing or unrecognized auth state revokes the old owner. */ }
    }
    if (sameUser) this.suspend(); else this.revoke();
  };
  bind = (actor: ConversationActorContext) => {
    if (actor.signal.aborted) {this.suspend(); return this.owner;}
    const key = `${actor.expectedUserId}:${actor.expectedIdentityId}`;
    if (!this.owner || this.owner.key !== key) {
      this.revoke();
      this.owner = Object.freeze({key, userId: actor.expectedUserId, identityId: actor.expectedIdentityId, generation: this.generation});
    }
    if (this.actor !== actor) {this.actor = actor; this.notify();}
    return this.owner;
  };
  current = (owner: AdvertisingDraftOwner) => this.owner === owner;
  captureSelection = (owner: AdvertisingDraftOwner): AdvertisingPhotoPermission | null => {
    if (!this.current(owner) || !this.getActor()) return null;
    return () => !this.current(owner) ? "revoked" : this.getActor() ? "ready" : "pending";
  };
}
