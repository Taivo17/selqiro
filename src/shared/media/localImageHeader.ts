/** Bounded local JPEG/PNG/WebP header inspection, shared by photo features.
 * This is a browser resource guard; server decoders remain authoritative. */
export const LOCAL_IMAGE_HEADER_LIMITS = Object.freeze({headerBytes: 1024 * 1024, chunks: 8192});
const READ_AHEAD_BYTES = 64 * 1024;

export type SelectedImageInfo = Readonly<{
  mime: "image/jpeg" | "image/png" | "image/webp";
  width: number;
  height: number;
  orientation: number;
  animated?: boolean;
  source: Blob;
}>;

export class SelectedImageHeaderError extends Error {
  constructor(readonly reason: "unsupported" | "invalid") {
    super(reason); this.name = "SelectedImageHeaderError";
  }
}
function invalid(): never { throw new SelectedImageHeaderError("invalid"); }
function ascii(bytes: Uint8Array, start: number, length: number) {
  return String.fromCharCode(...bytes.subarray(start, start + length));
}

/** Orientation is optional metadata, not evidence that the image is corrupt.
 * Ignore malformed TIFF data while keeping the containing image's bounds
 * strict. No thumbnails, linked IFDs, GPS, or other metadata are copied. */
function exifOrientation(bytes: Uint8Array): number | null {
  const start = ascii(bytes, 0, 6) === "Exif\0\0" ? 6 : 0;
  if (bytes.length < start + 8) return null;
  const order = ascii(bytes, start, 2);
  if (order !== "II" && order !== "MM") return null;
  const little = order === "II";
  const view = new DataView(bytes.buffer, bytes.byteOffset + start, bytes.byteLength - start);
  if (view.getUint16(2, little) !== 42) return null;
  const offset = view.getUint32(4, little);
  if (offset < 8 || offset + 2 > view.byteLength) return null;
  const count = view.getUint16(offset, little);
  if (offset + 2 + count * 12 > view.byteLength) return null;
  for (let index = 0; index < count; index++) {
    const entry = offset + 2 + index * 12;
    if (view.getUint16(entry, little) !== 0x0112) continue;
    if (view.getUint16(entry + 2, little) !== 3 || view.getUint32(entry + 4, little) !== 1) return null;
    const orientation = view.getUint16(entry + 8, little);
    if (orientation < 1 || orientation > 8) return null;
    return orientation;
  }
  return null;
}

/** Inspect bounded headers before asking a browser decoder to allocate pixels.
 * The decoder still validates compressed content; headers only cap local work. */
