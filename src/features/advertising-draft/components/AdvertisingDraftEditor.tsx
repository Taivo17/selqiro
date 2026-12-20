"use client";
import Link from "next/link";
import { useId, useRef, useState } from "react";
import { localeForLanguage } from "../../../../lib/i18n/useTranslation";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { validateAdvertisingDraftFields, type AdvertisingDraftFields } from "../model/creative";
import { advertisingDraftMessages } from "../model/messages";
import { useAdvertisingDraft } from "../model/useAdvertisingDraft";
import { useAdvertisingPhoto } from "../model/useAdvertisingPhoto";
import { useAdvertisingUnsavedNavigation } from "../model/useAdvertisingUnsavedNavigation";
import { useBrowserAdvertisingDraft } from "../model/useBrowserAdvertisingDraft";
import type { AdvertisingDraftOwner, AdvertisingDraftOwnerLease } from "../model/ownerLease";
import type { AdvertisingDraftSession, AdvertisingDraftState } from "../model/draftSession";
import AdvertisingFields from "./AdvertisingFields";
import AdvertisingPreview from "./AdvertisingPreview";

type OwnerProps = Readonly<{owner: AdvertisingDraftOwner; lease: AdvertisingDraftOwnerLease; ready: boolean}>;
const button = "inline-flex min-h-11 items-center justify-center rounded-full border px-5 py-3 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50";

