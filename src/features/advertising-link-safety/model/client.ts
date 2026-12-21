import {AdDraftError} from "../../../entities/advertising-draft/model/protocol";
import {parseAdLinkSafetyRead, type AdLinkSafetyMode} from "../../../entities/advertising-link-safety/model/protocol";
import {privateUploadHttp, type UploadFetch} from "../../../entities/listing/api/privateUploadHttp";
import type {ConversationActorContext} from "../../listing-conversation/model/useConversationActor";

export type LinkSafetyBinding = Readonly<{reviewId: string; expectedVersion: string; draftRevision: string}>;
export type LinkSafetyCommand = LinkSafetyBinding & Readonly<{requestId: string}>;
const failures = ["input", "unauthorized", "context_changed", "conflict", "refused", "unavailable", "outcome_unknown"] as const;

/** Only this application's authenticated endpoint is contacted. The saved URL
 * and provider credentials are resolved by the server, never by the browser. */
export function createAdvertisingLinkSafetyClient(mode: AdLinkSafetyMode, fetcher: UploadFetch = fetch) {
  async function json(actor: ConversationActorContext, action: "read" | "check", binding: LinkSafetyBinding, requestId?: string) {
    if (actor.signal.aborted) throw new AdDraftError("context_changed");
    const result = await privateUploadHttp(fetcher, `/api/v2/advertising-link-safety/${mode}-${action}`, {
      method: "POST", headers: {authorization: "Bearer " + actor.accessToken, "content-type": "application/json"},
      body: JSON.stringify({expectedUserId: actor.expectedUserId, expectedIdentityId: actor.expectedIdentityId,
        reviewId: binding.reviewId, expectedVersion: binding.expectedVersion, ...(requestId ? {requestId} : {})}),
    }, {signal: actor.signal, timeoutMs: action === "read" ? 20000 : 60000, responseBytes: 65536,
      readErrorStatuses: [400, 401, 403, 404, 409, 422, 429, 503]});
    if (actor.signal.aborted) throw new AdDraftError("context_changed");
    if (result.status !== 200) {
      const code = result.json && typeof result.json === "object" && "error" in result.json ? result.json.error : null;
      throw new AdDraftError(typeof code === "string" && failures.includes(code as typeof failures[number])
        ? code as typeof failures[number] : "outcome_unknown");
    }
    return parseAdLinkSafetyRead(result.json);
  }
  return Object.freeze({
    read: (actor: ConversationActorContext, binding: LinkSafetyBinding) => json(actor, "read", binding),
    check: (actor: ConversationActorContext, command: LinkSafetyCommand) => json(actor, "check", command, command.requestId),
  });
}
export type AdvertisingLinkSafetyClient = ReturnType<typeof createAdvertisingLinkSafetyClient>;
