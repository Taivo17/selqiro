"use client";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { useConversationActor } from "../../listing-conversation/model/useConversationActor";
import { useProviderControlRevision } from "../../../shared/provider-controls/useViewerReadScope";
import { providerControlRevision, subscribeProviderControlChanges } from "../../../shared/provider-controls/providerControlEvents";
import { profileFollowingRevision, subscribeProfileFollowingChanges } from "../../profile-following/model/profileFollowingEvents";
import { newsClient } from "../api/newsClient";
import { NewsSession } from "./newsSession";
import { EMPTY_NEWS_VIEW, newsResume, type NewsResume, type NewsView } from "./newsState";
import { clearNewsReturn, readNewsSourceReturn, restoreNewsAnchor, saveNewsReturn, type NewsReturnContext } from "./newsReturnContext";
import type { NewsActor } from "./types";
import type { NewsCollectionKind } from "../../../entities/news/model/protocol";

type Held = {userId: string; identityId: string; resume: NewsResume; anchor?: Pick<NewsReturnContext, "anchor" | "anchorTop" | "scrollY">};
export function useNews() {
  const account = useConversationActor(), {actor, isCurrent, refresh} = account;
  const visibility = useProviderControlRevision("discovery");
  const [following, setFollowing] = useState(profileFollowingRevision);
  useEffect(() => {
    const changed = () => setFollowing(profileFollowingRevision());
    const stop = subscribeProfileFollowingChanges(changed); changed(); return stop;
  }, []);
  const key = actor ? `${actor.generation}:${actor.expectedUserId}:${actor.expectedIdentityId}:${visibility}:${following}` : "";
  const latest = useRef({actor, key}), current = useRef<{key: string; actor: NewsActor; session: NewsSession} | null>(null);
  const held = useRef<Held | null>(null);
  const restoration = useRef<Pick<NewsReturnContext, "anchor" | "anchorTop" | "scrollY"> | null>(null);
  const groupOrigin = useRef<Pick<NewsReturnContext, "anchor" | "anchorTop" | "scrollY"> | null>(null);
  const [saved, setSaved] = useState<{key: string; actor: NewsActor | null; view: NewsView}>({key: "", actor: null, view: EMPTY_NEWS_VIEW});
  const preserve = (session: NewsSession, owner: NewsActor) => {
    const resume = newsResume(session.getSnapshot());
    if (resume) held.current = {userId: owner.expectedUserId, identityId: owner.expectedIdentityId, resume,
      anchor: {anchor: null, anchorTop: 0, scrollY: window.scrollY}};
  };
  useLayoutEffect(() => {
    latest.current = {actor, key};
    const previous = current.current;
    if (previous && (previous.key !== key || previous.actor !== actor)) {
      if (previous.actor !== actor) preserve(previous.session, previous.actor);
      else {held.current = null; clearNewsReturn();}
      previous.session.retire();
    }
  }, [actor, key]);

  useEffect(() => {
    if (!actor) return;
    const valid = () => latest.current.actor === actor && latest.current.key === key && isCurrent(actor)
      && providerControlRevision("discovery") === visibility && profileFollowingRevision() === following
      && document.visibilityState !== "hidden";
    const session = new NewsSession({actor, isCurrent: valid, client: newsClient});
    current.current = {key, actor, session};
    const update = () => setSaved({key, actor, view: session.getSnapshot()});
    const unsubscribe = session.subscribe(update);
    const retire = (keep: boolean) => {
      if (keep) preserve(session, actor); else {held.current = null; restoration.current = null; clearNewsReturn();}
      session.retire();
      if (current.current?.session === session) current.current = null;
      setSaved({key, actor, view: EMPTY_NEWS_VIEW});
    };
    const actorAborted = () => retire(true), visibilityChanged = () => retire(true), followingChanged = () => retire(false);
    actor.signal.addEventListener("abort", actorAborted, {once: true});
    const stopVisibility = subscribeProviderControlChanges(visibilityChanged, "discovery");
    const stopFollowing = subscribeProfileFollowingChanges(followingChanged);
    const documentChanged = () => {if (document.visibilityState === "hidden") retire(true); else refresh();};
    document.addEventListener("visibilitychange", documentChanged);
    const candidate = held.current;
    const source = readNewsSourceReturn(actor.expectedUserId, actor.expectedIdentityId);
    const resume = candidate?.userId === actor.expectedUserId && candidate.identityId === actor.expectedIdentityId
      ? candidate.resume : source?.resume;
    restoration.current = candidate?.userId === actor.expectedUserId && candidate.identityId === actor.expectedIdentityId
      ? candidate.anchor ?? null : source;
    held.current = null;
    update();
    if (valid()) void session.start(resume).then(() => {if (resume && valid()) void session.checkNew();});
    const interval = window.setInterval(() => {if (valid()) void session.checkNew();}, 60_000);
    return () => {
      window.clearInterval(interval); actor.signal.removeEventListener("abort", actorAborted);
      document.removeEventListener("visibilitychange", documentChanged); stopVisibility(); stopFollowing();
      unsubscribe(); session.retire(); if (current.current?.session === session) current.current = null;
    };
  }, [actor, key, visibility, following, isCurrent, refresh]);

  const get = () => current.current?.key === key && current.current.actor === actor && actor && isCurrent(actor)
    && profileFollowingRevision() === following && providerControlRevision("discovery") === visibility
    && document.visibilityState !== "hidden" ? current.current.session : null;
  const view = saved.key === key && saved.actor === actor && actor && isCurrent(actor)
    && profileFollowingRevision() === following && providerControlRevision("discovery") === visibility ? saved.view : EMPTY_NEWS_VIEW;
  useEffect(() => {
    if (view.phase !== "ready" || !restoration.current) return;
    const position = restoration.current; restoration.current = null;
    const frame = window.requestAnimationFrame(() => restoreNewsAnchor(position));
    return () => window.cancelAnimationFrame(frame);
  }, [view.phase, view.page?.snapshot, view.collection]);

  function remember(event: MouseEvent<HTMLAnchorElement>, targetHref: string) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented || !actor) return;
    const session = get(), resume = session ? newsResume(session.getSnapshot()) : null;
    if (!resume) return;
    const anchor = event.currentTarget.closest<HTMLElement>("[data-news-anchor]");
    saveNewsReturn({userId: actor.expectedUserId, identityId: actor.expectedIdentityId, resume, targetHref,
      anchor: anchor?.dataset.newsAnchor ?? null, anchorTop: anchor?.getBoundingClientRect().top ?? 0});
  }
  return {account, view, remember,
    async openCollection(identityId: string, kind: NewsCollectionKind, element: HTMLElement) {
      groupOrigin.current = {anchor: `publisher:${identityId}`, anchorTop: element.getBoundingClientRect().top, scrollY: window.scrollY};
      await get()?.openCollection(identityId, kind);
    },
    async closeCollection() {
      const session = get(), publisher = session?.getSnapshot().collection?.publisher.identityId;
      restoration.current = groupOrigin.current ?? {anchor: publisher ? `publisher:${publisher}` : null, anchorTop: 120, scrollY: 0};
      await session?.closeCollection();
    },
    next: () => get()?.loadMore(), previous: (first = false) => get()?.previous(first), retry: () => get()?.retry(),
    changePeriod: (periodOffset: number) => {restoration.current = null; clearNewsReturn(); return get()?.changePeriod(periodOffset);},
    refresh: () => {restoration.current = null; clearNewsReturn(); held.current = null; return get()?.refresh();},
    checkNew: () => get()?.checkNew(),
  };
}