function LoadedEditor({owner, lease, ready, session, state}: OwnerProps & Readonly<{session: AdvertisingDraftSession; state: AdvertisingDraftState}>) {
  const {language, t} = useV2Translation(advertisingDraftMessages);
  const photo = useAdvertisingPhoto(session, state.photo, owner, lease);
  const browserDraft = useBrowserAdvertisingDraft(owner, lease);
  useAdvertisingUnsavedNavigation(state.dirty, t("leaveConfirm"));
  const [reviewed, setReviewed] = useState(false);
  const [imported, setImported] = useState(false);
  const preview = useRef<HTMLDivElement>(null), photoId = useId();
  const editable = ready && state.phase === "ready" && !photo.processing;
  const issues: Partial<Record<keyof AdvertisingDraftFields, string>> = {};
  if (reviewed) {
    const errors = validateAdvertisingDraftFields(state.fields);
    for (const field of Object.keys(errors) as (keyof AdvertisingDraftFields)[]) {
      const error = errors[field]; if (error) issues[field] = t(error);
    }
  }
  const savedTime = state.savedAt === null ? null : new Intl.DateTimeFormat(localeForLanguage(language), {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  }).format(new Date(state.savedAt));
  const status = state.phase === "saving" ? t("saving") : photo.processing ? t("photoProcessing")
    : state.dirty ? t("unsaved") : savedTime ? t("saved", {time: savedTime}) : t("empty");
  const hasContent = state.dirty || state.savedAt !== null || !!state.photo;

  return <>
    <Link href="/v2/my-area" className="inline-flex min-h-11 items-center text-sm font-bold text-emerald-800 underline underline-offset-4">{t("myArea")}</Link>
    <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)]">
      <form className="min-w-0 rounded-[28px] border border-neutral-200 bg-white p-5 shadow-sm sm:p-7"
        onSubmit={event => {event.preventDefault(); if (editable) void session.save();}}>
        {browserDraft.record ? <div className="mb-6 rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
          <p className="text-sm leading-6 text-emerald-950">{t("browserImportHelp")}</p>
          <button type="button" disabled={!editable} className={`${button} mt-3 border-emerald-200 bg-white text-emerald-950`}
            onClick={() => {if (browserDraft.record && window.confirm(t("browserImportConfirm"))) {session.importDraft(browserDraft.record); setImported(true); setReviewed(false);}}}>{t("browserImport")}</button>
          {imported && state.dirty ? <p role="status" className="mt-3 text-sm text-emerald-950">{t("browserImported")}</p> : null}
        </div> : null}
        {browserDraft.error ? <p className="mb-5 text-sm text-neutral-500">{t("browserImportError")}</p> : null}
        <AdvertisingFields fields={state.fields} issues={issues} disabled={!editable}
          onChange={(field, value) => session.change(field, value)} />
        <section className="mt-7 border-t border-neutral-100 pt-6" aria-labelledby={photoId}>
          <h2 id={photoId} className="text-xl font-black">{t("photoTitle")}</h2>
          <p className="mt-2 text-sm leading-6 text-neutral-500">{t("photoHelp")}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <label className={`${button} relative overflow-hidden border-neutral-300 bg-white ${!editable ? "opacity-50" : "cursor-pointer hover:border-neutral-500"}`}>
              {state.photo ? t("replacePhoto") : t("choosePhoto")}
              <input type="file" accept="image/jpeg,image/png,image/webp" aria-label={state.photo ? t("replacePhoto") : t("choosePhoto")}
                disabled={!editable} className="absolute inset-0 w-full cursor-pointer opacity-0 focus-visible:opacity-20"
                onClick={photo.captureSelection} onChange={event => {const file = event.target.files?.[0]; event.target.value = ""; void photo.select(file);}} />
            </label>
            {state.photo ? <button type="button" className={`${button} border-neutral-200 bg-white text-neutral-600`}
              disabled={!editable} onClick={photo.remove}>{t("removePhoto")}</button> : null}
          </div>
          {state.photo ? <p className="mt-3 break-all text-xs text-neutral-500">{state.photo.name}</p> : null}
          {photo.processing ? <p role="status" className="mt-3 text-sm text-neutral-600">{t("photoProcessing")}</p> : null}
          {photo.error ? <p role="alert" className="mt-3 text-sm text-rose-700">{t("photoError")}</p> : null}
        </section>
        <div className="mt-7 border-t border-neutral-100 pt-5">
          <p className="text-sm leading-6 text-neutral-600">{t("localHelp")}</p>
          <p role="status" aria-live="polite" className="mt-3 text-sm font-semibold text-neutral-700">{status}</p>
          {state.error ? <div role="alert" className="mt-3 rounded-2xl bg-amber-50 p-4 text-sm leading-6 text-amber-950">
            <p>{t(state.error)}</p>
            {state.error === "imageSaveFailed" && state.photo ? <button type="button" className={`${button} mt-3 border-amber-300 bg-white`}
              disabled={!editable} onClick={() => void session.retryPhotoSave()}>{t("retryPhotoSave")}</button> : null}
            {state.phase === "blocked" ? <button type="button" className={`${button} mt-3 border-amber-300 bg-white`}
              disabled={!ready} onClick={() => {if (!state.dirty || window.confirm(t("reloadConfirm"))) void session.load();}}>
              {state.error === "conflict" || state.error === "outcomeUnknown" ? t("reload") : t("retry")}</button> : null}
          </div> : null}
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="submit" disabled={!editable || !state.dirty} className={`${button} border-neutral-950 bg-neutral-950 text-white hover:bg-neutral-800`}>{state.phase === "saving" ? t("saving") : t("save")}</button>
            <button type="button" className={`${button} border-neutral-300 bg-white hover:bg-neutral-50`} onClick={() => {
              setReviewed(true); preview.current?.scrollIntoView({block: "start", behavior: "auto"}); preview.current?.focus({preventScroll: true});
            }}>{t("review")}</button>
            {hasContent ? <button type="button" disabled={!editable} className={`${button} border-transparent bg-white text-neutral-600 hover:bg-neutral-50`}
              onClick={() => {if (window.confirm(t("discardConfirm"))) {void session.discard(); setReviewed(false);}}}>{t("discard")}</button> : null}
          </div>
        </div>
      </form>
      <div ref={preview} tabIndex={-1} className="min-w-0 scroll-mt-28 outline-none lg:sticky lg:top-28">
        <AdvertisingPreview fields={state.fields} imageUrl={photo.imageUrl} />
        {Object.keys(issues).length ? <p role="status" className="mt-3 rounded-2xl bg-amber-50 p-4 text-sm leading-6 text-amber-950">{t("incompletePreview")}</p> : null}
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
