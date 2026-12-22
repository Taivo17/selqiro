"use client";
import {useEffect, useState} from "react";
import type {AdReview} from "../../../entities/advertising-review/model/protocol";
import type {AdvertisingDraftOwner, AdvertisingDraftOwnerLease} from "../../advertising-draft/model/ownerLease";
import type {ConversationActorContext} from "../../listing-conversation/model/useConversationActor";
import {AdvertisingReviewAiSession, type ReviewAiState} from "./aiSession";
import {AdvertisingReviewReasonSession, type ReviewReasonState} from "./reasonSession";
import type {AdvertisingReviewAiClient} from "./aiClient";
import type {ReviewInvalidation} from "./client";

type Props = Readonly<{review: AdReview; owner: AdvertisingDraftOwner; lease: AdvertisingDraftOwnerLease;
  ready: boolean; client: AdvertisingReviewAiClient; onInvalidated?: (failure: ReviewInvalidation) => void}>;
type Bound<T, S> = Readonly<{actor: ConversationActorContext; key: string; session: T; state: S}>;
export function useReviewAnalysis({review, owner, lease, ready, client, onInvalidated}: Props) {
  const actor = ready && lease.current(owner) ? lease.getActor() : null;
  const key = `${review.id}:${review.version}`;
  const [binding, setBinding] = useState<Bound<AdvertisingReviewAiSession, ReviewAiState> | null>(null);
  useEffect(() => {
    if (!actor || !ready || !lease.current(owner)) return;
    let live = true;
    const session = new AdvertisingReviewAiSession({client, binding: {reviewId: review.id, expectedVersion: review.version},
      actor: () => lease.current(owner) ? lease.getActor() : null, current: () => live && lease.current(owner), onInvalidated});
    const update = () => {if (live) setBinding({actor, key, session, state: session.getState()});};
    const unsubscribe = session.subscribe(update); update(); void session.load();
    return () => {live = false; unsubscribe(); session.dispose();};
  }, [actor, owner, lease, ready, client, key, review.id, review.version, onInvalidated]);
  return ready && actor && binding?.actor === actor && binding.key === key ? binding : null;
}
export function useReviewReason({review, owner, lease, ready, client, language, onInvalidated}: Props & {language: "et" | "en"}) {
  const actor = ready && lease.current(owner) ? lease.getActor() : null;
  const key = `${review.id}:${review.version}:${review.communicationLanguage ?? "unknown"}`;
  const [binding, setBinding] = useState<Bound<AdvertisingReviewReasonSession, ReviewReasonState> | null>(null);
  useEffect(() => {
    if (!actor || !ready || !lease.current(owner)) return;
    let live = true;
    const session = new AdvertisingReviewReasonSession({client, binding: {reviewId: review.id, expectedVersion: review.version},
      sourceLanguage: language, targetLanguage: review.communicationLanguage ?? null,
      actor: () => lease.current(owner) ? lease.getActor() : null, current: () => live && lease.current(owner), onInvalidated});
    const update = () => {if (live) setBinding({actor, key, session, state: session.getState()});};
    const unsubscribe = session.subscribe(update); update();
    return () => {live = false; unsubscribe(); session.dispose();};
  }, [actor, owner, lease, ready, client, key, review.id, review.version, review.communicationLanguage, language, onInvalidated]);
  return ready && actor && binding?.actor === actor && binding.key === key ? binding : null;
}
