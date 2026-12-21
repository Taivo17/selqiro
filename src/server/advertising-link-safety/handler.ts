import "server-only";
import {copyAdLinkSafetyRead, copyAdLinkSafetyCheck} from "../../entities/advertising-link-safety/model/protocol";
import {publicationRuntimeConfig, type PublicationRuntimeConfig} from "../listing-publication/journey/integrationRuntime";
import {adDraftJson, adDraftHttpError, adDraftJsonBody, assertAdDraftEnvironment, withinAdDraftRequest} from "../advertising-drafts/http";
import {activeAdDraft} from "../advertising-drafts/transport";
import type {MessageMediaFetch} from "../messaging-media/transport";
import {createAdLinkSafetyService, type AdLinkSafetyService} from "./service";
const commands = {"owner-read": copyAdLinkSafetyRead, "admin-read": copyAdLinkSafetyRead,
  "owner-check": copyAdLinkSafetyCheck, "admin-check": copyAdLinkSafetyCheck};
type Options = Readonly<{fetcher?: MessageMediaFetch; service?: AdLinkSafetyService;
  environmentGuard?: typeof assertAdDraftEnvironment; deadlineMs?: number}>;
export function createAdLinkSafetyHandler(config: PublicationRuntimeConfig, options: Options = {}) {
  const fetcher = options.fetcher ?? fetch, service = options.service ?? createAdLinkSafetyService(config, {fetcher});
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
        const command = commands[action as keyof typeof commands](await adDraftJsonBody(request, 4096, signal));
        await guard(config, signal, fetcher); activeAdDraft(signal);
        const token = authorization.slice(7);
        switch (action) {
          case "owner-read": return service.ownerRead(token, command, signal);
          case "admin-read": return service.adminRead(token, command, signal);
          case "owner-check": return service.ownerCheck(token, command, signal);
          default: return service.adminCheck(token, command, signal);
        }
      });
      return adDraftJson(result);
    } catch (error) {return adDraftHttpError(error);}
  };
}
export function publicationAdLinkSafetyHandler() {
  const config = publicationRuntimeConfig();
  return config ? createAdLinkSafetyHandler(config) : null;
}
