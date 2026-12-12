"use client";
import { useEffect, useState } from "react";
import { useViewerReadScope } from "../../../shared/provider-controls/useViewerReadScope";
import type { AnnouncementCursor, PublicAnnouncementPage } from "../../../entities/profile-announcement/model/protocol";
import { announcementClient } from "../api/announcementClient";
import { announcementCursorKey, nextAnnouncementCursors } from "./pagination";

export function usePublicAnnouncements(identityId: string, expanded: boolean) {
  const audience = useViewerReadScope("visibility"), limit = expanded ? 10 : 3;
  const {ready, error, actor, isCurrent} = audience;
  const scope = identityId + ":" + audience.key + ":" + limit;
  const [position, setPosition] = useState<{scope: string; cursors: readonly (AnnouncementCursor | null)[]; index: number}>({scope, cursors: [null], index: 0});
  const current = position.scope === scope ? position : {scope, cursors: [null], index: 0};
  const [attempt, setAttempt] = useState(0);
  const cursor = current.cursors[current.index], key = scope + ":" + announcementCursorKey(cursor) + ":" + attempt;
  const [result, setResult] = useState<{key: string; page: PublicAnnouncementPage | null; error: boolean; loading: boolean}>({key: "", page: null, error: false, loading: true});
  useEffect(() => {
    if (!ready || error) return;
    let active = true;
    const abort = new AbortController();
    const cancel = () => abort.abort(); actor?.signal.addEventListener("abort", cancel, {once: true});
    void announcementClient.publicPage(identityId, cursor, limit, actor?.accessToken ?? null, abort.signal).then(page => {
      if (active && !abort.signal.aborted && (!actor || isCurrent(actor))) setResult({key, page, loading: false, error: false});
    }).catch(() => {if (active && !abort.signal.aborted) setResult({key, page: null, loading: false, error: true});});
    return () => {active = false; abort.abort(); actor?.signal.removeEventListener("abort", cancel);};
  }, [ready, error, actor, isCurrent, identityId, cursor, key, limit, attempt]);
  const page = audience.ready && !audience.error && result.key === key ? result.page : null;
  const loading = !audience.error && (!audience.ready || result.key !== key || result.loading);
  const next = () => {
    const cursors = nextAnnouncementCursors(current.cursors, current.index, page?.nextCursor ?? null);
    if (cursors) setPosition({scope, cursors, index: current.index + 1});
  };
  return {page, loading, error: audience.error || (result.key === key && result.error), index: current.index,
    next, previous: () => {if (current.index > 0) setPosition({...current, index: current.index - 1});},
    retry: () => {if (audience.error) audience.refresh(); else setAttempt(value => value + 1);}};
}
