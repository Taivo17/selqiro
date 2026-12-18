import { privateUploadHttp } from "../../../entities/listing/api/privateUploadHttp";
import { parseFeaturedStatusRequest, parseFeaturedCommand, parseFeaturedStatusResponse, parseFeaturedOperationResponse,
  type FeaturedCommand, type FeaturedStatusRequest } from "../../../entities/featured-management/model/protocol";
import type { ConversationActorContext } from "../../listing-conversation/model/useConversationActor";

export class FeaturedRequestError extends Error {
  constructor(readonly kind: "context" | "refused" | "unknown") { super("featured_" + kind); }
}
async function request(actor: ConversationActorContext, action: "status" | "grant" | "revoke" | "operation", body: FeaturedStatusRequest | FeaturedCommand) {
  if (actor.signal.aborted || !actor.accessToken || body.expectedUserId !== actor.expectedUserId
    || body.expectedIdentityId !== actor.expectedIdentityId) throw new FeaturedRequestError("context");
  let result;
  try {
    result = await privateUploadHttp(fetch, window.location.origin + "/api/v2/featured-management/" + action, {
      method: "POST", headers: { authorization: "Bearer " + actor.accessToken, "content-type": "application/json" },
      body: JSON.stringify(body),
    }, { signal: actor.signal, timeoutMs: 20000, responseBytes: 65536 });
  } catch { throw new FeaturedRequestError(actor.signal.aborted ? "context" : "unknown"); }
  if (actor.signal.aborted) throw new FeaturedRequestError("context");
  if (result.status !== 200) {
    // A validated rejection cannot be mistaken for a saved change. Network,
    // malformed and server errors remain uncertain and are read back only.
    throw new FeaturedRequestError([400, 401, 403, 404, 409, 422].includes(result.status) ? "refused" : "unknown");
  }
  return result.json;
}
export async function readFeaturedManagementStatus(actor: ConversationActorContext, input: FeaturedStatusRequest) {
  input = parseFeaturedStatusRequest(input);
  return parseFeaturedStatusResponse(await request(actor, "status", input), input);
}
export async function mutateFeaturedManagement(actor: ConversationActorContext, command: FeaturedCommand) {
  command = parseFeaturedCommand(command);
  return parseFeaturedOperationResponse(await request(actor, command.action, command), command);
}
export async function readFeaturedManagementOperation(actor: ConversationActorContext, command: FeaturedCommand) {
  command = parseFeaturedCommand(command);
  return parseFeaturedOperationResponse(await request(actor, "operation", command), command);
}
