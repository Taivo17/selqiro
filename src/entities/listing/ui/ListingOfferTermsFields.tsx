"use client";

import { useId } from "react";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { LISTING_RENTAL_PERIODS, LISTING_TRANSACTION_KINDS, listingRentalCategoryAllowed,
  type ListingRentalPeriod, type ListingTransactionKind } from "../model/listingOfferTerms";
import { listingOfferTermsMessages } from "../model/listingOfferTermsMessages";

export type ListingOfferTermsFieldsProps = Readonly<{
  kind: ListingTransactionKind | "";
  rentalPeriod: ListingRentalPeriod | "";
  priceKind: string | null;
  categoryPath: readonly string[];
  onKindChange: (kind: ListingTransactionKind | "") => void;
  onRentalPeriodChange: (period: ListingRentalPeriod | "") => void;
  allowUnknown?: boolean;
  disabled?: boolean;
}>;

/** Controlled fields shared by creation and editing; state and validation remain in their models. */
export default function ListingOfferTermsFields({kind, rentalPeriod, priceKind, categoryPath,
  onKindChange, onRentalPeriodChange, allowUnknown = false, disabled = false}: ListingOfferTermsFieldsProps) {
  const {t} = useV2Translation(listingOfferTermsMessages);
  const id = useId(), rentalAllowed = listingRentalCategoryAllowed(categoryPath);
  return <section className="space-y-4" aria-labelledby={`${id}-heading`} data-listing-offer-terms>
    <h2 id={`${id}-heading`} className="text-xl font-black">{t("heading")}</h2>
    <label className="block text-sm font-bold" htmlFor={`${id}-kind`}>{t("heading")}
      <select id={`${id}-kind`} value={kind} disabled={disabled}
        onChange={event => onKindChange(event.target.value as ListingTransactionKind | "")}
        className="mt-2 w-full rounded-xl border border-neutral-200 bg-white p-3 text-base font-normal focus-visible:outline-2 focus-visible:outline-offset-2">
        <option value="" disabled={!allowUnknown && kind !== ""}>{t(allowUnknown ? "unknown" : "choose")}</option>
        {LISTING_TRANSACTION_KINDS.map(value => <option key={value} value={value}
          disabled={value === "rent" && !rentalAllowed}>{t(value)}</option>)}
      </select>
    </label>
    {allowUnknown && kind === "" ? <p className="text-sm text-neutral-600">{t("unknownHelp")}</p> : null}
    {!rentalAllowed ? <p className="text-sm text-neutral-600" role={kind === "rent" ? "status" : undefined}>
      {t(kind === "rent" ? "terms.rentalCategory" : "rentalCategoryHelp")}</p> : null}
    {kind === "rent" ? <label className="block text-sm font-bold" htmlFor={`${id}-period`}>
      {t(priceKind === "fixed" ? "period" : "optionalPeriod")}
      <select id={`${id}-period`} value={rentalPeriod} disabled={disabled}
        onChange={event => onRentalPeriodChange(event.target.value as ListingRentalPeriod | "")}
        className="mt-2 w-full rounded-xl border border-neutral-200 bg-white p-3 text-base font-normal focus-visible:outline-2 focus-visible:outline-offset-2">
        <option value="">{t(priceKind === "fixed" ? "choosePeriod" : "noPeriod")}</option>
        {LISTING_RENTAL_PERIODS.map(value => <option key={value} value={value}>{t(value)}</option>)}
      </select>
    </label> : null}
  </section>;
}
