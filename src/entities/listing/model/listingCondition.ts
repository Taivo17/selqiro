import type { Language } from "../../../../lib/i18n/translations";
import { getCatalogTranslation, type MessageCatalog } from "../../../../lib/i18n/useTranslation";

export const ITEM_CONDITIONS = ["new", "used", "damaged"] as const;
export const PROPERTY_CONDITIONS = ["property_new", "property_renovated", "property_good",
  "property_needs_refresh", "property_needs_renovation", "property_unfinished"] as const;
export const LISTING_CONDITIONS = [...ITEM_CONDITIONS, ...PROPERTY_CONDITIONS] as const;
export type ListingCondition = typeof LISTING_CONDITIONS[number];
export type ListingConditionFamily = "item" | "property" | "land";

const BUILDING_CATEGORIES: ReadonlySet<string> = new Set([
  "apartments", "houses", "commercial_property", "garages", "vacation_property",
]);
const ALL: ReadonlySet<string> = new Set(LISTING_CONDITIONS);
const ITEMS: ReadonlySet<string> = new Set(ITEM_CONDITIONS);
const PROPERTY: ReadonlySet<string> = new Set(PROPERTY_CONDITIONS);
const NONE: readonly ListingCondition[] = Object.freeze([]);

/** Category ancestry is part of the meaning; a matching leaf name is insufficient. */
export function listingConditionFamily(categoryPath: readonly string[]): ListingConditionFamily {
  if (categoryPath.length === 2 && categoryPath[0] === "real_estate") {
    if (categoryPath[1] === "land") return "land";
    if (BUILDING_CATEGORIES.has(categoryPath[1])) return "property";
  }
  return "item";
}
/** Choices for a newly authored selection. Historical broad values are retained separately. */
export function listingConditionOptions(categoryPath: readonly string[]): readonly ListingCondition[] {
  const family = listingConditionFamily(categoryPath);
  return family === "land" ? NONE : family === "property" ? PROPERTY_CONDITIONS : ITEM_CONDITIONS;
}
export function isListingCondition(value: unknown): value is ListingCondition {
  return typeof value === "string" && ALL.has(value);
}
/** Historical generic and nullable values remain saveable without inventing property facts.
 * Newly added property codes require an exact building category leaf. */
export function isListingConditionCompatible(value: unknown, categoryPath: readonly string[]): boolean {
  return value === null || typeof value === "string" && (ITEMS.has(value)
    || PROPERTY.has(value) && listingConditionFamily(categoryPath) === "property");
}
/** Old canonical payloads retain the same normalization. New creation may omit condition
 * only for land; the existing taxonomy validator still proves the full creation path. */
export function isListingCreationCondition(value: unknown, categoryPath: readonly string[]): boolean {
  return isListingConditionCompatible(value, categoryPath)
    && (value !== null || listingConditionFamily(categoryPath) === "land");
}
export function isSelectableListingCondition(value: unknown, categoryPath: readonly string[]): value is ListingCondition {
  return isListingCondition(value) && listingConditionOptions(categoryPath).includes(value);
}

const messages = {
  en: { new: "New", used: "Used", damaged: "Damaged / needs repair",
    property_new: "New / new development", property_renovated: "Renovated", property_good: "Good condition",
    property_needs_refresh: "Needs refreshing", property_needs_renovation: "Needs renovation", property_unfinished: "Unfinished construction" },
  et: { new: "Uus", used: "Kasutatud", damaged: "Vigane / parandamist vajav",
    property_new: "Uus / uusarendus", property_renovated: "Renoveeritud", property_good: "Heas seisukorras",
    property_needs_refresh: "Vajab värskendamist", property_needs_renovation: "Vajab renoveerimist", property_unfinished: "Pooleliolev ehitus" },
} as const satisfies MessageCatalog;
export function listingConditionLabel(value: string | null | undefined, language: Language = "en"): string {
  return isListingCondition(value) ? getCatalogTranslation(language, messages, value) : value ?? "";
}
