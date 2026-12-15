import "server-only";
import {parseNewsRequest, parseNewsResponse, type NewsRequest} from "../../entities/news/model/protocol";
import {newsReadFail} from "./errors";
import type {NewsTransport} from "./transport";

function rpcFor(c: NewsRequest): [string, object] {
  const actor = {p_expected_user_id: c.expectedUserId, p_expected_identity_id: c.expectedIdentityId};
  if (c.mode === "groups" && !c.snapshot)
    return ["start_my_profile_news_v2", {...actor, p_period_offset: c.periodOffset ?? 0,
      p_anchor_view_id: c.anchorSnapshot ?? null}];
  const view = {...actor, p_view_id: c.snapshot};
  if (c.mode === "groups") return ["get_my_profile_news_v2", {...view, p_cursor: c.cursor ?? null}];
  if (c.mode === "refresh-check") return ["check_my_profile_news_v2", view];
  return ["get_my_profile_news_author_v2", {...view, p_author_id: c.publisherIdentityId,
    p_content_group: c.kind, p_cursor: c.cursor ?? null}];
}

export function createNewsService(transport: NewsTransport) {
  return Object.freeze({async read(token: string, input: unknown, signal: AbortSignal): Promise<unknown> {
    const c = parseNewsRequest(input);
    if (signal.aborted) return newsReadFail("aborted");
    await transport.authenticate(token, c.expectedUserId, signal);
    if (signal.aborted) return newsReadFail("aborted");
    const [name, args] = rpcFor(c), raw = await transport.rpc(name, args, token, signal);
    if (signal.aborted) return newsReadFail("aborted");
    const result = parseNewsResponse(raw);
    if (result.actorUserId !== c.expectedUserId || result.actorIdentityId !== c.expectedIdentityId)
      return newsReadFail("context_changed");
    if (result.mode !== c.mode || (c.snapshot && result.snapshot !== c.snapshot)) return newsReadFail("unavailable");
    if (result.mode !== "refresh-check") {
      const expectedPeriod = c.periodOffset ?? (c.mode === "groups" && !c.snapshot ? 0 : undefined);
      if (expectedPeriod !== undefined && result.periodOffset !== expectedPeriod) return newsReadFail("unavailable");
      if (result.mode === "publisher" && (result.publisher.identityId !== c.publisherIdentityId || result.kind !== c.kind))
        return newsReadFail("unavailable");
    }
    // Keep the canonical wire. Both server and client validate it; normalizing
    // twice would mistake already-parsed cards for their database projection.
    return raw;
  }});
}

