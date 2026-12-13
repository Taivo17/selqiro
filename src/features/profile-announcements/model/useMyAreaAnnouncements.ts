"use client";
import { useEffect, useState } from "react";
import type { AnnouncementCursor, OwnerAnnouncementPage } from "../../../entities/profile-announcement/model/protocol";
import { useScopedListPreview } from "../../my-area-management/model/useScopedListPreview";
import { announcementClient } from "../api/announcementClient";
import { AnnouncementListDeletion, idleAnnouncementDeletion, type AnnouncementListDeletionView } from "./announcementListDeletion";
import { announcementCursorKey, nextAnnouncementCursors } from "./pagination";
import type { AnnouncementOwner } from "./ownerLease";
import { useAnnouncementOwner } from "./useAnnouncementOwner";

type Position = {scope: string; cursors: readonly (AnnouncementCursor | null)[]; index: number};
const firstPage = (scope: string): Position => ({scope, cursors: [null], index: 0});

export function useMyAreaAnnouncements() {
  const context = useAnnouncementOwner();
  const scope = context.owner ? context.owner.key + ":" + context.owner.generation : "none";
  const preview = useScopedListPreview(scope);
  const [position, setPosition] = useState<Position>(() => firstPage(scope));
  const current = position.scope === scope ? position : firstPage(scope);
  const [attempt, setAttempt] = useState(0);
  const cursor = current.cursors[current.index];
  const key = scope + ":" + announcementCursorKey(cursor) + ":" + context.actor?.generation + ":" + attempt;
  const [result, setResult] = useState<{key: string; page: OwnerAnnouncementPage | null; error: boolean}>({key: "", page: null, error: false});
  const [deletion, setDeletion] = useState<{owner: AnnouncementOwner; session: AnnouncementListDeletion} | null>(null);
  const [deletionResult, setDeletionResult] = useState<{session: AnnouncementListDeletion; view: AnnouncementListDeletionView} | null>(null);

  useEffect(() => {
    const owner = context.owner;
    if (!owner) return;
    let active = true;
    const session = new AnnouncementListDeletion({getActor: context.lease.getActor, current: () => context.lease.current(owner),
      client: announcementClient, newId: () => crypto.randomUUID(), refresh: () => setAttempt(value => value + 1)});
    const update = () => {if (active && context.lease.current(owner)) setDeletionResult({session, view: session.getSnapshot()});};
    const unsubscribe = session.subscribe(update);
    queueMicrotask(() => {if (active && context.lease.current(owner)) {setDeletion({owner, session}); update();}});
    return () => {active = false; unsubscribe(); session.retire();};
  }, [context.owner, context.lease]);

  useEffect(() => {
    const actor = context.actor, owner = context.owner;
    if (!actor || !owner || !context.ready) return;
    let active = true;
    void announcementClient.list(actor, cursor).then(page => {
      if (active && !actor.signal.aborted && context.lease.current(owner)) setResult({key, page, error: false});
    }).catch(() => {
      if (active && !actor.signal.aborted && context.lease.current(owner)) setResult({key, page: null, error: true});
    });
    return () => {active = false;};
  }, [context.actor, context.owner, context.ready, context.lease, key, cursor]);

  const page = context.ready && result.key === key ? result.page : null;
  const error = !!context.error || (context.ready && result.key === key && result.error);
  const loading = !error && !context.anonymous && (!context.ready || result.key !== key || !result.page);
  const session = deletion?.owner === context.owner ? deletion?.session ?? null : null;
  const removal = session && deletionResult?.session === session ? deletionResult.view : idleAnnouncementDeletion;
  const deletionBusy = removal.phase === "removing" || removal.phase === "checking";
  const canDelete = context.ready && !!session && removal.phase === "idle";
  return {
    ready: context.ready, anonymous: context.anonymous, page, loading, error, removal, deletionBusy, canDelete,
    expanded: preview.expanded, items: preview.expanded ? page?.items ?? [] : page?.items.slice(0, preview.limit) ?? [],
    canExpand: !!page && (page.items.length > preview.limit || !!page.nextCursor || current.index > 0),
    showPagination: preview.expanded && !loading && !error && (current.index > 0 || !!page?.nextCursor),
    canPrevious: current.index > 0, canNext: !!page?.nextCursor,
    toggleExpanded: () => {
      if (deletionBusy) return;
      if (preview.expanded) {preview.collapse(); setPosition(firstPage(scope));}
      else preview.expand();
    },
    previous: () => {if (current.index > 0 && !deletionBusy) setPosition({...current, index: current.index - 1});},
    next: () => {
      if (deletionBusy) return;
      const cursors = nextAnnouncementCursors(current.cursors, current.index, page?.nextCursor ?? null);
      if (cursors) setPosition({scope, cursors, index: current.index + 1});
    },
    retry: () => context.error ? context.refresh() : setAttempt(value => value + 1),
    requestDelete: (post: NonNullable<OwnerAnnouncementPage>["items"][number]) => {if (canDelete) session?.request(post);},
    cancelDelete: () => session?.close(), confirmDelete: () => {if (context.ready) void session?.confirm();},
    checkDelete: () => {if (context.ready) void session?.check();},
  };
}
