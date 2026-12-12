import "server-only";
import {announcementUuid} from "../../entities/profile-announcement/model/protocol";
import type {PublicationRuntimeConfig} from "../listing-publication/journey/integrationRuntime";
import {parsePublicMediaVariant} from "../listing-publication/web/fixedMediaVariant";
import type {MessageMediaFetch} from "../messaging-media/transport";
import {createAnnouncementMediaService} from "./media";
import {assertAnnouncementActive} from "./bindings";
import {ANNOUNCEMENT_HEADERS, assertAnnouncementEnvironment, publicationRuntimeConfig, withinAnnouncementRequest} from "./http";

export function createAnnouncementPublicMediaHandler(config: PublicationRuntimeConfig, options: {
  fetcher?: MessageMediaFetch; service?: ReturnType<typeof createAnnouncementMediaService>;
  environmentGuard?: typeof assertAnnouncementEnvironment; deadlineMs?: number} = {}) {
  const fetcher = options.fetcher ?? fetch, service = options.service ?? createAnnouncementMediaService(config, {fetcher});
  const guard = options.environmentGuard ?? assertAnnouncementEnvironment;
  return async (request: Request, announcementId: string, assetId: string): Promise<Response> => {
    const hidden = () => new Response(null, {status: 404, headers: ANNOUNCEMENT_HEADERS});
    const variant = parsePublicMediaVariant(request.url), authorization = request.headers.get("authorization");
    if (request.method !== "GET" || !announcementUuid(announcementId) || !announcementUuid(assetId) || variant === null
      || request.headers.get("host") !== new URL(config.appOrigin).host
      || (authorization !== null && !/^Bearer [A-Za-z0-9._-]{1,8192}$/.test(authorization))) return hidden();
    try {
      const bytes = await withinAnnouncementRequest(request, options.deadlineMs ?? 45000, async signal => {
        await guard(config, signal, fetcher);
        assertAnnouncementActive(signal);
        return service.publicPhoto(announcementId, assetId, authorization?.slice(7) ?? null, signal, variant);
      });
      return new Response(bytes as Uint8Array<ArrayBuffer>, {headers: {...ANNOUNCEMENT_HEADERS,
        "Content-Type": "image/webp", "Content-Length": String(bytes.byteLength)}});
    } catch {return hidden();}
  };
}
export function publicationAnnouncementPublicMediaHandler() {
  const config = publicationRuntimeConfig();
  return config ? createAnnouncementPublicMediaHandler(config) : null;
}
