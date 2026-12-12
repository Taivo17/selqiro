import "server-only";
import {announcementFail, announcementUuid} from "../../entities/profile-announcement/model/protocol";
import {copyAnnouncementPhoto} from "../../entities/profile-announcement/model/validation";
import {boundedMediaFetch, checkedMediaOrigin, type MessageMediaConfig,
  type MessageMediaFetch, type MessageMediaTransport} from "../messaging-media/transport";
import type {PublicMediaVariant} from "../listing-publication/web/fixedMediaVariant";
import {ANNOUNCEMENT_BUCKET as BUCKET, assertAnnouncementActive as active, parseAnnouncementMediaBinding,
  photoArgs, type AnnouncementMediaBinding} from "./bindings";
import {announcementImageCache, type AnnouncementImageCache} from "./imageCache";
import {executeAnnouncement} from "./service";
import {createAnnouncementTransport} from "./transport";

async function viewerId(token: string | null, config: MessageMediaConfig, fetcher: MessageMediaFetch, signal?: AbortSignal) {
  if (token === null) return null;
  if (!/^[A-Za-z0-9._-]{1,8192}$/.test(token)) return announcementFail("unauthorized");
  const result = await boundedMediaFetch(fetcher, checkedMediaOrigin(config.projectOrigin) + "/auth/v1/user", {
    method: "GET", headers: {apikey: config.publicKey, authorization: "Bearer " + token}}, 65536, signal);
  active(signal);
  if (result.status !== 200) return announcementFail("unauthorized");
  let user: unknown;
  try {user = JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(result.bytes));} catch {return announcementFail("response");}
  if (!user || typeof user !== "object" || !("id" in user) || !announcementUuid(user.id)) return announcementFail("response");
  return user.id;
}
export function createAnnouncementMediaService(config: MessageMediaConfig, options: {
  fetcher?: MessageMediaFetch; transport?: MessageMediaTransport; cache?: AnnouncementImageCache} = {}) {
  const fetcher = options.fetcher ?? fetch, transport = options.transport ?? createAnnouncementTransport(config, fetcher);
  const cache = options.cache ?? announcementImageCache(options.transport ?? fetcher);
  async function bytes(binding: AnnouncementMediaBinding, audience: "public" | "owner", signal?: AbortSignal, variant?: PublicMediaVariant) {
    const hit = cache.get(config.projectOrigin, audience, binding, variant); if (hit) return hit;
    let source = cache.get(config.projectOrigin, audience, binding);
    if (!source) {
      const stored = await transport.readObject(BUCKET, binding.objectPath, binding.bytes, signal); active(signal);
      if (stored.status !== 200) return announcementFail("refused");
      source = cache.verifyAndStore(config.projectOrigin, audience, binding, stored.bytes);
    }
    return variant ? cache.derive(config.projectOrigin, binding, source, variant, signal) : source;
  }
  async function serve(readBinding: () => Promise<unknown>, announcementId: string, assetId: string,
    audience: "public" | "owner", signal?: AbortSignal, variant?: PublicMediaVariant, expectedIdentity?: string) {
    const raw = await readBinding(); active(signal);
    if (raw === null) return announcementFail("refused");
    const first = parseAnnouncementMediaBinding(raw, announcementId, assetId);
    if (expectedIdentity && first.identityId !== expectedIdentity) return announcementFail("response");
    const result = await bytes(first, audience, signal, variant); active(signal);
    const againRaw = await readBinding(); active(signal);
    if (againRaw === null) return announcementFail("refused");
    const again = parseAnnouncementMediaBinding(againRaw, announcementId, assetId);
    if (JSON.stringify(again) !== JSON.stringify(first)) return announcementFail("refused");
    return result;
  }
  return Object.freeze({
    ownerPhoto(token: string, input: unknown, signal?: AbortSignal) {return executeAnnouncement(async () => {
      const c = copyAnnouncementPhoto(input);
      await transport.authenticate(token, c.expectedUserId, signal); active(signal);
      return serve(() => transport.rpc("get_my_profile_announcement_media_v1", photoArgs(c), token, signal),
        c.announcementId, c.assetId, "owner", signal, undefined, c.expectedIdentityId);
    });},
    publicPhoto(announcementId: string, assetId: string, token: string | null, signal?: AbortSignal, variant?: PublicMediaVariant) {
      return executeAnnouncement(async () => {
        if (!announcementUuid(announcementId) || !announcementUuid(assetId)) return announcementFail("input");
        const viewer = await viewerId(token, config, fetcher, signal); active(signal);
        return serve(() => transport.rpc("get_public_profile_announcement_media_v1", {p_announcement_id: announcementId,
          p_asset_id: assetId, p_viewer_user_id: viewer}, null, signal), announcementId, assetId, "public", signal, variant);
      });
    },
  });
}
