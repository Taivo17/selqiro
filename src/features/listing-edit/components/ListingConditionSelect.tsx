"use client";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { listingEditMessages } from "../model/listingEditMessages";
import { isListingCondition, isListingConditionCompatible, isSelectableListingCondition, listingConditionFamily,
  listingConditionLabel, listingConditionOptions } from "../../../entities/listing/model/listingCondition";

type Props = { value: string | null; savedValue: string | null; categoryPath: readonly string[];
  wanted: boolean; onChange: (condition: string | null) => void };

/** Saved broad conditions remain explicit choices; they are never reinterpreted as property facts. */
export default function ListingConditionSelect({value, savedValue, categoryPath, wanted, onChange}: Props) {
  const {language, t} = useV2Translation(listingEditMessages);
  if (listingConditionFamily(categoryPath) === "land") return null;
  const conditions = listingConditionOptions(categoryPath);
  const retained = isListingCondition(savedValue) && isListingConditionCompatible(savedValue, categoryPath)
    && !isSelectableListingCondition(savedValue, categoryPath)
    ? savedValue : null;
  return <label className="block font-bold">{t(wanted ? "wantedCondition" : "condition")}
    <select className="mt-2 w-full rounded-xl border border-neutral-300 p-3 font-normal" value={value ?? ""}
      onChange={event => onChange(event.target.value)}>
      <option value="">{t("selectCondition")}</option>
      {retained ? <option value={retained}>{listingConditionLabel(retained, language)}</option> : null}
      {conditions.map(condition => <option key={condition} value={condition}>{listingConditionLabel(condition, language)}</option>)}
    </select>
  </label>;
}
