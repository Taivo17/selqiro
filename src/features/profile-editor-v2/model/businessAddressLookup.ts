import { exactLocationKeys, type LocationCommand, type SelectedLocation } from "../../../entities/location/model/location";
import { normalizeBusinessAddressText, parseBusinessAddressPoint, type BusinessAddressSuggestion } from "../../../entities/location/model/businessAddress";
import { ProfileLocationError, type ProfileLocationFailureKind } from "./profileLocation";

export type BusinessAddressLookupRequest = Readonly<{
  expectedRevision: string | null; addressText: string; location: Exclude<LocationCommand, {action: "clear"}>;
  expectedLocation: SelectedLocation; language: "en" | "et"; signal: AbortSignal;
}>;
export type BusinessAddressLookupView = Readonly<{
  status: "idle" | "loading" | "results" | "empty" | "error";
  suggestions: readonly BusinessAddressSuggestion[]; candidate: BusinessAddressSuggestion | null;
  error: ProfileLocationFailureKind | null;
}>;
export const emptyBusinessAddressLookup = (): BusinessAddressLookupView => Object.freeze({status: "idle", suggestions: [], candidate: null, error: null});

/** Accept only the requested address and country; no provider text replaces the owner's text. */
export function parseBusinessAddressSuggestions(value: unknown, countryCode: string, addressText: string): readonly BusinessAddressSuggestion[] {
  if (!exactLocationKeys(value, ["suggestions"]) || !Array.isArray(value.suggestions) || value.suggestions.length > 5
    || normalizeBusinessAddressText(addressText) !== addressText) throw new ProfileLocationError("unknown");
  const proofs = new Set<string>(), places = new Set<string>();
  return Object.freeze(value.suggestions.map((row: unknown) => {
    if (!exactLocationKeys(row, ["point", "proof", "expires_at"])) throw new ProfileLocationError("unknown");
    const point = parseBusinessAddressPoint(row.point);
    if (!point || point.country_code !== countryCode || point.address_text !== addressText
      || typeof row.proof !== "string" || !/^[A-Za-z0-9._-]{1,32768}$/.test(row.proof)
      || !Number.isSafeInteger(row.expires_at) || (row.expires_at as number) <= 0 || proofs.has(row.proof)
      || places.has(point.source_id)) throw new ProfileLocationError("unknown");
    proofs.add(row.proof); places.add(point.source_id);
    return Object.freeze({point, proof: row.proof, expires_at: row.expires_at as number});
  }));
}
