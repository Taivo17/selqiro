import { CATEGORY_TREE } from "../../../../lib/categories";
import type { ListingPriceKind } from "./listingPriceInput";
import rentalPolicy from "./listingRentalPolicy.json";

export const LISTING_TRANSACTION_KINDS = ["sale", "wanted", "free_transfer", "rent"] as const;
export const LISTING_RENTAL_PERIODS = ["hour", "day", "week", "month", "year"] as const;
export type ListingTransactionKind = typeof LISTING_TRANSACTION_KINDS[number];
export type ListingRentalPeriod = typeof LISTING_RENTAL_PERIODS[number];
export type ListingOfferTerms = Readonly<{
  version: 1;
  transaction_kind: ListingTransactionKind;
  rental_period: ListingRentalPeriod | null;
}>;
export type ListingOfferTermsProblem = "terms.required" | "terms.invalid" | "terms.price"
  | "terms.rentalPeriod" | "terms.rentalCategory";

export function isListingTransactionKind(value: unknown): value is ListingTransactionKind {
  return typeof value === "string" && (LISTING_TRANSACTION_KINDS as readonly string[]).includes(value);
}
export function isListingRentalPeriod(value: unknown): value is ListingRentalPeriod {
  return typeof value === "string" && (LISTING_RENTAL_PERIODS as readonly string[]).includes(value);
}

/** Copy only own data properties so a submitted form cannot change across awaits. */
export function parseListingOfferTerms(value: unknown): ListingOfferTerms {
  if (!value || typeof value !== "object" || Array.isArray(value)
    || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) throw new Error("terms.invalid");
  const fields = Object.getOwnPropertyDescriptors(value);
  const keys = ["version", "transaction_kind", "rental_period"];
  if (Reflect.ownKeys(value).length !== keys.length || keys.some(k => !fields[k] || !("value" in fields[k]))) {
    throw new Error("terms.invalid");
  }
  const version = fields.version.value, kind = fields.transaction_kind.value, period = fields.rental_period.value;
  if (version !== 1 || !isListingTransactionKind(kind) || !(period === null || isListingRentalPeriod(period))
    || kind !== "rent" && period !== null) throw new Error("terms.invalid");
  return Object.freeze({version: 1, transaction_kind: kind, rental_period: period});
}

/** Null is the authoritative absence of historical terms, never inferred sale/free. */
export function readListingOfferTerms(value: unknown): ListingOfferTerms | null {
  return value === null ? null : parseListingOfferTerms(value);
}
export function listingOfferTermsEqual(a: ListingOfferTerms | null, b: ListingOfferTerms | null): boolean {
  return a === null || b === null ? a === b
    : a.version === b.version && a.transaction_kind === b.transaction_kind && a.rental_period === b.rental_period;
}

type CategoryNode = Readonly<{value: string; children?: readonly CategoryNode[]}>;

/** Current ordinary registry, full ancestry. Mixed home/garden parent is not an allowed rental path. */
export function listingRentalCategoryAllowed(path: readonly string[]): boolean {
  if (!Array.isArray(path) || path.length < 1 || path.length > 3) return false;
  let choices: readonly CategoryNode[] = CATEGORY_TREE;
  for (const part of path) {
    const node: CategoryNode | undefined = typeof part === "string" ? choices.find(v => v.value === part) : undefined;
    if (!node) return false;
    choices = node.children ?? [];
  }
  return rentalPolicy.version === 1 && rentalPolicy.allowed_path_prefixes.some(prefix =>
    path.length >= prefix.length && prefix.every((part, index) => path[index] === part));
}

/** Money parsing remains in the existing exact-decimal price module. */
export function listingOfferTermsProblem(
  terms: ListingOfferTerms | null, priceKind: ListingPriceKind | null,
  categoryPath: readonly string[], allowUnknown = false,
): ListingOfferTermsProblem | null {
  if (terms === null) return allowUnknown ? null : "terms.required";
  try { parseListingOfferTerms(terms); } catch { return "terms.invalid"; }
  if (terms.transaction_kind === "free_transfer") return priceKind === "free" ? null : "terms.price";
  if (priceKind === null || priceKind === "free") return "terms.price";
  if (terms.transaction_kind === "rent") {
    if (!listingRentalCategoryAllowed(categoryPath)) return "terms.rentalCategory";
    if (priceKind === "fixed" && terms.rental_period === null) return "terms.rentalPeriod";
  }
  return null;
}

export function listingOfferTermsFromChoice(
  kind: ListingTransactionKind | "", period: ListingRentalPeriod | "",
): ListingOfferTerms | null {
  if (kind === "") return null;
  return parseListingOfferTerms({version: 1, transaction_kind: kind, rental_period: period || null});
}
