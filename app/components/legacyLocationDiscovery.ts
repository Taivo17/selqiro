import { LOCATION_COUNTRY_DATA } from "../../src/entities/location/model/countries.generated";
import { isLocationCountry } from "../../src/entities/location/model/countries";
import { locationLabel, parseSelectedLocation, type SelectedLocation as CoarseLocation } from "../../src/entities/location/model/location";
import { suggestDiscoveryLocations, DiscoveryLocationError } from "../../src/shared/discovery/discoveryLocationClient";
import { LocationLookupFailure, type LocationLookupRequest } from "../../src/shared/location/lookupSession";

export type LegacyLocationSelection = {
  display_name: string; country: string; country_code: string; city: string; region: string;
  lat: number; lng: number; provider: string; provider_place_id: string; place_type: string;
};
const folded = (value: string) => value.normalize("NFKC").trim().toLowerCase();
/** Exact existing country names/aliases or ISO codes only: a country prefix is
 * not a selected country and must never widen an anonymous provider lookup. */
export function resolveLegacyLocationCountry(value: string): string | null {
  const code = value.trim().toUpperCase();
  if (isLocationCountry(code)) return code;
  const query = folded(value);
  if (!query || Array.from(query).length > 100) return null;
  const matches = LOCATION_COUNTRY_DATA.filter(row => [row.code, row.en, row.et, ...row.aliases].some(alias => folded(alias) === query));
  return matches.length === 1 ? matches[0].code : null;
}
/** Compatibility preview for old editors, deliberately without a discovery
 * proof, center UUID, selection ID or any offer/profile write capability. */
export function legacyLocationSelection(country: string, value: CoarseLocation): LegacyLocationSelection {
  const countryCode = resolveLegacyLocationCountry(country), location = parseSelectedLocation(value);
  if (!countryCode || !location || location.country_code !== countryCode) throw new LocationLookupFailure("invalid");
  return {display_name: locationLabel(location), country: country.trim(), country_code: countryCode,
    city: location.place_name, region: location.region_name, lat: location.latitude, lng: location.longitude,
    provider: location.source, provider_place_id: location.source_id, place_type: location.source_kind};
}
export async function lookupLegacyLocations(input: LocationLookupRequest) {
  try {return await suggestDiscoveryLocations(input);}
  catch (error) {
    throw new LocationLookupFailure(error instanceof DiscoveryLocationError && error.kind === "rateLimited" ? "rateLimited"
      : error instanceof DiscoveryLocationError && error.kind === "invalid" ? "invalid" : "unavailable");
  }
}
