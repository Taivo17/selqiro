import { readListingOfferTerms, type ListingOfferTerms } from "../listingOfferTerms";
import { ensure, type PriceRead } from "./priceRead";

/** Closed read tuple. No inference for historical rows and no formatted-money parsing. */
export function readPublicListingTerms(value: unknown, price: PriceRead): ListingOfferTerms | null {
  const terms = readListingOfferTerms(value);
  if (terms === null) return null;
  ensure(price.kind !== null);
  ensure(terms.transaction_kind === "free_transfer" ? price.kind === "free" : price.kind !== "free");
  ensure(terms.transaction_kind !== "rent" || price.kind !== "fixed" || terms.rental_period !== null);
  return terms;
}
