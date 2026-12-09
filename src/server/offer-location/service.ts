import "server-only";
import { isLocationCountry } from "../../entities/location/model/countries";
import { exactLocationKeys, locationText, parseSelectedLocation } from "../../entities/location/model/location";
import { isOfferLocationKind, type OfferLocationActor } from "../../entities/location/model/offerLocation";
import { profileUuid } from "../../features/profile-editor/model/profileEditor";
import type { MessageMediaConfig, MessageMediaFetch } from "../messaging-media/transport";
import { locationFail } from "../profile-location/errors";
import { createLocationProvider } from "../profile-location/provider";
import { createOfferLocationProofs } from "./proof";
import { createOfferLocationTransport } from "./transport";
import { horseOfferLocationDefault } from "../../entities/horse-offer/model/horseOfferLocationDefault";

type Options = {fetcher?: MessageMediaFetch; now?: () => number; provider?: ReturnType<typeof createLocationProvider>;
  transport?: ReturnType<typeof createOfferLocationTransport>};
export function createOfferLocationService(config: MessageMediaConfig & {appOrigin: string}, apiKey: string | null, options: Options = {}) {
  const transport = options.transport ?? createOfferLocationTransport(config, options.fetcher);
  const provider = options.provider ?? createLocationProvider(apiKey, options.fetcher);
  const proofs = createOfferLocationProofs(config.serviceKey, config.projectOrigin, config.appOrigin, options.now);
  const ownerArgs = (actor: OfferLocationActor) => ({p_expected_user_id: actor.userId, p_expected_identity_id: actor.identityId});
  async function current(token: string, actor: OfferLocationActor, signal: AbortSignal) {
    await transport.authenticate(token, actor.userId, signal);
    const value = await transport.rpc("get_my_offer_location_default_v1", ownerArgs(actor), token, signal);
    if (!exactLocationKeys(value, ["location"])) return locationFail("unknown");
    const location = value.location === null ? null : parseSelectedLocation(value.location);
    if (value.location !== null && !location) return locationFail("unknown");
    return location;
  }
  function parseActor(value: Record<string, unknown>): OfferLocationActor {
    if (!profileUuid(value.user_id) || !profileUuid(value.identity_id)) return locationFail("invalid");
    return {userId: value.user_id, identityId: value.identity_id};
  }
  return Object.freeze({
    async "horse-default"(token: string, value: unknown, signal: AbortSignal) {
      if (!exactLocationKeys(value, ["user_id", "identity_id"])) return locationFail("invalid");
      const location = await current(token, parseActor(value), signal);
      if (signal.aborted) return locationFail("unknown");
      return {location: horseOfferLocationDefault(location)};
    },
    async initial(token: string, value: unknown, signal: AbortSignal) {
      if (!exactLocationKeys(value, ["user_id", "identity_id", "offer_kind"]) || !isOfferLocationKind(value.offer_kind)) return locationFail("invalid");
      const actor = parseActor(value), location = await current(token, actor, signal);
      if (signal.aborted) return locationFail("unknown");
      return {selection: location && (value.offer_kind !== "horse_offer" || location.country_code === "EE")
        ? proofs.issue(location, actor, value.offer_kind) : null};
    },
    async suggest(token: string, value: unknown, signal: AbortSignal) {
      if (!exactLocationKeys(value, ["user_id", "identity_id", "offer_kind", "country_code", "query", "language"])
        || !isOfferLocationKind(value.offer_kind) || !isLocationCountry(value.country_code)
        || !locationText(value.query, 120) || Array.from(value.query).length < 2
        || (value.language !== "en" && value.language !== "et")) return locationFail("invalid");
      const actor = parseActor(value), kind = value.offer_kind;
      if (kind === "horse_offer" && value.country_code !== "EE") return locationFail("invalid");
      await current(token, actor, signal);
      if (!provider.configured) return locationFail("unavailable");
      const budget = await transport.rpc("reserve_profile_location_lookup_v1", ownerArgs(actor), null, signal);
      if (!exactLocationKeys(budget, ["allowed", "retry_after_seconds"]) || typeof budget.allowed !== "boolean"
        || !Number.isSafeInteger(budget.retry_after_seconds) || Number(budget.retry_after_seconds) < 0 || Number(budget.retry_after_seconds) > 86400)
        return locationFail("unknown");
      if (!budget.allowed) return locationFail("rateLimited");
      const locations = await provider.suggest(value.country_code, value.query, value.language, signal);
      if (signal.aborted) return locationFail("unknown");
      return {suggestions: locations.map(location => proofs.issue(location, actor, kind))};
    },
  });
}
