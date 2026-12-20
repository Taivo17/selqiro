"use client";
import { useEffect, useState } from "react";
import { createEditableDraftStore, type EditableDraftRecord } from "../../../shared/drafts/editableDraftStore";
import type { AdvertisingDraftOwner, AdvertisingDraftOwnerLease } from "./ownerLease";

/** Old IndexedDB content is offered for deliberate import only. This reader
 * never mutates or deletes the earlier browser copy. */
export function useBrowserAdvertisingDraft(owner: AdvertisingDraftOwner, lease: AdvertisingDraftOwnerLease) {
  const [state, setState] = useState<{record: EditableDraftRecord | null; error: boolean}>({record: null, error: false});
  useEffect(() => {
    let active = true;
    const canAct = () => active && lease.current(owner);
    const store = createEditableDraftStore(owner, {namespace: "advertising-create", canAct});
    void store.read().then(record => {
      if (canAct()) setState({record: record?.draft ? record : null, error: false});
    }).catch(() => {if (canAct()) setState({record: null, error: true});});
    return () => {active = false;};
  }, [owner, lease]);
  return state;
}
