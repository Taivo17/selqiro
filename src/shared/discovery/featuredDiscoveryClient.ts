import { supabaseBrowserClient } from "../supabase/browserClient";
import type { PublicSearchInput } from "../../entities/listing/model/publicSearch";
import { parsePublicMarketplaceCard } from "../../entities/listing/model/publicRead/publicMarketplace";
import { parsePublicService } from "../../entities/service/model/publicService";
import { parsePublicJob } from "../../entities/job/model/jobParsers";
import type { JobSearch } from "../../entities/job/model/types";
import type { DiscoveryLocation } from "./discoveryLocation";
import type { ServiceDiscoverySearch } from "./discoveryFilters";
import { marketplaceRequestFilters, serviceRequestFilters, jobRequestFilters } from "./discoveryRequestFilters";
import { locationSearchContext, parseDiscoveryCursor, type DiscoveryCursor, type DiscoveryScope, type DiscoveryView } from "./locationSearchResponse";
import { parseFeaturedPage, parseFeaturedStatus, type FeaturedOfferRef } from "./featuredDiscoveryResponse";

export type FeaturedQuery<Card> = Readonly<{scope: DiscoveryScope; location: DiscoveryLocation; view: DiscoveryView;
  filters: () => object; parseCard: (value: unknown, readAt: string) => Card; offerRef: (card: Card) => FeaturedOfferRef;
  validUntil?: (card: Card) => string}>;
export function marketplaceFeaturedQuery(input: PublicSearchInput, location: DiscoveryLocation): FeaturedQuery<ReturnType<typeof parsePublicMarketplaceCard>> {
  return {scope: "marketplace", location, view: "local", filters: () => marketplaceRequestFilters(input), parseCard: parsePublicMarketplaceCard,
    offerRef: card => ({kind: card.contentType === "horse_offer" ? "horse_offer" : "listing", id: card.id})};
}
export function serviceFeaturedQuery(input: ServiceDiscoverySearch, location: DiscoveryLocation): FeaturedQuery<NonNullable<ReturnType<typeof parsePublicService>>> {
  return {scope: "services", location, view: "local", filters: () => serviceRequestFilters(input),
    parseCard: value => {const card = parsePublicService(value); if (!card) throw new Error("featured_response_invalid"); return card;},
    offerRef: card => ({kind: "service", id: card.id})};
}
export function jobFeaturedQuery(input: JobSearch, location: DiscoveryLocation, view: DiscoveryView): FeaturedQuery<ReturnType<typeof parsePublicJob>> {
  return {scope: "jobs", location: view === "remote" ? {...location, centerId: null} : location, view, filters: () => jobRequestFilters(input, view),
    parseCard: (value, readAt) => {const card = parsePublicJob(value);
      if (Date.parse(card.active_until) <= Date.parse(readAt) || (view === "remote" ? card.content.workplaceType !== "remote" : card.content.workplaceType === "remote")) throw new Error("featured_response_invalid");
      return card;}, offerRef: card => ({kind: "job", id: card.content_id}), validUntil: card => card.active_until};
}
function args<Card>(query: FeaturedQuery<Card>) {
  locationSearchContext({...query, limit: 15});
  return {p_scope: query.scope, p_country_code: query.location.countryCode, p_center_id: query.location.centerId, p_filters: query.filters()};
}
export async function readFeaturedOffers<Card>(query: FeaturedQuery<Card>, seed: string, limit: number, cursor: DiscoveryCursor | null, signal: AbortSignal) {
  parseDiscoveryCursor(cursor);
  if (signal.aborted) throw new Error("featured_cancelled");
  const {data, error} = await supabaseBrowserClient.rpc("search_public_featured_discovery_v1", {...args(query), p_visit_seed: seed,
    p_result_limit: limit, p_cursor: cursor}).abortSignal(signal);
  if (error || signal.aborted) throw new Error("featured_unavailable");
  const page = parseFeaturedPage(data, {...query, seed, limit}, query.parseCard, query.offerRef);
  if (!query.validUntil) return page;
  const validUntil = query.validUntil;
  return {...page, items: page.items.map(item => {
    const sourceUntil = validUntil(item.card);
    return Date.parse(sourceUntil) < Date.parse(item.featuredUntil) ? {...item, featuredUntil: sourceUntil} : item;
  })};
}
export async function readFeaturedStatuses<Card>(query: FeaturedQuery<Card>, refs: readonly FeaturedOfferRef[], signal: AbortSignal) {
  if (signal.aborted || refs.length > 60) throw new Error("featured_cancelled");
  const {data, error} = await supabaseBrowserClient.rpc("get_public_featured_discovery_status_v1", {...args(query), p_offer_refs: refs}).abortSignal(signal);
  if (error || signal.aborted) throw new Error("featured_unavailable");
  return parseFeaturedStatus(data, {...query, limit: 15}, refs);
}
export async function recordFeaturedImpression(token: string): Promise<void> {
  if (typeof token !== "string" || token.length < 20 || token.length > 16384) return;
  // Reporting never blocks navigation, retries, or charges the owner.
  try {await supabaseBrowserClient.rpc("record_featured_impression_v1", {p_token: token});} catch { /* Optional aggregate measurement. */ }
}
