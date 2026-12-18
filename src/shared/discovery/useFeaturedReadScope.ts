"use client";
import { useSyncExternalStore } from "react";
import { ACTIVE_IDENTITY_CHANGED_EVENT, ACTIVE_IDENTITY_CHANGING_EVENT, ACTIVE_IDENTITY_STORAGE_KEY,
  identityChangePending } from "../../features/v2-shell/model/identityEvents";

type IdentityBoundary = Readonly<{version: string; revision: number; initialized: boolean; settling: boolean}>;
type Audience = Readonly<{key: string; ready: boolean; actor: Readonly<{userId: string}> | null}>;
const initial: IdentityBoundary = Object.freeze({version: "unobserved", revision: 0, initialized: false, settling: false});

/** Observe the existing content-free identity signal. No identity fetch, actor
 * credential, or provider preference becomes client-side authority. */
export function createFeaturedIdentityBoundaryStore() {
  let snapshot = initial, stored: string | null | undefined, serial = 0, generation = 0, attached = false;
  const listeners = new Set<() => void>();
  const emit = (value: Omit<IdentityBoundary, "revision">) => {
    snapshot = Object.freeze({...value, revision: snapshot.revision + 1});
    for (const listener of listeners) listener();
  };
  function readVersion(): string | null {
    try {
      const value = window.localStorage.getItem(ACTIVE_IDENTITY_STORAGE_KEY);
      return value && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) ? value : null;
    } catch {return null;}
  }
  function reconcile(force: boolean) {
    const observed = readVersion(), changed = stored !== observed;
    const version = observed !== null && (changed || !snapshot.initialized) ? observed
      : force || snapshot.initialized && changed ? `local-${++serial}`
        : snapshot.initialized ? snapshot.version : "initial";
    stored = observed;
    if (!snapshot.initialized || snapshot.settling || changed || force)
      emit({version, initialized: true, settling: false});
  }
  const changing = () => {
    generation += 1;
    // The existing pending lease identifies the affected account. It is read
    // during render, so a signed-out viewer never waits on an old account.
    emit({...snapshot, settling: false});
  };
  const changed = () => {
    const own = ++generation;
    emit({...snapshot, settling: true});
    // notifyIdentityResolutionNeeded emits before writing its storage signal.
    // Adopt that completed signal, without starting a request in between.
    queueMicrotask(() => {if (attached && own === generation) reconcile(true);});
  };
  const storage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== ACTIVE_IDENTITY_STORAGE_KEY) return;
    generation += 1; reconcile(true);
  };
  return Object.freeze({
    getSnapshot: () => snapshot,
    getServerSnapshot: () => initial,
    subscribe(listener: () => void) {
      listeners.add(listener);
      if (!attached && typeof window !== "undefined") {
        attached = true;
        window.addEventListener(ACTIVE_IDENTITY_CHANGING_EVENT, changing);
        window.addEventListener(ACTIVE_IDENTITY_CHANGED_EVENT, changed);
        window.addEventListener("storage", storage);
        // A switch made while discovery was unmounted must invalidate a stored
        // cursor too. The version contains no account or identity information.
        reconcile(snapshot.settling);
      }
      return () => {
        listeners.delete(listener);
        if (!listeners.size && attached) {
          attached = false; generation += 1;
          window.removeEventListener(ACTIVE_IDENTITY_CHANGING_EVENT, changing);
          window.removeEventListener(ACTIVE_IDENTITY_CHANGED_EVENT, changed);
          window.removeEventListener("storage", storage);
        }
      };
    },
  });
}

export function featuredReadScope(audience: Audience, boundary: IdentityBoundary) {
  const userId = audience.actor?.userId ?? null;
  return {
    stableKey: JSON.stringify([userId ?? "anonymous", userId ? boundary.version : "public"]),
    requestKey: JSON.stringify([audience.key, userId ? boundary.version : "public", userId ? boundary.revision : 0]),
    ready: audience.ready && (!userId || boundary.initialized && !boundary.settling && !identityChangePending(userId)),
  };
}

const identityBoundary = createFeaturedIdentityBoundaryStore();
/** The page already owns its account/provider subscription. Keep privacy
 * refreshes in requestKey while the current visit keeps a stable ordering seed. */
export function useFeaturedReadScope(audience: Audience) {
  const boundary = useSyncExternalStore(identityBoundary.subscribe, identityBoundary.getSnapshot, identityBoundary.getServerSnapshot);
  return featuredReadScope(audience, boundary);
}
