import type {PublicationActor} from "../../../entities/listing/model/publicationJourney";
import {readOwnerContentRemoval, removeOwnerContent} from "../../../entities/owner-content-removal/api/client";
import type {OwnerContentRemovalInput} from "../../../entities/owner-content-removal/model/contract";
import type {ConversationActorContext} from "../../listing-conversation/model/useConversationActor";
import {OwnerContentDeletionSession} from "./ownerContentDeletionSession";

export type CollectionRemovalCandidate = Readonly<{key: string; title: string; contentType: "service" | "job";
  contentId: string; expectedRevision: string}>;
export type CollectionRemovalTarget = CollectionRemovalCandidate & OwnerContentRemovalInput & Readonly<{scopeKey: string}>;
export type CollectionRemovalOptions = Readonly<{
  context: {actor: ConversationActorContext | null; isCurrent: (actor: ConversationActorContext) => boolean};
  scopeKey: string; enabled?: boolean; blocked: () => boolean;
  prepare: (candidate: CollectionRemovalCandidate, actor: PublicationActor, signal: AbortSignal) => Promise<void>;
  removed: (target: CollectionRemovalTarget) => void; refresh: () => void;
}>;

/** Event-time controller dependencies are replaced only after a committed render.
 * A discarded render cannot change which actor or list receives an outcome. */
export function createOwnerCollectionRemovalBinding() {
  let committed: CollectionRemovalOptions | null = null;
  const options = () => {if (!committed) throw new Error("owner_unavailable"); return committed;};
  const context = () => {
    const o = committed, actor = o?.context.actor;
    return actor && o && o.enabled !== false && o.context.isCurrent(actor)
      ? {userId: actor.expectedUserId, identityId: actor.expectedIdentityId} : null;
  };
  const actor = async () => {const current = context(); if (!current) throw new Error("owner_changed"); return current;};
  const signal = () => {const current = options().context.actor; if (!current || !context()) throw new Error("owner_changed"); return current.signal;};
  const outcome = (receipt: Awaited<ReturnType<typeof readOwnerContentRemoval>>) => ({deleted: receipt.state === "removed", filesRemaining: receipt.filesRemaining});
  const session = new OwnerContentDeletionSession<CollectionRemovalCandidate, CollectionRemovalTarget>({
    context, actor, canAct: () => !!committed && !committed.blocked(),
    prepare: async (candidate, owner) => {
      const current = options(), scopeKey = current.scopeKey;
      await current.prepare(candidate, owner, signal());
      if (scopeKey !== options().scopeKey || !context()) throw new Error("owner_changed");
      return Object.freeze({...candidate, actor: owner, requestKey: crypto.randomUUID(), scopeKey});
    },
    remove: async target => outcome(await removeOwnerContent(target, signal())),
    read: async target => outcome(await readOwnerContentRemoval(target, signal())),
    removed: target => options().removed(target), refresh: () => options().refresh(),
  });
  return {session, update: (next: CollectionRemovalOptions) => {committed = next;}};
}
