"use client";
import {useEffect, useState} from "react";
import type {AdReview} from "../../../entities/advertising-review/model/protocol";
import type {AdLinkSafetyJob} from "../../../entities/advertising-link-safety/model/protocol";
import type {AdvertisingDraftOwner, AdvertisingDraftOwnerLease} from "../../advertising-draft/model/ownerLease";
import type {ConversationActorContext} from "../../listing-conversation/model/useConversationActor";
import type {AdvertisingLinkSafetyClient} from "./client";
import type {ReviewInvalidation} from "../../advertising-review/model/client";
import {AdvertisingLinkSafetySession, LINK_CHECK_WAIT_MS, type LinkSafetyState} from "./session";

export type LinkSafetyProps = Readonly<{review: AdReview; owner: AdvertisingDraftOwner; lease: AdvertisingDraftOwnerLease;
  ready: boolean; client: AdvertisingLinkSafetyClient; onInvalidated?: (failure: ReviewInvalidation) => void}>;
type Bound = Readonly<{actor: ConversationActorContext; key: string; session: AdvertisingLinkSafetySession; state: LinkSafetyState}>;
export function useLinkSafety({review, owner, lease, ready, client, onInvalidated}: LinkSafetyProps) {
  const actor = ready && lease.current(owner) ? lease.getActor() : null;
  const key = `${review.id}:${review.version}:${review.draftRevision}`;
  const [binding, setBinding] = useState<Bound | null>(null);
  useEffect(() => {
    if (!actor || !ready || !lease.current(owner) || review.status === "stale") return;
    let live = true;
    const session = new AdvertisingLinkSafetySession({client,
      binding: {reviewId: review.id, expectedVersion: review.version, draftRevision: review.draftRevision},
      actor: () => lease.current(owner) ? lease.getActor() : null, current: () => live && lease.current(owner), onInvalidated});
    const update = () => {if (live) setBinding({actor, key, session, state: session.getState()});};
    const unsubscribe = session.subscribe(update); update(); void session.load();
    return () => {live = false; unsubscribe(); session.dispose();};
  }, [actor, owner, lease, ready, client, key, review.id, review.version, review.draftRevision, review.status, onInvalidated]);
  return ready && actor && review.status !== "stale" && binding?.actor === actor && binding.key === key ? binding : null;
}

/** A reputation warning disappears at its expiry without another API request.
 * Visibility/focus listeners also cover suspended or background browser tabs. */
export function useLinkSafetyClock(job: AdLinkSafetyJob | null | undefined) {
  const [clock, setClock] = useState<{job: AdLinkSafetyJob | null | undefined; now: number} | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const update = () => {
      if (timer !== null) clearTimeout(timer);
      const time = Date.now(); setClock({job, now: time});
      const boundaries = [job?.result?.expiresAt, job?.retryAt, job && ["running", "unknown"].includes(job.state) ? job.createdAt + LINK_CHECK_WAIT_MS : null]
        .filter((value): value is number => typeof value === "number" && value > time);
      if (boundaries.length) timer = setTimeout(update, Math.min(2147483647, Math.max(1, Math.min(...boundaries) - time)));
    };
    update(); window.addEventListener("focus", update); document.addEventListener("visibilitychange", update);
    return () => {if (timer !== null) clearTimeout(timer); window.removeEventListener("focus", update); document.removeEventListener("visibilitychange", update);};
  }, [job]);
  return clock && clock.job === job ? clock.now : 0;
}
