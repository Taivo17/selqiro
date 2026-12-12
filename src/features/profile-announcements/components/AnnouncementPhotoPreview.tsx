"use client";
import type { ConversationActorContext } from "../../listing-conversation/model/useConversationActor";
import type { EditorPhoto } from "../model/announcementEditorSession";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { announcementMessages } from "../model/messages";
import { useAnnouncementPhotoPreview } from "../model/useAnnouncementPhotoPreview";

/** Local object URLs and authenticated draft blobs never become public URLs. */
export default function AnnouncementPhotoPreview({photo, announcementId, actor, alt}: {
  photo: EditorPhoto; announcementId: string; actor: ConversationActorContext | null; alt: string;
}) {
  const {t} = useV2Translation(announcementMessages);
  const preview = useAnnouncementPhotoPreview(photo, announcementId, actor);
  return preview.url ?
    // eslint-disable-next-line @next/next/no-img-element
    <img src={preview.url} alt={alt} className="aspect-[4/3] w-full rounded-2xl bg-neutral-100 object-contain" />
    : preview.status === "error" ? <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 rounded-2xl bg-neutral-50 p-4 text-center">
      <p role="alert" className="text-sm leading-6 text-neutral-700">{t("photoPreviewError")}</p>
      <button type="button" onClick={preview.retry} className="min-h-11 rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm font-bold hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">{t("retry")}</button>
    </div> : <div className="flex aspect-[4/3] w-full animate-pulse items-center justify-center rounded-2xl bg-neutral-100 p-4 text-sm text-neutral-600" role="status" aria-label={alt}>{t("loadingPhoto")}</div>;
}
