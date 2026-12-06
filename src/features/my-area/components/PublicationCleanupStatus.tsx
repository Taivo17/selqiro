"use client";

import { useEffect, useRef, useState } from "react";
import { accountUiMessages } from "@/lib/i18n/catalogs/accountUi";
import { useV2Translation } from "@/src/shared/i18n/V2LanguageProvider";
import type { PublicationActor } from "../../../entities/listing/model/publicationJourney";
import { publicationRecoveryDetail } from "../../../entities/listing/model/publicationRecovery";
import { supabaseBrowserClient } from "../../../shared/supabase/browserClient";
import { ACTIVE_IDENTITY_CHANGED_EVENT, ACTIVE_IDENTITY_CHANGING_EVENT, ACTIVE_IDENTITY_STORAGE_KEY,
  identityChangePending } from "../../v2-shell/model/identityEvents";
import { publicationJourneyRequest } from "../../../entities/listing/api/publicationJourneyClient";
import { maintainListingPhotos, type PhotoMaintenanceView } from "../model/photoMaintenance";

/** Quiet on success. A finite actor-bound run may continue existing eligible
 * cleanup; no timers keep retrying an unknown write or an unchanged queue. */
export default function PublicationCleanupStatus({ actor }: { actor: PublicationActor }) {
  const { t } = useV2Translation(accountUiMessages);
  const owner = `${actor.userId}:${actor.identityId}`, currentOwner = useRef(owner);
  currentOwner.current = owner;
  const [view, setView] = useState<PhotoMaintenanceView | null>(null);
  const [viewOwner, setViewOwner] = useState(owner);
  const [revision, refresh] = useState(0), [copied, setCopied] = useState<string | null>(null);
  useEffect(() => {
    let active = true, latest: PhotoMaintenanceView | null = null;
    const abort = new AbortController();
    const update = (next: PhotoMaintenanceView) => {
      if (active && currentOwner.current === owner) { latest = next; setView(next); }
    };
    const drop = () => {
      active = false; abort.abort();
      if (currentOwner.current === owner) setView(null);
    };
    const pause = () => {
      if (!active) return;
      if (latest?.phase === "working" || latest?.phase === "reading") {
        update({ ...latest, phase: "paused" });
      }
      active = false; abort.abort();
    };
    const visibility = () => { if (document.visibilityState !== "visible") pause(); };
    const storage = (event: StorageEvent) => {
      if (event.key === null || event.key === ACTIVE_IDENTITY_STORAGE_KEY || event.key?.startsWith("sb-")) drop();
    };
    const { data: { subscription } } = supabaseBrowserClient.auth.onAuthStateChange((_event, next) => {
      if (next?.user.id !== actor.userId) drop();
    });
    window.addEventListener(ACTIVE_IDENTITY_CHANGING_EVENT, drop);
    window.addEventListener(ACTIVE_IDENTITY_CHANGED_EVENT, drop);
    window.addEventListener("offline", pause);
    window.addEventListener("storage", storage);
    document.addEventListener("visibilitychange", visibility);
    setViewOwner(owner); setView(null); setCopied(null);
    const timeout = setTimeout(pause, 90_000);
    const run = (canWrite: boolean) => maintainListingPhotos({
      read: signal => publicationJourneyRequest(actor, "owner-cleanup-status", {
        p_expected_user_id: actor.userId, p_expected_identity_id: actor.identityId }, signal),
      continue: signal => publicationJourneyRequest(actor, "owner-cleanup-continue", {
        p_expected_user_id: actor.userId, p_expected_identity_id: actor.identityId }, signal),
      available: () => canWrite && active && currentOwner.current === owner
        && !identityChangePending(actor.userId) && document.visibilityState === "visible" && navigator.onLine,
    }, abort.signal, update);
    void (async () => {
      try {
        // The server still validates every claim. This browser lock merely
        // prevents this account's tabs from starting concurrent automatic runs.
        if (navigator.locks?.request) {
          await navigator.locks.request(`selqiro:v2:photo-maintenance:${actor.userId}`,
            { ifAvailable: true }, lock => run(Boolean(lock)));
        } else await run(true); // Server leases also protect browsers without Web Locks.
      } catch (error) {
        update({ phase: "error", summary: null, cleanup: null, failure: publicationRecoveryDetail(error, "lock") });
      } finally { clearTimeout(timeout); }
    })();
    return () => {
      active = false; abort.abort(); clearTimeout(timeout); subscription.unsubscribe();
      window.removeEventListener(ACTIVE_IDENTITY_CHANGING_EVENT, drop);
      window.removeEventListener(ACTIVE_IDENTITY_CHANGED_EVENT, drop);
      window.removeEventListener("offline", pause);
      window.removeEventListener("storage", storage);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [actor.userId, actor.identityId, owner, revision]);

  if (viewOwner !== owner || !view || view.phase === "reading" || view.phase === "done") return null;
  if (view.phase === "working") return <p role="status" className="mt-4 text-sm text-neutral-600">{t("photo_maintenance_running")}</p>;
  const details = JSON.stringify({ format: "selqiro-photo-maintenance-v1", phase: view.phase,
    ...(view.summary ? { pending: view.summary.pending, blocked: view.summary.blocked,
      needs_attention: view.summary.needs_attention } : {}),
    ...(view.cleanup ? { cleanupReport: view.cleanup } : {}),
    ...(view.failure ? { failure: view.failure } : {}) }, null, 2);
  const copy = async () => {
    try { await navigator.clipboard.writeText(details); setCopied(details); }
    catch { setCopied(null); }
  };
  return <section className="mt-4 space-y-3 rounded-2xl border border-neutral-200 p-4" aria-label={t("photo_maintenance_title")}>
    <p role="status" className="text-sm">{t(view.phase === "error" ? "photo_maintenance_unavailable"
      : view.phase === "paused" ? "photo_maintenance_paused" : "photo_maintenance_incomplete")}</p>
    <button type="button" onClick={() => refresh(n => n + 1)}
      className="min-h-11 rounded-full border px-4 py-2 text-sm font-bold">{t("photo_maintenance_retry")}</button>
    <details className="text-sm text-neutral-600">
      <summary className="cursor-pointer">{t("photo_maintenance_details")}</summary>
      <pre className="my-3 whitespace-pre-wrap break-words text-xs">{details}</pre>
      <button type="button" className="min-h-11 rounded-full border px-4 py-2 text-sm"
        onClick={() => { void copy(); }}>
        {t("photo_maintenance_copy")}
      </button>
      {copied === details ? <p role="status">{t("photo_maintenance_copied")}</p> : null}
    </details>
  </section>;
}
