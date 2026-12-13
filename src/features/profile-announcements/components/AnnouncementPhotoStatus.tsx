import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import type { AnnouncementEditorView, EditorPhoto } from "../model/announcementEditorSession";
import { announcementMessages } from "../model/messages";
import { photoStatusMessage } from "../model/photoStatusMessage";

export default function AnnouncementPhotoStatus({status, phase}: {
  status: EditorPhoto["status"]; phase: AnnouncementEditorView["phase"];
}) {
  const {t} = useV2Translation(announcementMessages);
  return <p className="mt-3 text-xs font-semibold text-neutral-600">{t(photoStatusMessage(status, phase))}</p>;
}
