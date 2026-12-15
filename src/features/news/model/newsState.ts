import type { NewsCollectionKind, NewsGroupsPage, NewsPublisherPage } from "../../../entities/news/model/protocol";

export type NewsResume = Readonly<{
  snapshot: string;
  periodOffset: number;
  groupCursor: string | null;
  previousGroupCursors: readonly (string | null)[];
  collection: Readonly<{publisherIdentityId: string; kind: NewsCollectionKind; cursor: string | null;
    previousCursors: readonly (string | null)[]}> | null;
}>;
export type NewsView = Readonly<{
  phase: "idle" | "loading" | "ready" | "error" | "stale";
  page: NewsGroupsPage | null;
  groupCursor: string | null;
  previousGroupCursors: readonly (string | null)[];
  collection: NewsPublisherPage | null;
  collectionCursor: string | null;
  previousCollectionCursors: readonly (string | null)[];
  busy: "groups" | "publisher" | null;
  error: boolean;
  checking: boolean;
  checkError: boolean;
  hasNew: boolean;
}>;
export const EMPTY_NEWS_VIEW: NewsView = Object.freeze({phase: "idle", page: null, groupCursor: null, previousGroupCursors: [],
  collection: null, collectionCursor: null, previousCollectionCursors: [], busy: null, error: false, checking: false, checkError: false, hasNew: false});
/** Trimming navigation metadata never limits content reachability; First page
 * remains available and every Next request reads one bounded server page. */
export const NEWS_RETURN_HISTORY_LIMIT = 20;
export function newsResume(view: NewsView): NewsResume | null {
  return view.page ? {snapshot: view.page.snapshot, periodOffset: view.page.periodOffset,
    groupCursor: view.groupCursor, previousGroupCursors: view.previousGroupCursors,
    collection: view.collection ? {publisherIdentityId: view.collection.publisher.identityId,
      kind: view.collection.kind, cursor: view.collectionCursor, previousCursors: view.previousCollectionCursors} : null} : null;
}
