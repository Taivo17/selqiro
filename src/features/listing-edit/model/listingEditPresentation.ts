import type { ListingEditPrice } from "../../../entities/listing/model/listingEditSnapshot";
import { getListingPriceDisplay, type ListingPriceDisplay } from "../../../entities/listing/model/priceDisplay";

/** Review uses authoritative structured money. It never interprets the transaction kind from a label. */
export function listingEditPriceDisplay(price: ListingEditPrice): ListingPriceDisplay {
  if (price.kind === null) return getListingPriceDisplay({price: price.legacy_text});
  if (price.kind === "fixed") return getListingPriceDisplay({priceAmount: price.amount, currency: price.currency});
  return {priceLabel: "", priceNote: null, priceLabelKey: price.kind === "unspecified" ? "ask_price" : price.kind};
}
