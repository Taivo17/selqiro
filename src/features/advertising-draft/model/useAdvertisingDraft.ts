"use client";
import { useEffect, useState } from "react";
import { createEditableDraftStore } from "../../../shared/drafts/editableDraftStore";
import { AdvertisingDraftSession } from "./draftSession";
import type { AdvertisingDraftOwner, AdvertisingDraftOwnerLease } from "./ownerLease";

export function useAdvertisingDraft(owner: AdvertisingDraftOwner, lease: AdvertisingDraftOwnerLease) {
  const [binding, setBinding] = useState<{
    session: AdvertisingDraftSession; state: ReturnType<AdvertisingDraftSession["getState"]>;
  } | null>(null);
  useEffect(() => {
    let live = true;
    // Focus revalidation keeps this owner. An explicit switch revokes the
    // lease, including pending IndexedDB operations and native image pickers.
    const canAct = () => live && lease.current(owner);
    const session = new AdvertisingDraftSession({store: createEditableDraftStore(owner, {
      namespace: "advertising-create", canAct,
    }), canAct});
    const update = () => {if (live) setBinding({session, state: session.getState()});};
    const unsubscribe = session.subscribe(update);
    update();
    void session.load();
    return () => {live = false; unsubscribe(); session.dispose();};
  }, [owner, lease]);
  return binding;
}
