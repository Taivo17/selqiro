import { ownerContentRemovalInput, parseOwnerContentRemovalReceipt,
  type OwnerContentRemovalInput, type OwnerContentRemovalReceipt } from "../model/contract";
import { ownerRemovalRequest } from "./request";

async function request(action: "read" | "remove", input: OwnerContentRemovalInput, signal?: AbortSignal): Promise<OwnerContentRemovalReceipt> {
  const command = ownerContentRemovalInput(input);
  const value = await ownerRemovalRequest("owner-content-removal", action, command.actor, {
    expectedUserId: command.actor.userId, expectedIdentityId: command.actor.identityId,
    contentType: command.contentType, contentId: command.contentId,
    expectedRevision: command.expectedRevision, requestKey: command.requestKey,
  }, signal);
  return parseOwnerContentRemovalReceipt(value, command);
}

/** One authenticated command. Unknown outcomes are recovered by read, never by an automatic retry. */
export const removeOwnerContent = (input: OwnerContentRemovalInput, signal?: AbortSignal) => request("remove", input, signal);
export const readOwnerContentRemoval = (input: OwnerContentRemovalInput, signal?: AbortSignal) => request("read", input, signal);
