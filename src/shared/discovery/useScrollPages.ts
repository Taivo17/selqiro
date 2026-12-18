"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createScrollPages, emptyScrollPage } from "./scrollPages";

export function useScrollPages<Page, Cursor>(options: {
  key: string; ready: boolean; initialCursor: Cursor;
  read: (cursor: Cursor, signal: AbortSignal, initial: boolean) => Promise<Page>;
  nextCursor: (page: Page) => Cursor | null; merge: (before: Page, after: Page) => Page;
  debounceMs?: number;
}) {
  const latest = useRef(options);
  useEffect(() => {latest.current = options;}, [options]);
  const [pager] = useState(() => createScrollPages<Page, Cursor>());
  const state = useSyncExternalStore(pager.subscribe, pager.getSnapshot, pager.getSnapshot);
  const {key, ready} = options;
  useEffect(() => {
    pager.reset({...latest.current, isCurrent: () => latest.current.key === key && latest.current.ready,
      read: (cursor, signal, initial) => latest.current.read(cursor, signal, initial),
      nextCursor: page => latest.current.nextCursor(page), merge: (before, after) => latest.current.merge(before, after)});
    return () => pager.retire();
  }, [pager, key, ready]);
  // Render gating also hides previous audience/filter rows before effect cleanup.
  const visible = ready && state.key === key ? state : emptyScrollPage<Page>(key, ready);
  return {...visible, loadMore: pager.loadMore, retry: pager.retry, reload: pager.reload, revalidate: pager.revalidate};
}
