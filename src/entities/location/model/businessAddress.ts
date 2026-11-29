import { isLocationCountry } from "./countries";
import { exactLocationKeys, locationText } from "./location";

/** An explicitly selected business address; never a replacement for a locality. */
export type BusinessAddressPoint = Readonly<{
  country_code: string; address_text: string; formatted_address: string;
  latitude: number; longitude: number; source: "geoapify";
  source_id: string; source_kind: "building" | "amenity";
}>;
export type BusinessAddressSuggestion = Readonly<{point: BusinessAddressPoint; proof: string; expires_at: number}>;
export type BusinessAddressCommand = Readonly<{action: "keep"}> | Readonly<{action: "clear"}>
  | Readonly<{action: "select"; proof: string}>;
export const BUSINESS_ADDRESS_POINT_KEYS = ["country_code", "address_text", "formatted_address", "latitude", "longitude",
  "source", "source_id", "source_kind"] as const;

/** Match the profile patch normalizer, preserving the user's spelling and script. */
export function normalizeBusinessAddressText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  return locationText(normalized, 240) ? normalized : null;
}
export function parseBusinessAddressPoint(value: unknown): BusinessAddressPoint | null {
  if (!exactLocationKeys(value, BUSINESS_ADDRESS_POINT_KEYS) || !isLocationCountry(value.country_code)
    || !locationText(value.address_text, 240) || !locationText(value.formatted_address, 400)
    || !locationText(value.source_id, 2048) || value.source !== "geoapify"
    || (value.source_kind !== "building" && value.source_kind !== "amenity")
    || typeof value.latitude !== "number" || !Number.isFinite(value.latitude) || Math.abs(value.latitude) > 90
    || typeof value.longitude !== "number" || !Number.isFinite(value.longitude) || Math.abs(value.longitude) > 180) return null;
  return Object.freeze({...value}) as BusinessAddressPoint;
}
export function sameBusinessAddressPoint(a: BusinessAddressPoint | null, b: BusinessAddressPoint | null): boolean {
  return a === b || (!!a && !!b && BUSINESS_ADDRESS_POINT_KEYS.every(key => a[key] === b[key]));
}
