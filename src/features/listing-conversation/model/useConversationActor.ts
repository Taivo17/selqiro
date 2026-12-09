"use client";
import { uiMessage, safeUiError } from "../../../../lib/i18n/interfaceMessage";

import { useCallback, useEffect, useRef, useState } from "react";
import { supabaseBrowserClient } from "../../../shared/supabase/browserClient";
import { awaitBoundedRead } from "../../../shared/async/awaitBoundedRead";
import { ACTIVE_IDENTITY_CHANGED_EVENT, ACTIVE_IDENTITY_CHANGING_EVENT, ACTIVE_IDENTITY_STORAGE_KEY,
  identityChangePending, retireIdentityChangeForAccount } from "../../v2-shell/model/identityEvents";

export type ConversationActorContext = Readonly<{ expectedUserId: string; expectedIdentityId: string;
  accessToken: string; generation: number; signal: AbortSignal }>;
const uuid = (value: unknown): value is string => typeof value === "string"
  && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value)
  && value !== "00000000-0000-0000-0000-000000000000";

/** UI context only. Every action is checked again inside the atomic SQL RPC.
 * Invalidation is synchronous; no Supabase call runs under an auth callback lock. */
export function useConversationActor() {
  const generation = useRef(0), live = useRef(false), current = useRef<ConversationActorContext | null>(null);
  const controller = useRef<AbortController | null>(null), authUser = useRef<string | null>(null);
  const [actor, setActor] = useState<ConversationActorContext | null>(null);
  const [loading, setLoading] = useState(true), [error, setError] = useState<string | null>(null);
  const [anonymous, setAnonymous] = useState(false);
  const invalidate = useCallback(() => {
    generation.current += 1; current.current = null; controller.current?.abort();
    if (live.current) { setActor(null); setLoading(true); setError(null); setAnonymous(false); }
    return generation.current;
  }, []);
  const resolve = useCallback(async (version: number) => {
    if (!live.current || version !== generation.current) return;
    const pending = new AbortController(); controller.current = pending;
    try {
      const result = await awaitBoundedRead(async signal => {
        const check = () => {
          if (signal.aborted || !live.current || version !== generation.current)
            throw new Error(uiMessage("could_not_verify_the_account"));
        };
        const session = await supabaseBrowserClient.auth.getSession(); check();
        if (session.error) throw new Error(uiMessage("could_not_verify_your_sign_in"));
        if (!session.data.session) {retireIdentityChangeForAccount(null); return {kind: "anonymous" as const};}
        const uid = session.data.session.user.id, token = session.data.session.access_token;
        retireIdentityChangeForAccount(uid);
        if (identityChangePending(uid)) return {kind: "changing" as const};
        const user = await supabaseBrowserClient.auth.getUser(); check();
        if (user.error || !uuid(uid) || user.data.user?.id !== uid) throw new Error(uiMessage("check_the_signed_in_account"));
        const profile = await supabaseBrowserClient.from("profiles").select("active_identity_id").eq("id", uid).maybeSingle(); check();
        if (profile.error || !uuid(profile.data?.active_identity_id)) throw new Error(uiMessage("choose_an_active_identity"));
        return {kind: "ready" as const, uid, token, identityId: profile.data.active_identity_id};
      }, pending.signal, 20000, {
        timeout: () => new Error(uiMessage("could_not_verify_the_account")),
        aborted: () => new Error(uiMessage("could_not_verify_the_account")),
      });
      if (!live.current || version !== generation.current || pending.signal.aborted) return;
      if (result.kind === "anonymous") {setAnonymous(true); setLoading(false); return;}
      if (result.kind === "changing" || identityChangePending(result.uid)) return;
      authUser.current = result.uid;
      const value = Object.freeze({ expectedUserId: result.uid, expectedIdentityId: result.identityId,
        accessToken: result.token, generation: version, signal: pending.signal });
      current.current = value; setActor(value); setLoading(false);
    } catch (e) {
      if (!live.current || version !== generation.current) return;
      setLoading(false); setError(safeUiError(e, "could_not_verify_the_account"));
    }
  }, []);
  const refresh = useCallback(() => { const version = invalidate(); void resolve(version); }, [invalidate, resolve]);
  useEffect(() => {
    live.current = true; refresh();
    const changed = () => refresh();
    const changing = () => { invalidate(); };
    const storage = (event: StorageEvent) => {
      if (event.key === null || event.key === ACTIVE_IDENTITY_STORAGE_KEY || event.key?.startsWith("sb-")) refresh();
    };
    window.addEventListener(ACTIVE_IDENTITY_CHANGED_EVENT, changed);
    window.addEventListener(ACTIVE_IDENTITY_CHANGING_EVENT, changing);
    window.addEventListener("focus", changed); window.addEventListener("storage", storage);
    const { data: { subscription } } = supabaseBrowserClient.auth.onAuthStateChange((event, session) => {
      const uid = session?.user.id ?? null;
      if (uid === authUser.current && !["SIGNED_OUT", "USER_UPDATED", "TOKEN_REFRESHED"].includes(event)) return;
      retireIdentityChangeForAccount(uid);
      authUser.current = uid; const version = invalidate();
      setTimeout(() => { void resolve(version); }, 0);
    });
    return () => { live.current = false; invalidate(); subscription.unsubscribe();
      window.removeEventListener(ACTIVE_IDENTITY_CHANGED_EVENT, changed);
      window.removeEventListener(ACTIVE_IDENTITY_CHANGING_EVENT, changing);
      window.removeEventListener("focus", changed); window.removeEventListener("storage", storage); };
  }, [invalidate, refresh, resolve]);
  const isCurrent = useCallback((value: ConversationActorContext) => live.current && current.current === value
    && value.generation === generation.current && !value.signal.aborted, []);
  return { actor, loading, anonymous, error, refresh, isCurrent };
}
