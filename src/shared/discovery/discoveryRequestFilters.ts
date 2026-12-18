import { publicSearchError, type PublicSearchInput } from "../../entities/listing/model/publicSearch";
import type { JobSearch } from "../../entities/job/model/types";
import type { ServiceDiscoverySearch } from "./discoveryFilters";
import type { DiscoveryView } from "./locationSearchResponse";

/** Ordinary results and featured reads submit the same domain filter contract. */
export function marketplaceRequestFilters(input: PublicSearchInput) {
  if (publicSearchError(input) || input.offset !== 0 || input.location) throw new Error("location_search_invalid");
  return {query: input.query.trim(), category: input.category || null, subcategory: input.subcategory || null,
    detail_category: input.detailCategory || null, condition: input.condition || null, transaction_kind: input.transactionKind || null};
}
export function serviceRequestFilters(input: ServiceDiscoverySearch) {
  if (input.query.length > 200 || input.category.length > 120 || input.subcategory.length > 160 || input.subcategory && !input.category) throw new Error("location_search_invalid");
  return {query: input.query.trim(), category: input.category || null, subcategory: input.subcategory || null};
}
export function jobRequestFilters(input: JobSearch, view: DiscoveryView) {
  return {query: input.query.trim(), category: input.category, workplace_type: view === "remote" ? "remote" : input.workplaceType,
    employment_type: input.employmentType, working_time: input.workingTime, view};
}
