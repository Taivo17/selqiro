"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { getListingActivityActor } from "../../../entities/listing/api/getListingActivityActor";
import { identityChangePending } from "../../v2-shell/model/identityEvents";
import { OwnerContentDeletionSession } from "../../my-area-management/model/ownerContentDeletionSession";
import type { OwnerListingActivitySession } from "./ownerListingActivitySession";
import type { MyAreaMarketplaceItemRow } from "./myAreaMarketplaceItemRow";
import type { OwnerListingDeleteTarget } from "./ownerListingDeletion";
import { prepareOwnerListingDeletion, readOwnerListingDeletion, removeOwnerListing } from "./ownerListingDeletionClient";

/** Shares the owner section's actor and mutation lock. No independent list read,
 * direct storage deletion, or UI-owned authorization decision is introduced. */
export function useMyAreaListingDeletion(activity: OwnerListingActivitySession) {
  const [session] = useState(() => new OwnerContentDeletionSession<MyAreaMarketplaceItemRow, OwnerListingDeleteTarget>({
    context: () => activity.getSnapshot().actor,
    actor: async () => {
      if (identityChangePending(null)) throw new Error("context_changed");
      const actor = await getListingActivityActor();
      if (identityChangePending(actor.userId)) throw new Error("context_changed");
      return actor;
    },
    canAct: () => {
      const state = activity.getSnapshot();
      return !state.loading && !state.needsReload && state.busyKey === null && state.confirmation === null;
    },
    prepare: prepareOwnerListingDeletion, remove: removeOwnerListing, read: readOwnerListingDeletion,
    removed: target => activity.removeConfirmed(target.key, target.actor),
    refresh: () => activity.reload(),
  }));
  const state = useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot);
  useEffect(() => {
    activity.setDeletionGuard(() => session.isBlocking());
    session.activate();
    const unsubscribe = activity.subscribe(() => session.syncContext());
    return () => { unsubscribe(); activity.setDeletionGuard(null); session.deactivate(); };
  }, [activity, session]);
  return { state, session };
}
