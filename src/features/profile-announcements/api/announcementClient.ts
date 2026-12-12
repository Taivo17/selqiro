import type { ConversationActorContext } from "../../listing-conversation/model/useConversationActor";
import { serviceOwnerPageHttp } from "../../../entities/service/api/serviceOwnerPageHttp";
import { publicationStorageOrigin } from "../../../entities/listing/model/privatePublicationUpload";
import { awaitBoundedRead } from "../../../shared/async/awaitBoundedRead";
import { ANNOUNCEMENT_LIMITS as L, AnnouncementError, announcementFail, announcementUuid,
  type AnnouncementCursor, type AnnouncementSaveInput, type AnnouncementUploadInput } from "../../../entities/profile-announcement/model/protocol";
import { copyAnnouncementList, copyAnnouncementPhoto, copyAnnouncementRead, copyAnnouncementSave,
  copyAnnouncementUpload, copyAnnouncementCursor } from "../../../entities/profile-announcement/model/validation";
import { parseAnnouncementPhotoReceipt, parseAnnouncementSaveResult, parseOwnerAnnouncementPage,
  parseOwnerAnnouncementRead, parsePublicAnnouncementPage } from "../../../entities/profile-announcement/model/readParsers";

const actorFields = (actor: ConversationActorContext) => ({expectedUserId: actor.expectedUserId, expectedIdentityId: actor.expectedIdentityId});
type Options = Readonly<{fetcher?: typeof fetch; projectOrigin?: string; publicKey?: string}>;
const errors = new Set(["input", "unauthorized", "context_changed", "refused", "image_rejected", "image_busy", "release_unavailable"]);
function safeFailure(value: unknown, writing: boolean): never {
  const record = value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
  const code = record.error;
  if (typeof code === "string" && errors.has(code)) throw new AnnouncementError(code as ConstructorParameters<typeof AnnouncementError>[0]);
  return announcementFail(writing ? "outcome_unknown" : "response");
}

/** Captured bearer, bounded I/O, no automatic retry of any command. */
export function createAnnouncementClient(options: Options = {}) {
  const fetcher = options.fetcher ?? fetch;
  async function request(action: string, actor: ConversationActorContext, body: object, writing = false) {
    if (actor.signal.aborted) return announcementFail("aborted");
    let response: Awaited<ReturnType<typeof serviceOwnerPageHttp>>;
    try {
      response = await serviceOwnerPageHttp(fetcher, "/api/v2/announcements/" + action, {
        method: "POST", headers: {authorization: "Bearer " + actor.accessToken, "content-type": "application/json"}, body: JSON.stringify(body),
      }, {signal: actor.signal, timeoutMs: action === "upload" ? 60000 : 20000, responseBytes: 128 * 1024,
        readErrorStatuses: [400, 401, 403, 404, 409, 422, 500, 503]});
    } catch {return announcementFail(writing ? "outcome_unknown" : actor.signal.aborted ? "aborted" : "response");}
    if (actor.signal.aborted) return announcementFail(writing ? "outcome_unknown" : "aborted");
    if (response.status !== 200) return safeFailure(response.json, writing);
    return response.json;
  }
  return Object.freeze({
    async read(actor: ConversationActorContext, announcementId: string) {
      const input = copyAnnouncementRead({...actorFields(actor), announcementId});
      return parseOwnerAnnouncementRead(await request("owner-read", actor, input), input, announcementId);
    },
    async list(actor: ConversationActorContext, cursor: AnnouncementCursor | null = null) {
      const input = copyAnnouncementList({...actorFields(actor), cursor, limit: 10});
      return parseOwnerAnnouncementPage(await request("owner-list", actor, input), input);
    },
    async save(actor: ConversationActorContext, supplied: Omit<AnnouncementSaveInput, "expectedUserId" | "expectedIdentityId">) {
      const input = copyAnnouncementSave({...supplied, ...actorFields(actor)});
      const result = await request("save", actor, input, true);
      try {return parseAnnouncementSaveResult(result, input, input.announcementId);}
      catch {return announcementFail("outcome_unknown");}
    },
    async upload(actor: ConversationActorContext, supplied: Omit<AnnouncementUploadInput, "expectedUserId" | "expectedIdentityId">) {
      const input = copyAnnouncementUpload({...supplied, ...actorFields(actor)});
      const result = await request("upload", actor, input, true);
      try {return parseAnnouncementPhotoReceipt(result, input.assetId);}
      catch {return announcementFail("outcome_unknown");}
    },
    async verify(actor: ConversationActorContext, announcementId: string, assetId: string) {
      const input = copyAnnouncementPhoto({...actorFields(actor), announcementId, assetId});
      return parseAnnouncementPhotoReceipt(await request("verify-photo", actor, input), assetId);
    },
    async ownerPhoto(actor: ConversationActorContext, announcementId: string, assetId: string) {
      const input = copyAnnouncementPhoto({...actorFields(actor), announcementId, assetId});
      return awaitBoundedRead(async signal => {
        const response = await fetcher("/api/v2/announcements/owner-photo", {method: "POST", redirect: "error", cache: "no-store", credentials: "omit",
          headers: {authorization: "Bearer " + actor.accessToken, "content-type": "application/json"}, body: JSON.stringify(input), signal});
        const declared = response.headers.get("content-length");
        if (response.status !== 200 || response.redirected || response.headers.get("content-type")?.split(";")[0] !== "image/webp"
          || (declared !== null && (!/^\d+$/.test(declared) || Number(declared) > L.webBytes)) || !response.body) {
          void response.body?.cancel().catch(() => {}); return announcementFail("response");
        }
        const reader = response.body.getReader(), chunks: Uint8Array<ArrayBuffer>[] = []; let size = 0;
        try {
          while (true) {
            const result = await reader.read();
            if (signal.aborted || actor.signal.aborted) return announcementFail("aborted");
            if (result.done) break;
            size += result.value.byteLength;
            if (size > L.webBytes) return announcementFail("response");
            chunks.push(new Uint8Array(result.value));
          }
          if (!size || (declared !== null && !response.headers.has("content-encoding") && Number(declared) !== size)) return announcementFail("response");
          return new Blob(chunks, {type: "image/webp"});
        } finally {void reader.cancel().catch(() => {});}
      }, actor.signal, 20000, {aborted: () => new AnnouncementError("aborted"), timeout: () => new AnnouncementError("response")});
    },
    async publicPage(identityId: string, cursor: AnnouncementCursor | null, limit: 3 | 10, accessToken: string | null, signal: AbortSignal) {
      if (!announcementUuid(identityId) || ![3, 10].includes(limit)) return announcementFail("input");
      const safeCursor = copyAnnouncementCursor(cursor);
      const origin = publicationStorageOrigin(options.projectOrigin ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
      const key = options.publicKey ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (!key) return announcementFail("configuration");
      const headers = new Headers({apikey: key, "content-type": "application/json"});
      if (accessToken) headers.set("authorization", "Bearer " + accessToken);
      const response = await serviceOwnerPageHttp(fetcher, origin + "/rest/v1/rpc/get_public_profile_announcements_v1", {method: "POST", headers,
        body: JSON.stringify({p_identity_id: identityId, p_cursor: safeCursor, p_limit: limit})}, {signal, timeoutMs: 15000, responseBytes: 128 * 1024});
      if (response.status !== 200 || signal.aborted) return announcementFail("response");
      return parsePublicAnnouncementPage(response.json, identityId, limit);
    },
  });
}
export type AnnouncementClient = ReturnType<typeof createAnnouncementClient>;
export const announcementClient = createAnnouncementClient();
