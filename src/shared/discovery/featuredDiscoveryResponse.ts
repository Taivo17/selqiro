import { discoveryUuid } from "./discoveryLocation";
import { locationSearchContext, parseDiscoveryCursor, type DiscoveryCursor, type LocationSearchContext } from "./locationSearchResponse";

export type FeaturedOfferRef = Readonly<{kind: "listing" | "horse_offer" | "service" | "job"; id: string}>;
export type FeaturedSearchContext = LocationSearchContext & Readonly<{seed: string}>;
export type FeaturedItem<Card> = Readonly<{card: Card; distanceM: number | null; precision: "locality" | "region" | null;
  featuredUntil: string; impressionToken: string}>;
export type FeaturedPage<Card> = Readonly<{items: readonly FeaturedItem<Card>[]; totalCount: number; hasMore: boolean;
  nextCursor: DiscoveryCursor | null; readAt: string}>;
export type FeaturedStatus = Readonly<{items: readonly (FeaturedOfferRef & {featuredUntil: string})[]; readAt: string}>;
export const featuredOfferKey = (ref: FeaturedOfferRef): string => `${ref.kind}:${ref.id}`;

function fail(): never {throw new Error("featured_response_invalid");}
function exact(value: unknown, keys: readonly string[]): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value) || Object.getPrototypeOf(value) !== Object.prototype
    || Reflect.ownKeys(value).length !== keys.length || !keys.every(key => Object.hasOwn(value, key))
    || Object.values(Object.getOwnPropertyDescriptors(value)).some(d => !("value" in d) || !d.enumerable)) fail();
  return value as Record<string, unknown>;
}
function timestamp(value: unknown): string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|\+00:00)$/.test(value) || !Number.isFinite(Date.parse(value))) fail();
  return value;
}
export function validFeaturedRef(value: unknown): value is FeaturedOfferRef {
  if (!value || typeof value !== "object") return false;
  const row = value as FeaturedOfferRef;
  return row.kind === "listing" ? typeof row.id === "string" && /^[1-9]\d{0,18}$/.test(row.id)
    && (row.id.length < 19 || row.id <= "9223372036854775807")
    : ["horse_offer", "service", "job"].includes(row.kind) && discoveryUuid(row.id);
}
function allowed(scope: LocationSearchContext["scope"], ref: FeaturedOfferRef): boolean {
  return scope === "marketplace" ? ref.kind === "listing" || ref.kind === "horse_offer" : ref.kind === (scope === "services" ? "service" : "job");
}
function contextMatches(row: Record<string, unknown>, expected: LocationSearchContext): void {
  locationSearchContext(expected);
  if (row.schema_version !== 1 || row.scope !== expected.scope || row.country_code !== expected.location.countryCode
    || row.center_id !== expected.location.centerId || row.view !== expected.view) fail();
}
export function parseFeaturedPage<Card>(value: unknown, expected: FeaturedSearchContext,
  parseCard: (value: unknown, readAt: string) => Card, offerRef: (card: Card) => FeaturedOfferRef): FeaturedPage<Card> {
  if (!discoveryUuid(expected.seed)) fail();
  const row = exact(value, ["schema_version", "scope", "country_code", "center_id", "view", "visit_seed", "result_limit", "total_count", "items", "has_more", "next_cursor", "read_at"]);
  contextMatches(row, expected);
  if (row.visit_seed !== expected.seed || row.result_limit !== expected.limit || !Number.isSafeInteger(row.total_count)
    || (row.total_count as number) < 0 || !Array.isArray(row.items) || row.items.length > expected.limit
    || row.items.length > (row.total_count as number) || typeof row.has_more !== "boolean") fail();
  const readAt = timestamp(row.read_at), seen = new Set<string>();
  const items = row.items.map(raw => {
    const item = exact(raw, ["card", "distance_m", "location_precision", "featured_until", "impression_token"]);
    const precision = item.location_precision, distance = item.distance_m;
    if (precision !== null && precision !== "locality" && precision !== "region") fail();
    if (expected.location.centerId === null ? distance !== null : typeof distance !== "number" || !Number.isFinite(distance) || distance < 0 || distance > 20100000 || precision === null) fail();
    const until = timestamp(item.featured_until);
    if (Date.parse(until) <= Date.parse(readAt) || typeof item.impression_token !== "string" || item.impression_token.length < 20
      || item.impression_token.length > 16384 || /[\u0000-\u0020\u007f]/.test(item.impression_token)) fail();
    const card = parseCard(item.card, readAt), ref = offerRef(card), key = featuredOfferKey(ref);
    if (!validFeaturedRef(ref) || !allowed(expected.scope, ref) || seen.has(key)) fail();
    seen.add(key);
    return Object.freeze({card, distanceM: distance as number | null, precision: precision as FeaturedItem<Card>["precision"],
      featuredUntil: until, impressionToken: item.impression_token});
  });
  const nextCursor = parseDiscoveryCursor(row.next_cursor);
  if (row.has_more ? items.length !== expected.limit || nextCursor === null : nextCursor !== null) fail();
  return Object.freeze({items: Object.freeze(items), totalCount: row.total_count as number, hasMore: row.has_more as boolean, nextCursor, readAt});
}
export function parseFeaturedStatus(value: unknown, expected: LocationSearchContext, requested: readonly FeaturedOfferRef[]): FeaturedStatus {
  if (requested.length > 60 || requested.some(ref => !validFeaturedRef(ref) || !allowed(expected.scope, ref))) fail();
  const row = exact(value, ["schema_version", "scope", "country_code", "center_id", "view", "items", "read_at"]);
  contextMatches(row, expected);
  if (!Array.isArray(row.items) || row.items.length > requested.length) fail();
  const readAt = timestamp(row.read_at), wanted = new Set(requested.map(featuredOfferKey)), seen = new Set<string>();
  const items = row.items.map(raw => {
    const item = exact(raw, ["kind", "id", "featured_until"]), until = timestamp(item.featured_until);
    const ref = {kind: item.kind, id: item.id} as FeaturedOfferRef, key = featuredOfferKey(ref);
    if (!validFeaturedRef(ref) || !wanted.has(key) || seen.has(key) || Date.parse(until) <= Date.parse(readAt)) fail();
    seen.add(key); return Object.freeze({...ref, featuredUntil: until});
  });
  return Object.freeze({items: Object.freeze(items), readAt});
}
