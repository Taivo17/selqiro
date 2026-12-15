import "server-only";
import {publicationRuntimeConfig, isHostedPublicationRuntime,
  type PublicationRuntimeConfig} from "../listing-publication/journey/integrationRuntime";
import {assertDisposableDatabase} from "../listing-publication/journey/localIntegration";
import type {MessageMediaFetch} from "../messaging-media/transport";
import {createNewsTransport} from "./transport";
import {createNewsService} from "./service";
import {newsHttpError, newsJson, readNewsBody, withinNewsRequest} from "./http";

async function environment(config: PublicationRuntimeConfig, signal: AbortSignal, fetcher: MessageMediaFetch) {
  // Hosted configuration is bound to the existing project. Personal authority
  // remains in the authenticated News RPC; local execution is disposable only.
  if (!isHostedPublicationRuntime(config)) await assertDisposableDatabase(config, signal, fetcher);
}
type Options = Readonly<{fetcher?: MessageMediaFetch; service?: ReturnType<typeof createNewsService>;
  environmentGuard?: typeof environment; deadlineMs?: number}>;
export function createNewsHandler(config: PublicationRuntimeConfig, options: Options = {}) {
  const fetcher = options.fetcher ?? fetch;
  const service = options.service ?? createNewsService(createNewsTransport(config, fetcher));
  const guard = options.environmentGuard ?? environment;
  return async (request: Request): Promise<Response> => {
    if (request.method !== "POST") return newsJson({error: "method"}, 405);
    if (request.headers.get("origin") !== config.appOrigin || request.headers.get("host") !== new URL(config.appOrigin).host)
      return newsJson({error: "origin"}, 403);
    const authorization = request.headers.get("authorization") ?? "";
    if (!/^Bearer [A-Za-z0-9._-]{1,8192}$/.test(authorization)) return newsJson({error: "unauthorized"}, 401);
    try {
      const result = await withinNewsRequest(request, options.deadlineMs ?? 15000, async signal => {
        const command = await readNewsBody(request, signal);
        await guard(config, signal, fetcher);
        return service.read(authorization.slice(7), command, signal);
      });
      return newsJson(result);
    } catch (error) {return newsHttpError(error);}
  };
}
export function profileNewsHandler() {
  const config = publicationRuntimeConfig();
  return config ? createNewsHandler(config) : null;
}

