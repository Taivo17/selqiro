import { normalizeListingPriceForm, type ListingPriceInput, type ListingPriceKind } from "../../../entities/listing/model/listingPriceInput";

/** Seed only from the authoritative owner-detail snapshot, never a list excerpt.
 * This seed is already parsed by the reader. Input-currency eligibility must not
 * invalidate an unchanged historical price or an unrelated title edit. */
export type ListingPriceSeed =
  | { kind: null; legacy_text: string | null }
  | { kind: "fixed"; amount: string; currency: string }
  | { kind: "free" | "negotiable" | "unspecified"; amount: null; currency: null };
export type ListingPriceDraft = Readonly<{
  kind: ListingPriceKind | null;
  amountInput: string;
  currencyInput: string;
  /** Local form memory only; never included in the edit command's canonical price. */
  retainedCurrencyInput?: string;
  legacyText: string | null;
}>;
export type ListingPriceDraftChange =
  | { changed: false }
  | { changed: true; price: ListingPriceInput };

export function buildListingPriceDraft(seed: ListingPriceSeed): ListingPriceDraft {
  if (seed.kind === null) return { kind: null, amountInput: "", currencyInput: "", retainedCurrencyInput: "", legacyText: seed.legacy_text };
  return {
    kind: seed.kind,
    amountInput: seed.kind === "fixed" ? seed.amount : "",
    currencyInput: seed.kind === "fixed" ? seed.currency : "",
    retainedCurrencyInput: seed.kind === "fixed" ? seed.currency : "",
    legacyText: null,
  };
}

/** Hide irrelevant inputs, retaining only this draft's currency for a later fixed price. */
export function selectListingPriceKind(draft: ListingPriceDraft, kind: ListingPriceKind): ListingPriceDraft {
  // A deliberately empty active field must also replace any older retained currency.
  const currency = draft.kind === "fixed" ? draft.currencyInput : draft.retainedCurrencyInput ?? "";
  return { ...draft, kind,
    amountInput: kind === "fixed" ? draft.amountInput : "",
    currencyInput: kind === "fixed" ? currency : "", retainedCurrencyInput: currency };
}

/** Only a value result: does not fetch, save, supply a revision or retry a conflict. */
export function getListingPriceDraftChange(
  current: ListingPriceDraft, initial: ListingPriceDraft,
): ListingPriceDraftChange {
  if (current.legacyText !== initial.legacyText) {
    throw new Error("chooseNewPriceKind");
  }
  if (current.kind === initial.kind && current.amountInput === initial.amountInput &&
      current.currencyInput === initial.currencyInput) return { changed: false };
  if (current.kind === null) throw new Error("legacyPriceNeedsKind");
  return { changed: true, price: normalizeListingPriceForm(current.kind, current.amountInput, current.currencyInput) };
}
