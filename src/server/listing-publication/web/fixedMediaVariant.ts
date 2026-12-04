import { WEB_IMAGE, webFail } from "./webImageContract";

export type PublicMediaVariant = "thumbnail" | "card";
export const PUBLIC_MEDIA_VARIANTS = Object.freeze({
  thumbnail: Object.freeze({ edge: 256, quality: 72, maxBytes: 256 * 1024 }),
  card: Object.freeze({ edge: 768, quality: 78, maxBytes: 1024 * 1024 }),
});
export const MEDIA_VARIANT_WORK_LIMITS = Object.freeze({ active: 2, pending: 16, waitMs: 5000, processSeconds: 5 });
export const isPublicMediaVariant = (value: unknown): value is PublicMediaVariant => value === "thumbnail" || value === "card";

/** Fixed variants only. The canonical URL retains its original representation.
 * No width/quality/source parameters or duplicate keys reach native processing. */
export function parsePublicMediaVariant(url: string): PublicMediaVariant | undefined | null {
  try {
    const entries = [...new URL(url).searchParams.entries()];
    if (entries.length === 0) return undefined;
    return entries.length === 1 && entries[0][0] === "variant" && isPublicMediaVariant(entries[0][1])
      ? entries[0][1] : null;
  } catch { return null; }
}

/** Bound native work per process, including waiting source buffers. A running
 * operation retains its permit until it really settles, even if its caller
 * aborts. Queued work has a deadline and is removed immediately on abort. */
export function createMediaVariantWorkQueue(options: { active?: number; pending?: number; waitMs?: number } = {}) {
  const maxActive = options.active ?? MEDIA_VARIANT_WORK_LIMITS.active;
  const maxPending = options.pending ?? MEDIA_VARIANT_WORK_LIMITS.pending;
  const waitMs = options.waitMs ?? MEDIA_VARIANT_WORK_LIMITS.waitMs;
  if (!Number.isSafeInteger(maxActive) || maxActive < 1 || maxActive > MEDIA_VARIANT_WORK_LIMITS.active
      || !Number.isSafeInteger(maxPending) || maxPending < 0 || maxPending > MEDIA_VARIANT_WORK_LIMITS.pending
      || !Number.isSafeInteger(waitMs) || waitMs < 1 || waitMs > MEDIA_VARIANT_WORK_LIMITS.waitMs) return webFail("configuration");
  type Ticket = { start: () => void };
  const queue: Ticket[] = [];
  let active = 0;
  const drain = () => { while (active < maxActive && queue.length) queue.shift()!.start(); };
  const acquire = (signal?: AbortSignal): Promise<() => void> => new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(new Error("media_variant_aborted")); return; }
    if (active >= maxActive && queue.length >= maxPending) { reject(new Error("media_variant_busy")); return; }
    let settled = false, timer: ReturnType<typeof setTimeout> | undefined;
    const cleanup = () => { clearTimeout(timer); signal?.removeEventListener("abort", abort); };
    const cancel = (reason: string) => {
      if (settled) return;
      settled = true; cleanup();
      const position = queue.indexOf(ticket); if (position !== -1) queue.splice(position, 1);
      reject(new Error(reason));
    };
    const abort = () => cancel("media_variant_aborted");
    const ticket: Ticket = { start: () => {
      if (settled) return;
      if (signal?.aborted) { cancel("media_variant_aborted"); return; }
      settled = true; cleanup(); active += 1;
      let released = false;
      resolve(() => { if (!released) { released = true; active -= 1; drain(); } });
    } };
    if (active < maxActive) ticket.start();
    else {
      queue.push(ticket);
      timer = setTimeout(() => cancel("media_variant_wait_expired"), waitMs);
      signal?.addEventListener("abort", abort, { once: true });
      if (signal?.aborted) abort();
    }
  });
  return Object.freeze({
    async run<T>(work: () => Promise<T>, signal?: AbortSignal): Promise<T> {
      const release = await acquire(signal);
      try {
        if (signal?.aborted) return webFail("aborted");
        const result = await work();
        if (signal?.aborted) return webFail("aborted");
        return result;
      }
      finally { release(); }
    },
    size: () => Object.freeze({ active, pending: queue.length }),
  });
}

const nativeWork = createMediaVariantWorkQueue();

/** Input is an immutable, hash-verified WEB representation, never SOURCE or a
 * remotely supplied transform URL. Metadata is stripped by Sharp's default. */
export async function makeFixedMediaVariant(bytes: Uint8Array, variant: PublicMediaVariant,
    signal?: AbortSignal): Promise<Uint8Array> {
  if (!isPublicMediaVariant(variant) || bytes.byteLength < 20 || bytes.byteLength > WEB_IMAGE.webMax) return webFail("invalid_input");
  return nativeWork.run(async () => {
    // Keep canonical/owner reads free of native image initialization.
    const { default: sharp } = await import("sharp");
    if (signal?.aborted) return webFail("aborted");
    const spec = PUBLIC_MEDIA_VARIANTS[variant];
    const pipeline = sharp(bytes, { failOn: "warning", limitInputPixels: WEB_IMAGE.edgeMax ** 2,
      limitInputChannels: 4, sequentialRead: true, pages: 1 }).timeout({ seconds: MEDIA_VARIANT_WORK_LIMITS.processSeconds });
    try {
      const metadata = await pipeline.metadata();
      if (signal?.aborted) return webFail("aborted");
      if (metadata.format !== "webp" || !metadata.width || !metadata.height || metadata.width > WEB_IMAGE.edgeMax
          || metadata.height > WEB_IMAGE.edgeMax || (metadata.pages ?? 1) !== 1) return webFail("image_rejected");
      const { data, info } = await pipeline.resize({ width: spec.edge, height: spec.edge, fit: "inside", withoutEnlargement: true })
        .webp({ quality: spec.quality, effort: 3 }).toBuffer({ resolveWithObject: true });
      if (signal?.aborted) return webFail("aborted");
      if (info.format !== "webp" || info.width < 1 || info.height < 1 || info.width > spec.edge || info.height > spec.edge
          || info.width > metadata.width || info.height > metadata.height || data.byteLength < 20 || data.byteLength > spec.maxBytes) return webFail("image_rejected");
      return new Uint8Array(data);
    } finally { pipeline.destroy(); }
  }, signal);
}
