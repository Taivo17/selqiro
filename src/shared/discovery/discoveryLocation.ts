import { isLocationCountry } from "../../entities/location/model/countries";
import { exactLocationKeys, parseSelectedLocation, type SelectedLocation } from "../../entities/location/model/location";

export type DiscoveryLocation = Readonly<{countryCode: string; centerId: string | null}>;
export type DiscoveryCenter = Readonly<{id: string; location: SelectedLocation}>;
export type DiscoveryTab = "products" | "services" | "jobs";
export const DEFAULT_DISCOVERY_LOCATION: DiscoveryLocation = Object.freeze({countryCode: "EE", centerId: null});
export const discoveryUuid = (value: unknown): value is string => typeof value === "string"
  && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value)
  && value !== "00000000-0000-0000-0000-000000000000";
export type DiscoveryLocationRead = Readonly<{value: DiscoveryLocation; error: "invalid" | "choosePlace" | null; legacyPlace: string}>;

/** A URL contains a public center identifier, never coordinates or an owner's selection proof. */
export function readDiscoveryLocation(params: URLSearchParams): DiscoveryLocationRead {
  const invalid = (): DiscoveryLocationRead => ({value: DEFAULT_DISCOVERY_LOCATION, error: "invalid", legacyPlace: ""});
  if (["country", "center", "city", "location"].some(key => params.getAll(key).length > 1)
    || ["lat", "lon", "lng", "latitude", "longitude", "center_lat", "center_lng", "radius"].some(key => params.has(key))) return invalid();
  const countryCode = params.has("country") ? (params.get("country") ?? "").toUpperCase() : "EE";
  if (!isLocationCountry(countryCode)) return invalid();
  const centerId = params.has("center") ? params.get("center") : null;
  if (centerId !== null && (!params.has("country") || !discoveryUuid(centerId))) return invalid();
  const value = Object.freeze({countryCode, centerId});
  const legacyPlace = (params.get("location") || params.get("city") || "").trim();
  if (Array.from(legacyPlace).length > 160 || /[\u0000-\u001f\u007f]/.test(legacyPlace)) return invalid();
  return {value, error: legacyPlace ? "choosePlace" : null, legacyPlace};
}

export function writeDiscoveryLocation(params: URLSearchParams, value: DiscoveryLocation): URLSearchParams {
  if (!isLocationCountry(value.countryCode) || value.centerId !== null && !discoveryUuid(value.centerId)) throw new Error("discovery_location_invalid");
  const next = new URLSearchParams(params);
  for (const key of ["country", "center", "city", "location", "offset", "cursor", "sort", "lat", "lon", "lng", "latitude", "longitude", "center_lat", "center_lng", "radius"]) next.delete(key);
  next.set("country", value.countryCode);
  if (value.centerId) next.set("center", value.centerId);
  return next;
}

function commonDiscoveryParams(params: URLSearchParams): URLSearchParams {
  const next = new URLSearchParams();
  // Preserve even a malformed common context so navigation cannot silently widen it.
  for (const key of ["country", "center", "q", "city", "location", "lat", "lon", "lng", "latitude", "longitude", "center_lat", "center_lng", "radius"]) for (const value of params.getAll(key)) next.append(key, value);
  if (!next.has("country") && !next.has("center")) next.set("country", "EE");
  return next;
}

export function readHomeDiscoveryTab(params: URLSearchParams): DiscoveryTab {
  const tab = params.get("tab");
  return params.getAll("tab").length === 1 && (tab === "products" || tab === "services" || tab === "jobs") ? tab : "products";
}

export function discoveryTabUrl(tab: DiscoveryTab, params: URLSearchParams): string {
  const next = commonDiscoveryParams(params);
  return `/v2/${tab}?${next.toString()}`;
}

export function discoveryHomeUrl(tab: DiscoveryTab, params: URLSearchParams): string {
  const next = commonDiscoveryParams(params);
  next.set("tab", tab);
  return `/v2?${next.toString()}`;
}

/** Global navigation carries common search context between home and the three discovery pages. */
export function discoveryNavigationUrl(pathname: string | null, href: string, params: URLSearchParams): string {
  const pages = ["/v2", "/v2/products", "/v2/services", "/v2/jobs"];
  if (!pathname || !pages.includes(pathname) || !pages.includes(href)) return href;
  if (href === "/v2") return discoveryHomeUrl(pathname === "/v2" ? readHomeDiscoveryTab(params) : pathname.slice(4) as DiscoveryTab, params);
  return discoveryTabUrl(href.slice(4) as DiscoveryTab, params);
}

export function parseDiscoveryCenter(value: unknown, countryCode: string, expectedId?: string): DiscoveryCenter {
  if (!exactLocationKeys(value, ["center"]) || !exactLocationKeys(value.center, ["id", "location"])) throw new Error("discovery_center_invalid");
  const row = value.center, location = parseSelectedLocation(row.location);
  if (!discoveryUuid(row.id) || expectedId !== undefined && row.id !== expectedId || !location || location.country_code !== countryCode)
    throw new Error("discovery_center_invalid");
  return Object.freeze({id: row.id, location});
}

/** Clearing domain filters never drops an invalid common location without a deliberate new selection. */
export function clearDiscoveryFilters(params: URLSearchParams): URLSearchParams {
  const next = new URLSearchParams();
  for (const key of ["country", "center", "city", "location", "lat", "lon", "lng", "latitude", "longitude", "center_lat", "center_lng", "radius"])
    for (const value of params.getAll(key)) next.append(key, value);
  if (!next.has("country") && !next.has("center")) next.set("country", "EE");
  return next;
}
