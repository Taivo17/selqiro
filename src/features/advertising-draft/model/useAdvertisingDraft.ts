"use client";
import { useEffect, useState } from "react";
import { AdvertisingDraftSession } from "./draftSession";
import { createServerAdvertisingDraftStore } from "./serverDraftStore";
import type { AdvertisingDraftOwner, AdvertisingDraftOwnerLease } from "./ownerLease";

export function useAdvertisingDraft(owner: AdvertisingDraftOwner, lease: AdvertisingDraftOwnerLease) {
  const [binding, setBinding] = useState<{
    session: AdvertisingDraftSession; state: ReturnType<AdvertisingDraftSession["getState"]>;
  } | null>(null);
  useEffect(() => {
    let live = true;
    // Focus revalidation keeps this owner. An explicit switch revokes the
    // lease, including pending server operations and native image pickers.
    const canAct = () => live && lease.current(owner);
    const session = new AdvertisingDraftSession({store: createServerAdvertisingDraftStore(owner, lease), canAct});
    const update = () => {if (live) setBinding({session, state: session.getState()});};
    const unsubscribe = session.subscribe(update);
    update();
    void session.load();
    return () => {live = false; unsubscribe(); session.dispose();};
  }, [owner, lease]);
  return binding;
}
