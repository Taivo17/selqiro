import { DISCOVERY_BATCH_SIZE } from "../../../shared/discovery/discoveryConstants";
import type { Language } from "../../../../lib/i18n/translations";
import { getCatalogTranslation, localeForLanguage } from "../../../../lib/i18n/useTranslation";
import { uiMessage } from "../../../../lib/i18n/interfaceMessage";
import { CATEGORY_TREE, getCategoryLabel } from "../../../../lib/categories";
import { horsePublicMessages } from "../../../../lib/i18n/catalogs/horsePublic";
import { isListingTransactionKind, type ListingTransactionKind } from "./listingOfferTerms";
import { HORSE_TYPES } from "../../horse-offer/model/publicHorse";
import { ITEM_CONDITIONS, PROPERTY_CONDITIONS, LISTING_CONDITIONS, isListingCondition,
  listingConditionLabel, type ListingCondition } from "./listingCondition";

export const PUBLIC_SEARCH_PAGE_SIZE = DISCOVERY_BATCH_SIZE;
export const PUBLIC_SEARCH_MAX_OFFSET = 100000;
export type SearchCondition = "" | ListingCondition;
export type PublicSearchFields = {
  query: string; category: string; subcategory: string; detailCategory: string;
  condition: SearchCondition; location: string; transactionKind: ListingTransactionKind | "";
};
export type PublicSearchInput = PublicSearchFields & { offset: number };
export const EMPTY_PUBLIC_SEARCH: PublicSearchInput = {
  query: "", category: "", subcategory: "", detailCategory: "",
  condition: "", location: "", transactionKind: "", offset: 0,
};
export type SearchCategory = { value: string; label: string; children?: readonly SearchCategory[] };
export const SEARCH_CATEGORIES: readonly SearchCategory[] = [...CATEGORY_TREE,
  { value: "horses", label: "Horses", children: HORSE_TYPES.map(value => ({ value, label: horsePublicMessages.en[value] })) }];
export const SEARCH_CONDITIONS = LISTING_CONDITIONS.map(value => ({ value, label: listingConditionLabel(value, "en") }));
export function searchConditionOptions(input: Pick<PublicSearchFields, "category" | "subcategory">): readonly ListingCondition[] {
  if (!input.category) return LISTING_CONDITIONS;
  if (input.category === "horses" || input.category === "real_estate" && input.subcategory === "land") return [];
  return input.category === "real_estate" ? PROPERTY_CONDITIONS : ITEM_CONDITIONS;
}
export const searchCategoryLabel = (node: SearchCategory, language: Language = "en") =>
  node.value === "horses" || HORSE_TYPES.includes(node.value as typeof HORSE_TYPES[number])
    ? getCatalogTranslation(language, horsePublicMessages, node.value as "horses" | typeof HORSE_TYPES[number])
    : getCategoryLabel(node.value, node.label, language);
