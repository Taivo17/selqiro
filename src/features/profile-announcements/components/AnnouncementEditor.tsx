"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { announcementUuid, ANNOUNCEMENT_LIMITS as L } from "../../../entities/profile-announcement/model/protocol";
import { announcementMessages } from "../model/messages";
import { useAnnouncementOwner } from "../model/useAnnouncementOwner";
import { AnnouncementEditorSession } from "../model/announcementEditorSession";
import { announcementClient } from "../api/announcementClient";
import { prepareAnnouncementPhoto } from "../model/photoPreparation";
import AnnouncementPhotoPreview from "./AnnouncementPhotoPreview";
import type { AnnouncementOwner, AnnouncementOwnerLease } from "../model/ownerLease";
import type { ConversationActorContext } from "../../listing-conversation/model/useConversationActor";
import { announcementButton, announcementCompactButton, announcementDestructiveButton, announcementFieldFocusClass, announcementLinkClass, announcementNeutralButton, announcementSecondaryButton, announcementSectionClass, announcementTheme } from "../../../shared/marketplace/announcementTheme";

const button = announcementNeutralButton;

export default function AnnouncementEditor({announcementId}: {announcementId?: string}) {
  const {t} = useV2Translation(announcementMessages);
  const context = useAnnouncementOwner();
  if (announcementId && !announcementUuid(announcementId)) return <p>{t("notFound")}</p>;
  return <div className="mx-auto w-full max-w-4xl space-y-6">
    <header className={announcementSectionClass + " p-6 sm:p-8"}>
      <Link href="/v2/my-area#my-area-announcements" className={announcementLinkClass + " text-sm"}>← {t("back")}</Link>
      <h1 className={"mt-5 text-3xl font-black tracking-tight " + announcementTheme.text}>{t(announcementId ? "edit" : "add")}</h1>
      <p className="mt-3 leading-7 text-neutral-600">{t("intro")}</p>
    </header>
    {context.anonymous ? <section className="rounded-[30px] bg-white p-6">
      <p>{t("signInHint")}</p><Link className={button + " mt-4"} href={"/auth?next=" + encodeURIComponent("/v2/my-area/announcements/" + (announcementId ?? "new"))}>{t("signIn")}</Link>
    </section> : context.owner ? <OwnerEditor key={context.owner.key + ":" + context.owner.generation + ":" + (announcementId ?? "new")}
      owner={context.owner} lease={context.lease} actor={context.actor} ready={context.ready} announcementId={announcementId} />
      : <section role="status" className="rounded-[30px] bg-white p-6">
        <p>{t(context.error ? "ownerChanged" : "ownerPending")}</p>
        {context.error ? <button type="button" className={button + " mt-4"} onClick={context.refresh}>{t("retry")}</button> : null}
      </section>}
  </div>;
}

function OwnerEditor({owner, lease, actor, ready, announcementId}: {
  owner: AnnouncementOwner; lease: AnnouncementOwnerLease; actor: ConversationActorContext | null; ready: boolean; announcementId?: string;
}) {
  const [session, setSession] = useState<AnnouncementEditorSession | null>(null);
  useEffect(() => {
    let active = true;
    const next = new AnnouncementEditorSession({announcementId, getActor: lease.getActor, current: () => lease.current(owner),
      captureSelection: () => lease.captureSelection(owner), client: announcementClient, newId: () => crypto.randomUUID(), preparePhoto: prepareAnnouncementPhoto});
    // Expose the session after the owner lease has committed. An interrupted
    // attachment (including Strict Mode's probe) never exposes a retired one.
    queueMicrotask(() => {if (active && lease.current(owner)) setSession(next);});
    return () => {active = false; next.retire();};
  }, [owner, lease, announcementId]);
  return session ? <EditorForm session={session} actor={actor} ready={ready} /> : null;
}

