"use client";
import { useEffect, useLayoutEffect, useState } from "react";
import { useConversationActor } from "../../listing-conversation/model/useConversationActor";
import { supabaseBrowserClient } from "../../../shared/supabase/browserClient";
import { ACTIVE_IDENTITY_CHANGING_EVENT, ACTIVE_IDENTITY_STORAGE_KEY } from "../../v2-shell/model/identityEvents";
import { AdvertisingDraftOwnerLease, type AdvertisingDraftOwner } from "./ownerLease";

export function useAdvertisingOwner() {
  const context = useConversationActor();
  const [lease] = useState(() => new AdvertisingDraftOwnerLease());
  const [{owner}, setSnapshot] = useState<{owner: AdvertisingDraftOwner | null}>({owner: null});
  useLayoutEffect(() => lease.subscribe(() => setSnapshot({owner: lease.getOwner()})), [lease]);
  useLayoutEffect(() => {
    if (context.actor) lease.bind(context.actor);
    else if (context.anonymous) lease.revoke();
    else lease.suspend();
  }, [context.actor, context.anonymous, lease]);
  useEffect(() => {
    const revoke = () => {lease.revoke();};
    const storage = (event: StorageEvent) => {
      if (event.key === null || event.key === ACTIVE_IDENTITY_STORAGE_KEY) revoke();
      else if (event.key.startsWith("sb-")) lease.authStorageChanged(event.newValue);
    };
    const {data: {subscription}} = supabaseBrowserClient.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || (lease.getOwner() && session?.user.id !== lease.getOwner()?.userId)) revoke();
      else if (event === "TOKEN_REFRESHED" || event === "USER_UPDATED") lease.suspend();
    });
    window.addEventListener(ACTIVE_IDENTITY_CHANGING_EVENT, revoke);
    window.addEventListener("storage", storage);
    return () => {lease.revoke(); subscription.unsubscribe(); window.removeEventListener(ACTIVE_IDENTITY_CHANGING_EVENT, revoke); window.removeEventListener("storage", storage);};
  }, [lease]);
  const ready = !!context.actor && !!owner && lease.current(owner) && lease.getActor() === context.actor && context.isCurrent(context.actor)
    && owner.userId === context.actor.expectedUserId && owner.identityId === context.actor.expectedIdentityId;
  return {...context, owner, lease, ready};
}
