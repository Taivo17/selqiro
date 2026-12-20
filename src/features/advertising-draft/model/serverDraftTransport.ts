import { privateUploadHttp, type UploadFetch } from "../../../entities/listing/api/privateUploadHttp";
import { AD_DRAFT_LIMITS, AdDraftError, type AdDraftErrorCode, type AdDraftPhoto } from "../../../entities/advertising-draft/model/protocol";
import { awaitBoundedRead } from "../../../shared/async/awaitBoundedRead";
import type { ConversationActorContext } from "../../listing-conversation/model/useConversationActor";

const errorCodes: readonly string[] = ["input", "unauthorized", "context_changed", "conflict", "refused", "unavailable", "outcome_unknown", "image_rejected", "image_busy"];
const base = "/api/v2/advertising-drafts/";
export type AdDraftTransport = Readonly<{
  json: (actor: ConversationActorContext, action: string, input: object) => Promise<unknown>;
  photo: (actor: ConversationActorContext, revision: string, descriptor: AdDraftPhoto) => Promise<Blob>;
}>;
export async function advertisingPhotoHash(bytes: Blob): Promise<string> {
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", await bytes.arrayBuffer())), value => value.toString(16).padStart(2, "0")).join("");
}
export function advertisingBase64(bytes: Uint8Array): string {
  let text = "";
  for (let offset = 0; offset < bytes.length; offset += 16384) text += String.fromCharCode(...bytes.subarray(offset, offset + 16384));
  return btoa(text);
}
export function createAdDraftTransport(fetcher: UploadFetch = fetch, origin = ""): AdDraftTransport {
  return {
    async json(actor, action, input) {
      if (actor.signal.aborted) throw new AdDraftError("context_changed");
      const result = await privateUploadHttp(fetcher, origin + base + action, {
        method: "POST", headers: {authorization: "Bearer " + actor.accessToken, "content-type": "application/json"}, body: JSON.stringify(input),
      }, {signal: actor.signal, timeoutMs: action === "upload" ? 60000 : 20000, responseBytes: AD_DRAFT_LIMITS.responseBytes,
        readErrorStatuses: [400, 401, 403, 404, 409, 422, 503]});
      if (actor.signal.aborted) throw new AdDraftError("context_changed");
      if (result.status !== 200) {
        const code = result.json && typeof result.json === "object" && "error" in result.json ? result.json.error : null;
        throw new AdDraftError(typeof code === "string" && errorCodes.includes(code) ? code as AdDraftErrorCode : "outcome_unknown");
      }
      return result.json;
    },
    async photo(actor, revision, descriptor) {
      return awaitBoundedRead(async signal => {
        const response = await fetcher(origin + base + "owner-photo", {method: "POST", cache: "no-store", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer", signal,
          headers: {authorization: "Bearer " + actor.accessToken, "content-type": "application/json"},
          body: JSON.stringify({expectedUserId: actor.expectedUserId, expectedIdentityId: actor.expectedIdentityId, revision, photoId: descriptor.id})});
        if (response.status !== 200 || response.redirected || response.headers.get("content-type")?.split(";")[0] !== "image/webp") {
          void response.body?.cancel().catch(() => {}); throw new AdDraftError("unavailable");
        }
        const reader = response.body?.getReader(); if (!reader) throw new AdDraftError("unavailable");
        const chunks: BlobPart[] = []; let length = 0;
        try {
          while (true) {
            const part = await reader.read(); if (signal.aborted) throw new AdDraftError("context_changed"); if (part.done) break;
            length += part.value.byteLength;
            if (length > descriptor.byteLength || length > AD_DRAFT_LIMITS.webBytes) throw new AdDraftError("unavailable");
            chunks.push(part.value.slice());
          }
          if (length !== descriptor.byteLength) throw new AdDraftError("unavailable");
          const bytes = new Blob(chunks, {type: "image/webp"});
          if (await advertisingPhotoHash(bytes) !== descriptor.sha256 || signal.aborted) throw new AdDraftError("unavailable");
          return bytes;
        } finally {void reader.cancel().catch(() => {});}
      }, actor.signal, 30000, {timeout: () => new AdDraftError("unavailable"), aborted: () => new AdDraftError("context_changed")});
    },
  };
}
