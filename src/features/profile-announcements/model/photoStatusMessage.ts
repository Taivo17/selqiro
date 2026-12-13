import type { AnnouncementEditorView, EditorPhoto } from "./announcementEditorSession";
import type { AnnouncementMessage } from "./messages";

/** An unconfirmed upload is marked unknown before dispatch to prevent retries.
 * Its pending request is progress; only the settled uncertain phase is a warning. */
export function photoStatusMessage(status: EditorPhoto["status"], phase: AnnouncementEditorView["phase"]): AnnouncementMessage {
  if (status === "ready") return "photoReady";
  if (status === "local") return "photoLocal";
  if (phase === "uploading") return "photoUploading";
  if (phase === "checking") return "photoChecking";
  return "photoUnknown";
}
