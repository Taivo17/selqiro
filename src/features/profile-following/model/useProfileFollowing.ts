"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useConversationActor } from "../../listing-conversation/model/useConversationActor";
import { useProviderControlRevision } from "../../../shared/provider-controls/useViewerReadScope";
import { providerControlRevision, subscribeProviderControlChanges } from "../../../shared/provider-controls/providerControlEvents";
import { profileFollowingClient } from "../api/profileFollowingClient";
import { isProfileFollowUuid, type ProfileFollowActor } from "./types";
import { EMPTY_PROFILE_FOLLOWING_VIEW, ProfileFollowingSession, type ProfileFollowingView } from "./profileFollowingSession";

/** Public profile following belongs to the selected identity. The captured JWT,
 * actor generation, visited profile and visibility revision form one lifetime. */
export function useProfileFollowing(targetIdentityId: string, profileKey: string) {
  const {actor, isCurrent, refresh} = useConversationActor();
  const visibility = useProviderControlRevision("visibility");
  const key = actor ? `${actor.generation}:${actor.expectedUserId}:${actor.expectedIdentityId}:${targetIdentityId}:${profileKey}:${visibility}` : "";
  const latest = useRef({actor, key});
  const current = useRef<{key: string; actor: ProfileFollowActor; session: ProfileFollowingSession} | null>(null);
  const [snapshot, setSnapshot] = useState<{key: string; actor: ProfileFollowActor | null; view: ProfileFollowingView}>
    ({key: "", actor: null, view: EMPTY_PROFILE_FOLLOWING_VIEW});
  useLayoutEffect(() => {
    latest.current = {actor, key};
    const previous = current.current;
    if (previous && (previous.key !== key || previous.actor !== actor)) previous.session.retire();
  }, [actor, key]);

  useEffect(() => {
    if (!actor || !isProfileFollowUuid(targetIdentityId) || actor.expectedIdentityId === targetIdentityId) return;
    const valid = () => latest.current.actor === actor && latest.current.key === key && isCurrent(actor)
      && providerControlRevision("visibility") === visibility && document.visibilityState !== "hidden";
    const session = new ProfileFollowingSession({actor, targetIdentityId, isCurrent: valid, client: profileFollowingClient});
    current.current = {key, actor, session};
    const update = () => setSnapshot({key, actor, view: session.getSnapshot()});
    const unsubscribe = session.subscribe(update);
    const retire = () => {
      session.retire();
      if (current.current?.session === session) current.current = null;
      setSnapshot({key, actor, view: EMPTY_PROFILE_FOLLOWING_VIEW});
    };
    // Both subscriptions invalidate synchronously, before React can commit a new
    // target/account view. A late server acknowledgement never changes that view.
    actor.signal.addEventListener("abort", retire, {once: true});
    const stopVisibility = subscribeProviderControlChanges(retire, "visibility");
    const documentChanged = () => {
      if (document.visibilityState === "hidden") retire();
      else refresh();
    };
    document.addEventListener("visibilitychange", documentChanged);
    update();
    if (valid()) void session.check();
    return () => {
      actor.signal.removeEventListener("abort", retire); stopVisibility();
      document.removeEventListener("visibilitychange", documentChanged);
      unsubscribe(); session.retire();
      if (current.current?.session === session) current.current = null;
    };
  }, [actor, targetIdentityId, profileKey, visibility, key, isCurrent, refresh]);

  const get = () => current.current?.key === key && current.current.actor === actor && actor && isCurrent(actor)
    && providerControlRevision("visibility") === visibility && document.visibilityState !== "hidden" ? current.current.session : null;
  return {
    view: snapshot.key === key && snapshot.actor === actor && actor && isCurrent(actor) ? snapshot.view : EMPTY_PROFILE_FOLLOWING_VIEW,
    check: () => get()?.check(),
    setFollowing: (desired: boolean) => get()?.setFollowing(desired),
  };
}
