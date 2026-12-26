import {AdDraftError,adDraftRecord} from "../../../entities/advertising-draft/model/protocol";
import type {AdReviewDetail} from "../../../entities/advertising-review/model/protocol";
import type {AdvertisingDraftOwner,AdvertisingDraftOwnerLease} from "../../advertising-draft/model/ownerLease";
import type {ReviewInvalidation} from "../../advertising-review/model/client";
import type {ConversationActorContext} from "../../listing-conversation/model/useConversationActor";
import {createStatusStore} from "./statusStore";

type Selection = Readonly<{reviewId:string;reviewVersion:string;draftRevision:string}>;
// Injected by the isolated reviewer workspace only. Actor credentials are
// transport context, never part of the selection or the UI snapshot.
export type ReviewHoldRead = (actor:ConversationActorContext,selection:Selection,signal:AbortSignal) => Promise<unknown>;
export type HoldBinding = Readonly<{
  detail:AdReviewDetail; owner:AdvertisingDraftOwner; lease:AdvertisingDraftOwnerLease;
  read:ReviewHoldRead; onInvalidated:(failure:ReviewInvalidation) => void;
}>;

export function createReviewHoldStore({detail,owner,lease,read,onInvalidated}:HoldBinding,actor:ConversationActorContext) {
  const {review,record} = detail;
  const selection = Object.freeze({reviewId:review.id,reviewVersion:review.version,draftRevision:review.draftRevision});
  const current = () => lease.current(owner) && lease.getActor()===actor && !actor.signal.aborted;
  const store = createStatusStore(async signal => {
    if (!current() || signal.aborted || review.status!=="approved" || !record?.draft ||
        record.revision!==review.draftRevision || record.draft.draftId!==review.draftId ||
        record.draft.contentRevision!==review.contentRevision) return null;
    try {
      const raw = await read(actor,selection,signal);
      if (signal.aborted || !current()) return null;
      const reply = adDraftRecord(raw,["reviewId","reviewVersion","draftRevision","status"]);
      return reply.reviewId===selection.reviewId && reply.reviewVersion===selection.reviewVersion &&
        reply.draftRevision===selection.draftRevision ? reply.status : null;
    } catch (error) {
      if (!signal.aborted && current() && error instanceof AdDraftError) {
        const {code} = error;
        if (code==="refused" || code==="context_changed" || code==="unauthorized" || code==="conflict")
          onInvalidated({actor,reviewId:review.id,expectedVersion:review.version,code});
      }
      return null;
    }
  });
  return {...store,mount() {
    const stop = store.mount();
    const unsubscribe = lease.subscribe(() => {if (!current()) store.disconnect();});
    actor.signal.addEventListener("abort",store.disconnect);
    if (!current()) store.disconnect();
    return () => {
      unsubscribe();
      actor.signal.removeEventListener("abort",store.disconnect);
      stop();
    };
  }};
}
