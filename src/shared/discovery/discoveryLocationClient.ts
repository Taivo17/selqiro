import { awaitBoundedRead } from "../async/awaitBoundedRead";
import { LocationLookupFailure, parseLocationSuggestions, type LocationLookupRequest } from "../location/lookupSession";
import { sameSelectedLocation, type LocationSuggestion } from "../../entities/location/model/location";
import { parseDiscoveryCenter, type DiscoveryCenter } from "./discoveryLocation";

export type DiscoveryLocationFailure = "invalid" | "missing" | "rateLimited" | "unavailable";
export class DiscoveryLocationError extends Error {
  constructor(readonly kind: DiscoveryLocationFailure) {super("discovery_location_" + kind); this.name = "DiscoveryLocationError";}
}

async function request(path: string, body: object | null, signal: AbortSignal): Promise<unknown> {
  return awaitBoundedRead(async boundedSignal => {
    const response = await fetch(path, {method: body ? "POST" : "GET", credentials: "same-origin", cache: "no-store", redirect: "error",
      signal: boundedSignal, headers: body ? {Accept: "application/json", "Content-Type": "application/json"} : {Accept: "application/json"},
      ...(body ? {body: JSON.stringify(body)} : {})});
    const reader = response.body?.getReader();
    if (!reader) throw new DiscoveryLocationError("unavailable");
    let length = 0; const chunks: Uint8Array[] = [];
    try {
      while (true) {const part = await reader.read(); if (part.done) break;
        length += part.value.byteLength; if (length > 262144) throw new DiscoveryLocationError("unavailable"); chunks.push(part.value);}
      if (boundedSignal.aborted) throw new DiscoveryLocationError("unavailable");
      if (!response.ok) throw new DiscoveryLocationError(response.status === 429 ? "rateLimited" : response.status === 404 ? "missing"
        : response.status === 400 ? "invalid" : "unavailable");
      const bytes = new Uint8Array(length); let offset = 0;
      for (const chunk of chunks) {bytes.set(chunk, offset); offset += chunk.byteLength;}
      return JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(bytes));
    } finally {void reader.cancel().catch(() => {});}
  }, signal, 30000, {timeout: () => new DiscoveryLocationError("unavailable"), aborted: () => new DiscoveryLocationError("unavailable")});
}

export async function suggestDiscoveryLocations(input: LocationLookupRequest): Promise<readonly LocationSuggestion[]> {
  try {const suggestions = parseLocationSuggestions(await request("/api/discovery/locations", {action: "suggest", country_code: input.countryCode,
    query: input.query, language: input.language}, input.signal), input.countryCode);
    if (suggestions.length > 8) throw new DiscoveryLocationError("unavailable"); return suggestions;}
  catch (error) {throw new LocationLookupFailure(error instanceof DiscoveryLocationError && error.kind === "rateLimited" ? "rateLimited" : "unavailable");}
}
export async function selectDiscoveryCenter(countryCode: string, selection: LocationSuggestion, signal: AbortSignal): Promise<DiscoveryCenter> {
  const center = parseDiscoveryCenter(await request("/api/discovery/locations", {action: "select", country_code: countryCode,
    proof: selection.proof}, signal), countryCode);
  if (!sameSelectedLocation(selection.location, center.location)) throw new DiscoveryLocationError("unavailable");
  return center;
}
export async function resolveDiscoveryCenter(countryCode: string, centerId: string, signal: AbortSignal): Promise<DiscoveryCenter> {
  const params = new URLSearchParams({country: countryCode, center: centerId});
  return parseDiscoveryCenter(await request(`/api/discovery/locations?${params.toString()}`, null, signal), countryCode, centerId);
}
