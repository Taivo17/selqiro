import "server-only";
import {ANNOUNCEMENT_LIMITS as L, announcementFail, announcementObjectPath, announcementRecord as record,
  announcementUuid as uuid, type AnnouncementPhotoInput} from "../../entities/profile-announcement/model/protocol";

export const ANNOUNCEMENT_BUCKET = "listing-publication-private";
export type PhotoBinding = Readonly<{announcementId: string; assetId: string; userId: string; identityId: string;
  objectPath: string; status: "reserved" | "writing" | "ready" | "retired"; sourceSha256: string; sourceBytes: number;
  sha256: string | null; bytes: number | null; width: number | null; height: number | null}>;
export type AnnouncementMediaBinding = Readonly<{announcementId: string; assetId: string; identityId: string;
  objectPath: string; sha256: string; bytes: number; width: number; height: number}>;
const MEDIA_KEYS = ["announcementId", "assetId", "identityId", "objectPath", "sha256", "bytes", "width", "height"];
const PHOTO_KEYS = [...MEDIA_KEYS, "userId", "status", "sourceSha256", "sourceBytes"];
function webDescriptor(r: Record<string, unknown>, nullable: boolean) {
  if (nullable && [r.sha256, r.bytes, r.width, r.height].every(v => v === null)) return;
  if (typeof r.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(r.sha256)
    || !Number.isSafeInteger(r.bytes) || Number(r.bytes) < 20 || Number(r.bytes) > L.webBytes
    || ![r.width, r.height].every(n => Number.isSafeInteger(n) && Number(n) > 0 && Number(n) <= 2048)) return announcementFail("response");
}
function scope(r: Record<string, unknown>, announcementId: string, assetId: string) {
  if (r.announcementId !== announcementId || r.assetId !== assetId || !uuid(r.identityId)
    || r.objectPath !== announcementObjectPath(r.identityId, assetId)) return announcementFail("response");
}
export function parsePhotoBinding(value: unknown, command: AnnouncementPhotoInput, prepared = false): PhotoBinding & {writeAllowed?: boolean} {
  const r = record(value, prepared ? [...PHOTO_KEYS, "writeAllowed"] : PHOTO_KEYS);
  scope(r, command.announcementId, command.assetId);
  if (r.userId !== command.expectedUserId || r.identityId !== command.expectedIdentityId
    || !["reserved", "writing", "ready", "retired"].includes(String(r.status))
    || typeof r.sourceSha256 !== "string" || !/^[0-9a-f]{64}$/.test(r.sourceSha256)
    || !Number.isSafeInteger(r.sourceBytes) || Number(r.sourceBytes) < 1 || Number(r.sourceBytes) > L.uploadBytes
    || (prepared && typeof r.writeAllowed !== "boolean")
    || (r.writeAllowed === true && r.status !== "writing")) return announcementFail("response");
  webDescriptor(r, ["reserved", "retired"].includes(String(r.status)));
  return Object.freeze({...r}) as PhotoBinding & {writeAllowed?: boolean};
}
export function parseAnnouncementMediaBinding(value: unknown, announcementId: string, assetId: string): AnnouncementMediaBinding {
  const r = record(value, MEDIA_KEYS); scope(r, announcementId, assetId); webDescriptor(r, false);
  return Object.freeze({...r}) as AnnouncementMediaBinding;
}
export const actorArgs = (c: {expectedUserId: string; expectedIdentityId: string}) => ({
  p_expected_user_id: c.expectedUserId, p_expected_identity_id: c.expectedIdentityId});
export const photoArgs = (c: AnnouncementPhotoInput) => ({...actorArgs(c), p_announcement_id: c.announcementId, p_asset_id: c.assetId});
export function assertAnnouncementActive(signal?: AbortSignal): void {if (signal?.aborted) announcementFail("aborted");}
