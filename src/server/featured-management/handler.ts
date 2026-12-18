import "server-only";
import {FEATURED_MANAGEMENT_LIMITS, FeaturedManagementError} from "../../entities/featured-management/model/protocol";
import type {PublicationRuntimeConfig} from "../listing-publication/journey/integrationRuntime";
import type {MessageMediaFetch} from "../messaging-media/transport";
import {announcementJsonBody, assertAnnouncementEnvironment, publicationRuntimeConfig, withinAnnouncementRequest} from "../profile-announcements/http";
import {createFeaturedManagementTransport} from "./transport";
import {createFeaturedManagementService, type FeaturedManagementAction} from "./service";

const json = (body: unknown, status = 200) => Response.json(body, {status, headers: {"Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "Cross-Origin-Resource-Policy": "same-origin"}});
type Options = {fetcher?: MessageMediaFetch; service?: ReturnType<typeof createFeaturedManagementService>;
  guard?: typeof assertAnnouncementEnvironment; deadlineMs?: number};
export function createFeaturedManagementHandler(config: PublicationRuntimeConfig, options: Options = {}) {
  const fetcher = options.fetcher ?? fetch;
  const service = options.service ?? createFeaturedManagementService(createFeaturedManagementTransport(config, fetcher));
  return async (request: Request, action: string): Promise<Response> => {
    if (!["status", "grant", "revoke", "operation"].includes(action)) return json({error: "not_found"}, 404);
    if (request.method !== "POST") return json({error: "method"}, 405);
    if (request.headers.get("origin") !== config.appOrigin || request.headers.get("host") !== new URL(config.appOrigin).host)
      return json({error: "forbidden"}, 403);
    const authorization = request.headers.get("authorization") ?? "";
    if (!/^Bearer [A-Za-z0-9._-]{1,8192}$/.test(authorization)) return json({error: "unauthorized"}, 401);
    try {
      const response = await withinAnnouncementRequest(request, options.deadlineMs ?? 25000, async signal => {
        const input = await announcementJsonBody(request, FEATURED_MANAGEMENT_LIMITS.requestBytes, signal);
        await (options.guard ?? assertAnnouncementEnvironment)(config, signal, fetcher);
        return service.execute(authorization.slice(7), action as FeaturedManagementAction, input, signal);
      });
      return json(response);
    } catch (error) {
      const code = error instanceof FeaturedManagementError ? error.code
        : error && typeof error === "object" && "code" in error && error.code === "input" ? "invalid" : "outcome_unknown";
      return json({error: code}, code === "invalid" ? 400 : code === "unauthorized" ? 401
        : ["forbidden", "context_changed"].includes(code) ? 403 : code === "conflict" ? 409 : code === "offer_unavailable" ? 422 : 503);
    }
  };
}
export function featuredManagementHandler() {
  const config = publicationRuntimeConfig();
  return config ? createFeaturedManagementHandler(config) : null;
}
