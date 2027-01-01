import "server-only";
import sharp from "sharp";
import { HOSTED_PORTAL_ORIGIN, HOSTED_PORTAL_PROJECT_REF } from "../../shared/config/hostedPreviewProtocol";
import type { ShareImageKind } from "../../shared/sharing/shareImageLink";
import type { UploadFetch } from "../../entities/listing/api/privateUploadHttp";

export const listingPhotoSize = 630;

const storage = "https://" + HOSTED_PORTAL_PROJECT_REF + ".supabase.co/storage/v1/object/public/";
const limit = 2 * 1024 * 1024;
const media = /^\/api\/v2\/(listing|horse|service)-media\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\/[0-9]$/;

/** Only URLs previously projected by an anonymous read. No general-purpose URL parameter. */
export function cardPhotoUrl(kind: ShareImageKind, photo: string | null) {
  if (!photo || photo.length > 4096) return null;
  if (photo.startsWith(storage)) {
    const key = photo.slice(storage.length);
    return key.includes("/") && key.split("/").every(p => /^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(p))
      ? photo : null;
  }
  if (!photo.startsWith(HOSTED_PORTAL_ORIGIN + "/")) return null;
  const source = media.exec(photo.slice(HOSTED_PORTAL_ORIGIN.length));
  if (!source || (kind === "shop" ? source[1] === "service" : source[1] !== kind)) return null;
  return photo + "?variant=card";
}

async function photoBytes(url: string, fetcher: UploadFetch, signal: AbortSignal) {
  const response = await fetcher(url, {method: "GET", signal, cache: "no-store", credentials: "omit",
    referrerPolicy: "no-referrer", redirect: "error", headers: {accept: "image/webp,image/jpeg,image/png"}});
  const reader = response.body?.getReader();
  if (!reader) return null;
  try {
    const mime = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    const length = response.headers.get("content-length");
    if (response.status !== 200 || response.redirected || (response.url && response.url !== url)
        || !mime || !["image/webp","image/jpeg","image/png"].includes(mime)
        || (length !== null && (!/^\d+$/.test(length) || Number(length) > limit))) return null;
    const chunks: Buffer[] = [];
    let total = 0;
    for (;;) {
      const row = await reader.read();
      if (row.done) break;
      total += row.value.length;
      if (signal.aborted || total > limit || chunks.length >= 1024) return null;
      chunks.push(Buffer.from(row.value));
    }
    if (total < 16 || (length !== null && total !== Number(length))) return null;
    const input = Buffer.concat(chunks, total);
    // Do not invoke SVG, PDF, multi-page or other arbitrary image loaders.
    const expected = input.readUInt32BE(0) === 0x52494646 && input.readUInt32BE(8) === 0x57454250 ? "webp"
      : input.subarray(0,8).equals(Buffer.from("89504e470d0a1a0a","hex")) ? "png"
      : input.readUIntBE(0,3) === 0xffd8ff ? "jpeg" : null;
    return expected && mime === "image/" + expected ? {input, expected} : null;
  } finally { void reader.cancel().catch(() => undefined); }
}

export async function readCardPhoto(kind: ShareImageKind, value: string | null, signal: AbortSignal,
  fetcher: UploadFetch = fetch) {
  const url = cardPhotoUrl(kind, value);
  if (!url || signal.aborted) return null;
  try {
    const timeout = AbortSignal.any([signal, AbortSignal.timeout(3500)]);
    const image = await photoBytes(url, fetcher, timeout);
    if (!image || timeout.aborted) return null;
    const picture = sharp(image.input, {failOn:"warning", limitInputPixels: 4096 * 4096});
    const info = await picture.metadata();
    if (info.format !== image.expected || (info.pages ?? 1) !== 1 || info.width < 32 || info.height < 32) return null;
    // The full subject must survive wide, square and upright photos, including EXIF rotation.
    const logo = kind === "job";
    const [width, height] = logo ? [360,280] : kind === "listing" ? [listingPhotoSize,listingPhotoSize] : [700,566];
    return await picture.timeout({seconds: 3}).autoOrient()
      .resize(width, height, {fit: logo ? "contain" : "inside", background: "#ffffff"})
      .flatten({background: "#ffffff"}).png().toBuffer();
  } catch { return null; } // A failed photo never replaces the public-data check.
}
