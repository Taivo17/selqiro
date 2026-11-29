import { isLocationCountry } from "../../location/model/countries";
import { exactLocationKeys, locationText } from "../../location/model/location";
import { profileMediaUuid } from "./profileMedia";
import { parseCoarseProfileLocation, type CoarseProfileLocation } from "./publicProfileLocation";

/** Minimal public projection; provider identifiers and selection proofs stay private. */
export type PublicBusinessAddressPoint = Readonly<{
  country_code: string;
  address_text: string;
  formatted_address: string;
  latitude: number;
  longitude: number;
}>;
export type PublicProfileMap = Readonly<{
  identity_id: string;
  location: CoarseProfileLocation | null;
  address_point: PublicBusinessAddressPoint | null;
}>;

export function parsePublicBusinessAddressPoint(value: unknown): PublicBusinessAddressPoint | null {
  if (!exactLocationKeys(value, ["country_code", "address_text", "formatted_address", "latitude", "longitude"])
    || !isLocationCountry(value.country_code) || !locationText(value.address_text, 240)
    || !locationText(value.formatted_address, 400)
    || typeof value.latitude !== "number" || !Number.isFinite(value.latitude) || Math.abs(value.latitude) > 90
    || typeof value.longitude !== "number" || !Number.isFinite(value.longitude) || Math.abs(value.longitude) > 180) return null;
  return Object.freeze({...value}) as PublicBusinessAddressPoint;
}

export function parsePublicProfileMap(value: unknown, expectedIdentityId: string): PublicProfileMap | null {
  if (!profileMediaUuid(expectedIdentityId)) throw new Error("profile_location_identity_invalid");
  if (value === null) return null;
  if (!exactLocationKeys(value, ["identity_id", "location", "address_point"]) || value.identity_id !== expectedIdentityId)
    throw new Error("public_profile_location_response_invalid");
  const location = value.location === null ? null : parseCoarseProfileLocation(value.location);
  const address = value.address_point === null ? null : parsePublicBusinessAddressPoint(value.address_point);
  if ((value.location !== null && !location) || (value.address_point !== null && !address)
    || (address && (!location || address.country_code !== location.country_code)))
    throw new Error("public_profile_location_response_invalid");
  return Object.freeze({identity_id: expectedIdentityId, location, address_point: address});
}

/** Join separately read public snapshots only when their address and country agree. */
export function matchingPublicBusinessPoint(value: unknown, profile: {
  identityType: string | null;
  locationVisibility?: string | null;
  businessAddress: string | null;
  mapLocation?: CoarseProfileLocation | null;
}): PublicBusinessAddressPoint | null {
  if (profile.identityType !== "business" || profile.locationVisibility !== "exact") return null;
  const location = parseCoarseProfileLocation(profile.mapLocation), point = parsePublicBusinessAddressPoint(value);
  return location && point && point.country_code === location.country_code
    && point.address_text === profile.businessAddress ? point : null;
}
