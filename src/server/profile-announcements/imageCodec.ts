import "server-only";
import {createHash} from "node:crypto";
import * as nodeModule from "node:module";
import path from "node:path";
import {announcementFail, type AnnouncementUploadInput} from "../../entities/profile-announcement/model/protocol";
import type {SanitizedListingImage} from "../listing-publication/images/sanitize.cjs";

// Match the existing isolated native image worker. The route's tracing includes
// these native files; the child gets no application environment or credentials.
const createNativeRequire = Reflect.get(nodeModule, "createRequire") as typeof nodeModule.createRequire;
const nativeRequire = createNativeRequire(path.join(process.cwd(), "package.json"));
export const announcementHash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
export function announcementUploadBytes(c: AnnouncementUploadInput): Uint8Array {
  const bytes = Buffer.from(c.imageBase64, "base64");
  if (bytes.length !== c.sourceBytes || bytes.toString("base64") !== c.imageBase64 || announcementHash(bytes) !== c.sourceSha256)
    return announcementFail("input");
  return new Uint8Array(bytes);
}
export async function canonicalAnnouncementPhoto(bytes: Uint8Array, mime: AnnouncementUploadInput["sourceMime"]): Promise<SanitizedListingImage> {
  const nativeImage = nativeRequire("./src/server/listing-publication/images/sanitize.cjs") as {
    sanitizeListingImage: (input: Buffer) => Promise<SanitizedListingImage>};
  try {
    const result = await nativeImage.sanitizeListingImage(Buffer.from(bytes));
    const expected = {"image/jpeg": "jpeg", "image/png": "png", "image/webp": "webp"}[mime];
    if (result.sourceFormat !== expected || result.sourceByteLength !== bytes.length
      || result.sourceSha256 !== announcementHash(bytes) || result.byteLength !== result.buffer.length
      || result.sha256 !== announcementHash(result.buffer)) return announcementFail("image_rejected");
    return result;
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? error.code : null;
    return announcementFail(code === "image_processor_busy" ? "image_busy" : "image_rejected");
  }
}
