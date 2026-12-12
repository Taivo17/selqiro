import "server-only";
import {announcementFail} from "../../entities/profile-announcement/model/protocol";
import {boundedMediaFetch, checkedMediaOrigin, createMediaTransport,
  type MessageMediaConfig, type MessageMediaFetch, type MessageMediaTransport} from "../messaging-media/transport";

const RPCS = new Set(["get_my_profile_announcements_v1", "get_my_profile_announcement_v1", "save_my_profile_announcement_v1",
  "begin_my_profile_announcement_photo_v1", "get_my_profile_announcement_photo_v1", "prepare_profile_announcement_photo_v1",
  "finish_profile_announcement_photo_v1", "get_public_profile_announcement_media_v1", "get_my_profile_announcement_media_v1",
  "claim_profile_announcement_cleanup_v1", "finish_profile_announcement_cleanup_v1"]);
/** A ten-post page includes Unicode text and up to a hundred tiny photo
 * descriptors. Its 128 KiB bound is scoped here; unrelated media RPCs keep
 * their existing smaller budget. Storage/auth still use the common transport. */
export function createAnnouncementTransport(config: MessageMediaConfig, fetcher: MessageMediaFetch = fetch): MessageMediaTransport {
  const base = createMediaTransport(config, fetcher), origin = checkedMediaOrigin(config.projectOrigin);
  return {...base, async rpc(name: string, args: object, token: string | null, signal?: AbortSignal) {
    if (!RPCS.has(name)) return announcementFail("configuration");
    if (token !== null && !/^[A-Za-z0-9._-]{1,8192}$/.test(token)) return announcementFail("unauthorized");
    const headers = token === null ? {apikey: config.serviceKey, authorization: "Bearer " + config.serviceKey}
      : {apikey: config.publicKey, authorization: "Bearer " + token};
    const response = await boundedMediaFetch(fetcher, origin + "/rest/v1/rpc/" + name, {method: "POST",
      headers: {...headers, "content-type": "application/json"}, body: JSON.stringify(args)},
      name === "get_my_profile_announcements_v1" ? 131072 : 65536, signal);
    if (response.status !== 200) return announcementFail([400, 401, 403, 404, 409, 422].includes(response.status) ? "refused" : "outcome_unknown");
    try {return JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(response.bytes));}
    catch {return announcementFail("response");}
  }};
}
