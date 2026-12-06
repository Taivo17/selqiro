import { normalizeListingEditableBasics, type ListingEditableBasics, type ListingEditCommand } from "../../../entities/listing/model/listingEditCommand";
import { ListingEditError, type ListingEditKey, type ListingEditSnapshot } from "../../../entities/listing/model/listingEditSnapshot";
import { normalizeListingPriceForm } from "../../../entities/listing/model/listingPriceInput";
import { isListingConditionCompatible, isSelectableListingCondition } from "../../../entities/listing/model/listingCondition";
import { listingOfferTermsEqual, listingOfferTermsFromChoice, listingOfferTermsProblem,
  type ListingRentalPeriod, type ListingTransactionKind } from "../../../entities/listing/model/listingOfferTerms";
import { buildListingPriceDraft, getListingPriceDraftChange, selectListingPriceKind, type ListingPriceDraft } from "./listingPriceDraft";

export type ListingEditDraft = Readonly<ListingEditableBasics & {
  price: ListingPriceDraft; transactionKind: ListingTransactionKind | ""; rentalPeriod: ListingRentalPeriod | "";
}>;
export function buildListingEditDraft(snapshot: ListingEditSnapshot): ListingEditDraft {
  return Object.freeze({ title: snapshot.basics.title ?? "", description: snapshot.basics.description ?? "",
    condition: snapshot.basics.condition, price: Object.freeze(buildListingPriceDraft(snapshot.price)),
    transactionKind: snapshot.terms?.transaction_kind ?? "", rentalPeriod: snapshot.terms?.rental_period ?? "" });
}
export function listingEditDraftDirty(current: ListingEditDraft, initial: ListingEditDraft): boolean {
  return current.title !== initial.title || current.description !== initial.description || current.condition !== initial.condition
    || current.price.kind !== initial.price.kind || current.price.amountInput !== initial.price.amountInput
    || current.price.currencyInput !== initial.price.currencyInput || current.price.legacyText !== initial.price.legacyText
    || current.transactionKind !== initial.transactionKind || current.rentalPeriod !== initial.rentalPeriod;
}
/** A deliberate kind choice changes only dependent draft fields, never saved data. */
export function selectListingEditTransactionKind(draft: ListingEditDraft, kind: ListingTransactionKind | ""): ListingEditDraft {
  return Object.freeze({...draft, transactionKind: kind, rentalPeriod: kind === "rent" ? draft.rentalPeriod : "",
    price: Object.freeze(kind === "free_transfer" ? selectListingPriceKind(draft.price, "free")
      : kind !== "" && draft.price.kind === "free" ? selectListingPriceKind(draft.price, "unspecified") : draft.price)});
}
export function buildListingEditCommand(key: ListingEditKey, baseline: ListingEditSnapshot, draft: ListingEditDraft): ListingEditCommand {
  const basics = normalizeListingEditableBasics(draft);
  if (!isListingConditionCompatible(basics.condition, baseline.category_path)
    || basics.condition !== baseline.basics.condition && basics.condition !== null
      && !isSelectableListingCondition(basics.condition, baseline.category_path)) throw new ListingEditError("invalid");
  const priceChange = getListingPriceDraftChange(draft.price, buildListingPriceDraft(baseline.price));
  const terms = listingOfferTermsFromChoice(draft.transactionKind, draft.rentalPeriod);
  const termsChanged = !listingOfferTermsEqual(terms, baseline.terms);
  if (!priceChange.changed && !termsChanged) return Object.freeze({key, baseline, basics});
  if (draft.price.kind === null) throw new ListingEditError("invalid", "terms.price");
  if (terms === null && baseline.terms !== null) throw new ListingEditError("invalid", "terms.required");
  const price = priceChange.changed ? priceChange.price : normalizeListingPriceForm(draft.price.kind, draft.price.amountInput, draft.price.currencyInput);
  const problem = listingOfferTermsProblem(terms, price.kind, baseline.category_path, baseline.terms === null);
  if (problem) throw new ListingEditError("invalid", problem);
  return Object.freeze({ key, baseline, basics,
    priceChange: price, termsChange: terms });
}
