"use client";
import {useEffect, useLayoutEffect, useState, useSyncExternalStore} from "react";
import {createOwnerCollectionRemovalBinding, type CollectionRemovalCandidate,
  type CollectionRemovalOptions} from "./ownerCollectionRemovalBinding";
export type {CollectionRemovalCandidate, CollectionRemovalTarget} from "./ownerCollectionRemovalBinding";

/** A section owns its list; this adapter binds a single confirmed removal to its
 * existing authenticated actor lease and the shared durable server receipt. */
export function useOwnerCollectionRemoval(options: CollectionRemovalOptions) {
  const [binding] = useState(createOwnerCollectionRemovalBinding), {session} = binding;
  useLayoutEffect(() => {binding.update(options);});
  const snapshot = useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot);
  useEffect(() => {session.activate(); return () => session.deactivate();}, [session]);
  useLayoutEffect(() => {
    session.invalidate(); session.syncContext();
    const actor = options.context.actor, invalidated = () => session.invalidate();
    actor?.signal.addEventListener("abort", invalidated, {once: true});
    return () => actor?.signal.removeEventListener("abort", invalidated);
  }, [session, options.context.actor, options.scopeKey, options.enabled]);
  const state = snapshot.confirmation && snapshot.confirmation.scopeKey !== options.scopeKey
    ? {...snapshot, confirmation: null} : snapshot;
  return {session, state, request: (candidate: CollectionRemovalCandidate) => void session.request(candidate),
    cancel: () => session.cancel(), confirm: () => void session.confirm(state.confirmation),
    check: () => void session.check(state.recovery), isBlocking: () => session.isBlocking()};
}
