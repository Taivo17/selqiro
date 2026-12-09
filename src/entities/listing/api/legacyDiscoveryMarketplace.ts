import {supabaseBrowserClient as client} from "../../../shared/supabase/browserClient";
import {assertLegacyDiscoveryCurrent, readLegacyDiscovery, type LegacyDiscoveryReadContext} from "./legacyDiscoveryRead";
import {LEGACY_DISCOVERY_PAGE_SIZE, type LegacyDiscoveryPage,
  type LegacyDiscoveryProfile, type LegacyListing, type LegacyMarketplaceMetadata} from "../model/legacyDiscoveryTypes";

async function profile(context: LegacyDiscoveryReadContext): Promise<LegacyDiscoveryProfile | null> {
  if (!context.actor) return null;
  const ownRows = await readLegacyDiscovery(client.from("profiles").select("id, language")
    .eq("id", context.actor.userId).limit(1), context);
  const own = (ownRows?.[0] ?? null) as LegacyDiscoveryProfile | null;
  let locations;
  try {locations = await readLegacyDiscovery(client.rpc("get_marketplace_identity_location"), context);}
  catch {assertLegacyDiscoveryCurrent(context);}
  const location = Array.isArray(locations) ? locations[0] : locations;
  return own ? {...own, home_country: location?.country ?? null, home_city: location?.city ?? null,
    home_lat: location?.lat ?? null, home_lng: location?.lng ?? null} : null;
}
/** Hidden providers and account blocks are excluded by the two server readers
 * before their offset/limit. Display filters remain in the legacy page. */
export async function loadLegacyMarketplacePage(context: LegacyDiscoveryReadContext,
  options: {nearOnly: boolean; searchNearCity: string}, offset: number, previous: LegacyMarketplaceMetadata | null,
): Promise<LegacyDiscoveryPage<LegacyListing, LegacyMarketplaceMetadata>> {
  assertLegacyDiscoveryCurrent(context);
  // The retired UI cannot resolve a free-text place or substitute another
  // center. Active V2 discovery resolves its explicit public center UUID.
  if (options.nearOnly && options.searchNearCity.trim()) throw new Error("Location search requires a selected public center");
  const currentProfile = previous ? previous.profile : await profile(context);
  const searchNearCoords = null;
  const lat = options.nearOnly ? currentProfile?.home_lat : null;
  const lng = options.nearOnly ? currentProfile?.home_lng : null;
  const query = typeof lat === "number" && typeof lng === "number"
    ? client.rpc("get_marketplace_listings_nearby", {center_lat: lat, center_lng: lng,
        result_limit: LEGACY_DISCOVERY_PAGE_SIZE, result_offset: offset})
    : client.rpc("get_marketplace_listings", {result_limit: LEGACY_DISCOVERY_PAGE_SIZE, result_offset: offset});
  const rows = await readLegacyDiscovery(query, context);
  const items = ((rows || []) as Array<Omit<LegacyListing, "id"> & {listing_id: number}>).map(row => ({
    ...row, id: row.listing_id, distance_km: row.distance_km ?? null, listing_images: [], listing_translations: [],
  }));
  return {items, metadata: {profile: currentProfile, searchNearCoords},
    hasMore: items.length === LEGACY_DISCOVERY_PAGE_SIZE, nextOffset: offset + items.length};
}
