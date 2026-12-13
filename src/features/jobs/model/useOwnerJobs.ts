"use client";
import { useCallback } from "react";
import type { JobActor,OwnerJobCursor } from "../../../entities/job/model/types";
import { getOwnerJobWithLocation } from "../../../entities/job/api/jobClient";
import { useOwnerCollectionRemoval } from "../../my-area-management/model/useOwnerCollectionRemoval";
import { useConversationActor } from "../../listing-conversation/model/useConversationActor";
import { readOwnerJobsWithRecovery } from "./ownerJobRead";
import { useJobPage } from "./useJobPage";
export function useOwnerJobs(expected: JobActor | null,enabled: boolean) {
  const context = useConversationActor(), actor = context.actor, isCurrent = context.isCurrent;
  const matching = enabled && !!actor && context.isCurrent(actor) && actor.expectedUserId === expected?.userId && actor.expectedIdentityId === expected?.identityId;
  const key = actor ? `${actor.generation}:${actor.expectedUserId}:${actor.expectedIdentityId}` : "unverified";
  const expectedUserId = expected?.userId, expectedIdentityId = expected?.identityId;
  const read = useCallback((cursor: OwnerJobCursor | null,signal: AbortSignal) => {
    if (!expectedUserId || !expectedIdentityId || !actor) return Promise.reject(new Error("job_actor_unavailable"));
    return readOwnerJobsWithRecovery({userId: expectedUserId,identityId: expectedIdentityId},cursor,signal,{signal: actor.signal,
      isCurrent: () => isCurrent(actor) && actor.expectedUserId === expectedUserId && actor.expectedIdentityId === expectedIdentityId});
  },[expectedUserId,expectedIdentityId,actor,isCurrent]);
  const page = useJobPage(key,matching,read);
  const removal = useOwnerCollectionRemoval({context, scopeKey: key, enabled: matching,
    blocked: () => page.loading,
    prepare: async (candidate, owner, signal) => {
      const row = page.page?.items.find(job => job.job_id === candidate.contentId);
      if (!row || row.edit_revision !== candidate.expectedRevision) throw new Error("job_changed");
      const fresh = await getOwnerJobWithLocation(owner, candidate.contentId, signal);
      if (fresh.job.edit_revision !== candidate.expectedRevision || fresh.job.content.title !== candidate.title) throw new Error("job_changed");
    }, removed: () => page.reset(), refresh: page.reload});
  return {...page,removal,scopeKey: key,error: !!context.error || page.error,reload: () => {if (context.error) context.refresh(); else page.reload();}};
}
