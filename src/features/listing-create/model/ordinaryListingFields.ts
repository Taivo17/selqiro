import { CATEGORY_TREE } from "../../../../lib/categories";
import type { CategoryField } from "../../../../lib/categoryFields";
import { listingDetailFields } from "../../../entities/listing/model/listingDetailFields";
import type { ListingPriceKind } from "../../../entities/listing/model/listingPriceInput";
import { isSelectableListingCondition, type ListingCondition } from "../../../entities/listing/model/listingCondition";
import { isListingTransactionKind, isListingRentalPeriod, listingOfferTermsFromChoice, listingOfferTermsProblem,
  type ListingTransactionKind, type ListingRentalPeriod, type ListingOfferTerms } from "../../../entities/listing/model/listingOfferTerms";

export type OrdinaryCategoryNode = Readonly<{
  value: string; label: string; children?: readonly OrdinaryCategoryNode[];
}>;
export type OrdinaryListingFieldState = Readonly<{
  categoryPath: readonly string[];
  transactionKind: ListingTransactionKind | "";
  rentalPeriod: ListingRentalPeriod | "";
  condition: "" | ListingCondition;
  priceKind: ListingPriceKind;
  amountInput: string;
  currencyInput: string;
  /** Local form memory while price fields are hidden; never part of a saved price. */
  retainedCurrencyInput?: string;
  country: string;
  city: string;
  detailValues: Readonly<Record<string, string>>;
}>;
export const ORDINARY_CATEGORY_TREE: readonly OrdinaryCategoryNode[] = CATEGORY_TREE;
export function createOrdinaryListingFieldState(): OrdinaryListingFieldState {
  return { categoryPath: [], transactionKind: "", rentalPeriod: "", condition: "", priceKind: "fixed", amountInput: "",
    currencyInput: "", retainedCurrencyInput: "", country: "", city: "", detailValues: {} };
}

/** Full ancestry, not a globally matched leaf ID. Empty/inconsistent paths fail closed. */
export function ordinaryCategoryNodes(path: readonly string[]): readonly OrdinaryCategoryNode[] | null {
  if (!Array.isArray(path) || path.length < 1 || path.length > 3) return null;
  let options = ORDINARY_CATEGORY_TREE;
  const nodes: OrdinaryCategoryNode[] = [];
  for (const value of path) {
    if (typeof value !== "string") return null;
    const found = options.find(node => node.value === value);
    if (!found) return null;
    nodes.push(found); options = found.children ?? [];
  }
  return nodes;
}
export function ordinaryCategoryIsComplete(path: readonly string[]): boolean {
  const nodes = ordinaryCategoryNodes(path);
  return nodes !== null && !(nodes[nodes.length - 1].children?.length);
}

/** Existing registry, with the common condition shown only once in basic fields. */
export function ordinaryDetailFields(path: readonly string[]): readonly CategoryField[] {
  return listingDetailFields(path);
}

/** The caller confirms discarding entered details before invoking this reducer. */
export function selectOrdinaryCategory(
  state: OrdinaryListingFieldState, level: number, value: string,
): OrdinaryListingFieldState {
  if (!Number.isInteger(level) || level < 0 || level > 2 || level > state.categoryPath.length) {
    throw new Error("input.categoryLevel");
  }
  if (state.categoryPath[level] === value || (value === "" && level === state.categoryPath.length)) return state;
  const categoryPath = [...state.categoryPath.slice(0, level), ...(value ? [value] : [])];
  if (categoryPath.length && !ordinaryCategoryNodes(categoryPath)) throw new Error("input.categoryPath");
  // Do not carry a field such as 'type' between unrelated category meanings.
  return { ...state, categoryPath, detailValues: {},
    condition: isSelectableListingCondition(state.condition, categoryPath) ? state.condition : "" };
}
export function selectOrdinaryPriceKind(
  state: OrdinaryListingFieldState, priceKind: ListingPriceKind,
): OrdinaryListingFieldState {
  if (!["fixed", "free", "negotiable", "unspecified"].includes(priceKind)) throw new Error("price.kind");
  if ((state.transactionKind === "free_transfer") !== (priceKind === "free")) throw new Error("terms.price");
  // The active fixed-price field wins even when deliberately cleared. No amount is remembered.
  const currency = state.priceKind === "fixed" ? state.currencyInput : state.retainedCurrencyInput ?? "";
  return { ...state, priceKind,
    amountInput: priceKind === "fixed" ? state.amountInput : "",
    currencyInput: priceKind === "fixed" ? currency : "", retainedCurrencyInput: currency };
}
export function selectOrdinaryTransactionKind(
  state: OrdinaryListingFieldState, transactionKind: ListingTransactionKind | "",
): OrdinaryListingFieldState {
  if (transactionKind !== "" && !isListingTransactionKind(transactionKind)) throw new Error("terms.invalid");
  if (transactionKind === state.transactionKind) return state;
  const free = transactionKind === "free_transfer";
  return selectOrdinaryPriceKind({...state, transactionKind,
    rentalPeriod: transactionKind === "rent" ? state.rentalPeriod : "",
    amountInput: free || state.priceKind === "free" ? "" : state.amountInput},
  free ? "free" : state.priceKind === "free" ? "fixed" : state.priceKind);
}
export function selectOrdinaryRentalPeriod(
  state: OrdinaryListingFieldState, rentalPeriod: ListingRentalPeriod | "",
): OrdinaryListingFieldState {
  if (state.transactionKind !== "rent" || rentalPeriod !== "" && !isListingRentalPeriod(rentalPeriod))
    throw new Error("terms.invalid");
  return {...state, rentalPeriod};
}
/** Terms are a separate attachment; the canonical listing payload keeps its existing seven keys. */
export function buildOrdinaryListingTerms(state: OrdinaryListingFieldState): ListingOfferTerms {
  const terms = listingOfferTermsFromChoice(state.transactionKind, state.rentalPeriod);
  const problem = listingOfferTermsProblem(terms, state.priceKind, state.categoryPath);
  if (problem || !terms) throw new Error(problem ?? "terms.required");
  return terms;
}
export function setOrdinaryDetail(
  state: OrdinaryListingFieldState, key: string, value: string,
): OrdinaryListingFieldState {
  if (!ordinaryDetailFields(state.categoryPath).some(field => field.key === key) || typeof value !== "string") {
    throw new Error("input.detailCategory");
  }
  return { ...state, detailValues: { ...state.detailValues, [key]: value } };
}
