"use client";
import {useId, useState} from "react";
import {validAdReviewReason, type AdReviewDetail} from "../../../entities/advertising-review/model/protocol";
import {useV2Translation} from "../../../shared/i18n/V2LanguageProvider";
import {parseAdvertisingDraftFields} from "../../advertising-draft/model/creative";
import type {AdvertisingDraftOwner, AdvertisingDraftOwnerLease} from "../../advertising-draft/model/ownerLease";
import AdvertisingPreview from "../../advertising-draft/components/AdvertisingPreview";
import {useReviewImage} from "../model/useReviewImage";
import {advertisingReviewMessages} from "../model/messages";
import type {AdvertisingReviewClient} from "../model/client";
import type {AdminAdvertisingReviewSession, AdminReviewState} from "../model/adminSession";
import ReviewStatus, {primaryReviewButton, reviewButton} from "./ReviewStatus";
import ReviewTarget from "./ReviewTarget";

type Props = Readonly<{detail: AdReviewDetail; client: AdvertisingReviewClient; owner: AdvertisingDraftOwner;
  lease: AdvertisingDraftOwnerLease; ready: boolean; session: AdminAdvertisingReviewSession; phase: AdminReviewState["phase"]}>;

export default function AdvertisingAdminDetail({detail, client, owner, lease, ready, session, phase}: Props) {
  const {t} = useV2Translation(advertisingReviewMessages), reasonId = useId();
  const image = useReviewImage(detail, client, owner, lease, ready);
  const [reason, setReason] = useState("");
  const fields = detail.record?.draft ? parseAdvertisingDraftFields(detail.record.draft.fields) : null;
  const reasonValid = validAdReviewReason(reason.trim());
  const decisionReady = ready && phase === "ready" && detail.review.status === "pending" && !!fields;
  return <section className="min-w-0 space-y-5 rounded-[28px] border border-neutral-200 bg-white p-5 sm:p-7" aria-labelledby="advertising-review-detail">
    <h2 id="advertising-review-detail" className="text-xl font-black">{t("detailTitle")}</h2>
    <ReviewStatus review={detail.review} />
    {!fields ? <p role="status" className="rounded-2xl bg-amber-50 p-4 text-sm leading-6 text-amber-950">{t("noLongerCurrent")}</p> : <>
      {image.loading ? <p role="status" className="text-sm text-neutral-600">{t("imageLoading")}</p> : null}
      {image.failed ? <div role="alert" className="rounded-2xl bg-amber-50 p-4">
        <p className="text-sm leading-6 text-amber-950">{t("imageFailed")}</p>
        <button type="button" className={`${reviewButton} mt-3`} disabled={!ready || phase !== "ready"} onClick={image.reload}>{t("retryImage")}</button>
      </div> : null}
      <AdvertisingPreview fields={fields} imageUrl={image.url} />
      <section className="min-w-0 rounded-2xl border border-neutral-200 bg-white p-4">
        <h3 className="text-sm font-bold">{t("contentText")}</h3>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 [overflow-wrap:anywhere]">{fields.headline}</p>
        {fields.description ? <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-neutral-600 [overflow-wrap:anywhere]">{fields.description}</p> : null}
      </section>
      <section className="min-w-0 rounded-2xl border border-neutral-200 bg-white p-4">
        <h3 className="text-sm font-bold">{t("destination")}</h3>
        <p dir="ltr" className="mt-2 select-all whitespace-pre-wrap break-all text-sm leading-6 text-neutral-800">{fields.destinationUrl}</p>
        <p className="mt-2 text-xs leading-5 text-neutral-500">{t("destinationHelp")}</p>
      </section>
      <ReviewTarget fields={fields} />
    </>}
    <p className="text-sm leading-6 text-neutral-600">{t("linkPending")}</p>
    {fields && detail.review.status === "pending" ? <form className="border-t border-neutral-100 pt-5" onSubmit={event => event.preventDefault()}>
      <h3 className="text-lg font-black">{t("decisionTitle")}</h3>
      <p className="mt-2 text-sm leading-6 text-neutral-600">{t("decisionHelp")}</p>
      <p className="mt-3 text-sm leading-6 text-neutral-600">{t("rules")}</p>
      <label htmlFor={reasonId} className="mt-5 block text-sm font-bold">{t("decisionReason")}</label>
      <textarea id={reasonId} value={reason} onChange={event => setReason(event.target.value)} maxLength={1000} rows={4}
        disabled={!ready || phase !== "ready"} aria-describedby={`${reasonId}-help`}
        className="mt-2 w-full min-w-0 resize-y rounded-2xl border border-neutral-300 bg-white px-4 py-3 text-base outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 disabled:opacity-50" />
      <p id={`${reasonId}-help`} className="mt-2 text-xs leading-5 text-neutral-500">{t("decisionReasonHelp")}</p>
      <p id={`${reasonId}-decision-help`} role="status" className="mt-3 text-sm leading-6 text-neutral-700">
        {!reasonValid ? t("decisionReasonRequired") : null}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" className={primaryReviewButton} aria-describedby={`${reasonId}-help`}
          disabled={!decisionReady || !image.url || image.loading || image.failed}
          onClick={() => void session.decide("approved", "", !!image.url && !image.loading && !image.failed)}>{t("approve")}</button>
        <button type="button" className={reviewButton} aria-describedby={`${reasonId}-help ${reasonId}-decision-help`} disabled={!decisionReady || !reasonValid}
          onClick={() => void session.decide("needs_changes", reason, !!image.url)}>{t("requestChanges")}</button>
      </div>
    </form> : null}
  </section>;
}
