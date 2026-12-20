"use client";
import {useEffect, useLayoutEffect, useRef, useState} from "react";
import {useV2Translation} from "../../../shared/i18n/V2LanguageProvider";
import {validateAdvertisingDraftFields} from "../../advertising-draft/model/creative";
import type {AdvertisingDraftSession, AdvertisingDraftState} from "../../advertising-draft/model/draftSession";
import type {AdvertisingDraftOwner, AdvertisingDraftOwnerLease} from "../../advertising-draft/model/ownerLease";
import {createAdvertisingReviewClient} from "../model/client";
import {OwnerAdvertisingReviewSession, reviewMatchesSaved, type OwnerReviewState} from "../model/ownerSession";
import {advertisingReviewMessages} from "../model/messages";
import ReviewStatus, {reviewButton} from "./ReviewStatus";

type Props = Readonly<{owner: AdvertisingDraftOwner; lease: AdvertisingDraftOwnerLease; ready: boolean;
  draft: AdvertisingDraftSession; draftState: AdvertisingDraftState; blocked: boolean; onReload: () => void}>;

export default function AdvertisingOwnerReview({owner, lease, ready, draft, draftState, blocked, onReload}: Props) {
  const {t} = useV2Translation(advertisingReviewMessages);
  const permitted = useRef(false);
  useLayoutEffect(() => {permitted.current = ready && !blocked; return () => {permitted.current = false;};}, [ready, blocked]);
  const [binding, setBinding] = useState<{session: OwnerAdvertisingReviewSession; state: OwnerReviewState} | null>(null);
  useEffect(() => {
    let live = true;
    const session = new OwnerAdvertisingReviewSession({client: createAdvertisingReviewClient(),
      actor: () => lease.current(owner) ? lease.getActor() : null, current: () => live && lease.current(owner), saved: draft.getSavedVersion,
      canSubmit: () => {
        const state = draft.getState();
        return permitted.current && state.phase === "ready" && !state.dirty && !!state.photo
          && Object.keys(validateAdvertisingDraftFields(state.fields)).length === 0;
      }});
    const update = () => {if (live) setBinding({session, state: session.getState()});};
    const unsubscribe = session.subscribe(update); update();
    return () => {live = false; unsubscribe(); session.dispose();};
  }, [owner, lease, draft]);
  const saved = draft.getSavedVersion(), revision = saved?.revision ?? null;
  const controller = binding?.session;
  useEffect(() => {if (ready && controller) void controller.refresh();}, [controller, ready, revision]);
  if (!binding) return <p role="status" className="mt-6 text-sm text-neutral-500">{t("loading")}</p>;
  const {session, state} = binding;
  const busy = ["loading", "sending", "checking"].includes(state.phase);
  const changedElsewhere = !!saved && state.currentRevision !== null && state.currentRevision !== saved.revision;
  const currentReview = state.phase === "ready" && saved && !changedElsewhere && reviewMatchesSaved(state.review, saved) && state.review?.status !== "stale" ? state.review : null;
  const complete = !!draftState.photo && Object.keys(validateAdvertisingDraftFields(draftState.fields)).length === 0;
  const canSubmit = ready && !blocked && !!saved && complete && state.phase === "ready"
    && state.currentRevision === saved.revision && !currentReview;
  return <section className="mt-7 min-w-0 border-t border-neutral-100 pt-6" aria-labelledby="advertising-owner-review-heading">
    <h2 id="advertising-owner-review-heading" className="text-xl font-black">{t("ownerTitle")}</h2>
    <p className="mt-2 text-sm leading-6 text-neutral-600">{t("ownerHelp")}</p>
    <div role="status" aria-live="polite" className="mt-4 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
      {state.phase === "loading" ? <p className="text-sm text-neutral-600">{t("loading")}</p>
        : state.phase === "blocked" ? <p className="font-bold">{t("statusUnknown")}</p>
          : state.phase === "sending" || state.phase === "checking" ? <p className="text-sm text-neutral-600">{t(state.phase)}</p>
        : draftState.dirty ? <><p className="font-bold">{t("unsaved")}</p><p className="mt-2 text-sm leading-6 text-neutral-600">{t("unsavedHelp")}</p></>
          : currentReview ? <ReviewStatus review={currentReview} />
            : <><p className="font-bold">{t(state.review ? "stale" : "none")}</p>
              {state.review ? <p className="mt-2 text-sm leading-6 text-neutral-600">{t("staleHelp")}</p> : null}</>}
    </div>
    {changedElsewhere ? <div role="alert" className="mt-3 rounded-2xl bg-amber-50 p-4">
      <p className="text-sm leading-6 text-amber-950">{t("changedElsewhere")}</p>
      <button type="button" className={`${reviewButton} mt-3`} disabled={!ready || busy || blocked} onClick={onReload}>{t("reloadDraft")}</button>
    </div> : null}
    {state.error ? <p role="alert" className="mt-3 rounded-2xl bg-amber-50 p-4 text-sm leading-6 text-amber-950">{t(state.error)}</p> : null}
    {!saved || blocked ? <p className="mt-3 text-sm leading-6 text-neutral-600">{t("saveFirst")}</p>
      : !complete ? <p className="mt-3 text-sm leading-6 text-neutral-600">{t("incomplete")}</p> : null}
    <p className="mt-4 text-sm leading-6 text-neutral-600">{t("rules")}</p>
    <p className="mt-3 text-sm leading-6 text-neutral-600">{t("linkPending")}</p>
    <p className="mt-1 text-xs leading-5 text-neutral-500">{t("noPurchase")}</p>
    <div className="mt-4 flex flex-wrap gap-3">
      {!currentReview ? <button type="button" className={`${reviewButton} border-emerald-700 bg-emerald-700 text-white`}
        disabled={!canSubmit} onClick={() => void session.submit()}>{t(state.phase === "sending" ? "sending" : state.phase === "checking" ? "checking" : "submit")}</button> : null}
      <button type="button" className={reviewButton} disabled={!ready || busy} onClick={() => void session.refresh()}>{t("refresh")}</button>
    </div>
  </section>;
}
