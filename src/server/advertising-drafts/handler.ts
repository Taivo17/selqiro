import "server-only";
import {after} from "next/server";
import {AD_DRAFT_LIMITS, copyAdDraftRead, copyAdDraftSave, copyAdDraftUpload,
  copyAdDraftPhotoRead, copyAdDraftPhotoVerify} from "../../entities/advertising-draft/model/protocol";
import {publicationRuntimeConfig, type PublicationRuntimeConfig} from "../listing-publication/journey/integrationRuntime";
import type {MessageMediaFetch} from "../messaging-media/transport";
import {createAdDraftService} from "./service";
import {activeAdDraft} from "./transport";
import {runAdDraftMaintenance} from "./maintenance";
import {AD_DRAFT_HEADERS, adDraftHttpError, adDraftJson, adDraftJsonBody,
  assertAdDraftEnvironment, withinAdDraftRequest} from "./http";

const commands = {"owner-read": copyAdDraftRead, save: copyAdDraftSave, upload: copyAdDraftUpload,
  "verify-photo": copyAdDraftPhotoVerify, "owner-photo": copyAdDraftPhotoRead};
type Options = Readonly<{fetcher?: MessageMediaFetch; service?: ReturnType<typeof createAdDraftService>;
  environmentGuard?: typeof assertAdDraftEnvironment; maintenance?: () => void; deadlineMs?: number}>;
export function createAdDraftHandler(config: PublicationRuntimeConfig, options: Options = {}) {
  const fetcher = options.fetcher ?? fetch, service = options.service ?? createAdDraftService(config, {fetcher});
  const guard = options.environmentGuard ?? assertAdDraftEnvironment;
  return async (request: Request, action: string): Promise<Response> => {
    if (!Object.hasOwn(commands, action)) return adDraftJson({error: "not_found"}, 404);
    if (request.method !== "POST") return adDraftJson({error: "method"}, 405);
    if (request.headers.get("origin") !== config.appOrigin || request.headers.get("host") !== new URL(config.appOrigin).host)
      return adDraftJson({error: "origin"}, 403);
    const authorization = request.headers.get("authorization") ?? "";
    if (!/^Bearer [A-Za-z0-9._-]{1,8192}$/.test(authorization)) return adDraftJson({error: "unauthorized"}, 401);
    try {
      const result = await withinAdDraftRequest(request, options.deadlineMs ?? 55000, async signal => {
        const command = commands[action as keyof typeof commands](await adDraftJsonBody(request,
          action === "upload" ? AD_DRAFT_LIMITS.requestBytes : 98304, signal));
        await guard(config, signal, fetcher); activeAdDraft(signal);
        const token = authorization.slice(7);
        switch (action) {
          case "owner-read": return service.ownerRead(token, command, signal);
          case "save": return service.save(token, command, signal);
          case "upload": return service.upload(token, command, signal);
          case "verify-photo": return service.verifyPhoto(token, command, signal);
          default: return service.ownerPhoto(token, command, signal);
        }
      });
      if (["save", "upload", "verify-photo"].includes(action)) {
        try {options.maintenance?.();} catch { /* Durable cleanup remains retryable. */ }
      }
      return action === "owner-photo" ? new Response(result as Uint8Array<ArrayBuffer>, {headers: {
        ...AD_DRAFT_HEADERS, "Content-Type": "image/webp", "Content-Length": String((result as Uint8Array).byteLength)}}) : adDraftJson(result);
    } catch (error) {return adDraftHttpError(error);}
  };
}
export function publicationAdDraftHandler() {
  const config = publicationRuntimeConfig();
  return config ? createAdDraftHandler(config, {maintenance: () => {after(() => runAdDraftMaintenance(config));}}) : null;
}
