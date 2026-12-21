import "server-only";
import {copyAdReviewAiRead, copyAdReviewAiAnalyze, copyAdReviewAiCompose} from "../../entities/advertising-review-ai/model/protocol";
import {publicationRuntimeConfig, type PublicationRuntimeConfig} from "../listing-publication/journey/integrationRuntime";
import {adDraftJson, adDraftHttpError, adDraftJsonBody, assertAdDraftEnvironment, withinAdDraftRequest} from "../advertising-drafts/http";
import {activeAdDraft} from "../advertising-drafts/transport";
import type {MessageMediaFetch} from "../messaging-media/transport";
import {createAdReviewAiService, type AdReviewAiService} from "./service";
const commands = {read: copyAdReviewAiRead, analyze: copyAdReviewAiAnalyze, compose: copyAdReviewAiCompose};
type Options = Readonly<{fetcher?: MessageMediaFetch; service?: AdReviewAiService;
  environmentGuard?: typeof assertAdDraftEnvironment; deadlineMs?: number}>;
export function createAdReviewAiHandler(config: PublicationRuntimeConfig, options: Options = {}) {
  const fetcher = options.fetcher ?? fetch, service = options.service ?? createAdReviewAiService(config, {fetcher});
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
        const command = commands[action as keyof typeof commands](await adDraftJsonBody(request, 16384, signal));
        await guard(config, signal, fetcher); activeAdDraft(signal);
        const token = authorization.slice(7);
        return action === "read" ? service.read(token, command, signal)
          : action === "analyze" ? service.analyze(token, command, signal) : service.compose(token, command, signal);
      });
      return adDraftJson(result);
    } catch (error) {return adDraftHttpError(error);}
  };
}
export function publicationAdReviewAiHandler() {
  const config = publicationRuntimeConfig();
  return config ? createAdReviewAiHandler(config) : null;
}
