"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { localeForLanguage } from "../../../../lib/i18n/useTranslation";
import type { AdDraftImageFit, AdDraftPresentation } from "../../../entities/advertising-draft/model/presentation";
import type { EditableDraftPhoto } from "../../../shared/drafts/editableDraftStore";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { validateAdvertisingDraftFields, type AdvertisingDraftFields } from "../model/creative";
import { advertisingDraftMessages } from "../model/messages";
import { useAdvertisingDraft } from "../model/useAdvertisingDraft";
import { useAdvertisingPhoto } from "../model/useAdvertisingPhoto";
import { useAdvertisingUnsavedNavigation } from "../model/useAdvertisingUnsavedNavigation";
import { useBrowserAdvertisingDraft } from "../model/useBrowserAdvertisingDraft";
import type { AdvertisingDraftOwner, AdvertisingDraftOwnerLease } from "../model/ownerLease";
import type { AdvertisingDraftSession, AdvertisingDraftState } from "../model/draftSession";
import AdvertisingOwnerReview from "../../advertising-review/components/AdvertisingOwnerReview";
import AdvertisingFields from "./AdvertisingFields";
import AdvertisingPreview from "./AdvertisingPreview";
import AdvertisingFormatChoice from "./AdvertisingFormatChoice";
import AdvertisingDraftMedia from "./AdvertisingDraftMedia";
import type { AdvertisingPreviewLayout } from "./AdvertisingBannerImage";

type OwnerProps = Readonly<{owner: AdvertisingDraftOwner; lease: AdvertisingDraftOwnerLease; ready: boolean}>;
type FitEdit = Readonly<{session: AdvertisingDraftSession; image: EditableDraftPhoto; layout: AdvertisingPreviewLayout; format: AdDraftPresentation["format"]; value: AdDraftImageFit}>;
const button = "inline-flex min-h-11 items-center justify-center rounded-full border px-5 py-3 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50";