export async function readSelectedImageInfo(file: Blob, checkAbort: () => void): Promise<SelectedImageInfo> {
  let readBytes = 0;
  let windowStart = 0, window = new Uint8Array(0), readAheadRemaining = READ_AHEAD_BYTES;
  const read = async (offset: number, length: number) => {
    checkAbort();
    if (offset < 0 || length < 0 || offset + length > file.size ||
        readBytes + length > LOCAL_IMAGE_HEADER_LIMITS.headerBytes) return invalid();
    readBytes += length;
    if (offset < windowStart || offset + length > windowStart + window.length) {
      // Nearby marker/length/EXIF reads share a small window. Speculation has a
      // per-file budget, not a per-chunk allowance: sparse PNG/WebP chunks fall
      // back to exact reads after it is spent. The original logical inspection
      // limit remains unchanged; total physical reads cannot exceed it +64 KiB.
      const extra = Math.min(readAheadRemaining, Math.max(0, READ_AHEAD_BYTES - length), file.size - offset - length);
      readAheadRemaining -= extra;
      window = new Uint8Array(await file.slice(offset, offset + length + extra).arrayBuffer());
      windowStart = offset;
      checkAbort();
      if (window.length !== length + extra) return invalid();
    }
    checkAbort();
    // Keep an independent zero-offset buffer for existing DataView consumers.
    return window.slice(offset - windowStart, offset - windowStart + length);
  };
  const signature = await read(0, Math.min(file.size, 16));
  let orientation: number | null = null;
  const exifRanges: (readonly [number, number])[] = [];
  let webpFlags = -1, animated = false;
  const exif = (bytes: Uint8Array, start: number, end: number) => {
    // Camera/gallery editors can leave multiple EXIF blocks. Strip each one
    // and use the first valid orientation, applying it only once later.
    if (orientation === null) orientation = exifOrientation(bytes);
    exifRanges.push([start, end]);
  };
  const result = (mime: SelectedImageInfo["mime"], width: number, height: number): SelectedImageInfo => {
    let parts: BlobPart[] = [file];
    if (exifRanges.length) {
      let offset = 0;
      parts = [];
      if (mime === "image/webp") {
        if (webpFlags < 0 || exifRanges[0][0] < 30) return invalid();
        const riff = signature.slice(0, 12);
        const removedBytes = exifRanges.reduce((total, [start, end]) => total + end - start, 0);
        new DataView(riff.buffer).setUint32(4, file.size - removedBytes - 8, true);
        parts = [riff, file.slice(12, 20), new Uint8Array([webpFlags & ~0x08])];
        offset = 21;
      }
      for (const [start, end] of exifRanges) {
        if (start < offset) return invalid();
        parts.push(file.slice(offset, start));
        offset = end;
      }
      parts.push(file.slice(offset));
    }
    // Browser EXIF support differs for WebP. Strip the local EXIF block before
    // decoding and let the caller apply the parsed orientation exactly once.
    return { mime, width, height, orientation: orientation ?? 1, ...(animated ? {animated: true} : {}), source: new Blob(parts, { type: mime }) };
  };
  if (signature[0] === 0xff && signature[1] === 0xd8 && signature[2] === 0xff) {
    let offset = 2;
    let width = 0, height = 0;
    for (let segment = 0; segment < LOCAL_IMAGE_HEADER_LIMITS.chunks; segment++) {
      const marker = await read(offset, 2);
      if (marker[0] !== 0xff) return invalid();
      if (marker[1] === 0xff) { offset++; continue; }
      if (marker[1] === 0xda) {
        if (!width || !height) return invalid();
        return result("image/jpeg", width, height);
      }
      if (marker[1] === 0xd9 || marker[1] === 0x00) return invalid();
      if (marker[1] === 0x01 || (marker[1] >= 0xd0 && marker[1] <= 0xd7)) { offset += 2; continue; }
      const sizeBytes = await read(offset + 2, 2);
      const size = (sizeBytes[0] << 8) | sizeBytes[1];
      if (size < 2 || offset + 2 + size > file.size) return invalid();
      if (marker[1] === 0xe1 && size >= 8) {
        const prefix = await read(offset + 4, 6);
        if (ascii(prefix, 0, 6) === "Exif\0\0") exif(await read(offset + 4, size - 2), offset, offset + 2 + size);
      }
      const isFrame = marker[1] >= 0xc0 && marker[1] <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker[1]);
      if (isFrame) {
        if (width || size < 8) return invalid();
        const dimensions = await read(offset + 4, 5);
        height = (dimensions[1] << 8) | dimensions[2];
        width = (dimensions[3] << 8) | dimensions[4];
      }
      offset += 2 + size;
    }
    return invalid();
  }
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => signature[index] === value)) {
    let offset = 8, width = 0, height = 0;
    for (let chunk = 0; chunk < LOCAL_IMAGE_HEADER_LIMITS.chunks; chunk++) {
      const header = await read(offset, 8);
      const size = new DataView(header.buffer).getUint32(0);
      const kind = ascii(header, 4, 4);
      if (offset + 12 + size > file.size) return invalid();
      if (chunk === 0) {
        if (kind !== "IHDR" || size !== 13) return invalid();
        const data = await read(offset + 8, 8), view = new DataView(data.buffer);
        width = view.getUint32(0); height = view.getUint32(4);
      } else if (kind === "IHDR") return invalid();
      if (kind === "acTL") animated = true;
      if (kind === "eXIf") exif(await read(offset + 8, size), offset, offset + 12 + size);
      if (kind === "IEND") {
        if (!width || !height || size !== 0) return invalid();
        return result("image/png", width, height);
      }
      offset += 12 + size;
    }
    return invalid();
  }
  if (ascii(signature, 0, 4) === "RIFF" && ascii(signature, 8, 4) === "WEBP") {
    const end = new DataView(signature.buffer).getUint32(4, true) + 8;
    if (end !== file.size) return invalid();
    let offset = 12, width = 0, height = 0;
    for (let chunk = 0; chunk < LOCAL_IMAGE_HEADER_LIMITS.chunks && offset < end; chunk++) {
      const header = await read(offset, 8), kind = ascii(header, 0, 4);
      const size = new DataView(header.buffer).getUint32(4, true);
      const next = offset + 8 + size + (size % 2);
      if (next > end) return invalid();
      if (kind === "ANIM" || kind === "ANMF") animated = true;
      if (kind === "EXIF") exif(await read(offset + 8, size), offset, next);
      if (!width && ["VP8X", "VP8 ", "VP8L"].includes(kind)) {
        const required = kind === "VP8L" ? 5 : 10;
        if (size < required) return invalid();
        const data = await read(offset + 8, required);
        if (kind === "VP8X") {
          if (chunk !== 0 || size !== 10) return invalid();
          webpFlags = data[0]; animated = (webpFlags & 0x02) !== 0;
          width = 1 + data[4] + (data[5] << 8) + (data[6] << 16);
          height = 1 + data[7] + (data[8] << 8) + (data[9] << 16);
        } else if (kind === "VP8 ") {
          if (data[3] !== 0x9d || data[4] !== 0x01 || data[5] !== 0x2a) return invalid();
          width = (data[6] | (data[7] << 8)) & 0x3fff;
          height = (data[8] | (data[9] << 8)) & 0x3fff;
        } else {
          if (data[0] !== 0x2f) return invalid();
          width = 1 + data[1] + ((data[2] & 0x3f) << 8);
          height = 1 + (data[2] >> 6) + (data[3] << 2) + ((data[4] & 0x0f) << 10);
        }
      }
      offset = next;
    }
    if (offset !== end || !width || !height) return invalid();
    return result("image/webp", width, height);
  }
  throw new SelectedImageHeaderError("unsupported");
}