function EditorForm({session, actor, ready}: {session: AnnouncementEditorSession; actor: ConversationActorContext | null; ready: boolean}) {
  const {t} = useV2Translation(announcementMessages);
  const view = useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot);
  const gallery = useRef<HTMLInputElement>(null), camera = useRef<HTMLInputElement>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const busy = ["loading", "saving", "uploading", "checking"].includes(view.phase);
  const editable = ready && view.phase === "editing";
  useEffect(() => {
    session.settlePicker();
    if (actor && session.getSnapshot().phase === "loading") void session.load();
  }, [actor, session]);
  const open = (input: HTMLInputElement | null) => {if (input && session.openPicker()) input.click();};
  if (view.phase === "removed") return <section className="rounded-[30px] bg-white p-6">
    <p role="status">{t("removedSaved")}</p><Link href="/v2/my-area#my-area-announcements" className={button + " mt-4"}>{t("back")}</Link>
  </section>;
  if (view.phase === "unavailable") return <section className="rounded-[30px] bg-white p-6">
    <p role="alert">{t(view.message ?? "readError")}</p><button disabled={!ready} type="button" onClick={() => void session.load()} className={button + " mt-4"}>{t("retry")}</button>
  </section>;
  return <form onSubmit={event => {event.preventDefault(); if (editable) void session.save("published");}} className="space-y-6" aria-busy={busy}>
    <section className="rounded-[30px] border border-neutral-200 bg-white p-6 sm:p-8">
      <label htmlFor="announcement-text" className="text-lg font-black">{t("text")}</label>
      <p id="announcement-text-help" className="mt-2 text-sm leading-6 text-neutral-600">{t("textHint")}</p>
      <textarea id="announcement-text" rows={6} maxLength={L.text} disabled={!editable} value={view.text}
        aria-describedby="announcement-text-help" onChange={event => session.setText(event.target.value)}
        className={"mt-4 w-full resize-y rounded-2xl border border-neutral-300 bg-white p-4 leading-7 disabled:opacity-70 " + announcementFieldFocusClass} />
      <p className="mt-2 text-right text-xs text-neutral-500">{view.text.length}/{L.text}</p>
    </section>
    <section className="rounded-[30px] border border-neutral-200 bg-white p-6 sm:p-8">
      <h2 className="text-xl font-black">{t("photos")}</h2><p className="mt-2 text-sm leading-6 text-neutral-600">{t("photoHint")}</p>
      <p className="mt-2 text-sm font-semibold">{t("photoCount", {count: view.photos.length})}</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {view.photos.map((photo, index) => <div key={photo.id} className="min-w-0 rounded-[22px] border border-neutral-200 p-3">
          <AnnouncementPhotoPreview photo={photo} announcementId={view.id} actor={actor} alt={t("photoAlt", {index: index + 1})} />
          <p className="mt-3 text-xs font-semibold text-neutral-600">{t(photo.status === "ready" ? "photoReady" : photo.status === "unknown" ? "photoUnknown" : "photoLocal")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={announcementCompactButton} disabled={!ready || (!editable && !(view.phase === "uncertain" && photo.status === "unknown"))}
              onClick={() => session.removePhoto(photo.id)}>{t("removePhoto")}</button>
            <button type="button" className={announcementCompactButton} disabled={!editable || index === 0} onClick={() => session.movePhoto(photo.id, -1)} aria-label={t("previousPhoto")}>↑</button>
            <button type="button" className={announcementCompactButton} disabled={!editable || index === view.photos.length - 1} onClick={() => session.movePhoto(photo.id, 1)} aria-label={t("nextPhoto")}>↓</button>
          </div>
        </div>)}
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" className={button} disabled={!editable || view.photos.length >= L.photos} onClick={() => open(gallery.current)}>{t("addPhotos")}</button>
        <button type="button" className={button} disabled={!editable || view.photos.length >= L.photos} onClick={() => open(camera.current)}>{t("takePhoto")}</button>
      </div>
      {[{ref: gallery, capture: undefined}, {ref: camera, capture: "environment" as const}].map((input, index) =>
        <input key={index} ref={input.ref} type="file" accept="image/jpeg,image/png,image/webp" multiple capture={input.capture} className="hidden"
          onChange={event => {const files = Array.from(event.currentTarget.files ?? []); event.currentTarget.value = ""; session.selectFiles(files);}} />)}
      {view.photos.some(photo => photo.status === "local") ? <p className="mt-3 text-xs leading-5 text-neutral-500">{t("draftPhotoNotice")}</p> : null}
    </section>
    <section className={"rounded-[30px] border p-6 sm:p-8 " + announcementTheme.border + " " + announcementTheme.surface}>
      <div role="status" aria-live="polite" className="text-sm leading-6 text-neutral-700">
        {!ready ? t("ownerPending") : busy ? t(view.phase === "uploading" ? "preparing" : view.phase === "checking" ? "checking" : view.phase === "loading" ? "loading" : "saving")
          : view.message ? t(view.message) : null}
      </div>
      {view.phase === "conflict" ? <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5">
        <h3 className="font-black">{t("savedVersion")}</h3>
        {view.post ? <>
          <p className="mt-3 whitespace-pre-line text-sm leading-7 [overflow-wrap:anywhere]">{view.post.text}</p>
          <p className="mt-3 text-xs font-semibold text-neutral-600">{t(view.post.state)} · {t("photoCount", {count: view.post.photos.length})}</p>
        </> : <p className="mt-3 text-sm leading-6">{t("noSavedVersion")}</p>}
        <div className="mt-4 flex flex-wrap gap-3">
          {view.post ? <button type="button" className={button} disabled={!ready} onClick={() => session.resolveConflict("saved")}>{t("useSaved")}</button> : null}
          <button type="button" className={button} disabled={!ready} onClick={() => session.resolveConflict("local")}>{t("keepChanges")}</button>
        </div>
      </div> : view.phase === "uncertain" ? <button type="button" className={button + " mt-4"} disabled={!ready} onClick={() => void session.check()}>{t("checkSaved")}</button>
        : <div className="mt-4 flex flex-wrap gap-3">
          <button type="submit" className={announcementButton + " w-full sm:w-auto"} disabled={!editable}>{t(view.post?.state === "published" ? "saveChanges" : "publish")}</button>
          {view.post?.state !== "published" ? <button type="button" className={announcementSecondaryButton + " w-full sm:w-auto"} disabled={!editable} onClick={() => void session.save("draft")}>{t("saveDraft")}</button> : null}
          {view.post ? <button type="button" className={button} disabled={!editable} onClick={() => setConfirmRemove(true)}>{t("remove")}</button> : null}
        </div>}
      {confirmRemove && editable ? <div className="mt-5 rounded-2xl border border-red-100 bg-red-50 p-4">
        <p className="font-semibold">{t("confirmRemove")}</p><div className="mt-3 flex flex-wrap gap-3">
          <button type="button" className={announcementDestructiveButton} onClick={() => {setConfirmRemove(false); void session.save("removed");}}>{t("remove")}</button>
          <button type="button" className={button} onClick={() => setConfirmRemove(false)}>{t("cancel")}</button>
        </div>
      </div> : null}
    </section>
  </form>;
}
