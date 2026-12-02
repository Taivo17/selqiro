import "server-only";
import { boundedMediaFetch, checkedMediaOrigin, type MessageMediaConfig, type MessageMediaFetch } from "../messaging-media/transport";
import { createLocationTransport } from "../profile-location/transport";
import { databaseLocationError, locationFail } from "../profile-location/errors";
import { waitForReadRetry } from "../../shared/async/waitForReadRetry";

export function createOfferLocationTransport(config: MessageMediaConfig, fetcher: MessageMediaFetch = fetch) {
  const origin = checkedMediaOrigin(config.projectOrigin), auth = createLocationTransport(config, fetcher);
  return Object.freeze({
    authenticate: auth.authenticate,
    async rpc(name: string, args: object, token: string | null, signal: AbortSignal): Promise<unknown> {
      const privileged = name === "prepare_profile_location_v1" || name === "reserve_profile_location_lookup_v1";
      if ((!privileged && name !== "get_my_offer_location_default_v1" && name !== "get_my_offer_location_binding_v1")
        || (privileged ? token !== null : token === null) || signal.aborted) return locationFail("unknown");
      const credential = token ?? config.serviceKey;
      const read = () => boundedMediaFetch(fetcher, `${origin}/rest/v1/rpc/${name}`, {method: "POST",
        headers: {apikey: token === null ? config.serviceKey : config.publicKey, authorization: `Bearer ${credential}`,
          "content-type": "application/json"}, body: JSON.stringify(args)}, 65536, signal);
      const parse = (bytes: Uint8Array): unknown => {
        try {return JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(bytes));}
        catch {return locationFail("unknown");}
      };
      let result = await read(), value = parse(result.bytes);
      // This is a read of the profile default. Preparation and provider-budget
      // reservation remain single dispatch, even if they return the same code.
      if (name === "get_my_offer_location_default_v1" && result.status !== 200
        && value && typeof value === "object" && "code" in value && value.code === "55P03") {
        await waitForReadRetry(signal);
        result = await read(); value = parse(result.bytes);
      }
      if (result.status !== 200) throw databaseLocationError(value);
      return value;
    },
  });
}
