"use client";
import Link from "next/link";
import {useEffect, useState} from "react";
import {getLocationCountryName} from "../../../entities/location/model/countries";
import {useV2Translation} from "../../../shared/i18n/V2LanguageProvider";
import {useAdvertisingOwner} from "../../advertising-draft/model/useAdvertisingOwner";
import type {AdvertisingDraftOwner, AdvertisingDraftOwnerLease} from "../../advertising-draft/model/ownerLease";
import {createAdvertisingReviewClient} from "../model/client";
import {AdminAdvertisingReviewSession, type AdminReviewState} from "../model/adminSession";
import {advertisingReviewMessages} from "../model/messages";
import {reviewButton, reviewDate} from "./ReviewStatus";
import AdvertisingAdminDetail from "./AdvertisingAdminDetail";
import type {ReviewHoldRead} from "../../advertising-observation/model/reviewHold";

type Trial = Readonly<{readHold?: ReviewHoldRead}>;
type OwnerProps = Trial & Readonly<{owner: AdvertisingDraftOwner; lease: AdvertisingDraftOwnerLease; ready: boolean}>;
function AdvertisingAdminWorkspace({owner, lease, ready, readHold}: OwnerProps) {
  const {language, t} = useV2Translation(advertisingReviewMessages);
  const [client] = useState(createAdvertisingReviewClient);
  const [binding, setBinding] = useState<{session: AdminAdvertisingReviewSession; state: AdminReviewState} | null>(null);
  useEffect(() => {
    let live = true;
    const session = new AdminAdvertisingReviewSession({client,
      actor: () => lease.current(owner) ? lease.getActor() : null, current: () => live && lease.current(owner)});
    const update = () => {if (live) setBinding({session, state: session.getState()});};
    const unsubscribe = session.subscribe(update); update();
    return () => {live = false; unsubscribe(); session.dispose();};
  }, [owner, lease, client]);
  const controller = binding?.session;
  useEffect(() => {if (ready && controller) void controller.resume();}, [ready, controller]);
  if (!binding) return <p role="status" className="text-sm text-neutral-500">{t("loading")}</p>;
  const {session, state} = binding;
  const busy = ["loading", "opening", "deciding", "checking"].includes(state.phase);
  return <div className="min-w-0 space-y-5">
    {busy ? <p role="status" className="text-sm text-neutral-600">{t(state.phase === "opening" ? "opening"
      : state.phase === "deciding" ? "deciding" : state.phase === "checking" ? "checking" : "loading")}</p> : null}
    {state.error ? <div role="alert" className="rounded-2xl bg-amber-50 p-4">
      <p className="text-sm leading-6 text-amber-950">{t(state.error)}</p>
      {state.error !== "forbidden" ? <button type="button" className={`${reviewButton} mt-3`} disabled={!ready || busy}
        onClick={() => void session.refresh()}>{t(state.error === "outcomeUnknown" ? "readback" : "refresh")}</button> : null}
    </div> : null}
    {state.queue ? <section className="min-w-0 rounded-[28px] border border-neutral-200 bg-white p-5 sm:p-7" aria-labelledby="advertising-review-queue">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <h2 id="advertising-review-queue" className="text-xl font-black">{t("queueTitle")}</h2>
        <button type="button" className={reviewButton} disabled={!ready || busy} onClick={() => void session.load()}>{t("refreshQueue")}</button>
      </div>
      {!state.queue.items.length ? <p className="mt-4 text-sm leading-6 text-neutral-600">{t("queueEmpty")}</p>
        : <ul className="mt-5 space-y-3">
          {state.queue.items.map(item => <li key={item.review.id} className="flex min-w-0 flex-col gap-4 rounded-2xl border border-neutral-200 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <h3 className="font-bold [overflow-wrap:anywhere]">{item.advertiserName}</h3>
              <p className="mt-1 text-sm leading-6 text-neutral-600">{getLocationCountryName(item.countryCode, language)} · {t(item.surface)} · {t(item.scope)}</p>
              <p className="mt-1 text-xs leading-5 text-neutral-500">{reviewDate(item.review.submittedAt, language)}</p>
            </div>
            <button type="button" disabled={!ready || busy} className={`${reviewButton} shrink-0 self-start sm:self-center`}
              onClick={() => void session.open(item.review.id)}>{t("open")}</button>
          </li>)}
        </ul>}
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" className={reviewButton} disabled={!ready || busy} onClick={() => void session.load()}>{t("firstPage")}</button>
        {state.queue.nextCursor ? <button type="button" className={reviewButton} disabled={!ready || busy}
          onClick={() => void session.load(state.queue!.nextCursor)}>{t("nextPage")}</button> : null}
      </div>
    </section> : null}
    {state.detail ? <AdvertisingAdminDetail key={`${state.detail.review.id}:${state.detail.review.version}`}
      detail={state.detail} readHold={readHold} session={session} phase={state.phase} client={client} owner={owner} lease={lease} ready={ready} />
      : state.phase === "ready" ? <p className="text-sm leading-6 text-neutral-600">{t("choose")}</p> : null}
  </div>;
}

/** Account context is a UI boundary. Every list, image and decision also needs
 * the existing active administrator authorization on the server and in SQL. */
export default function AdvertisingAdminPage({readHold}: Trial = {}) {
  const {t} = useV2Translation(advertisingReviewMessages), context = useAdvertisingOwner();
  return <div className="min-w-0 space-y-6">
    <header className="max-w-3xl">
      <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{t("adminTitle")}</h1>
      <p className="mt-3 text-base leading-7 text-neutral-600">{t("adminHelp")}</p>
      <p className="mt-2 text-sm leading-6 text-neutral-500">{t("adminScope")}</p>
      <Link href="/v2/my-area" className="mt-3 inline-flex min-h-11 items-center text-sm font-bold text-emerald-800 underline underline-offset-4">{t("myArea")}</Link>
    </header>
    {context.anonymous ? <section className="rounded-3xl border border-neutral-200 bg-white p-6">
      <p className="text-sm text-neutral-600">{t("signInHelp")}</p>
      <Link href="/auth?next=%2Fv2%2Fadmin%2Fadvertising" className={`${reviewButton} mt-4`}>{t("signIn")}</Link>
    </section> : context.owner ? <>
      {!context.ready ? <p role="status" className="text-sm text-neutral-500">{t(context.error ? "loadFailed" : "loading")}</p> : null}
      {context.error ? <button type="button" className={reviewButton} onClick={context.refresh}>{t("refresh")}</button> : null}
      <div hidden={!context.ready} inert={!context.ready}>
        <AdvertisingAdminWorkspace key={`${context.owner.key}:${context.owner.generation}`} owner={context.owner} lease={context.lease} ready={context.ready} readHold={readHold} />
      </div>
    </> : context.error ? <div role="alert"><p className="text-sm text-neutral-600">{t("loadFailed")}</p>
      <button type="button" className={`${reviewButton} mt-3`} onClick={context.refresh}>{t("refresh")}</button></div>
      : <p role="status" className="text-sm text-neutral-500">{t("loading")}</p>}
  </div>;
}
