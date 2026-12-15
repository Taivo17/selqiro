import "server-only";
import {NEWS_LIMITS} from "../../entities/news/model/protocol";
import {ListingContactError} from "../../entities/conversation/model/listingContact";
import {boundedMediaFetch, checkedMediaOrigin, type MessageMediaConfig,
  type MessageMediaFetch} from "../messaging-media/transport";
import {NewsReadError, newsReadFail} from "./errors";

const RPCS = new Set(["start_my_profile_news_v2", "get_my_profile_news_v2",
  "get_my_profile_news_author_v2", "check_my_profile_news_v2"]);
const ERRORS = Object.freeze({news_context_changed: {code: "context_changed", states: ["42501", "40001"]},
  news_auth_changed: {code: "context_changed", states: ["42501"]},
  news_forbidden: {code: "context_changed", states: ["42501"]},
  news_snapshot_expired: {code: "snapshot_expired", states: ["22023"]},
  news_snapshot_invalid: {code: "snapshot_invalid", states: ["22023"]},
  news_input_invalid: {code: "snapshot_invalid", states: ["22023"]},
  news_author_unavailable: {code: "author_unavailable", states: ["42501"]}} as const);

function parse(bytes: Uint8Array): unknown {
  try {return JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(bytes));}
  catch {return newsReadFail("unavailable");}
}
function active(signal?: AbortSignal) {if (signal?.aborted) newsReadFail("aborted");}
async function safe<T>(operation: () => Promise<T>): Promise<T> {
  try {return await operation();}
  catch (error) {
    if (error instanceof NewsReadError) throw error;
    if (error instanceof ListingContactError && error.code === "aborted") return newsReadFail("aborted");
    return newsReadFail("unavailable");
  }
}

/** Personal News RPCs always use the viewer JWT. There is no service-role
 * branch, Storage operation or follow-list request in this transport. */
export function createNewsTransport(config: Pick<MessageMediaConfig, "projectOrigin" | "publicKey">,
  fetcher: MessageMediaFetch = fetch) {
  const origin = checkedMediaOrigin(config.projectOrigin);
  if (!config.publicKey || config.publicKey.length > 8192 || /\s/.test(config.publicKey)) newsReadFail("unavailable");
  function headers(token: string) {
    if (!/^[A-Za-z0-9._-]{1,8192}$/.test(token)) return newsReadFail("unauthorized");
    return {apikey: config.publicKey, authorization: "Bearer " + token};
  }
  return Object.freeze({
    authenticate(token: string, expectedUserId: string, signal?: AbortSignal) {return safe(async () => {
      active(signal);
      const result = await boundedMediaFetch(fetcher, origin + "/auth/v1/user",
        {method: "GET", headers: headers(token)}, 65536, signal, 8000);
      active(signal);
      if (result.status !== 200) return newsReadFail(result.status === 401 || result.status === 403 ? "unauthorized" : "unavailable");
      const user = parse(result.bytes);
      if (!user || typeof user !== "object" || Array.isArray(user)
        || (user as {id?: unknown}).id !== expectedUserId) return newsReadFail("context_changed");
    });},
    rpc(name: string, args: object, token: string, signal?: AbortSignal) {return safe(async () => {
      active(signal);
      if (!RPCS.has(name)) return newsReadFail("unavailable");
      const result = await boundedMediaFetch(fetcher, origin + "/rest/v1/rpc/" + name,
        {method: "POST", headers: {...headers(token), "content-type": "application/json"}, body: JSON.stringify(args)},
        NEWS_LIMITS.responseBytes, signal, 10000);
      active(signal);
      if (result.status !== 200) {
        if (result.status === 401) return newsReadFail("unauthorized");
        let body: unknown;
        try {body = parse(result.bytes);} catch {return newsReadFail("unavailable");}
        if (body && typeof body === "object" && !Array.isArray(body)) {
          const r = body as {message?: unknown; code?: unknown};
          if ([400, 403, 409, 422].includes(result.status) && typeof r.message === "string" && typeof r.code === "string"
            && Object.hasOwn(ERRORS, r.message)) {
            const known = ERRORS[r.message as keyof typeof ERRORS];
            if ((known.states as readonly string[]).includes(r.code)) return newsReadFail(known.code);
          }
          if (result.status === 404 && r.code === "PGRST202") return newsReadFail("release_unavailable");
        }
        return newsReadFail("unavailable");
      }
      return parse(result.bytes);
    });},
  });
}
export type NewsTransport = ReturnType<typeof createNewsTransport>;

