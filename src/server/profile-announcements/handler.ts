import "server-only";
import {after} from "next/server";
import {ANNOUNCEMENT_LIMITS as L} from "../../entities/profile-announcement/model/protocol";
import {copyAnnouncementList, copyAnnouncementPhoto, copyAnnouncementRead, copyAnnouncementSave,
  copyAnnouncementUpload} from "../../entities/profile-announcement/model/validation";
import type {PublicationRuntimeConfig} from "../listing-publication/journey/integrationRuntime";
import type {MessageMediaFetch} from "../messaging-media/transport";
import {createAnnouncementService} from "./service";
import {createAnnouncementMediaService} from "./media";
import {runAnnouncementMaintenance} from "./maintenance";
import {assertAnnouncementActive} from "./bindings";
import {ANNOUNCEMENT_HEADERS, announcementHttpError, announcementJson, announcementJsonBody,
  assertAnnouncementEnvironment, publicationRuntimeConfig, withinAnnouncementRequest} from "./http";

const commands = {"owner-list": copyAnnouncementList, "owner-read": copyAnnouncementRead, save: copyAnnouncementSave,
  upload: copyAnnouncementUpload, "verify-photo": copyAnnouncementPhoto, "owner-photo": copyAnnouncementPhoto};
type Options = Readonly<{fetcher?: MessageMediaFetch; service?: ReturnType<typeof createAnnouncementService>;
  media?: ReturnType<typeof createAnnouncementMediaService>; environmentGuard?: typeof assertAnnouncementEnvironment;
  maintenance?: () => void; deadlineMs?: number}>;
export function createAnnouncementHandler(config: PublicationRuntimeConfig, options: Options = {}) {
  const fetcher = options.fetcher ?? fetch, service = options.service ?? createAnnouncementService(config, {fetcher});
  const media = options.media ?? createAnnouncementMediaService(config, {fetcher});
  const guard = options.environmentGuard ?? assertAnnouncementEnvironment;
  return async (request: Request, action: string): Promise<Response> => {
    if (!Object.prototype.hasOwnProperty.call(commands, action)) return announcementJson({error: "not_found"}, 404);
    if (request.method !== "POST") return announcementJson({error: "method"}, 405);
    if (request.headers.get("origin") !== config.appOrigin || request.headers.get("host") !== new URL(config.appOrigin).host)
      return announcementJson({error: "origin"}, 403);
    const authorization = request.headers.get("authorization") ?? "";
    if (!/^Bearer [A-Za-z0-9._-]{1,8192}$/.test(authorization)) return announcementJson({error: "unauthorized"}, 401);
    try {
      const result = await withinAnnouncementRequest(request, options.deadlineMs ?? 55000, async signal => {
        const command = commands[action as keyof typeof commands](await announcementJsonBody(request, action === "upload" ? L.requestBytes : 16384, signal));
        await guard(config, signal, fetcher);
        assertAnnouncementActive(signal);
        const token = authorization.slice(7);
        switch (action) {
          case "owner-list": return service.ownerList(token, command, signal);
          case "owner-read": return service.ownerRead(token, command, signal);
          case "save": return service.save(token, command, signal);
          case "upload": return service.upload(token, command, signal);
          case "verify-photo": return service.verifyPhoto(token, command, signal);
          default: return media.ownerPhoto(token, command, signal);
        }
      });
      // Reading a draft or its preview must not create cleanup work. Explicit
      // saves and photo finalization provide a bounded opportunity to drain it.
      if (action === "save" || action === "upload" || action === "verify-photo") {
        try {options.maintenance?.();} catch { /* The durable cleanup queue remains retryable. */ }
      }
      return action === "owner-photo" ? new Response(result as Uint8Array<ArrayBuffer>, {headers: {
        ...ANNOUNCEMENT_HEADERS, "Content-Type": "image/webp", "Content-Length": String((result as Uint8Array).byteLength)}})
        : announcementJson(result);
    } catch (error) {return announcementHttpError(error);}
  };
}
export function publicationAnnouncementHandler() {
  const config = publicationRuntimeConfig();
  return config ? createAnnouncementHandler(config, {maintenance: () => {after(() => runAnnouncementMaintenance(config));}}) : null;
}
