"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import type { ServicePublicationSession, ServicePublicationView } from "../../../entities/service/model/servicePublicationSession";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { serviceEditorMessages, type ServiceMessageKey } from "../model/serviceEditorMessages";
import { getOfferTheme, offerButtonLayout } from "../../../shared/marketplace/offerTheme";
import ServiceCleanupReport from "./ServiceCleanupReport";
import ServiceRecoveryDetails from "./ServiceRecoveryDetails";
import ServicePublicationTimingDetails from "./ServicePublicationTimingDetails";
import type { ServicePublicationTimingReport } from "../../../entities/service/model/servicePublicationTimingReport";

const button = "min-h-12 rounded-full border border-neutral-300 bg-white px-5 py-3 text-sm font-bold disabled:opacity-40";
const messages: Record<string, ServiceMessageKey> = {
  checking: "recovering", preparingPhotos: "saving", uploading: "saving", verifying: "saving", publishing: "publicationPending",
  checkingPhoto: "recovering", uploadingPhoto: "saving", confirming: "publicationPending",
  changesSaved: "saved", changedAfterSave: "savedElsewhere", published: "published", savedElsewhere: "savedElsewhere",
  checkDetails: "invalidFields", checkImages: "photoError", samePhotos: "samePhotos", imageRejected: "photoError", imageUnavailable: "photoError",
  conflict: "conflict", contextChanged: "contextChanged", policiesChanged: "policyChanged", policiesRequired: "policyNeeded", rejected: "saveError",
  limited: "limited", storageLimited: "storageLimited", openAttemptsLimited: "openAttemptsLimited", dailyAttemptsLimited: "dailyAttemptsLimited",
  busyElsewhere: "busyElsewhere", unknown: "unknown", cancelled: "cancelled", resume: "resume",
  locationExpired: "locationExpired", reselectLocation: "reselectLocationHelp",
  publishedReadUnavailable: "publishedReadUnavailable", draftRestored: "draftRestored",
  statusTimeout: "statusTimeout", authTimeout: "authTimeout",
};
const recoveryPhase = (view: ServicePublicationView) => ["resume", "needs_files", "unknown", "needs_attention"].includes(view.phase);
function feedbackMessage(view: ServicePublicationView, error: ServiceMessageKey | null = null): ServiceMessageKey | null {
  return view.result?.state === "published" && view.intent?.serviceId === null ? "published"
    : error || (view.message === "resume" ? null : messages[view.message]) || (view.phase === "busy" ? "saving" : null);
}
/** Keep feedback where the submit button was, without a second set of controls. */
export function ServicePublicationProgress({view}: {view: ServicePublicationView}) {
  const {t} = useV2Translation(serviceEditorMessages);
  if (view.phase === "editing") return null;
  const busy = view.phase === "busy", feedback = feedbackMessage(view) ?? "resume";
  return <section data-service-publication-progress={view.phase} className="rounded-[28px] border border-teal-200 bg-white p-5 sm:p-6">
    <p role={recoveryPhase(view) ? "alert" : "status"} aria-atomic="true" className="text-sm leading-6">{t(feedback)}{view.currentImage != null ? ` (${view.currentImage})` : ""}</p>
    {view.photoStorageUnavailable && view.result?.state !== "published" ? <p className="mt-3 text-sm text-amber-900">{t("photoStorageUnavailable")}</p> : null}
    {!busy && view.result?.state !== "published" ? <ServiceCleanupReport report={view.cleanupReport} /> : null}
    {busy ? <p className="mt-2 text-sm text-neutral-600">{t("saveProgressHelp")}</p>
      : <a className="mt-3 inline-flex min-h-11 items-center text-sm font-bold underline" href="#service-publication-status">{t("saveStatusLink")}</a>}
  </section>;
}
export default function ServicePublicationActions({session, view, timing, canDownloadTiming, ready, canSubmit, publish, error, onSubmit, onNext, onClear, photoReview, separateDraft = false, announceFeedback = true}: {
  session: ServicePublicationSession | null; view: ServicePublicationView; ready: boolean; canSubmit: boolean; publish: boolean;
  timing?: ServicePublicationTimingReport | null;
  canDownloadTiming?: () => boolean;
  error: ServiceMessageKey | null; onSubmit: () => void; onNext?: () => void; onClear?: () => void; separateDraft?: boolean;
  announceFeedback?: boolean;
  photoReview?: Readonly<{previous: number; count: number}>;
}) {
  const {t} = useV2Translation(serviceEditorMessages), picker = useRef<HTMLInputElement>(null), [files, setFiles] = useState<File[]>([]);
  const recovery = recoveryPhase(view);
  const committed = view.result?.state === "published";
  const completedCreate = committed && view.intent?.serviceId === null;
  const resumable = !committed && ["resume", "needs_files", "unknown"].includes(view.phase);
  const feedback = feedbackMessage(view, error);
  return <section id="service-publication-status" tabIndex={-1} aria-busy={view.phase === "busy"} data-service-publication-phase={view.phase} className="scroll-mt-28 rounded-[28px] border border-teal-200 bg-white p-5 sm:p-6">
    {recovery && !committed ? <p className="mb-3 font-semibold">{t("previousSaveBlocked")}</p> : null}
    {feedback ? <p role={announceFeedback ? error || recovery ? "alert" : "status" : undefined} className="mb-4 text-sm leading-6">{t(feedback)}{view.currentImage != null ? ` (${view.currentImage})` : ""}</p> : null}
    {view.photoStorageUnavailable && !committed ? <p className="mb-4 text-sm text-amber-900">{t("photoStorageUnavailable")}</p> : null}
    {!committed && view.phase !== "busy" ? <ServiceCleanupReport report={view.cleanupReport} /> : null}
    {!committed && view.phase !== "busy" && !view.cleanupReport ? <ServiceRecoveryDetails detail={view.recovery} /> : null}
    {view.phase === "editing" && photoReview ? <div role="alert" className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm">
      <p>{t("recoveryPhotos")}</p><p className="mt-2 font-semibold">{t("photoReview", photoReview)}</p>
    </div> : null}
    {completedCreate && view.intent ? <div className="mb-4 rounded-2xl bg-neutral-50 p-4">
      <p className="break-words font-bold">{view.intent.content.title}</p>
      <p className="mt-2 text-sm">{t("locationHeading")}: {[view.intent.content.city, view.intent.content.country].filter(Boolean).join(", ") || t("locationMissing")}</p>
      <p className="mt-2 text-sm">{t("photoCount", {count: view.intent.gallery.length})}</p>
      <p className="mt-3 text-sm text-neutral-600">{t("publishedNext")}</p>
      {separateDraft ? <p className="mt-3 text-sm">{t("separateDraft")}</p> : null}
    </div> : null}
    {recovery && !committed && view.intent ? <p className="mb-4 text-sm text-neutral-600">{t("pendingFormShown")} {t("photoCount", {count: view.intent.gallery.length})}</p> : null}
    {resumable && view.phase === "needs_files" ? <div className="mb-4"><input ref={picker} type="file" hidden multiple accept="image/jpeg,image/png,image/webp" onChange={event => {setFiles(Array.from(event.currentTarget.files ?? [])); event.currentTarget.value = "";}} />
      <button type="button" disabled={!ready} className={button} onClick={() => picker.current?.click()}>{t("selectOriginals")}</button>{files.length ? <span className="ml-3 text-sm">{files.length}</span> : null}</div> : null}
    <div className="flex flex-wrap gap-3">
      {view.phase === "editing" ? <button type="button" disabled={!ready || !session || !canSubmit} className={`${offerButtonLayout} ${getOfferTheme("service").button}`} onClick={onSubmit}>
        {photoReview ? t(publish ? "publishPhotoSelection" : "savePhotoSelection", {count: photoReview.count}) : t(publish ? "publish" : "save")}</button> : null}
      {completedCreate && view.result?.service_id ? <>
        <Link className={button} href={`/v2/service/${view.result.service_id}`}>{t("viewPublic")}</Link>
        <Link className={button} href={`/v2/my-area/services/${view.result.service_id}/edit`}>{t("editService")}</Link>
        {onNext ? <button type="button" disabled={!ready || !session || view.phase === "busy"} className={`${offerButtonLayout} ${getOfferTheme("service").button}`} onClick={onNext}>{t(separateDraft ? "continueNextService" : "nextService")}</button> : null}
      </> : null}
      {recovery && !committed ? <>
        {resumable ? <button type="button" disabled={!ready || !session} className={`${offerButtonLayout} ${getOfferTheme("service").button}`} onClick={() => void session?.resume(files)}>{t("finishSave")}</button> : null}
        <button type="button" disabled={!ready || !session} className={button} onClick={() => void session?.revise()}>{t("continueEditing")}</button>
        {onClear ? <button type="button" disabled={!ready || !session} className={button} onClick={onClear}>{t("clearFields")}</button> : null}
        {view.phase === "unknown" ? <button type="button" disabled={!ready || !session} className={button} onClick={() => void session?.inspect()}>{t("retry")}</button> : null}
      </> : null}
      {committed && !completedCreate && !view.confirmed ? <button type="button" disabled={!ready || !session || view.phase === "busy"} className={button} onClick={() => void session?.inspect()}>{t("loadForEditing")}</button> : null}
      {view.phase === "closed" ? <><button type="button" disabled={!ready || !session} className={button} onClick={() => void session?.revise()}>{t("continueEditing")}</button>
        {onClear ? <button type="button" disabled={!ready || !session} className={button} onClick={onClear}>{t("clearFields")}</button> : null}</> : null}
    </div>
    {view.phase !== "busy" ? <ServicePublicationTimingDetails report={timing} canDownload={canDownloadTiming} /> : null}
  </section>;
}
