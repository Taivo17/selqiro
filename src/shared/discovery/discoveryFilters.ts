import { parsePublicSearch, type PublicSearchInput } from "../../entities/listing/model/publicSearch";
import { EMPTY_JOB_SEARCH, JOB_CATEGORIES, JOB_SEARCH_EMPLOYMENT_TYPES, JOB_WORKING_TIMES, JOB_WORKPLACES, type JobSearch } from "../../entities/job/model/types";
import type { DiscoveryView } from "./locationSearchResponse";

const text = (params: URLSearchParams, key: string, maximum: number) => {
  const value = params.get(key) ?? "";
  if (params.getAll(key).length > 1 || Array.from(value).length > maximum || /[\u0000-\u001f\u007f]/.test(value)) throw new Error("discovery_filter_invalid");
  return value;
};
function common(params: URLSearchParams): void {
  if (["offset", "cursor", "min_price", "max_price", "price_min", "price_max", "currency", "radius"].some(key => params.has(key))
    || params.has("sort") && params.get("sort") !== "newest") throw new Error("discovery_filter_invalid");
}
export function readMarketplaceDiscoveryFilters(params: URLSearchParams): {input: PublicSearchInput; error: boolean} {
  const clean = new URLSearchParams(params); clean.delete("location"); clean.delete("city");
  const parsed = parsePublicSearch(clean);
  try {common(params); text(params, "q", 160); return {input: parsed.input, error: !!parsed.error};}
  catch {return {input: parsed.input, error: true};}
}
export type ServiceDiscoverySearch = Readonly<{query: string; category: string; subcategory: string}>;
export function readServiceDiscoveryFilters(params: URLSearchParams): {input: ServiceDiscoverySearch; error: boolean} {
  try {
    common(params);
    const input = {query: text(params, "q", 200), category: text(params, "category", 120), subcategory: text(params, "subcategory", 160)};
    if (input.subcategory && !input.category) throw new Error("discovery_filter_invalid");
    return {input, error: false};
  } catch {return {input: {query: params.get("q")?.slice(0, 200) ?? "", category: "", subcategory: ""}, error: true};}
}
export function readJobDiscoveryFilters(params: URLSearchParams): {input: JobSearch; view: DiscoveryView; error: boolean} {
  try {
    common(params);
    const choice = <T extends string>(key: string, values: readonly T[]): T | null => {
      const value = text(params, key, 80); if (value && !values.includes(value as T)) throw new Error("discovery_filter_invalid");
      return value as T || null;
    };
    const rawView = text(params, "view", 12), workplaceType = choice("workplace", JOB_WORKPLACES);
    if (rawView && !["local", "remote"].includes(rawView)) throw new Error("discovery_filter_invalid");
    const view = (rawView || (workplaceType === "remote" ? "remote" : "local")) as DiscoveryView;
    if (view === "remote" && workplaceType && workplaceType !== "remote" || view === "local" && workplaceType === "remote") throw new Error("discovery_filter_invalid");
    const employmentType = choice("employment", JOB_SEARCH_EMPLOYMENT_TYPES), workingTime = choice("hours", JOB_WORKING_TIMES);
    if (employmentType === "task" && workingTime !== null) throw new Error("discovery_filter_invalid");
    return {input: {...EMPTY_JOB_SEARCH, query: text(params, "q", 200), category: choice("category", JOB_CATEGORIES),
      workplaceType: view === "remote" ? "remote" : workplaceType, employmentType, workingTime}, view, error: false};
  } catch {return {input: {...EMPTY_JOB_SEARCH, query: params.get("q")?.slice(0, 200) ?? ""}, view: "local", error: true};}
}
