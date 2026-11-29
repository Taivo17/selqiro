import "server-only";
import { normalizeBusinessAddressText, parseBusinessAddressPoint, type BusinessAddressPoint } from "../../entities/location/model/businessAddress";
import { locationText, parseSelectedLocation, type SelectedLocation } from "../../entities/location/model/location";
import { boundedMediaFetch, type MessageMediaFetch } from "../messaging-media/transport";
import { locationFail } from "./errors";

const ENDPOINT = "https://api.geoapify.com/v1/geocode/search";
const text = (value: unknown, maximum: number): string | null => {
  if (typeof value !== "string") return null;
  const normalized = value.normalize("NFC").trim();
  return locationText(normalized, maximum) ? normalized : null;
};

/** A street/city fallback must never become a claimed building marker. */
export function normalizeBusinessAddressSuggestions(value: unknown, location: SelectedLocation, addressText: string): BusinessAddressPoint[] {
  if (!parseSelectedLocation(location) || normalizeBusinessAddressText(addressText) !== addressText
    || !value || typeof value !== "object" || Array.isArray(value)) return locationFail("unavailable");
  const rows = (value as {results?: unknown}).results;
  if (!Array.isArray(rows) || rows.length > 5) return locationFail("unavailable");
  const result: BusinessAddressPoint[] = [], seen = new Set<string>();
  for (const raw of rows) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const row = raw as Record<string, unknown>;
    if (typeof row.country_code !== "string" || row.country_code.toUpperCase() !== location.country_code
      || (row.result_type !== "building" && row.result_type !== "amenity")
      || !text(row.street, 240) || !text(row.housenumber, 80)) continue;
    const point = parseBusinessAddressPoint({country_code: location.country_code, address_text: addressText,
      formatted_address: text(row.formatted, 400), latitude: row.lat, longitude: row.lon,
      source: "geoapify", source_id: text(row.place_id, 2048), source_kind: row.result_type});
    if (!point || seen.has(point.source_id)) continue;
    seen.add(point.source_id); result.push(point);
  }
  return result;
}

export function createBusinessAddressProvider(apiKey: string | null, fetcher: MessageMediaFetch = fetch) {
  const configured = typeof apiKey === "string" && /^[A-Za-z0-9_-]{16,256}$/.test(apiKey);
  return Object.freeze({configured,
    async suggest(location: SelectedLocation, addressText: string, language: "en" | "et", signal: AbortSignal): Promise<BusinessAddressPoint[]> {
      if (!configured || !parseSelectedLocation(location) || !/^[A-Za-z0-9_-]{1,2048}$/.test(location.source_id)
        || normalizeBusinessAddressText(addressText) !== addressText
        || (language !== "en" && language !== "et")) return locationFail("unavailable");
      const url = new URL(ENDPOINT);
      url.searchParams.set("text", addressText);
      url.searchParams.set("filter", "countrycode:" + location.country_code.toLowerCase() + "|place:" + location.source_id);
      url.searchParams.set("bias", "countrycode:none"); url.searchParams.set("lang", language);
      url.searchParams.set("limit", "5"); url.searchParams.set("format", "json"); url.searchParams.set("apiKey", apiKey!);
      try {
        const response = await boundedMediaFetch(fetcher, url.toString(), {method: "GET", headers: {accept: "application/json"}}, 262144, signal, 8000);
        if (response.status !== 200 || signal.aborted) return locationFail("unavailable");
        return normalizeBusinessAddressSuggestions(JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(response.bytes)), location, addressText);
      } catch { return locationFail("unavailable"); }
    },
  });
}
