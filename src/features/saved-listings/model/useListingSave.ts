"use client";

import { useEffect, useRef, useState } from "react";
import type { useConversationActor } from "../../listing-conversation/model/useConversationActor";
import { useProviderControlRevision } from "../../../shared/provider-controls/useViewerReadScope";
import { providerControlRevision } from "../../../shared/provider-controls/providerControlEvents";
import { savedStatus, setSaved, type SavedStatus } from "../api/savedListings";

type Phase = "ready" | "saving" | "checking" | "failed";
type View = { key: string; phase: Phase; status: SavedStatus | null };

export function useListingSave(id: string, context: ReturnType<typeof useConversationActor>) {
  const { actor, isCurrent, refresh, loading, anonymous } = context;
  const revision = useProviderControlRevision("all");
  const key = actor ? [id, actor.expectedUserId, actor.expectedIdentityId, actor.generation, revision].join("/") : "";
  const [view, setView] = useState<View | null>(null);
  const action = useRef<{ key: string; run: () => void } | null>(null);

  useEffect(() => {
    if (!actor) return;
    const { expectedIdentityId: identity, expectedUserId: user } = actor;
    const lifetime = new AbortController();
    const retire = () => lifetime.abort();
    actor.signal.addEventListener("abort", retire, { once: true });
    const valid = () => !lifetime.signal.aborted && isCurrent(actor) && providerControlRevision("all") === revision;
    let timer: ReturnType<typeof setTimeout>;
    let busy = false;
    let status: SavedStatus | null = null;

    // A long timeout may overflow the 32-bit browser timer. Wake in bounded steps.
    function schedule(end: number) {
      if (!valid()) return;
      const left = end - Date.now();
      if (left <= 0) { status = { saved: false, expiresAt: null }; setView({ key, phase: "ready", status }); return; }
      timer = setTimeout(() => schedule(end), Math.min(left, 86_400_000));
    }

    async function run(change: boolean) {
      if (busy || !valid()) return;
      busy = true;
      clearTimeout(timer);
      const desired = change && status ? !status.saved : null;
      setView({ key, phase: desired === null ? "checking" : "saving", status });
      try {
        let next: SavedStatus;
        if (desired === null) next = await savedStatus(identity, id, user, lifetime.signal);
        else {
          try { next = await setSaved(identity, id, desired, user, lifetime.signal); }
          catch {
            // A lost response can mean a committed write. Only read it back.
            if (!valid()) return;
            next = await savedStatus(identity, id, user, lifetime.signal);
            if (next.saved !== desired) throw new Error("saved_unconfirmed");
          }
        }
        if (!valid()) return;
        status = next;
        setView({ key, phase: "ready", status });
        if (next.saved) schedule(Date.parse(next.expiresAt));
      } catch {
        if (!valid()) return;
        status = null;
        setView({ key, phase: "failed", status });
      } finally { busy = false; }
    }

    action.current = { key, run: () => void run(true) };
    const restored = (event: PageTransitionEvent) => { if (event.persisted) refresh(); };
    window.addEventListener("pageshow", restored);
    void run(false);
    return () => {
      retire();
      window.removeEventListener("pageshow", restored);
      actor.signal.removeEventListener("abort", retire);
      clearTimeout(timer);
      action.current = null;
    };
  }, [actor, id, isCurrent, key, refresh, revision]);

  const current = actor && view?.key === key && isCurrent(actor) ? view : null;
  const phase = current?.phase ?? (anonymous ? "ready" : loading || actor ? "checking" : "failed");
  return {
    phase, anonymous, saved: current?.status?.saved === true,
    login: "/auth?next=" + encodeURIComponent("/v2/listing/" + id),
    press: () => {
      if (!actor) refresh();
      else if (action.current?.key === key) action.current.run();
    },
  };
}
