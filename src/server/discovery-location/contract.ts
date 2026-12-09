import "server-only";
import { getLocationCountryName, isLocationCountry } from "../../entities/location/model/countries";
import { exactLocationKeys, locationText, parseSelectedLocation, type SelectedLocation } from "../../entities/location/model/location";
import { discoveryUuid, parseDiscoveryCenter, type DiscoveryCenter } from "../../shared/discovery/discoveryLocation";
import { discoveryLocationFail } from "./errors";

export type SuggestRequest = Readonly<{action: "suggest"; country_code: string; query: string; language: "en" | "et"}>;
export type SelectRequest = Readonly<{action: "select"; country_code: string; proof: string}>;
export type ResolveRequest = Readonly<{center_id: string; country_code: string}>;

export function readSuggestRequest(value: unknown): SuggestRequest {
  if (!exactLocationKeys(value, ["action", "country_code", "query", "language"]) || value.action !== "suggest"
    || !isLocationCountry(value.country_code) || value.language !== "en" && value.language !== "et"
    || typeof value.query !== "string" || value.query.length > 512
    || /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/u.test(value.query)) return discoveryLocationFail("invalid");
  const query = value.query.normalize("NFC").trim();
  if (!locationText(query, 120) || Array.from(query).length < 2) return discoveryLocationFail("invalid");
  return Object.freeze({action: "suggest", country_code: value.country_code, query, language: value.language});
}
export function readSelectRequest(value: unknown): SelectRequest {
  if (!exactLocationKeys(value, ["action", "country_code", "proof"]) || value.action !== "select"
    || !isLocationCountry(value.country_code) || typeof value.proof !== "string" || value.proof.length > 16384
    || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(value.proof)) return discoveryLocationFail("invalid");
  return Object.freeze({action: "select", country_code: value.country_code, proof: value.proof});
}
export function readResolveRequest(value: unknown): ResolveRequest {
  if (!exactLocationKeys(value, ["center_id", "country_code"]) || !discoveryUuid(value.center_id)
    || !isLocationCountry(value.country_code)) return discoveryLocationFail("invalid");
  return Object.freeze({center_id: value.center_id, country_code: value.country_code});
}

/** A cache hit is not trusted as raw provider data. Check the same coarse point
 * contract, requested country and canonical language label before signing it. */
export function checkedSuggestionLocations(value: unknown, country: string, language: "en" | "et"): readonly SelectedLocation[] {
  if (!Array.isArray(value) || value.length > 8) return discoveryLocationFail("unavailable");
  const seen = new Set<string>();
  return Object.freeze(value.map(row => {
    const location = parseSelectedLocation(row);
    if (!location || location.country_code !== country || location.country_name !== getLocationCountryName(country, language)
      || [location.country_name, location.place_name, location.region_name, location.source_id].some(text => text !== text.normalize("NFC"))
      || seen.has(location.source_id)) return discoveryLocationFail("unavailable");
    seen.add(location.source_id); return location;
  }));
}
export function checkedCenter(value: unknown, country: string, expectedId?: string): DiscoveryCenter {
  try {return parseDiscoveryCenter(value, country, expectedId);} catch {return discoveryLocationFail("unavailable");}
}
