import { createHash } from "node:crypto";
import type { UploadFetch } from "../../../entities/listing/api/privateUploadHttp";
import type { VerifiedWebIdentity } from "./verifiedWebByteCache";
import { PUBLIC_MEDIA_VARIANTS, isPublicMediaVariant, makeFixedMediaVariant, type PublicMediaVariant } from "./fixedMediaVariant";
import { WEB_IMAGE, webFail } from "./webImageContract";

export const PUBLIC_MEDIA_VARIANT_CACHE_LIMITS = Object.freeze({ bytes: 8 * 1024 * 1024, entries: 128, ttlMs: 120_000 });
const PIPELINE = "public-web-variants-v1";

/** Derived immutable bytes only: neither a cached publication decision nor a
 * response cache. Every user of a hit still obtains and rechecks authorization. */
export function createPublicMediaVariantCache(options: { maxBytes?: number; maxEntries?: number; ttlMs?: number; now?: () => number } = {}) {
  const maxBytes = options.maxBytes ?? PUBLIC_MEDIA_VARIANT_CACHE_LIMITS.bytes;
  const maxEntries = options.maxEntries ?? PUBLIC_MEDIA_VARIANT_CACHE_LIMITS.entries;
  const ttlMs = options.ttlMs ?? PUBLIC_MEDIA_VARIANT_CACHE_LIMITS.ttlMs;
  const now = options.now ?? Date.now;
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 0 || maxBytes > PUBLIC_MEDIA_VARIANT_CACHE_LIMITS.bytes
      || !Number.isSafeInteger(maxEntries) || maxEntries < 0 || maxEntries > PUBLIC_MEDIA_VARIANT_CACHE_LIMITS.entries
      || !Number.isSafeInteger(ttlMs) || ttlMs < 1 || ttlMs > PUBLIC_MEDIA_VARIANT_CACHE_LIMITS.ttlMs) return webFail("configuration");
  const entries = new Map<string, { bytes: Uint8Array; expires: number }>();
  let totalBytes = 0, lastNow = 0;
  const key = (identity: VerifiedWebIdentity, variant: PublicMediaVariant): string | null => {
    if (!isPublicMediaVariant(variant) || identity.audience !== "public" || !["listing", "horse_offer", "service"].includes(identity.kind)
        || typeof identity.projectOrigin !== "string" || identity.projectOrigin.length > 300 || identity.bucket !== WEB_IMAGE.bucket
        || /^v1\/[0-9a-f-]{36}\/[0-9a-f-]{36}\/web-v1\.webp$/.exec(identity.path)?.[0] !== identity.path
        || !/^[0-9a-f]{64}$/.test(identity.sha256) || !Number.isSafeInteger(identity.bytes)
        || identity.bytes < 20 || identity.bytes > WEB_IMAGE.webMax) return null;
    return JSON.stringify([PIPELINE, identity.projectOrigin, identity.kind, identity.audience, identity.bucket,
      identity.path, identity.sha256, identity.bytes, variant]);
  };
  const remove = (id: string) => { const item = entries.get(id); if (item) { totalBytes -= item.bytes.byteLength; entries.delete(id); } };
  const clock = () => {
    const value = now();
    if (!Number.isFinite(value) || value < lastNow) { entries.clear(); totalBytes = 0; }
    lastNow = Number.isFinite(value) ? value : 0;
    for (const [id, item] of entries) if (item.expires <= value) remove(id);
    return value;
  };
  const get = (identity: VerifiedWebIdentity, variant: PublicMediaVariant): Uint8Array | null => {
    if (!Number.isFinite(clock())) return null;
    const id = key(identity, variant), item = id === null ? undefined : entries.get(id);
    if (!item || id === null) return null;
    entries.delete(id); entries.set(id, item);
    return item.bytes.slice();
  };
  return Object.freeze({
    get,
    async derive(identity: VerifiedWebIdentity, variant: PublicMediaVariant, source: Uint8Array, signal?: AbortSignal): Promise<Uint8Array> {
      const id = key(identity, variant);
      if (signal?.aborted) return webFail("aborted");
      if (id === null || source.byteLength !== identity.bytes) return webFail("invalid_response");
      // Detach before the first await so caller mutation cannot change verified input.
      const bytes = new Uint8Array(source);
      if (createHash("sha256").update(bytes).digest("hex") !== identity.sha256) return webFail("invalid_response");
      const existing = get(identity, variant); if (existing) return existing;
      const result = await makeFixedMediaVariant(bytes, variant, signal);
      if (signal?.aborted) return webFail("aborted");
      if (result.byteLength > PUBLIC_MEDIA_VARIANTS[variant].maxBytes) return webFail("invalid_response");
      const current = clock();
      if (Number.isFinite(current) && maxEntries && result.byteLength <= maxBytes) {
        remove(id);
        while (entries.size >= maxEntries || totalBytes + result.byteLength > maxBytes) remove(entries.keys().next().value!);
        entries.set(id, { bytes: result.slice(), expires: current + ttlMs }); totalBytes += result.byteLength;
      }
      return result;
    },
    size() { clock(); return Object.freeze({ entries: entries.size, bytes: totalBytes }); },
  });
}
export type PublicMediaVariantCache = ReturnType<typeof createPublicMediaVariantCache>;
const caches = new WeakMap<UploadFetch, PublicMediaVariantCache>();
export function publicMediaVariantCache(fetcher: UploadFetch): PublicMediaVariantCache {
  let cache = caches.get(fetcher);
  if (!cache) { cache = createPublicMediaVariantCache(); caches.set(fetcher, cache); }
  return cache;
}
