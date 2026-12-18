"use client";

import { useV2Translation } from "@/src/shared/i18n/V2LanguageProvider";
import { publicUiMessages } from "@/lib/i18n/catalogs/publicUi";
import { listingOfferTermsMessages } from "../../../entities/listing/model/listingOfferTermsMessages";
import { LISTING_TRANSACTION_KINDS, type ListingTransactionKind } from "../../../entities/listing/model/listingOfferTerms";
import { listingOfferMessages, listingTransactionKindLabel } from "../../../entities/listing/model/listingOfferPresentation";
import { getCatalogTranslation } from "../../../../lib/i18n/useTranslation";
import type { ReactNode } from "react";
import DiscoveryFilterSheet from "../../../shared/discovery/DiscoveryFilterSheet";
import { SEARCH_CATEGORIES, searchConditionOptions, searchCategoryChildren, searchCategoryLabel, searchConditionLabel,
  type PublicSearchInput, type PublicSearchFields, type SearchCondition, type SearchCategory }
  from "../../../entities/listing/model/publicSearch";

type Props = {input: PublicSearchInput; onChange: (fields: Partial<PublicSearchFields>) => void;
  onClose: () => void; onClear: () => void; hideLegacyLocation?: boolean; locationControls?: ReactNode};
const control = "mt-2 min-h-12 w-full rounded-2xl border border-neutral-300 bg-white px-3 py-2 text-base text-neutral-950 focus:outline-none focus:ring-2 focus:ring-amber-500";
function CategorySelect({label, value, nodes, all, onChange}: {
  label: string; value: string; nodes: readonly SearchCategory[]; all: string; onChange: (value: string) => void;
}) {
  const { language: uiLanguage } = useV2Translation(publicUiMessages);
  return <label className="block text-sm font-bold">{label}
    <select className={control} value={value} onChange={e => onChange(e.target.value)}>
      <option value="">{all}</option>
      {nodes.map(node => <option key={node.value} value={node.value}>{searchCategoryLabel(node, uiLanguage)}</option>)}
    </select>
  </label>;
}
export default function SearchFilters({input, onChange, onClose, onClear, hideLegacyLocation = false, locationControls}: Props) {
  const { language: uiLanguage, t } = useV2Translation(publicUiMessages);

  const children = searchCategoryChildren(input.category);
  const details = searchCategoryChildren(input.category, input.subcategory);
  const conditions = searchConditionOptions(input);
  // Keep a valid older bookmarked filter visible and removable without offering it as a new choice.
  const retainedCondition = input.condition !== "" && !conditions.includes(input.condition);
  return (
    <DiscoveryFilterSheet onClose={onClose} onClear={onClear}>
      {locationControls}
      <CategorySelect label={t("category")} all={t("all_categories")} value={input.category} nodes={SEARCH_CATEGORIES}
        onChange={category => onChange({category, subcategory: "", detailCategory: ""})} />
      {input.category && children.length ? <CategorySelect label={t("subcategory")} all={t("all_in_this_category")}
        value={input.subcategory} nodes={children} onChange={subcategory => onChange({subcategory, detailCategory: ""})} /> : null}
      {input.subcategory && details.length ? <CategorySelect label={t("detailed_category")} all={t("all_in_this_subcategory")}
        value={input.detailCategory} nodes={details} onChange={detailCategory => onChange({detailCategory})} /> : null}
      {input.category !== "horses" ? <label className="block text-sm font-bold">
        {getCatalogTranslation(uiLanguage, listingOfferTermsMessages, "heading")}
        <select className={control} value={input.transactionKind}
          onChange={e => onChange({transactionKind: e.target.value as ListingTransactionKind | ""})}>
          <option value="">{getCatalogTranslation(uiLanguage, listingOfferMessages, "all_transaction_kinds")}</option>
          {LISTING_TRANSACTION_KINDS.map(kind => <option key={kind} value={kind}>{listingTransactionKindLabel(kind, uiLanguage)}</option>)}
        </select>
      </label> : null}
      {conditions.length || input.condition ? <label className="block text-sm font-bold">{t(input.transactionKind === "wanted" ? "desired_condition" : "condition")} <select className={control} value={input.condition} onChange={e => onChange({condition: e.target.value as SearchCondition})}>
          <option value="">{t("all_conditions")}</option>
          {retainedCondition ? <option value={input.condition}>{searchConditionLabel(input.condition, uiLanguage)}</option> : null}
          {conditions.map(value => <option key={value} value={value}>{searchConditionLabel(value, uiLanguage)}</option>)}
        </select>
      </label> : null}
      {!hideLegacyLocation ? <><label className="block text-sm font-bold">{t("location")} <input className={control} value={input.location} maxLength={160} placeholder={t("for_example_paide_or_estonia")}
          onChange={e => onChange({location: e.target.value})} autoComplete="off" />
      </label>
      <p className="text-sm leading-6 text-neutral-600">{t("this_searches_the_city_or_country_entered_in_a_listing_it_does_not_use_a_di")}</p>
      <p className="text-sm text-neutral-600">{t("order_newest_first")}</p></> : null}
      <p className="text-sm leading-6 text-neutral-600">{t("enter_a_name_brand_model_or_key_feature_such_as_audi_a4_automatic_all_enter")}</p>
    </DiscoveryFilterSheet>
  );
}
