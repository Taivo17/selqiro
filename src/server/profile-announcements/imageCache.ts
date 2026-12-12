import "server-only";
import {announcementFail} from "../../entities/profile-announcement/model/protocol";
import {makeFixedMediaVariant, type PublicMediaVariant} from "../listing-publication/web/fixedMediaVariant";
import {announcementHash} from "./imageCodec";
import type {AnnouncementMediaBinding} from "./bindings";

/** This cache stores only verified immutable bytes, never permission to see an
 * announcement. Both fresh and cached responses recheck their database binding. */
export function createAnnouncementImageCache(now: () => number = Date.now) {
  const entries = new Map<string, {bytes: Uint8Array; expires: number}>();
  let total = 0, lastNow = 0;
  const remove = (key: string) => {const old = entries.get(key); if (old) {total -= old.bytes.length; entries.delete(key);}};
  const clock = () => {
    const time = now();
    if (!Number.isFinite(time) || time < lastNow) {entries.clear(); total = 0;}
    lastNow = Number.isFinite(time) ? time : 0;
    for (const [key, value] of entries) if (value.expires <= time) remove(key);
    return time;
  };
  const key = (project: string, audience: "owner" | "public", binding: AnnouncementMediaBinding, variant?: PublicMediaVariant) =>
    JSON.stringify([project, audience, binding.objectPath, binding.sha256, binding.bytes, variant ?? "original"]);
  const put = (id: string, bytes: Uint8Array) => {
    const time = clock(); if (!Number.isFinite(time) || bytes.length > 8 * 1024 * 1024) return;
    remove(id);
    while (entries.size >= 32 || total + bytes.length > 8 * 1024 * 1024) remove(entries.keys().next().value!);
    entries.set(id, {bytes: bytes.slice(), expires: time + 120000}); total += bytes.length;
  };
  return Object.freeze({
    get(project: string, audience: "owner" | "public", binding: AnnouncementMediaBinding, variant?: PublicMediaVariant) {
      if (!Number.isFinite(clock())) return null;
      const id = key(project, audience, binding, variant), value = entries.get(id);
      if (!value) return null;
      entries.delete(id); entries.set(id, value); return value.bytes.slice();
    },
    verifyAndStore(project: string, audience: "owner" | "public", binding: AnnouncementMediaBinding, input: Uint8Array) {
      const own = input.slice();
      if (own.length !== binding.bytes || announcementHash(own) !== binding.sha256) return announcementFail("response");
      put(key(project, audience, binding), own); return own;
    },
    async derive(project: string, binding: AnnouncementMediaBinding, input: Uint8Array, variant: PublicMediaVariant, signal?: AbortSignal) {
      const own = input.slice();
      if (own.length !== binding.bytes || announcementHash(own) !== binding.sha256) return announcementFail("response");
      const result = await makeFixedMediaVariant(own, variant, signal);
      if (signal?.aborted) return announcementFail("aborted");
      put(key(project, "public", binding, variant), result); return result;
    },
    size() {clock(); return {entries: entries.size, bytes: total};},
  });
}
export type AnnouncementImageCache = ReturnType<typeof createAnnouncementImageCache>;
const caches = new WeakMap<object, AnnouncementImageCache>();
export function announcementImageCache(fetcher: object): AnnouncementImageCache {
  let cache = caches.get(fetcher);
  if (!cache) {cache = createAnnouncementImageCache(); caches.set(fetcher, cache);}
  return cache;
}
