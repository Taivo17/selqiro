import "server-only";
import { createHash } from "node:crypto";
import { exactLocationKeys, sameSelectedLocation } from "../../entities/location/model/location";
import { discoveryUuid } from "../../shared/discovery/discoveryLocation";
import { type MessageMediaConfig, type MessageMediaFetch } from "../messaging-media/transport";
import { createLocationProvider } from "../profile-location/provider";
import { checkedCenter, checkedSuggestionLocations, readResolveRequest, readSelectRequest, readSuggestRequest } from "./contract";
import { discoveryLocationFail } from "./errors";
import { createDiscoveryLocationProofs } from "./proof";
import { createDiscoveryLocationTransport } from "./transport";

type Config = MessageMediaConfig & Readonly<{appOrigin: string}>;
type Options = {fetcher?: MessageMediaFetch; transport?: ReturnType<typeof createDiscoveryLocationTransport>;
  provider?: ReturnType<typeof createLocationProvider>; now?: () => number};
const active = (signal: AbortSignal) => {if (signal.aborted) return discoveryLocationFail("unavailable");};

export function createDiscoveryLocationService(config: Config, apiKey: string | null, options: Options = {}) {
  const transport = options.transport ?? createDiscoveryLocationTransport(config, options.fetcher);
  const provider = options.provider ?? createLocationProvider(apiKey, options.fetcher);
  const proofs = createDiscoveryLocationProofs(config.serviceKey, config.projectOrigin, config.appOrigin, options.now);
  return Object.freeze({
    async suggest(value: unknown, signal: AbortSignal) {
      const input = readSuggestRequest(value); active(signal);
      // Do not acquire a provider lease/budget when its key is absent. Existing
      // public UUIDs and already issued selection proofs remain usable.
      if (!provider.configured) return discoveryLocationFail("unavailable");
      const hash = createHash("sha256").update(JSON.stringify(["selqiro.discovery-location.lookup.v1",
        input.country_code, input.language, input.query]), "utf8").digest("hex");
      const reservation = await transport.rpc("reserve_discovery_location_lookup_v1", {
        p_country_code: input.country_code, p_language: input.language, p_query_hash: hash}, signal);
      active(signal);
      let locations;
      if (exactLocationKeys(reservation, ["state", "locations"]) && reservation.state === "cached") {
        locations = checkedSuggestionLocations(reservation.locations, input.country_code, input.language);
      } else if (exactLocationKeys(reservation, ["state", "retry_after_seconds"]) && reservation.state === "limited"
        && Number.isSafeInteger(reservation.retry_after_seconds) && Number(reservation.retry_after_seconds) >= 1
        && Number(reservation.retry_after_seconds) <= 86400) {
        return discoveryLocationFail("rateLimited", Number(reservation.retry_after_seconds));
      } else if (exactLocationKeys(reservation, ["state", "lease_id"]) && reservation.state === "claimed" && discoveryUuid(reservation.lease_id)) {
        locations = checkedSuggestionLocations(await provider.suggest(input.country_code, input.query, input.language, signal), input.country_code, input.language);
        active(signal);
        const completed = await transport.rpc("complete_discovery_location_lookup_v1", {p_lease_id: reservation.lease_id, p_locations: locations}, signal);
        active(signal);
        if (!exactLocationKeys(completed, ["stored"]) || completed.stored !== true) return discoveryLocationFail("unavailable");
      } else return discoveryLocationFail("unavailable");
      return Object.freeze({suggestions: Object.freeze(locations.map(location => proofs.issue(location)))});
    },
    async select(value: unknown, signal: AbortSignal) {
      const input = readSelectRequest(value); active(signal);
      const location = proofs.verify(input.proof, input.country_code);
      const response = await transport.rpc("select_discovery_location_center_v1", {p_location: location}, signal);
      active(signal);
      const center = checkedCenter(response, input.country_code);
      if (!sameSelectedLocation(center.location, location)) return discoveryLocationFail("unavailable");
      return Object.freeze({center});
    },
    async resolve(value: unknown, signal: AbortSignal) {
      const input = readResolveRequest(value); active(signal);
      const response = await transport.rpc("get_public_discovery_center_v1", {
        p_center_id: input.center_id, p_country_code: input.country_code}, signal);
      active(signal);
      if (response === null) return discoveryLocationFail("not_found");
      return Object.freeze({center: checkedCenter(response, input.country_code, input.center_id)});
    },
  });
}
