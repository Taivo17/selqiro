import type { AnnouncementCursor } from "../../../entities/profile-announcement/model/protocol";
export const announcementCursorKey = (cursor: AnnouncementCursor | null) => cursor ? cursor.at + ":" + cursor.id : "first";
/** A cursor belongs to one scoped reader and cannot send the user into a loop. */
export function nextAnnouncementCursors(cursors: readonly (AnnouncementCursor | null)[], index: number, next: AnnouncementCursor | null) {
  if (!next || index < 0 || index >= cursors.length || cursors.slice(0, index + 1).some(cursor => announcementCursorKey(cursor) === announcementCursorKey(next))) return null;
  return [...cursors.slice(0, index + 1), next];
}
