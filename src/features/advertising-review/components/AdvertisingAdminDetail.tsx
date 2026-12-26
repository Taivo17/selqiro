"use client";
import {useState} from "react";
import {type AdReviewDetail} from "../../../entities/advertising-review/model/protocol";
import {useV2Translation} from "../../../shared/i18n/V2LanguageProvider";
import {parseAdvertisingDraftFields} from "../../advertising-draft/model/creative";
import type {AdvertisingDraftOwner, AdvertisingDraftOwnerLease} from "../../advertising-draft/model/ownerLease";
import AdvertisingPreview from "../../advertising-draft/components/AdvertisingPreview";
import AdvertisingLinkSafety from "../../advertising-link-safety/components/AdvertisingLinkSafety";
import {createAdvertisingLinkSafetyClient} from "../../advertising-link-safety/model/client";
import {useReviewImage} from "../model/useReviewImage";
import {advertisingReviewMessages} from "../model/messages";
import type {AdvertisingReviewClient} from "../model/client";
import type {AdminAdvertisingReviewSession, AdminReviewState} from "../model/adminSession";
import ReviewStatus, {reviewButton} from "./ReviewStatus";
import ReviewTarget from "./ReviewTarget";
import AdvertisingReviewAiPanel from "./AdvertisingReviewAiPanel";
import AdvertisingReviewReasonEditor from "./AdvertisingReviewReasonEditor";
import {createAdvertisingReviewAiClient} from "../model/aiClient";
import {ReviewHoldPanel} from "../../advertising-observation/components/ReviewHoldPanel";
import type {ReviewHoldRead} from "../../advertising-observation/model/reviewHold";

type Props = Readonly<{readHold?: ReviewHoldRead; detail: AdReviewDetail; client: AdvertisingReviewClient; owner: AdvertisingDraftOwner;
  lease: AdvertisingDraftOwnerLease; ready: boolean; session: AdminAdvertisingReviewSession; phase: AdminReviewState["phase"]}>;

export default function AdvertisingAdminDetail({detail, client, owner, lease, ready, session, phase, readHold}: Props) {
  const {language, t} = useV2Translation(advertisingReviewMessages);
  const mediaReady = ready && (phase === "ready" || phase === "deciding");
  const image = useReviewImage(detail, client, owner, lease, mediaReady, "main", session.invalidate);
  const mobileImage = useReviewImage(detail, client, owner, lease, mediaReady, "mobile", session.invalidate);
  const hasMobileImage = !!detail.record?.draft?.mobilePhoto;
  const [aiClient] = useState(createAdvertisingReviewAiClient);
  const [linkClient] = useState(() => createAdvertisingLinkSafetyClient("admin"));
  const fields = detail.record?.draft ? parseAdvertisingDraftFields(detail.record.draft.fields) : null;
  const decisionReady = ready && phase === "ready" && detail.review.status === "pending" && !!fields;
  return <section className="min-w-0 space-y-5 rounded-[28px] border border-neutral-200 bg-white p-5 sm:p-7" aria-labelledby="advertising-review-detail">
    <h2 id="advertising-review-detail" className="text-xl font-black">{t("detailTitle")}</h2>
    <ReviewStatus review={detail.review} />
    {!fields ? <p role="status" className="rounded-2xl bg-amber-50 p-4 text-sm leading-6 text-amber-950">{t("noLongerCurrent")}</p> : <>
      {image.loading ? <p role="status" className="text-sm text-neutral-600">{t("imageLoading")}</p> : null}
      {image.failed || image.paused ? <div role="alert" className="rounded-2xl bg-amber-50 p-4">
        <p className="text-sm leading-6 text-amber-950">{t(image.paused ? "imagePaused" : "imageFailed")}</p>
        <button type="button" className={`${reviewButton} mt-3`} disabled={!ready || phase !== "ready"} onClick={image.reload}>{t("retryImage")}</button>
      </div> : null}
      {mobileImage.loading ? <p role="status" className="text-sm text-neutral-600">{t("mobileImageLoading")}</p> : null}
      {mobileImage.failed || mobileImage.paused ? <div role="alert" className="rounded-2xl bg-amber-50 p-4">
        <p className="text-sm leading-6 text-amber-950">{t(mobileImage.paused ? "imagePaused" : "mobileImageFailed")}</p>
        <button type="button" className={`${reviewButton} mt-3`} disabled={!ready || phase !== "ready"} onClick={mobileImage.reload}>{t("retryImage")}</button>
      </div> : null}
      <AdvertisingPreview fields={fields} imageUrl={image.url} mobileImageUrl={hasMobileImage ? mobileImage.url : undefined} />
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
      {readHold && detail.review.status === "approved" ? (
        <ReviewHoldPanel detail={detail} owner={owner} lease={lease} language={language} read={readHold}
          ready={ready && phase === "ready"} onInvalidated={session.invalidate} />
      ) : ["pending", "approved"].includes(detail.review.status) ? <AdvertisingLinkSafety review={detail.review}
        owner={owner} lease={lease} ready={ready && phase === "ready"} client={linkClient} onInvalidated={session.invalidate} /> : null}
    </>}
    <p className="text-sm leading-6 text-neutral-600">{t("linkPending")}</p>
    {fields && detail.review.status === "pending" ? <>
      <AdvertisingReviewAiPanel review={detail.review} owner={owner} lease={lease} ready={ready} client={aiClient} onInvalidated={session.invalidate} />
      <AdvertisingReviewReasonEditor review={detail.review} owner={owner} lease={lease} ready={ready} client={aiClient}
        session={session} onInvalidated={session.invalidate} decisionReady={decisionReady} imageReady={!!image.url && !image.loading && !image.failed
          && (!hasMobileImage || !!mobileImage.url && !mobileImage.loading && !mobileImage.failed)} />
    </> : null}
  </section>;
}
