import "server-only";
import {copyOwnerContentRemovalCommand, OwnerContentRemovalError, parseOwnerContentRemovalReceipt,
  type OwnerContentRemovalCommand} from "../../entities/owner-content-removal/model/contract";
import {boundedMediaFetch, checkedMediaOrigin, type MessageMediaConfig, type MessageMediaFetch} from "../messaging-media/transport";

export const removalArgs = (c: OwnerContentRemovalCommand) => ({p_expected_user_id: c.expectedUserId,
  p_expected_identity_id: c.expectedIdentityId, p_content_type: c.contentType, p_content_id: c.contentId,
  p_expected_revision: c.expectedRevision, p_request_key: c.requestKey});

function parse(bytes: Uint8Array): unknown {
  try {return JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(bytes));}
  catch {throw new OwnerContentRemovalError("unknown");}
}
export function createOwnerRemovalService(config: MessageMediaConfig, fetcher: MessageMediaFetch = fetch) {
  const origin = checkedMediaOrigin(config.projectOrigin);
  if (!config.publicKey || config.publicKey.length > 8192 || /\s/.test(config.publicKey)) throw new OwnerContentRemovalError("invalid");
  const active = (signal?: AbortSignal) => {if (signal?.aborted) throw new OwnerContentRemovalError("unknown");};
  async function rpc(token: string, name: string, args: object, signal?: AbortSignal, timeoutMs = 18000) {
    active(signal);
    const r = await boundedMediaFetch(fetcher, origin + "/rest/v1/rpc/" + name, {method: "POST",
      headers: {apikey: config.publicKey, authorization: "Bearer " + token, "content-type": "application/json"},
      body: JSON.stringify(args)}, 16384, signal, timeoutMs);
    active(signal);
    const value = parse(r.bytes);
    if (r.status !== 200) {
      const code = value && typeof value === "object" && "code" in value ? value.code : null;
      throw new OwnerContentRemovalError(code === "42501" || r.status === 401 || r.status === 403 ? "forbidden"
        : code === "40001" || code === "23505" ? "conflict" : code === "22023" ? "invalid" : "unknown");
    }
    return value;
  }
  return Object.freeze({
    async execute(token: string, action: "read" | "remove", input: unknown, signal?: AbortSignal) {
      const command = copyOwnerContentRemovalCommand(input);
      if (!/^[A-Za-z0-9._-]{1,8192}$/.test(token)) throw new OwnerContentRemovalError("forbidden");
      try {
        active(signal);
        const auth = await boundedMediaFetch(fetcher, origin + "/auth/v1/user", {method: "GET",
          headers: {apikey: config.publicKey, authorization: "Bearer " + token}}, 65536, signal, 5000);
        if (auth.status !== 200) throw new OwnerContentRemovalError("forbidden");
        const user = parse(auth.bytes);
        if (!user || typeof user !== "object" || !("id" in user) || user.id !== command.expectedUserId)
          throw new OwnerContentRemovalError("forbidden");
        active(signal);
        const value = await rpc(token, action === "remove" ? "remove_my_owner_content_v1" : "get_my_owner_content_removal_v1",
          removalArgs(command), signal);
        const receipt = parseOwnerContentRemovalReceipt(value, command);
        if (action === "remove" && receipt.state !== "removed") throw new OwnerContentRemovalError("unknown");
        return {value, command, receipt};
      } catch (error) {
        if (error instanceof OwnerContentRemovalError) throw error;
        throw new OwnerContentRemovalError("unknown");
      }
    },
    rpc,
  });
}
