"use client";
import { useEffect, useLayoutEffect, useState } from "react";
import { useConversationActor } from "../../listing-conversation/model/useConversationActor";
import { supabaseBrowserClient } from "../../../shared/supabase/browserClient";
import { ACTIVE_IDENTITY_CHANGING_EVENT, ACTIVE_IDENTITY_STORAGE_KEY } from "../../v2-shell/model/identityEvents";
import { AnnouncementOwnerLease, type AnnouncementOwner } from "./ownerLease";

export function useAnnouncementOwner() {
  const context = useConversationActor();
  const [lease] = useState(() => new AnnouncementOwnerLease());
  const [owner, setOwner] = useState<AnnouncementOwner | null>(null);
  useLayoutEffect(() => lease.subscribe(() => setOwner(lease.getOwner())), [lease]);
  useLayoutEffect(() => {
    if (context.actor) lease.bind(context.actor);
    else if (context.anonymous) lease.revoke();
    else lease.suspend();
  }, [context.actor, context.anonymous, lease]);
  useEffect(() => {
    const revoke = () => {lease.revoke();};
    const storage = (event: StorageEvent) => {
      if (event.key === null || event.key === ACTIVE_IDENTITY_STORAGE_KEY || event.key?.startsWith("sb-")) revoke();
    };
    const {data: {subscription}} = supabaseBrowserClient.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || (lease.getOwner() && session?.user.id !== lease.getOwner()?.userId)) revoke();
    });
    window.addEventListener(ACTIVE_IDENTITY_CHANGING_EVENT, revoke);
    window.addEventListener("storage", storage);
    return () => {lease.revoke(); subscription.unsubscribe(); window.removeEventListener(ACTIVE_IDENTITY_CHANGING_EVENT, revoke); window.removeEventListener("storage", storage);};
  }, [lease]);
  const ready = !!context.actor && !!owner && lease.current(owner) && context.isCurrent(context.actor)
    && owner.userId === context.actor.expectedUserId && owner.identityId === context.actor.expectedIdentityId;
  return {...context, owner, lease, ready};
}
