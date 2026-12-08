"use client";

import {prepareListingPhoto} from "../../../entities/listing/model/listingPhotoPreparation";
import {PublicationPhotoPreparationLane} from "../../../entities/listing/model/publicationPhotoPreparationLane";
import type { OrdinaryPublicationTimingReport } from "../../../entities/listing/model/ordinaryPublicationTimingReport";
import { useCallback, useEffect, useRef, useState } from "react";
import { v2IntegrationEnabled, publicationUploadOrigin } from "../../../shared/config/v2Integration";
import { supabaseBrowserClient } from "../../../shared/supabase/browserClient";
import { getListingActivityActor } from "../../../entities/listing/api/getListingActivityActor";
import { publicationJourneyRequest, putPublicationPart } from "../../../entities/listing/api/publicationJourneyClient";
import { ACTIVE_IDENTITY_CHANGED_EVENT, ACTIVE_IDENTITY_CHANGING_EVENT, ACTIVE_IDENTITY_STORAGE_KEY,
  identityChangePending } from "../../v2-shell/model/identityEvents";
import { OrdinaryPublicationSession, type JourneyJournal, type PublicationView } from "./ordinaryPublicationSession";
import type { PublicationActor } from "../../../entities/listing/model/publicationJourney";
import { publicationRecoveryDetail, type PublicationRecoveryDetail } from "../../../entities/listing/model/publicationRecovery";

/** Only bounds the UI wait. A timed-out acceptance write may still finish remotely. */
export async function awaitPublicationReadiness<T>(work: PromiseLike<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([work,
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("publication_readiness_timeout")), 15000); }),
    ]);
  } finally { clearTimeout(timer); }
}

type Callbacks = {
  suspend?: () => void; accountChanged?: () => void;
};
const initialView = (): PublicationView => ({phase: "editing", message: "", snapshot: null, receipt: null});
const sameActor = (a: PublicationActor | null, b: PublicationActor) => a?.userId === b.userId && a.identityId === b.identityId;
const journalKey = (a: PublicationActor) => `selqiro:v2:publication:1:${a.userId}:${a.identityId}`;

/** Resolves the create form's actor even when ordinary publishing is disabled.
 * Focus rechecks keep the same actor's DOM and files mounted; a real context
 * change retires commands synchronously before asynchronous context reads. */
