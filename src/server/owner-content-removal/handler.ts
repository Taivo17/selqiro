import "server-only";
import {after} from "next/server";
import {OwnerContentRemovalError} from "../../entities/owner-content-removal/model/contract";
import type {PublicationRuntimeConfig} from "../listing-publication/journey/integrationRuntime";
import type {MessageMediaFetch} from "../messaging-media/transport";
import {announcementJsonBody, assertAnnouncementEnvironment, publicationRuntimeConfig,
  withinAnnouncementRequest} from "../profile-announcements/http";
import {createOwnerRemovalService} from "./service";
import {settleOwnerRemoval} from "./cleanup";

const json = (body: unknown, status = 200) => Response.json(body, {status, headers: {
  "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer"}});
type Options = {fetcher?: MessageMediaFetch; service?: ReturnType<typeof createOwnerRemovalService>;
  guard?: typeof assertAnnouncementEnvironment; schedule?: (work: () => Promise<void>) => void; deadlineMs?: number};
export function createOwnerRemovalHandler(config: PublicationRuntimeConfig, options: Options = {}) {
  const fetcher = options.fetcher ?? fetch, service = options.service ?? createOwnerRemovalService(config, fetcher);
  return async (request: Request, action: string): Promise<Response> => {
    if (action !== "read" && action !== "remove") return json({error: "not_found"}, 404);
    if (request.method !== "POST") return json({error: "method"}, 405);
    if (request.headers.get("origin") !== config.appOrigin || request.headers.get("host") !== new URL(config.appOrigin).host)
      return json({error: "forbidden"}, 403);
    const authorization = request.headers.get("authorization") ?? "";
    if (!/^Bearer [A-Za-z0-9._-]{1,8192}$/.test(authorization)) return json({error: "forbidden"}, 401);
    const token = authorization.slice(7);
    try {
      const result = await withinAnnouncementRequest(request, options.deadlineMs ?? 25000, async signal => {
        const input = await announcementJsonBody(request, 4096, signal);
        await (options.guard ?? assertAnnouncementEnvironment)(config, signal, fetcher);
        return service.execute(token, action, input, signal);
      });
      if (action === "remove" && result.receipt.state === "removed" && result.receipt.filesRemaining > 0) {
        try {options.schedule?.(() => settleOwnerRemoval(config, token, result.command, fetcher));}
        catch { /* A committed receipt is never recast as failed because scheduling failed. */ }
      }
      return json(result.value);
    } catch (error) {
      const code = error instanceof OwnerContentRemovalError ? error.code
        : error && typeof error === "object" && "code" in error && error.code === "input" ? "invalid" : "unknown";
      return json({error: code}, code === "invalid" ? 400 : code === "forbidden" ? 403 : code === "conflict" ? 409 : 503);
    }
  };
}
export function ownerContentRemovalHandler() {
  const config = publicationRuntimeConfig();
  return config ? createOwnerRemovalHandler(config, {schedule: work => after(work)}) : null;
}
