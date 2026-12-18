import "server-only";
import {FeaturedManagementError, parseFeaturedCommand, parseFeaturedOperationResponse, parseFeaturedStatusRequest,
  parseFeaturedStatusResponse, type FeaturedCommand} from "../../entities/featured-management/model/protocol";
import type {FeaturedManagementTransport} from "./transport";

export type FeaturedManagementAction = "status" | "grant" | "revoke" | "operation";
export function featuredCommandArgs(command: FeaturedCommand) {
  const base = {action: command.action, operationId: command.operationId, kind: command.kind, offerId: command.offerId};
  return command.action === "grant" ? {...base, startsAt: command.startsAt, endsAt: command.endsAt}
    : {...base, entitlementId: command.entitlementId};
}
/** Never retries a mutation. A missing/invalid response is an unknown outcome;
 * the separate operation action reads the same bound immutable receipt. */
export function createFeaturedManagementService(transport: FeaturedManagementTransport) {
  return Object.freeze({async execute(token: string, action: FeaturedManagementAction, input: unknown, signal: AbortSignal) {
    const request = action === "status" ? parseFeaturedStatusRequest(input) : parseFeaturedCommand(input);
    if (signal.aborted) throw new FeaturedManagementError("outcome_unknown");
    if (action !== "status" && action !== "operation" && (request as FeaturedCommand).action !== action)
      throw new FeaturedManagementError("invalid");
    const userId = await transport.authenticate(token, request.expectedUserId, signal);
    if (signal.aborted) throw new FeaturedManagementError("outcome_unknown");
    const actor = {p_actor_user_id: userId, p_identity_id: request.expectedIdentityId};
    if (action === "status") {
      const status = parseFeaturedStatusRequest(request);
      const raw = await transport.rpc("get_my_featured_management_v1", {...actor, p_offers: status.offers}, signal);
      if (signal.aborted) throw new FeaturedManagementError("outcome_unknown");
      return parseFeaturedStatusResponse(raw, status);
    }
    const command = parseFeaturedCommand(request);
    const raw = await transport.rpc(action === "operation" ? "get_my_featured_test_operation_v1" : "manage_my_featured_test_v1",
      {...actor, p_command: featuredCommandArgs(command)}, signal);
    if (signal.aborted) throw new FeaturedManagementError("outcome_unknown");
    // The RPC may already have committed. Even an actor/identity mismatch in
    // its returned envelope is missing evidence, never proof of a refusal.
    let response: ReturnType<typeof parseFeaturedOperationResponse>;
    try {response = parseFeaturedOperationResponse(raw, command);}
    catch {throw new FeaturedManagementError("outcome_unknown");}
    if (action !== "operation" && ["not_found", "observed"].includes(response.outcome)) throw new FeaturedManagementError("outcome_unknown");
    if (action === "operation" && !["not_found", "observed"].includes(response.outcome)) throw new FeaturedManagementError("outcome_unknown");
    return response;
  }});
}
