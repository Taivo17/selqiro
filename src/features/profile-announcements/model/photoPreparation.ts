import { ANNOUNCEMENT_LIMITS as L, AnnouncementError, type AnnouncementUploadInput } from "../../../entities/profile-announcement/model/protocol";
import { prepareListingPhoto } from "../../../entities/listing/model/listingPhotoPreparation";
import { readSelectedImageInfo } from "../../../shared/media/localImageHeader";

export type PreparedAnnouncementPhoto = Pick<AnnouncementUploadInput, "sourceSha256" | "sourceBytes" | "sourceMime" | "imageBase64">;
export class AnnouncementPhotoTooLarge extends Error {}
export function validAnnouncementFile(file: File) {
  return file.size > 0 && file.size <= L.sourceBytes && (!file.type || ["image/jpeg", "image/png", "image/webp"].includes(file.type));
}
export async function prepareAnnouncementPhoto(file: File, signal: AbortSignal): Promise<PreparedAnnouncementPhoto> {
  if (!validAnnouncementFile(file)) throw new AnnouncementError("image_rejected");
  const check = () => {if (signal.aborted) throw new AnnouncementError("aborted");};
  check();
  const prepared = await prepareListingPhoto(file, signal); check();
  if (prepared.bytes.size > L.uploadBytes) throw new AnnouncementPhotoTooLarge();
  const info = await readSelectedImageInfo(prepared.bytes, check); check();
  const bytes = new Uint8Array(await prepared.bytes.arrayBuffer()); check();
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)); check();
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 8192) binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  return {sourceSha256: Array.from(hash, byte => byte.toString(16).padStart(2, "0")).join(""),
    sourceBytes: bytes.length, sourceMime: info.mime, imageBase64: btoa(binary)};
}
