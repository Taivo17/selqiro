import "server-only";
import { boundedMediaFetch, checkedMediaOrigin, type MessageMediaConfig, type MessageMediaFetch } from "../messaging-media/transport";
import { DiscoveryLocationError, discoveryDatabaseError, discoveryLocationFail } from "./errors";

const SERVICE_RPCS = ["reserve_discovery_location_lookup_v1", "complete_discovery_location_lookup_v1", "select_discovery_location_center_v1"] as const;
const PUBLIC_RPC = "get_public_discovery_center_v1";
export type DiscoveryLocationRpc = typeof SERVICE_RPCS[number] | typeof PUBLIC_RPC;

export function createDiscoveryLocationTransport(config: MessageMediaConfig, fetcher: MessageMediaFetch = fetch) {
  const origin = checkedMediaOrigin(config.projectOrigin);
  if ([config.publicKey, config.serviceKey].some(key => !key || key.length > 8192 || /\s/.test(key))) return discoveryLocationFail("unavailable");
  return Object.freeze({
    async rpc(name: DiscoveryLocationRpc, args: object, signal: AbortSignal): Promise<unknown> {
      if (name !== PUBLIC_RPC && !SERVICE_RPCS.some(allowed => allowed === name) || signal.aborted) return discoveryLocationFail("unavailable");
      // Caller authorization never chooses a credential or RPC. Even when the
      // visitor is signed in, resolving an existing public UUID uses anon.
      const credential = name === PUBLIC_RPC ? config.publicKey : config.serviceKey;
      try {
        const body = JSON.stringify(args);
        if (Buffer.byteLength(body, "utf8") > 131072) return discoveryLocationFail("unavailable");
        const response = await boundedMediaFetch(fetcher, origin + "/rest/v1/rpc/" + name, {method: "POST",
          headers: {apikey: credential, authorization: "Bearer " + credential, "content-type": "application/json"}, body}, 262144, signal, 4000);
        const value: unknown = JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(response.bytes));
        if (response.status !== 200) throw discoveryDatabaseError(value);
        return value;
      } catch (error) {
        if (error instanceof DiscoveryLocationError) throw error;
        return discoveryLocationFail("unavailable");
      }
    },
  });
}
