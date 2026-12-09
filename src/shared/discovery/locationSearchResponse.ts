import { isLocationCountry } from "../../entities/location/model/countries";
import { discoveryUuid, type DiscoveryLocation } from "./discoveryLocation";

export type DiscoveryScope = "marketplace" | "services" | "jobs";
export type DiscoveryView = "local" | "remote";
export type DiscoveryCursor = Readonly<Record<string, unknown>>;
export type LocationSearchItem<Card> = Readonly<{card: Card; distanceM: number | null; precision: "locality" | "region" | null}>;
export type LocationSearchPage<Card> = Readonly<{
  items: readonly LocationSearchItem<Card>[]; hasMore: boolean; nextCursor: DiscoveryCursor | null;
  sort: "nearest" | "newest"; readAt: string;
}>;
export type LocationSearchContext = Readonly<{scope: DiscoveryScope; location: DiscoveryLocation; view: DiscoveryView; limit: number}>;
function fail(): never {throw new Error("location_search_response_invalid");}
function exact(value: unknown, keys: readonly string[]): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value) || Object.getPrototypeOf(value) !== Object.prototype
    || Reflect.ownKeys(value).length !== keys.length || !keys.every(key => Object.hasOwn(value, key))
    || Object.values(Object.getOwnPropertyDescriptors(value)).some(d => !("value" in d) || !d.enumerable)) fail();
  return value as Record<string, unknown>;
}
/** Treat pagination as opaque public metadata; never accept nested prototypes, accessors or unbounded values. */
export function parseDiscoveryCursor(value: unknown): DiscoveryCursor | null {
  if (value === null) return null;
  let nodes = 0;
  const visit = (item: unknown, depth: number): void => {
    if (++nodes > 256 || depth > 8) fail();
    if (item === null || typeof item === "boolean") return;
    if (typeof item === "number") {if (!Number.isFinite(item)) fail(); return;}
    if (typeof item === "string") {if (item.length > 16384 || /[\u0000-\u001f\u007f]/.test(item)) fail(); return;}
    if (!item || typeof item !== "object" || Array.isArray(item) || Object.getPrototypeOf(item) !== Object.prototype) fail();
    const descriptors = Object.getOwnPropertyDescriptors(item as object);
    if (Reflect.ownKeys(item).length !== Object.keys(descriptors).length) fail();
    for (const [key, descriptor] of Object.entries(descriptors)) {
      if (!key || key.length > 120 || ["__proto__", "constructor", "prototype"].includes(key)
        || !("value" in descriptor) || !descriptor.enumerable) fail();
      visit(descriptor.value, depth + 1);
    }
  };
  if (!value || typeof value !== "object" || Array.isArray(value)) fail();
  visit(value, 0);
  const text = JSON.stringify(value);
  if (!text || new TextEncoder().encode(text).byteLength > 16384) fail();
  return Object.freeze(JSON.parse(text)) as DiscoveryCursor;
}
export function locationSearchContext(context: LocationSearchContext): void {
  if (!["marketplace", "services", "jobs"].includes(context.scope) || !isLocationCountry(context.location.countryCode)
    || context.location.centerId !== null && !discoveryUuid(context.location.centerId)
    || !["local", "remote"].includes(context.view) || context.view === "remote" && (context.scope !== "jobs" || context.location.centerId !== null)
    || !Number.isInteger(context.limit) || context.limit < 1 || context.limit > 30) fail();
}
export function parseLocationSearchPage<Card>(value: unknown, expected: LocationSearchContext,
  parseCard: (value: unknown, readAt: string) => Card, cardId: (value: Card) => string): LocationSearchPage<Card> {
  locationSearchContext(expected);
  const r = exact(value, ["schema_version", "scope", "country_code", "center_id", "sort", "view", "items", "result_limit", "has_more", "next_cursor", "read_at"]);
  const sort = expected.location.centerId === null ? "newest" : "nearest";
  if (r.schema_version !== 1 || r.scope !== expected.scope || r.country_code !== expected.location.countryCode
    || r.center_id !== expected.location.centerId || r.sort !== sort || r.view !== expected.view || r.result_limit !== expected.limit
    || typeof r.has_more !== "boolean" || !Array.isArray(r.items) || r.items.length > expected.limit
    || typeof r.read_at !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|\+00:00)$/.test(r.read_at)
    || !Number.isFinite(Date.parse(r.read_at))) fail();
  const readAt = r.read_at as string, seen = new Set<string>(); let previousDistance = -1;
  const items = (r.items as unknown[]).map(value => {
    const item = exact(value, ["card", "distance_m", "location_precision"]), distance = item.distance_m, precision = item.location_precision;
    if (precision !== null && precision !== "locality" && precision !== "region") fail();
    if (sort === "newest" ? distance !== null : typeof distance !== "number" || !Number.isFinite(distance) || distance < 0 || distance > 20100000 || precision === null) fail();
    if (typeof distance === "number") {if (distance < previousDistance) fail(); previousDistance = distance;}
    const card = parseCard(item.card, readAt), id = cardId(card);
    if (!id || seen.has(id)) fail(); seen.add(id);
    return Object.freeze({card, distanceM: distance as number | null, precision: precision as "locality" | "region" | null});
  });
  const nextCursor = parseDiscoveryCursor(r.next_cursor);
  if (r.has_more ? items.length !== expected.limit || nextCursor === null : nextCursor !== null) fail();
  return Object.freeze({items: Object.freeze(items), hasMore: r.has_more as boolean, nextCursor, sort, readAt});
}
export function mergeLocationSearchPages<Card>(before: LocationSearchPage<Card>, after: LocationSearchPage<Card>, id: (card: Card) => string): LocationSearchPage<Card> {
  if (before.sort !== after.sort) fail();
  const items = [...before.items], seen = new Set(items.map(item => id(item.card)));
  for (const item of after.items) if (!seen.has(id(item.card))) {seen.add(id(item.card)); items.push(item);}
  return {...after, items};
}
