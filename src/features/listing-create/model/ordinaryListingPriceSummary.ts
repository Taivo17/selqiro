import type { Language } from "../../../../lib/i18n/translations";
import type { ListingPriceInput } from "../../../entities/listing/model/listingPriceInput";
import type { ListingOfferTerms } from "../../../entities/listing/model/listingOfferTerms";
import { getListingPriceDisplay } from "../../../entities/listing/model/priceDisplay";
import { purposeAwareListingPrice } from "../../../entities/listing/model/listingOfferPresentation";

export function ordinaryListingPriceSummary(price: ListingPriceInput, terms: ListingOfferTerms | null, language: Language): string {
  const display = price.kind === "fixed" ? getListingPriceDisplay({priceAmount: price.amount, currency: price.currency})
    : {priceLabel: "", priceLabelKey: price.kind === "unspecified" ? "ask_price" as const : price.kind};
  return purposeAwareListingPrice(display, terms, language).priceLabel;
}
