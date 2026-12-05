import { getCatalogTranslation } from "../../../../lib/i18n/useTranslation";
import type { ListingRentalPeriod, ListingTransactionKind } from "./listingOfferTerms";

export const listingOfferTermsMessages = {
  en: {
    heading: "Transaction type", choose: "Choose a transaction type", unknown: "Not specified",
    sale: "For sale", wanted: "Wanted", free_transfer: "Free transfer", rent: "For rent",
    period: "Rental price period", optionalPeriod: "Rental period (optional)",
    choosePeriod: "Choose a period", noPeriod: "Not specified",
    hour: "Hour", day: "Day", week: "Week", month: "Month", year: "Year",
    rentalCategoryHelp: "Rental is available in selected categories. Choose a suitable category to offer this item for rent.",
    unknownHelp: "This older listing has no transaction type. You can leave it unchanged or choose the correct type.",
    "terms.required": "Choose whether you are selling, buying, giving away or renting out the item.",
    "terms.invalid": "Check the transaction type and rental period.",
    "terms.price": "Free transfer must have a free price. Choose a price, negotiable price or no price for the other transaction types.",
    "terms.rentalPeriod": "Choose the period covered by the rental price.",
    "terms.rentalCategory": "This category does not support rental. Change the category or transaction type.",
  },
  et: {
    heading: "Tehingu liik", choose: "Vali tehingu liik", unknown: "Määramata",
    sale: "Müük", wanted: "Ost", free_transfer: "Tasuta üleandmine", rent: "Rent",
    period: "Rendihinna periood", optionalPeriod: "Rendiperiood (valikuline)",
    choosePeriod: "Vali periood", noPeriod: "Määramata",
    hour: "Tund", day: "Päev", week: "Nädal", month: "Kuu", year: "Aasta",
    rentalCategoryHelp: "Rent on saadaval valitud kategooriates. Vali eseme rentimiseks sobiv kategooria.",
    unknownHelp: "Sellel varasemal kuulutusel pole tehingu liiki määratud. Võid jätta selle muutmata või valida õige liigi.",
    "terms.required": "Vali, kas soovid eset müüa, osta, tasuta üle anda või rentida.",
    "terms.invalid": "Kontrolli tehingu liiki ja rendiperioodi.",
    "terms.price": "Tasuta üleandmisel peab hind olema tasuta. Teiste liikide puhul vali hind, kokkuleppehind või hinna puudumine.",
    "terms.rentalPeriod": "Vali periood, mille kohta rendihind kehtib.",
    "terms.rentalCategory": "Selles kategoorias renti ei pakuta. Muuda kategooriat või tehingu liiki.",
  },
} as const;
export type ListingOfferTermsMessage = keyof typeof listingOfferTermsMessages.en;
export function isListingOfferTermsMessage(value: string): value is ListingOfferTermsMessage {
  return Object.hasOwn(listingOfferTermsMessages.en, value);
}
export function translateListingOfferTermsMessage(language: string | null | undefined, key: ListingOfferTermsMessage): string {
  return getCatalogTranslation(language, listingOfferTermsMessages, key);
}
export function listingTransactionKindLabel(language: string | null | undefined, kind: ListingTransactionKind | null): string {
  return translateListingOfferTermsMessage(language, kind ?? "unknown");
}
export function listingRentalPeriodLabel(language: string | null | undefined, period: ListingRentalPeriod): string {
  return translateListingOfferTermsMessage(language, period);
}