export function useOrdinaryPublication(userId: string, callbacks: Callbacks = {}) {
  const session = useRef<OrdinaryPublicationSession | null>(null), epoch = useRef(0);
  const preparationLane = useRef<PublicationPhotoPreparationLane | null>(null);
  if (!preparationLane.current) preparationLane.current = new PublicationPhotoPreparationLane(prepareListingPhoto);
  const prepareLocalPhoto = preparationLane.current.preparePhoto;
  const owner = useRef<PublicationActor | null>(null), ready = useRef(false);
  // Hide old diagnostics and revoke their captured download handlers during a
  // new-account render, before effect cleanup has retired the old session.
  const renderedUserId = useRef(userId); renderedUserId.current = userId;
  const callbacksRef = useRef(callbacks); callbacksRef.current = callbacks;
  const [actor, setActor] = useState<PublicationActor | null>(null);
  const [view, setView] = useState<PublicationView>(initialView);
  const [timingState, setTimingState] = useState<Readonly<{session: OrdinaryPublicationSession; report: OrdinaryPublicationTimingReport | null}> | null>(null);
  const [contextReady, setContextReady] = useState(false);
  const [, setContextVersion] = useState(0);
  const [contextError, setContextError] = useState<string | null>(null);
  const [contextRecovery, setContextRecovery] = useState<PublicationRecoveryDetail | null>(null);
  const [contextNotice, setContextNotice] = useState<string | null>(null);
  const [contextRequest, setContextRequest] = useState(0);
  const rejectedOwner = useRef<PublicationActor | null>(null);
  const contextFailure = useRef<(expected: PublicationActor, detail?: PublicationRecoveryDetail) => void>(() => {});
  const enabled = v2IntegrationEnabled();
  const canAct = useCallback((expected: PublicationActor) => expected.userId === userId && renderedUserId.current === userId && ready.current && sameActor(owner.current, expected)
    && !identityChangePending(userId), [userId]);
  const ownsForm = useCallback((expected: PublicationActor) => expected.userId === userId && renderedUserId.current === userId && sameActor(owner.current, expected)
    && !identityChangePending(userId), [userId]);
  const rejectContext = useCallback((expected: PublicationActor) => contextFailure.current(expected), []);

  useEffect(() => {
    let alive = true, accountClosed = false, readVersion = 0, recoveryEventPending = false;
    const suspend = () => {
      ++epoch.current; ready.current = false; owner.current = null;
      session.current?.invalidate(); session.current = null; setTimingState(null);
      callbacksRef.current.suspend?.(); setContextReady(false);
      // A focus read may already have set ready=false. The owner ref still
      // changed, so always repaint the wrapper that hides the previous actor.
      setContextVersion(value => value + 1);
    };
    const reject = (expected: PublicationActor, detail?: PublicationRecoveryDetail) => {
      if (!alive || accountClosed || !sameActor(owner.current, expected)) return;
      ++readVersion;
      // Location-prefill refusals can happen before any publication exists.
      rejectedOwner.current = null;
      try { if (localStorage.getItem(journalKey(expected))) rejectedOwner.current = expected; } catch { /* No claim about unreadable storage. */ }
      setContextNotice(null); suspend();
      setContextRecovery(detail ?? {code: "context_refused", stage: "auth"});
      setContextError("publicationContextUnavailable");
    };
    contextFailure.current = reject;
    const refresh = (hard = false, recoverPending = false, settled?: () => void) => {
      if (!alive || accountClosed) {settled?.(); return;}
      if (hard) suspend();
      ready.current = false; setContextReady(false); setContextError(null); setContextRecovery(null);
      const version = ++readVersion;
      if (identityChangePending(userId)) {settled?.(); return;}
      // Never re-enter Supabase from its synchronous auth callback.
      queueMicrotask(() => { void (async () => {
        try {
          const current = await awaitPublicationReadiness(getListingActivityActor());
          if (!alive || accountClosed || readVersion !== version || identityChangePending(userId)) return;
          if (current.userId !== userId) throw new Error("context_changed");
          if (rejectedOwner.current?.userId !== userId) rejectedOwner.current = null;
          if (rejectedOwner.current) {
            if (sameActor(rejectedOwner.current, current)) {
              setContextNotice(null); rejectedOwner.current = null;
            } else setContextNotice("previousIdentityPublication");
          }
          if (owner.current && !sameActor(owner.current, current)) suspend();
          const stableActor = sameActor(owner.current, current) ? owner.current! : Object.freeze({ ...current });
          owner.current = stableActor; setActor(stableActor);
          if (enabled && !session.current) {
            const key = journalKey(stableActor), generation = epoch.current;
            const s = new OrdinaryPublicationSession({actor: stableActor, projectOrigin: process.env.NEXT_PUBLIC_SUPABASE_URL!,
              storageOrigin: publicationUploadOrigin(),
              readJournal: () => { const value = localStorage.getItem(key); return value ? JSON.parse(value) as JourneyJournal : null; },
              writeJournal: j => localStorage.setItem(key, JSON.stringify(j)), clearJournal: () => localStorage.removeItem(key),
              withLock: async work => {
                if (!navigator.locks) throw new Error("lock_unavailable");
                return navigator.locks.request(key, {ifAvailable: true}, lock => { if (!lock) throw new Error("busy_elsewhere"); return work(); });
              },
              request: (action, body, signal, observer) => publicationJourneyRequest(stableActor, action, body, signal, observer),
              onContextRejected: detail => {
                if (alive && epoch.current === generation && session.current === s) reject(stableActor, detail);
              },
              putPart: putPublicationPart, uuid: () => crypto.randomUUID(), preparePhoto: prepareLocalPhoto,
              canOwnForm: () => ownsForm(stableActor),
              digest: async bytes => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", await bytes.arrayBuffer())), b => b.toString(16).padStart(2, "0")).join(""),
            });
            session.current = s;
            s.subscribe(next => { if (alive && epoch.current === generation && session.current === s) setView(next); });
            s.subscribeTiming(() => { if (alive && epoch.current === generation && session.current === s)
              setTimingState({session: s, report: s.getTimingSnapshot()}); });
            setTimingState({session: s, report: s.getTimingSnapshot()});
            // Returning to the form reconciles its saved command automatically.
            // Temporary read failure gets one bounded retry, never a new publish.
            await s.inspect({automatic: true});
            if (!alive || accountClosed || readVersion !== version || session.current !== s) return;
          } else if (recoverPending && session.current?.canAutomaticallyInspect()) {
            // A focus/connectivity event may recover a failed read, never an
            // image upload or publication. One event batch shares one operation.
            const s = session.current;
            await s.inspect({automatic: true});
            if (!alive || accountClosed || readVersion !== version || session.current !== s) return;
          }
          if (!alive || accountClosed || readVersion !== version || identityChangePending(userId)) return;
          ready.current = true; setContextReady(true);
        } catch (error) {
          if (!alive || accountClosed || readVersion !== version) return;
          suspend();
          setContextRecovery(error instanceof Error && error.message === "publication_readiness_timeout"
            ? {code: "auth_timeout", stage: "auth"} : publicationRecoveryDetail(error, "auth"));
          setContextError("identityUnavailable");
        } finally {settled?.();}
      })(); });
    };
    const changing = () => { ++readVersion; suspend(); setContextError(null); };
    const changed = () => refresh(true);
    const focus = () => {
      if (recoveryEventPending) return;
      recoveryEventPending = true;
      refresh(identityChangePending(userId), true, () => {recoveryEventPending = false;});
    };
    const online = () => {if (session.current?.canAutomaticallyInspect()) focus();};
    const storage = (event: StorageEvent) => {
      if (event.key === null || event.key === ACTIVE_IDENTITY_STORAGE_KEY || event.key?.startsWith("sb-")
        || (owner.current && event.key === journalKey(owner.current))) refresh(true);
    };
    const auth = supabaseBrowserClient.auth.onAuthStateChange((event, next) => {
      if (event === "SIGNED_OUT" || (next && next.user.id !== userId)) {
        accountClosed = true; ++readVersion; rejectedOwner.current = null; setContextNotice(null);
        suspend(); callbacksRef.current.accountChanged?.(); setActor(null);
      } else if (event === "SIGNED_IN") refresh(false);
    }).data.subscription;
    window.addEventListener(ACTIVE_IDENTITY_CHANGING_EVENT, changing);
    window.addEventListener(ACTIVE_IDENTITY_CHANGED_EVENT, changed);
    window.addEventListener("storage", storage); window.addEventListener("focus", focus); window.addEventListener("online", online);
    refresh();
    return () => {
      alive = false; ++readVersion; ++epoch.current; ready.current = false; owner.current = null;
      if (contextFailure.current === reject) contextFailure.current = () => {};
      session.current?.invalidate(); session.current = null; callbacksRef.current.suspend?.();
      window.removeEventListener(ACTIVE_IDENTITY_CHANGING_EVENT, changing);
      window.removeEventListener(ACTIVE_IDENTITY_CHANGED_EVENT, changed);
      window.removeEventListener("storage", storage); window.removeEventListener("focus", focus); window.removeEventListener("online", online); auth.unsubscribe();
    };
  }, [enabled, userId, contextRequest]);
  // Hide old evidence even in the render before a new identity's effect runs.
  const timing = actor && actor.userId === userId && ownsForm(actor) && timingState?.session === session.current ? timingState.report : null;
  const canDownloadTiming = () => {try {return !!actor && actor.userId === renderedUserId.current && canAct(actor)
    && timing !== null && session.current?.getTimingSnapshot() === timing;}
    catch {return false;}};
  return {enabled, actor, view, timing, canDownloadTiming, contextReady, contextError, contextRecovery, contextNotice, session, epoch, canAct, ownsForm, rejectContext, prepareLocalPhoto,
    retryContext: () => { if (contextError) setContextRequest(value => value + 1); }};
}
