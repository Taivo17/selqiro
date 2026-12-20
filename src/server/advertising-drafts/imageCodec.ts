import "server-only";
import {createHash} from "node:crypto";
import {adDraftFail, type AdDraftUpload} from "../../entities/advertising-draft/model/protocol";
import {canonicalAnnouncementPhoto} from "../profile-announcements/imageCodec";

export const adDraftHash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
export function adDraftUploadBytes(input: AdDraftUpload): Uint8Array {
  const bytes = Buffer.from(input.imageBase64, "base64");
  if (bytes.length !== input.sourceBytes || bytes.toString("base64") !== input.imageBase64 || adDraftHash(bytes) !== input.sourceSha256)
    return adDraftFail("input");
  return new Uint8Array(bytes);
}
/** Existing worker strips metadata/orientation and runs without application
 * credentials. The new route includes its traced worker and native dependency. */
export async function canonicalAdDraftPhoto(bytes: Uint8Array, mime: AdDraftUpload["sourceMime"]) {
  try {return await canonicalAnnouncementPhoto(bytes, mime);} catch (error) {
    return adDraftFail(error && typeof error === "object" && "code" in error && error.code === "image_busy" ? "image_busy" : "image_rejected");
  }
}
