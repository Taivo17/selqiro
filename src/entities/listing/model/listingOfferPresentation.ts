import type { Language } from "../../../../lib/i18n/translations";
import { getCatalogTranslation, type MessageCatalog } from "../../../../lib/i18n/useTranslation";
import { localizeListingPrice, type ListingPriceDisplay } from "./priceDisplay";
import { listingTransactionKindLabel as transactionLabel, listingRentalPeriodLabel as rentalLabel } from "./listingOfferTermsMessages";
import type { ListingOfferTerms, ListingRentalPeriod, ListingTransactionKind } from "./listingOfferTerms";

export const listingOfferMessages = {
  en: {
    all_transaction_kinds: "All transaction types", remove_transaction_kind: "Remove transaction type",
    budget: "Budget up to {amount}", budget_negotiable: "Budget negotiable", budget_unspecified: "Ask about budget",
    closed_sale: "Sold", closed_wanted: "Found", closed_free_transfer: "Transferred", closed_rent: "Closed",
    closed: "Closed", advertiser: "Advertiser", buyer: "Buyer",
    contact_advertiser: "Contact the advertiser", sign_in_advertiser: "Sign in to contact the advertiser",
    contact_buyer: "Contact the buyer", sign_in_buyer: "Sign in to contact the buyer",
    portal_unavailable: "The portal is temporarily unavailable. Reload the page to try again.", reload: "Reload the page",
  },
  et: {
    all_transaction_kinds: "Kõik tehingu liigid", remove_transaction_kind: "Eemalda tehingu liik",
    budget: "Eelarve kuni {amount}", budget_negotiable: "Eelarve kokkuleppel", budget_unspecified: "Küsi eelarvet",
    closed_sale: "Müüdud", closed_wanted: "Leitud", closed_free_transfer: "Üle antud", closed_rent: "Lõpetatud",
    closed: "Lõpetatud", advertiser: "Avaldaja", buyer: "Ostja",
    contact_advertiser: "Võta avaldajaga ühendust", sign_in_advertiser: "Logi sisse, et avaldajaga ühendust võtta",
    contact_buyer: "Võta ostjaga ühendust", sign_in_buyer: "Logi sisse, et ostjaga ühendust võtta",
    portal_unavailable: "Portaal pole hetkel kättesaadav. Proovi leht uuesti laadida.", reload: "Laadi leht uuesti",
  },
} as const satisfies MessageCatalog;

export const listingTransactionKindLabel = (kind: ListingTransactionKind, language: Language = "en") =>
  transactionLabel(language, kind);
export const listingRentalPeriodLabel = (period: ListingRentalPeriod, language: Language = "en") =>
  rentalLabel(language, period).toLowerCase();

/** Display only. The canonical amount/currency remain unchanged and are never parsed from labels. */
export function purposeAwareListingPrice(
  price: Pick<ListingPriceDisplay, "priceLabel"> & Partial<Omit<ListingPriceDisplay, "priceLabel">>,
  terms: ListingOfferTerms | null | undefined, language: Language = "en",
): ListingPriceDisplay {
  const shown = localizeListingPrice(price, language);
  if (!terms) return shown;
  if (terms.transaction_kind === "wanted") {
    return {...shown, priceLabel: price.priceLabelKey === "ask_price"
      ? getCatalogTranslation(language, listingOfferMessages, "budget_unspecified")
      : price.priceLabelKey === "negotiable"
        ? getCatalogTranslation(language, listingOfferMessages, "budget_negotiable")
        : getCatalogTranslation(language, listingOfferMessages, "budget", {amount: shown.priceLabel})};
  }
  if (terms.transaction_kind === "rent" && terms.rental_period) {
    return {...shown, priceLabel: `${shown.priceLabel} / ${listingRentalPeriodLabel(terms.rental_period, language)}`};
  }
  return shown;
}
export function listingClosedLabel(terms: ListingOfferTerms | null | undefined, language: Language = "en"): string {
  return getCatalogTranslation(language, listingOfferMessages, terms ? `closed_${terms.transaction_kind}` : "closed");
}
export function listingContactLabels(terms: ListingOfferTerms | null | undefined, language: Language = "en") {
  const wanted = terms?.transaction_kind === "wanted";
  return {
    button: getCatalogTranslation(language, listingOfferMessages, wanted ? "contact_buyer" : "contact_advertiser"),
    signIn: getCatalogTranslation(language, listingOfferMessages, wanted ? "sign_in_buyer" : "sign_in_advertiser"),
    owner: getCatalogTranslation(language, listingOfferMessages, wanted ? "buyer" : "advertiser"),
  };
}
