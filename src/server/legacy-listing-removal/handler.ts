import "server-only";
import { OwnerContentRemovalError } from "../../entities/owner-content-removal/model/contract";
import type { PublicationRuntimeConfig } from "../listing-publication/journey/integrationRuntime";
import type { MessageMediaFetch } from "../messaging-media/transport";
import { announcementJson, announcementJsonBody, assertAnnouncementEnvironment,
  publicationRuntimeConfig, withinAnnouncementRequest } from "../profile-announcements/http";
import { createLegacyListingRemovalService } from "./service";

type Options = { fetcher?: MessageMediaFetch; service?: ReturnType<typeof createLegacyListingRemovalService>;
  guard?: typeof assertAnnouncementEnvironment; deadlineMs?: number };
export function createLegacyListingRemovalHandler(config: PublicationRuntimeConfig, options: Options = {}) {
  const fetcher = options.fetcher ?? fetch, service = options.service ?? createLegacyListingRemovalService(config, fetcher);
  return async (request: Request, action: string): Promise<Response> => {
    if (action !== "prepare" && action !== "remove" && action !== "read") return announcementJson({ error: "not_found" }, 404);
    if (request.method !== "POST") return announcementJson({ error: "method" }, 405);
    if (request.headers.get("origin") !== config.appOrigin || request.headers.get("host") !== new URL(config.appOrigin).host)
      return announcementJson({ error: "forbidden" }, 403);
    const authorization = request.headers.get("authorization") ?? "";
    if (!/^Bearer [A-Za-z0-9._-]{1,8192}$/.test(authorization)) return announcementJson({ error: "forbidden" }, 401);
    try {
      const result = await withinAnnouncementRequest(request, options.deadlineMs ?? 25_000, async signal => {
        const input = await announcementJsonBody(request, 4096, signal);
        await (options.guard ?? assertAnnouncementEnvironment)(config, signal, fetcher);
        return service.execute(authorization.slice(7), action, input, signal);
      });
      // Unverified legacy URLs are counted in SQL, never guessed as Storage keys.
      return announcementJson(result.value);
    } catch (error) {
      const code = error instanceof OwnerContentRemovalError ? error.code
        : error && typeof error === "object" && "code" in error && error.code === "input" ? "invalid" : "unknown";
      return announcementJson({ error: code }, code === "invalid" ? 400 : code === "forbidden" ? 403 : code === "conflict" ? 409 : 503);
    }
  };
}
export function legacyListingRemovalHandler() {
  const config = publicationRuntimeConfig();
  return config ? createLegacyListingRemovalHandler(config) : null;
}
