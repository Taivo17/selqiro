"use client";
import { useEffect, useState } from "react";
import { listingDetailsApi } from "../../../entities/listing/api/listingDetailsEditClient";
import type { ListingEditActor } from "../../../entities/listing/model/listingEditSnapshot";
import { supabaseBrowserClient } from "../../../shared/supabase/browserClient";
import { ACTIVE_IDENTITY_CHANGED_EVENT, ACTIVE_IDENTITY_CHANGING_EVENT } from "../../v2-shell/model/identityEvents";
import { ListingDetailsSession, type ListingDetailsState } from "./listingDetailsSession";

export function useListingDetails(actor: ListingEditActor, listingId: string) {
  const [session, setSession] = useState<ListingDetailsSession | null>(null);
  const [state, setState] = useState<ListingDetailsState | null>(null);
  useEffect(() => {
    const current = new ListingDetailsSession({userId: actor.userId, identityId: actor.identityId, listingId}, listingDetailsApi);
    const unsubscribe = current.subscribe(() => setState(current.getSnapshot()));
    setSession(current); setState(current.getSnapshot());
    current.setContext({userId: actor.userId, identityId: actor.identityId}); void current.load();
    const drop = () => current.setContext(null);
    const auth = supabaseBrowserClient.auth.onAuthStateChange((event, next) => {
      if (event === "SIGNED_OUT" || next && next.user.id !== actor.userId) drop();
    }).data.subscription;
    const leaving = (event: BeforeUnloadEvent) => {
      if (current.isDirty() || current.getSnapshot().work === "saving") { event.preventDefault(); event.returnValue = ""; }
    };
    window.addEventListener(ACTIVE_IDENTITY_CHANGED_EVENT, drop);
    window.addEventListener(ACTIVE_IDENTITY_CHANGING_EVENT, drop);
    window.addEventListener("beforeunload", leaving);
    return () => { unsubscribe(); current.dispose(); auth.unsubscribe();
      window.removeEventListener(ACTIVE_IDENTITY_CHANGED_EVENT, drop);
      window.removeEventListener(ACTIVE_IDENTITY_CHANGING_EVENT, drop);
      window.removeEventListener("beforeunload", leaving); };
  }, [actor.userId, actor.identityId, listingId]);
  return {session, state};
}
