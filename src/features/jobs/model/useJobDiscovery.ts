"use client";
import { searchPublicJobs } from "../../../entities/job/api/jobClient";
import type { JobSearch, PublicJobCursor, PublicJobPage } from "../../../entities/job/model/types";
import { appendUnique } from "../../../shared/discovery/scrollPages";
import { DISCOVERY_BATCH_SIZE } from "../../../shared/discovery/discoveryConstants";
import { useScrollPages } from "../../../shared/discovery/useScrollPages";
import { useViewerReadScope } from "../../../shared/provider-controls/useViewerReadScope";

/** Discovery appends bounded pages; owner/profile views retain their own pager. */
export function useJobDiscovery(search: JobSearch) {
  const viewer = useViewerReadScope("discovery"), key = `${viewer.key}:${JSON.stringify(search)}`;
  const result = useScrollPages<PublicJobPage, PublicJobCursor | null>({key, ready: viewer.ready, initialCursor: null,
    read: (cursor, signal) => searchPublicJobs(search, cursor, signal, DISCOVERY_BATCH_SIZE),
    nextCursor: page => page.has_more ? page.next_cursor : null,
    merge: (before, after) => ({...after, items: appendUnique(before.items, after.items, job => job.content_id)})});
  return {...result, error: !!viewer.error || result.error,
    retry: () => {if (viewer.error) viewer.refresh(); else void result.retry();}};
}
