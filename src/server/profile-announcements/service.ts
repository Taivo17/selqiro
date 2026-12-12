import "server-only";
import {ListingContactError} from "../../entities/conversation/model/listingContact";
import {AnnouncementError, announcementFail, type AnnouncementErrorCode} from "../../entities/profile-announcement/model/protocol";
import {copyAnnouncementList, copyAnnouncementRead, copyAnnouncementSave} from "../../entities/profile-announcement/model/validation";
import {parseAnnouncementSaveResult, parseOwnerAnnouncementPage, parseOwnerAnnouncementRead} from "../../entities/profile-announcement/model/readParsers";
import type {MessageMediaConfig, MessageMediaFetch, MessageMediaTransport} from "../messaging-media/transport";
import {actorArgs, assertAnnouncementActive as active} from "./bindings";
import {canonicalAnnouncementPhoto} from "./imageCodec";
import {createAnnouncementUploads} from "./upload";
import {createAnnouncementTransport} from "./transport";

export async function executeAnnouncement<T>(operation: () => Promise<T>): Promise<T> {
  try {return await operation();}
  catch (error) {
    if (error instanceof AnnouncementError) throw error;
    if (error instanceof ListingContactError && ["unauthorized", "context_changed", "refused", "configuration", "response", "aborted"].includes(error.code))
      return announcementFail(error.code as AnnouncementErrorCode);
    return announcementFail("outcome_unknown");
  }
}
export function createAnnouncementService(config: MessageMediaConfig, dependencies: {
  fetcher?: MessageMediaFetch; transport?: MessageMediaTransport; canonicalize?: typeof canonicalAnnouncementPhoto} = {}) {
  const transport = dependencies.transport ?? createAnnouncementTransport(config, dependencies.fetcher);
  const uploads = createAnnouncementUploads(transport, dependencies.canonicalize);
  return Object.freeze({
    ownerList(token: string, input: unknown, signal?: AbortSignal) {return executeAnnouncement(async () => {
      const c = copyAnnouncementList(input);
      await transport.authenticate(token, c.expectedUserId, signal); active(signal);
      const result = await transport.rpc("get_my_profile_announcements_v1", {...actorArgs(c), p_cursor: c.cursor, p_limit: c.limit}, token, signal);
      active(signal); return parseOwnerAnnouncementPage(result, c, c.limit);
    });},
    ownerRead(token: string, input: unknown, signal?: AbortSignal) {return executeAnnouncement(async () => {
      const c = copyAnnouncementRead(input);
      await transport.authenticate(token, c.expectedUserId, signal); active(signal);
      const result = await transport.rpc("get_my_profile_announcement_v1", {...actorArgs(c), p_announcement_id: c.announcementId}, token, signal);
      active(signal); return parseOwnerAnnouncementRead(result, c, c.announcementId);
    });},
    save(token: string, input: unknown, signal?: AbortSignal) {return executeAnnouncement(async () => {
      const c = copyAnnouncementSave(input);
      await transport.authenticate(token, c.expectedUserId, signal); active(signal);
      const result = parseAnnouncementSaveResult(await transport.rpc("save_my_profile_announcement_v1", {...actorArgs(c),
        p_announcement_id: c.announcementId, p_expected_revision: c.expectedRevision, p_next_revision: c.nextRevision,
        p_text: c.text, p_state: c.state, p_asset_ids: c.assetIds}, token, signal), c, c.announcementId);
      active(signal);
      if (result.outcome !== "conflict" && (result.post?.revision !== c.nextRevision || result.post.text !== c.text
        || result.post.state !== c.state || JSON.stringify(result.post.photos.map(photo => photo.id)) !== JSON.stringify(c.assetIds)))
        return announcementFail("outcome_unknown");
      return result;
    });},
    upload(token: string, input: unknown, signal?: AbortSignal) {return executeAnnouncement(() => uploads.upload(token, input, signal));},
    verifyPhoto(token: string, input: unknown, signal?: AbortSignal) {return executeAnnouncement(() => uploads.verify(token, input, signal));},
  });
}
