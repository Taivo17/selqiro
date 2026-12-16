import { serviceOwnerPageHttp } from "../../../entities/service/api/serviceOwnerPageHttp";
import { NEWS_LIMITS, parseNewsResponse } from "../../../entities/news/model/protocol";
import type { UploadFetch } from "../../../entities/listing/api/privateUploadHttp";
import { NewsError, newsUuid, type NewsActor, type NewsClient, type NewsQuery } from "../model/types";

function capture(supplied: NewsActor): NewsActor {
  if (!supplied || !newsUuid(supplied.expectedUserId) || !newsUuid(supplied.expectedIdentityId)
    || typeof supplied.accessToken !== "string" || !/^[A-Za-z0-9._-]{1,8192}$/.test(supplied.accessToken) || !supplied.signal)
    throw new NewsError("unauthorized");
  if (supplied.signal.aborted) throw new NewsError("aborted");
  return Object.freeze({...supplied});
}
function queryCopy(value: NewsQuery): NewsQuery {
  if (!value || !["groups", "publisher", "refresh-check"].includes(value.mode)
    || value.snapshot !== undefined && !newsUuid(value.snapshot)
    || value.anchorSnapshot !== undefined && (!newsUuid(value.anchorSnapshot) || value.mode !== "groups" || !!value.snapshot || !!value.cursor)
    || value.periodOffset !== undefined && (!Number.isInteger(value.periodOffset) || value.periodOffset < 0 || value.periodOffset > 5200)
    || value.cursor !== undefined && value.cursor !== null && (typeof value.cursor !== "string" || !value.cursor.length || value.cursor.length > 2048)
    || value.mode !== "groups" && !value.snapshot
    || value.mode === "publisher" && (!newsUuid(value.publisherIdentityId) || !["listings", "services", "jobs", "announcements"].includes(value.kind ?? "")))
    throw new NewsError("input");
  return Object.freeze({...value});
}

/** Captured actor, bounded bytes/deadline, read-only request and no retries. */
export function createNewsClient(options: {fetcher?: UploadFetch; timeoutMs?: number} = {}): NewsClient {
  return Object.freeze({async read(supplied: NewsActor, suppliedQuery: NewsQuery, signal?: AbortSignal) {
    const actor = capture(supplied), query = queryCopy(suppliedQuery), controller = new AbortController();
    const abort = () => controller.abort();
    actor.signal.addEventListener("abort", abort, {once: true}); signal?.addEventListener("abort", abort, {once: true});
    if (actor.signal.aborted || signal?.aborted) abort();
    try {
      const result = await serviceOwnerPageHttp(options.fetcher ?? fetch, "/api/v2/news", {method: "POST",
        headers: {authorization: "Bearer " + actor.accessToken, "content-type": "application/json"},
        body: JSON.stringify({expectedUserId: actor.expectedUserId, expectedIdentityId: actor.expectedIdentityId, ...query})},
      {signal: controller.signal, timeoutMs: options.timeoutMs ?? 15000, responseBytes: NEWS_LIMITS.responseBytes,
        readErrorStatuses: [400, 401, 403, 404, 409, 422, 500, 503]});
      if (result.status !== 200) {
        const code = result.json && typeof result.json === "object" && !Array.isArray(result.json)
          ? (result.json as {error?: unknown}).error : null;
        throw new NewsError(result.status === 401 ? "unauthorized" : result.status === 409
          ? code === "snapshot_expired" || code === "snapshot_invalid" ? "view_expired" : "context_changed"
          : result.status === 403 ? "context_changed" : result.status === 400 ? "input" : "unavailable");
      }
      let page: ReturnType<typeof parseNewsResponse>;
      try {page = parseNewsResponse(result.json);} catch {throw new NewsError("response");}
      if (page.mode !== query.mode || page.actorUserId !== actor.expectedUserId || page.actorIdentityId !== actor.expectedIdentityId
        || query.snapshot && page.snapshot !== query.snapshot
        || page.mode !== "refresh-check" && page.periodOffset !== (query.periodOffset ?? 0)
        || page.mode === "publisher" && (page.publisher.identityId !== query.publisherIdentityId || page.kind !== query.kind))
        throw new NewsError("response");
      if (controller.signal.aborted) throw new NewsError("aborted");
      return page;
    } catch (error) {
      if (error instanceof NewsError) throw error;
      throw new NewsError(controller.signal.aborted ? "aborted" : "unavailable");
    } finally {actor.signal.removeEventListener("abort", abort); signal?.removeEventListener("abort", abort);}
  }});
}
export const newsClient = createNewsClient();
