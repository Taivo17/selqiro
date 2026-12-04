import { createHash } from "node:crypto";
import type { UploadFetch } from "../../../entities/listing/api/privateUploadHttp";

export type VerifiedWebIdentity = Readonly<{
  projectOrigin: string;
  kind: "listing" | "horse_offer" | "service";
  audience: "public" | "owner";
  bucket: string;
  path: string;
  sha256: string;
  bytes: number;
}>;
export const VERIFIED_WEB_CACHE_LIMITS = Object.freeze({ bytes: 32 * 1024 * 1024, entries: 64, ttlMs: 120_000 });

/** Private immutable bytes only. A hit is NEVER a current publication/owner
 * decision. Callers must obtain and recheck a fresh binding before responding.
 * Copies on both sides keep response/caller mutations out of stored bytes. */
export function createVerifiedWebByteCache(options: {
  maxBytes?: number; maxEntries?: number; ttlMs?: number; now?: () => number;
} = {}) {
  const maxBytes = options.maxBytes ?? VERIFIED_WEB_CACHE_LIMITS.bytes;
  const maxEntries = options.maxEntries ?? VERIFIED_WEB_CACHE_LIMITS.entries;
  const ttlMs = options.ttlMs ?? VERIFIED_WEB_CACHE_LIMITS.ttlMs;
  const now = options.now ?? Date.now;
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 0 || maxBytes > VERIFIED_WEB_CACHE_LIMITS.bytes
      || !Number.isSafeInteger(maxEntries) || maxEntries < 0 || maxEntries > VERIFIED_WEB_CACHE_LIMITS.entries
      || !Number.isSafeInteger(ttlMs) || ttlMs < 1 || ttlMs > VERIFIED_WEB_CACHE_LIMITS.ttlMs) {
    throw new Error("invalid_web_cache_limits");
  }
  const entries = new Map<string, { bytes: Uint8Array; expires: number }>();
  let totalBytes = 0, lastNow = 0;
  const remove = (key: string) => {
    const entry = entries.get(key);
    if (entry) { totalBytes -= entry.bytes.byteLength; entries.delete(key); }
  };
  const clock = () => {
    const current = now();
    if (!Number.isFinite(current) || current < lastNow) { entries.clear(); totalBytes = 0; }
    lastNow = Number.isFinite(current) ? current : 0;
    for (const [key, entry] of entries) if (entry.expires <= current) remove(key);
    return current;
  };
  function key(identity: VerifiedWebIdentity): string | null {
    if (!["listing", "horse_offer", "service"].includes(identity.kind)
        || !["public", "owner"].includes(identity.audience)
        || typeof identity.projectOrigin !== "string" || identity.projectOrigin.length > 300
        || identity.bucket !== "listing-publication-private"
        || /^v1\/[0-9a-f-]{36}\/[0-9a-f-]{36}\/web-v1\.webp$/.exec(identity.path)?.[0] !== identity.path
        || !/^[0-9a-f]{64}$/.test(identity.sha256) || !Number.isSafeInteger(identity.bytes)
        || identity.bytes < 20 || identity.bytes > 4 * 1024 * 1024) return null;
    return JSON.stringify([identity.projectOrigin, identity.kind, identity.audience,
      identity.bucket, identity.path, identity.sha256, identity.bytes]);
  }
  return Object.freeze({
    get(identity: VerifiedWebIdentity): Uint8Array | null {
      if (!Number.isFinite(clock())) return null;
      const id = key(identity), entry = id === null ? undefined : entries.get(id);
      if (!entry || id === null) return null;
      entries.delete(id); entries.set(id, entry); // Bounded LRU; a hit does not extend expiry.
      return entry.bytes.slice();
    },
    verifyAndStore(identity: VerifiedWebIdentity, bytes: Uint8Array): boolean {
      const id = key(identity);
      if (id === null || bytes.byteLength !== identity.bytes) return false;
      const own = new Uint8Array(bytes);
      if (createHash("sha256").update(own).digest("hex") !== identity.sha256) return false;
      const current = clock();
      if (!Number.isFinite(current) || !maxEntries || own.byteLength > maxBytes) return true;
      remove(id);
      while (entries.size >= maxEntries || totalBytes + own.byteLength > maxBytes) remove(entries.keys().next().value!);
      entries.set(id, { bytes: own, expires: current + ttlMs }); totalBytes += own.byteLength;
      return true;
    },
    // Counts only, useful for resource-bound verification; no keys or bytes escape.
    size() { clock(); return Object.freeze({ entries: entries.size, bytes: totalBytes }); },
  });
}
export type VerifiedWebByteCache = ReturnType<typeof createVerifiedWebByteCache>;

// Runtime fetch shares a bounded cache across request handler instances. Injected
// transports have their own cache and cannot seed production transport entries.
const caches = new WeakMap<UploadFetch, VerifiedWebByteCache>();
export function verifiedWebByteCache(fetcher: UploadFetch): VerifiedWebByteCache {
  let cache = caches.get(fetcher);
  if (!cache) { cache = createVerifiedWebByteCache(); caches.set(fetcher, cache); }
  return cache;
}