export function searchConditionLabel(value: string | null | undefined, language: Language = "en"): string {
  return listingConditionLabel(value, language);
}
export function searchCategoryChildren(category: string, subcategory?: string): readonly SearchCategory[] {
  const children = SEARCH_CATEGORIES.find(n => n.value === category)?.children || [];
  return subcategory ? children.find(n => n.value === subcategory)?.children || [] : children;
}
export function publicSearchError(input: PublicSearchInput): string | null {
  if (input.transactionKind !== "" && !isListingTransactionKind(input.transactionKind))
    return uiMessage("this_link_contains_unsupported_or_duplicate_filters_start_your_search_again");
  if (input.category === "horses" && input.transactionKind !== "")
    return uiMessage("this_category_selection_is_unsupported_choose_the_category_again");
  if ([input.query, input.location].some(v => typeof v !== "string" || [...v].length > 160))
    return uiMessage("search_text_can_contain_up_to_160_characters");
  if (!Number.isInteger(input.offset) || input.offset < 0 || input.offset > PUBLIC_SEARCH_MAX_OFFSET)
    return uiMessage("this_result_page_is_unsupported_start_your_search_again");
  if (input.condition !== "" && !isListingCondition(input.condition)) return uiMessage("choose_a_supported_condition");
  if ((input.category && !SEARCH_CATEGORIES.some(n => n.value === input.category)) ||
      (input.subcategory && !searchCategoryChildren(input.category).some(n => n.value === input.subcategory)) ||
      (input.detailCategory && (!input.subcategory ||
        !searchCategoryChildren(input.category, input.subcategory).some(n => n.value === input.detailCategory))))
    return uiMessage("this_category_selection_is_unsupported_choose_the_category_again");
  return null;
}
export function changePublicSearch(input: PublicSearchInput, fields: Partial<PublicSearchFields>): PublicSearchInput {
  const next = {...input, ...fields, offset: 0};
  if (next.category === "horses") next.transactionKind = "";
  const categoryChanged = next.category !== input.category || next.subcategory !== input.subcategory
    || next.detailCategory !== input.detailCategory;
  if (categoryChanged && next.condition !== "" && !searchConditionOptions(next).includes(next.condition)) next.condition = "";
  return next;
}
export function publicSearchKey(input: PublicSearchInput): string {
  return JSON.stringify([input.query.trim(), input.category, input.subcategory, input.detailCategory,
    input.condition, input.location.trim(), input.transactionKind, input.offset]);
}
export function parsePublicSearch(params: URLSearchParams): { input: PublicSearchInput; error: string | null } {
  const scalar = (key: string) => params.get(key) || "";
  const rawOffset = scalar("offset");
  const input: PublicSearchInput = {
    query: scalar("q"), category: scalar("category"), subcategory: scalar("subcategory"),
    detailCategory: scalar("detail"), condition: scalar("condition") as SearchCondition,
    location: scalar("location"), transactionKind: scalar("transaction_kind") as ListingTransactionKind | "", offset: rawOffset === "" ? 0 : /^\d{1,6}$/.test(rawOffset) ? Number(rawOffset) : -1,
  };
  const keys = ["q", "category", "subcategory", "detail", "condition", "location", "transaction_kind", "offset"];
  const duplicate = keys.some(k => params.getAll(k).length > 1);
  const unsupported = ["min_price", "max_price", "price_min", "price_max", "currency", "radius", "purpose"]
    .some(k => params.has(k)) || (params.has("sort") && params.get("sort") !== "newest");
  return {input, error: duplicate || unsupported
    ? uiMessage("this_link_contains_unsupported_or_duplicate_filters_start_your_search_again")
    : publicSearchError(input)};
}
export function publicSearchUrl(input: PublicSearchInput): string {
  const params = new URLSearchParams();
  for (const [key, value] of [["q", input.query], ["category", input.category],
    ["subcategory", input.subcategory], ["detail", input.detailCategory],
    ["condition", input.condition], ["location", input.location], ["transaction_kind", input.transactionKind]] as const) {
    if (value) params.set(key, value);
  }
  if (input.offset) params.set("offset", String(input.offset));
  const search = params.toString();
  return "/v2/products" + (search ? "?" + search : "");
}
export const publicFilterCount = (input: PublicSearchFields) =>
  Number(Boolean(input.category)) + Number(Boolean(input.condition)) + Number(Boolean(input.location.trim())) + Number(Boolean(input.transactionKind));
export function publicCategoryPath(input: Pick<PublicSearchFields, "category" | "subcategory" | "detailCategory">, language: Language = "en"): string {
  let nodes = SEARCH_CATEGORIES;
  const labels: string[] = [];
  for (const value of [input.category, input.subcategory, input.detailCategory]) {
    const node = nodes.find(n => n.value === value);
    if (!node) break;
    labels.push(searchCategoryLabel(node, language)); nodes = node.children || [];
  }
  return labels.join(" › ");
}
export const formatSearchCount = (text: string, language: Language = "en") => /^\d+$/.test(text) ? BigInt(text).toLocaleString(localeForLanguage(language)) : text;
