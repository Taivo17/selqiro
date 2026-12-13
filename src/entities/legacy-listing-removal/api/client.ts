import { ownerRemovalRequest } from "../../owner-content-removal/api/request";
import { copyLegacyListingRemovalScope, copyLegacyListingRemovalCommand,
  parseLegacyListingRemovalSnapshot, parseLegacyListingRemovalReceipt,
  type LegacyListingRemovalScope, type LegacyListingRemovalCommand } from "../model/contract";

export async function prepareLegacyListingRemoval(input: LegacyListingRemovalScope, signal?: AbortSignal) {
  const command = copyLegacyListingRemovalScope(input);
  const value = await ownerRemovalRequest("owner-legacy-listing-removal", "prepare",
    { userId: command.expectedUserId, identityId: command.expectedIdentityId }, command, signal);
  return parseLegacyListingRemovalSnapshot(value, command);
}
async function request(action: "remove" | "read", input: LegacyListingRemovalCommand, signal?: AbortSignal) {
  const command = copyLegacyListingRemovalCommand(input);
  const value = await ownerRemovalRequest("owner-legacy-listing-removal", action,
    { userId: command.expectedUserId, identityId: command.expectedIdentityId }, command, signal);
  return parseLegacyListingRemovalReceipt(value, command);
}
export const removeLegacyListing = (input: LegacyListingRemovalCommand, signal?: AbortSignal) => request("remove", input, signal);
export const readLegacyListingRemoval = (input: LegacyListingRemovalCommand, signal?: AbortSignal) => request("read", input, signal);