function LoadedEditor({owner, lease, ready, session, state}: OwnerProps & Readonly<{session: AdvertisingDraftSession; state: AdvertisingDraftState}>) {
  const {language, t} = useV2Translation(advertisingDraftMessages);
  const photo = useAdvertisingPhoto(session, state.photo, owner, lease);
  const mobilePhoto = useAdvertisingPhoto(session, state.mobilePhoto, owner, lease, "mobile");
  const browserDraft = useBrowserAdvertisingDraft(owner, lease);
  const [fitting, setFitting] = useState<FitEdit | null>(null);
  const banner = state.fields.presentation.format === "banner";
  const fitImage = fitting?.layout === "mobile" && state.mobilePhoto ? state.mobilePhoto : state.photo;
  const activeFit = fitting?.session === session && fitting.image === fitImage
    && fitting.format === state.fields.presentation.format ? fitting : null;
  useAdvertisingUnsavedNavigation(state.dirty || !!activeFit, t("leaveConfirm"));
  const [reviewed, setReviewed] = useState(false);
  const [imported, setImported] = useState(false);
  const preview = useRef<HTMLDivElement>(null);
  const processing = photo.processing || mobilePhoto.processing;
  const editable = ready && state.phase === "ready" && !processing;
  const issues: Partial<Record<keyof AdvertisingDraftFields, string>> = {};
  if (reviewed) {
    const errors = validateAdvertisingDraftFields(state.fields);
    for (const field of Object.keys(errors) as (keyof AdvertisingDraftFields)[]) {
      const error = errors[field]; if (error) issues[field] = t(banner && error === "headlineRequired" ? "bannerSummaryRequired" : error);
    }
  }
  const savedTime = state.savedAt === null ? null : new Intl.DateTimeFormat(localeForLanguage(language), {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  }).format(new Date(state.savedAt));
  const status = state.phase === "saving" ? t("saving") : processing ? t("photoProcessing")
    : state.dirty ? t("unsaved") : savedTime ? t("saved", {time: savedTime}) : t("empty");
  const hasContent = state.dirty || state.savedAt !== null || !!state.photo;
  const missingImage = reviewed && banner && !state.photo;
  const media = <AdvertisingDraftMedia banner={banner} editable={editable} image={state.photo} photo={photo}
    mobileImage={state.mobilePhoto} mobilePhoto={mobilePhoto}
    missingImage={missingImage} fitting={activeFit} onCancelFit={() => setFitting(null)}
    onStartFit={layout => {
      const live = session.getState();
      const selected = layout === "mobile" && live.mobilePhoto ? live.mobilePhoto : live.photo;
      const visible = layout === "mobile" && state.mobilePhoto ? state.mobilePhoto : state.photo;
      const imageUrl = layout === "mobile" && state.mobilePhoto ? mobilePhoto.imageUrl : photo.imageUrl;
      if (editable && imageUrl && live.phase === "ready" && selected && selected === visible
        && live.fields.presentation.format === state.fields.presentation.format) setFitting({session, image: selected, layout, format: live.fields.presentation.format, value: live.fields.presentation[layout]});
    }}
    onChangeFit={value => setFitting(current => current?.session === session
      && current.image === (current.layout === "mobile" && state.mobilePhoto ? state.mobilePhoto : state.photo)
      && current.format === state.fields.presentation.format ? {...current, value} : null)}
    onApplyFit={() => {
      const live = session.getState();
      if (editable && activeFit && live.phase === "ready"
        && (activeFit.layout === "mobile" && live.mobilePhoto ? live.mobilePhoto : live.photo) === activeFit.image
        && live.fields.presentation.format === activeFit.format) session.change("presentation", {...live.fields.presentation, [activeFit.layout]: activeFit.value});
      setFitting(null);
    }} />;

  return <>
    <Link href="/v2/my-area" className="inline-flex min-h-11 items-center text-sm font-bold text-emerald-800 underline underline-offset-4">{t("myArea")}</Link>
    <div className={`grid min-w-0 items-start gap-6 ${banner ? "" : "lg:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)]"}`}>
      <form className="min-w-0 rounded-[28px] border border-neutral-200 bg-white p-5 shadow-sm sm:p-7"
        onSubmit={event => {event.preventDefault(); if (editable && !activeFit) void session.save();}}>
        {browserDraft.record ? <div className="mb-6 rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
          <p className="text-sm leading-6 text-emerald-950">{t("browserImportHelp")}</p>
          <button type="button" disabled={!editable} className={`${button} mt-3 border-emerald-200 bg-white text-emerald-950`}
            onClick={() => {if (browserDraft.record && window.confirm(t("browserImportConfirm"))) {setFitting(null); session.importDraft(browserDraft.record); setImported(true); setReviewed(false);}}}>{t("browserImport")}</button>
          {imported && state.dirty ? <p role="status" className="mt-3 text-sm text-emerald-950">{t("browserImported")}</p> : null}
        </div> : null}
        {browserDraft.error ? <p className="mb-5 text-sm text-neutral-500">{t("browserImportError")}</p> : null}
        <AdvertisingFormatChoice value={state.fields.presentation.format} disabled={!editable} onChange={format => {
          setFitting(null); const live = session.getState();
          if (editable && live.phase === "ready") session.change("presentation", {...live.fields.presentation, format});
        }} />
        {banner ? media : null}
        <AdvertisingFields fields={state.fields} issues={issues} disabled={!editable}
          onChange={(field, value) => session.change(field, value)} />
        {!banner ? media : null}
        <div className="mt-7 border-t border-neutral-100 pt-5">
          <p className="text-sm leading-6 text-neutral-600">{t("localHelp")}</p>
          {activeFit ? <p role="status" className="mt-3 text-sm font-semibold text-emerald-900">{t("fitPending")}</p> : null}
          <p role="status" aria-live="polite" className="mt-3 text-sm font-semibold text-neutral-700">{status}</p>
          {state.error ? <div role="alert" className="mt-3 rounded-2xl bg-amber-50 p-4 text-sm leading-6 text-amber-950">
            <p>{t(state.error)}</p>
            {(state.error === "imageSaveFailed" || state.error === "mobileImageSaveFailed") && state.photo ? <button type="button" className={`${button} mt-3 border-amber-300 bg-white`}
              disabled={!editable || !!activeFit} onClick={() => void session.retryPhotoSave()}>{t("retryPhotoSave")}</button> : null}
            {state.phase === "blocked" ? <button type="button" className={`${button} mt-3 border-amber-300 bg-white`}
              disabled={!ready} onClick={() => {if (!state.dirty && !activeFit || window.confirm(t("reloadConfirm"))) {setFitting(null); void session.load();}}}>
              {state.error === "conflict" || state.error === "outcomeUnknown" ? t("reload") : t("retry")}</button> : null}
          </div> : null}
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="submit" disabled={!editable || !state.dirty || !!activeFit} className={`${button} border-neutral-950 bg-neutral-950 text-white hover:bg-neutral-800`}>{state.phase === "saving" ? t("saving") : t("save")}</button>
            <button type="button" className={`${button} border-neutral-300 bg-white hover:bg-neutral-50`} onClick={() => {
              setReviewed(true); preview.current?.scrollIntoView({block: "start", behavior: "auto"}); preview.current?.focus({preventScroll: true});
            }}>{t("review")}</button>
            {hasContent ? <button type="button" disabled={!editable} className={`${button} border-transparent bg-white text-neutral-600 hover:bg-neutral-50`}
              onClick={() => {if (window.confirm(t("discardConfirm"))) {setFitting(null); void session.discard(); setReviewed(false);}}}>{t("discard")}</button> : null}
          </div>
        </div>
        <AdvertisingOwnerReview owner={owner} lease={lease} ready={ready} draft={session} draftState={state}
          blocked={!!activeFit || processing} onReload={() => {
            if (!state.dirty && !activeFit || window.confirm(t("reloadConfirm"))) {setFitting(null); void session.load();}
          }} />
      </form>
      <div ref={preview} tabIndex={-1} className={`min-w-0 scroll-mt-28 outline-none ${banner ? "" : "lg:sticky lg:top-28"}`}>
        <AdvertisingPreview fields={state.fields} imageUrl={photo.imageUrl}
          mobileImageUrl={state.mobilePhoto ? mobilePhoto.imageUrl : undefined} />
        {Object.keys(issues).length || missingImage ? <p role="status" className="mt-3 rounded-2xl bg-amber-50 p-4 text-sm leading-6 text-amber-950">{t("incompletePreview")}</p> : null}
      </div>
    </div>
  </>;
}

export default function AdvertisingDraftEditor(props: OwnerProps) {
  const {t} = useV2Translation(advertisingDraftMessages);
  const binding = useAdvertisingDraft(props.owner, props.lease);
  if (!binding || binding.state.phase === "loading") return <p role="status" className="rounded-3xl bg-white p-6">{t("loading")}</p>;
  return <LoadedEditor {...props} {...binding} />;
}
