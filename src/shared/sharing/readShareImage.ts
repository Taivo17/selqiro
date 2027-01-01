import { shareImagePath, type ShareImageKind } from "./shareImageLink";

const maxBytes = 4 * 1024 * 1024;
const pngHeader = [137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82];

/** Only the local, fixed-size PNG endpoint can supply a downloadable share card. */
export async function readShareImage(kind: ShareImageKind, id: string, signal: AbortSignal,
  fetcher: typeof fetch = fetch): Promise<Blob> {
  const path = shareImagePath(kind, id);
  if (!path) throw new Error("invalid_share_image");
  const response = await fetcher(path, {
    signal, mode: "same-origin", credentials: "same-origin", cache: "no-store",
    redirect: "error", referrerPolicy: "no-referrer", headers: { Accept: "image/png" },
  });
  const reader = response.body?.getReader();
  if (!reader) throw new Error("empty_share_image");
  const chunks: BlobPart[] = [];
  let size = 0;
  try {
    if (response.status !== 200 || response.redirected ||
      response.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "image/png" ||
      Number(response.headers.get("content-length")) > maxBytes) throw new Error("share_image_unavailable");
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (signal.aborted || size > maxBytes) throw new Error("share_image_unavailable");
      chunks.push(new Uint8Array(value));
    }
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
  const blob = new Blob(chunks, { type: "image/png" });
  const header = new DataView(await blob.slice(0, 24).arrayBuffer());
  if (signal.aborted || header.byteLength !== 24 || pngHeader.some((n, i) => header.getUint8(i) !== n) ||
    header.getUint32(16) !== 1200 || header.getUint32(20) !== 630) throw new Error("invalid_share_image");
  return blob;
}
