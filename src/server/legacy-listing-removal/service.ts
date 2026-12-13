import "server-only";
import { copyLegacyListingRemovalScope, copyLegacyListingRemovalCommand,
  parseLegacyListingRemovalSnapshot, parseLegacyListingRemovalReceipt,
  type LegacyListingRemovalScope, type LegacyListingRemovalCommand } from "../../entities/legacy-listing-removal/model/contract";
import { OwnerContentRemovalError } from "../../entities/owner-content-removal/model/contract";
import { boundedMediaFetch, checkedMediaOrigin, createMediaTransport,
  type MessageMediaConfig, type MessageMediaFetch } from "../messaging-media/transport";

export type LegacyListingRemovalAction = "prepare" | "remove" | "read";
const rpcNames = { prepare: "prepare_my_legacy_listing_removal_v1", remove: "remove_my_legacy_listing_v1", read: "get_my_legacy_listing_removal_v1" } as const;
function args(command: LegacyListingRemovalScope | LegacyListingRemovalCommand) {
  return { p_expected_user_id: command.expectedUserId, p_expected_identity_id: command.expectedIdentityId, p_listing_id: command.listingId,
    ...("expectedRevision" in command ? { p_expected_revision: command.expectedRevision, p_request_key: command.requestKey } : {}) };
}
export function createLegacyListingRemovalService(config: MessageMediaConfig, fetcher: MessageMediaFetch = fetch) {
  const origin = checkedMediaOrigin(config.projectOrigin), transport = createMediaTransport(config, fetcher);
  return Object.freeze({ async execute(token: string, action: LegacyListingRemovalAction, input: unknown, signal?: AbortSignal) {
    if (!Object.hasOwn(rpcNames, action)) throw new OwnerContentRemovalError("invalid");
    const command = action === "prepare" ? copyLegacyListingRemovalScope(input) : copyLegacyListingRemovalCommand(input);
    try {
      if (signal?.aborted) throw new OwnerContentRemovalError("unknown");
      await transport.authenticate(token, command.expectedUserId, signal);
      if (signal?.aborted) throw new OwnerContentRemovalError("unknown");
      const response = await boundedMediaFetch(fetcher, origin + "/rest/v1/rpc/" + rpcNames[action], { method: "POST",
        headers: { apikey: config.publicKey, authorization: "Bearer " + token, "content-type": "application/json" },
        body: JSON.stringify(args(command)) }, 16_384, signal, 18_000);
      if (signal?.aborted) throw new OwnerContentRemovalError("unknown");
      const value: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(response.bytes));
      if (response.status !== 200) {
        const code = value && typeof value === "object" && "code" in value ? value.code : null;
        throw new OwnerContentRemovalError(code === "42501" || response.status === 401 || response.status === 403 ? "forbidden"
          : code === "40001" || code === "23505" ? "conflict" : code === "22023" ? "invalid" : "unknown");
      }
      if (action === "prepare") return { value, result: parseLegacyListingRemovalSnapshot(value, command) };
      const result = parseLegacyListingRemovalReceipt(value, command as LegacyListingRemovalCommand);
      if (action === "remove" && result.state !== "removed") throw new OwnerContentRemovalError("unknown");
      return { value, result };
    } catch (error) {
      if (error instanceof OwnerContentRemovalError) throw error;
      const code = error && typeof error === "object" && "code" in error ? error.code : null;
      throw new OwnerContentRemovalError(code === "unauthorized" || code === "context_changed" ? "forbidden" : "unknown");
    }
  } });
}
