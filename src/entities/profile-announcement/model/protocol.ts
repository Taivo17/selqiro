/** Shared V2 announcement wire contract. Public projections never contain owner
 * identifiers, private revisions, object paths or unpublished photo bindings. */
export const ANNOUNCEMENT_LIMITS = Object.freeze({text: 2000, photos: 10, page: 10,
  sourceBytes: 25 * 1024 * 1024, uploadBytes: 2 * 1024 * 1024, webBytes: 4 * 1024 * 1024,
  requestBytes: 2_800_000});
export type AnnouncementActorInput = Readonly<{expectedUserId: string; expectedIdentityId: string}>;
export type AnnouncementCursor = Readonly<{at: string; id: string}>;
export type AnnouncementPhoto = Readonly<{id: string; width: number; height: number}>;
export type PublicAnnouncement = Readonly<{id: string; identityId: string; text: string;
  firstPublishedAt: string; updatedAt: string; photos: readonly AnnouncementPhoto[]}>;
export type AnnouncementState = "draft" | "published" | "removed";
export type AnnouncementPost = Omit<PublicAnnouncement, "firstPublishedAt"> & Readonly<{
  userId: string; revision: string; state: AnnouncementState; firstPublishedAt: string | null}>;
export type PublicAnnouncementPage = Readonly<{items: readonly PublicAnnouncement[]; nextCursor: AnnouncementCursor | null}>;
export type OwnerAnnouncementPage = Readonly<{userId: string; identityId: string;
  items: readonly AnnouncementPost[]; nextCursor: AnnouncementCursor | null}>;
export type OwnerAnnouncementRead = Readonly<{userId: string; identityId: string; post: AnnouncementPost | null}>;
export type AnnouncementSaveResult = OwnerAnnouncementRead & Readonly<{outcome: "applied" | "conflict" | "replayed"}>;
export type AnnouncementSaveInput = AnnouncementActorInput & Readonly<{announcementId: string;
  expectedRevision: string | null; nextRevision: string; text: string; state: AnnouncementState; assetIds: readonly string[]}>;
export type AnnouncementUploadInput = AnnouncementActorInput & Readonly<{announcementId: string;
  expectedRevision: string; assetId: string; sourceSha256: string; sourceBytes: number;
  sourceMime: "image/jpeg" | "image/png" | "image/webp"; imageBase64: string}>;
export type AnnouncementPhotoReceipt = Readonly<{assetId: string; status: "reserved" | "writing" | "ready";
  width: number | null; height: number | null}>;
export type AnnouncementPhotoInput = AnnouncementActorInput & Readonly<{announcementId: string; assetId: string}>;
export type AnnouncementReadInput = AnnouncementActorInput & Readonly<{announcementId: string}>;
export type AnnouncementListInput = AnnouncementActorInput & Readonly<{cursor: AnnouncementCursor | null; limit: number}>;
export type AnnouncementErrorCode = "input" | "response" | "unauthorized" | "context_changed" | "refused"
  | "outcome_unknown" | "aborted" | "configuration" | "image_rejected" | "image_busy" | "release_unavailable";
export class AnnouncementError extends Error {
  constructor(readonly code: AnnouncementErrorCode) {super(code); this.name = "AnnouncementError";}
}
export function announcementFail(code: AnnouncementErrorCode): never {throw new AnnouncementError(code);}
export function announcementUuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value);
}
export function announcementRecord(value: unknown, keys: readonly string[], code: AnnouncementErrorCode = "response"): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return announcementFail(code);
  const record = value as Record<string, unknown>;
  if (Object.keys(record).length !== keys.length || keys.some(key => !Object.prototype.hasOwnProperty.call(record, key))) return announcementFail(code);
  return record;
}
export function announcementPhotoUrl(announcementId: string, assetId: string): string {
  if (!announcementUuid(announcementId) || !announcementUuid(assetId)) return announcementFail("input");
  return `/api/v2/announcements/media/${announcementId}/${assetId}`;
}
export function announcementObjectPath(identityId: string, assetId: string): string {
  if (!announcementUuid(identityId) || !announcementUuid(assetId)) return announcementFail("input");
  return `announcements-v1/${identityId}/${assetId}.webp`;
}
