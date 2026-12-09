import { supabaseBrowserClient } from "../supabase/browserClient";
import { publicSearchError, type PublicSearchInput } from "../../entities/listing/model/publicSearch";
import { parsePublicMarketplaceCard } from "../../entities/listing/model/publicRead/publicMarketplace";
import { parsePublicService } from "../../entities/service/model/publicService";
import { parsePublicJob } from "../../entities/job/model/jobParsers";
import type { JobSearch } from "../../entities/job/model/types";
import type { DiscoveryLocation } from "./discoveryLocation";
import { DISCOVERY_BATCH_SIZE } from "./discoveryConstants";
import { locationSearchContext, parseDiscoveryCursor, parseLocationSearchPage, type DiscoveryCursor, type DiscoveryScope, type DiscoveryView } from "./locationSearchResponse";
import type { ServiceDiscoverySearch } from "./discoveryFilters";

const limit = DISCOVERY_BATCH_SIZE;
async function read(scope: DiscoveryScope, location: DiscoveryLocation, view: DiscoveryView, filters: object, cursor: DiscoveryCursor | null, signal: AbortSignal) {
  locationSearchContext({scope, location, view, limit}); parseDiscoveryCursor(cursor);
  if (signal.aborted) throw new Error("location_search_cancelled");
  const names = {marketplace: "search_public_marketplace_location_v1", services: "search_public_services_location_v1", jobs: "search_public_jobs_location_v1"};
  const {data, error} = await supabaseBrowserClient.rpc(names[scope], {p_country_code: location.countryCode, p_center_id: location.centerId,
    p_filters: filters, p_result_limit: limit, p_cursor: cursor}).abortSignal(signal);
  if (error || signal.aborted) throw new Error("location_search_unavailable");
  return data;
}
export async function searchMarketplaceByLocation(input: PublicSearchInput, location: DiscoveryLocation, cursor: DiscoveryCursor | null, signal: AbortSignal) {
  if (publicSearchError(input) || input.offset !== 0 || input.location) throw new Error("location_search_invalid");
  const filters = {query: input.query.trim(), category: input.category || null, subcategory: input.subcategory || null,
    detail_category: input.detailCategory || null, condition: input.condition || null, transaction_kind: input.transactionKind || null};
  return parseLocationSearchPage(await read("marketplace", location, "local", filters, cursor, signal),
    {scope: "marketplace", location, view: "local", limit}, parsePublicMarketplaceCard, card => `${card.contentType}:${card.id}`);
}
export async function searchServicesByLocation(input: ServiceDiscoverySearch, location: DiscoveryLocation, cursor: DiscoveryCursor | null, signal: AbortSignal) {
  if (input.query.length > 200 || input.category.length > 120 || input.subcategory.length > 160 || input.subcategory && !input.category) throw new Error("location_search_invalid");
  const filters = {query: input.query.trim(), category: input.category || null, subcategory: input.subcategory || null};
  return parseLocationSearchPage(await read("services", location, "local", filters, cursor, signal),
    {scope: "services", location, view: "local", limit}, value => {const card = parsePublicService(value); if (!card) throw new Error("location_search_invalid"); return card;}, card => card.id);
}
const stamp = (value: string) => value.replace(/(?:Z|\+00:00)$/, "").split(".").map((part, i) => i ? part.padEnd(6, "0") : part).join(".") + (value.includes(".") ? "" : ".000000");
export async function searchJobsByLocation(input: JobSearch, location: DiscoveryLocation, view: DiscoveryView, cursor: DiscoveryCursor | null, signal: AbortSignal) {
  const effective = view === "remote" ? {...location, centerId: null} : location;
  const filters = {query: input.query.trim(), category: input.category, workplace_type: view === "remote" ? "remote" : input.workplaceType,
    employment_type: input.employmentType, working_time: input.workingTime, view};
  return parseLocationSearchPage(await read("jobs", effective, view, filters, cursor, signal), {scope: "jobs", location: effective, view, limit},
    (value, readAt) => {const card = parsePublicJob(value);
      if (stamp(card.active_until) <= stamp(readAt) || (view === "remote" ? card.content.workplaceType !== "remote" : card.content.workplaceType === "remote")) throw new Error("location_search_invalid");
      return card;}, card => card.content_id);
}
