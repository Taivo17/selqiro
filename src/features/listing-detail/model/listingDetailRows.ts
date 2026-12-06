import { getCategoryLabel } from "../../../../lib/categories";
import { getFieldLabel } from "../../../../lib/categoryFields";
import { searchConditionLabel } from "../../../entities/listing/model/publicSearch";
import { getCatalogTranslation, type TranslationParams } from "../../../../lib/i18n/useTranslation";
import type { Language } from "../../../../lib/i18n/translations";
import { publicUiMessages } from "../../../../lib/i18n/catalogs/publicUi";
import type { ProductListingDetail } from "../../../entities/listing/model/types";
import { listingContactLabels } from "../../../entities/listing/model/listingOfferPresentation";

/** The expanded view contains every projected field, including zero and false. */
function stringifyDetailValue(value: unknown): string {
  if (value === null || typeof value === "undefined" || value === "") {
    return "";
  }

  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return String(value);
  }

  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function formatDetailLabel(label: string): string {
  return label
    .replace(/_/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildDetailRows(
  listing: ProductListingDetail, uiLanguage: Language = "en"
): Array<[string, string]> {
  const t = (key: keyof typeof publicUiMessages.en, params?: TranslationParams) => getCatalogTranslation(uiLanguage, publicUiMessages, key, params);

  const baseRows: Array<[string, string | null]> = [
    [t("category"), listing.category ? getCategoryLabel(listing.category, listing.category, uiLanguage) : null],
    [t("subcategory"), listing.subcategory ? getCategoryLabel(listing.subcategory, listing.subcategory, uiLanguage) : null],
    [t(listing.terms?.transaction_kind === "wanted" ? "desired_condition" : "condition"), searchConditionLabel(listing.condition, uiLanguage)],
    [t("location"), listing.locationLabel],
    [listingContactLabels(listing.terms, uiLanguage).owner, listing.sellerName],
  ];

  const detailRows = Object.entries(listing.details || {})
    .map(
      ([key, value]) =>
        [getFieldLabel(key, formatDetailLabel(key), uiLanguage), typeof value === "boolean" ? t(value ? "yes" : "no") : stringifyDetailValue(value)] as [string, string]
    )
    .filter(([, value]) => Boolean(value));

  return [
    ...baseRows
      .filter(([, value]) => Boolean(value))
      .map(([label, value]) => [label, value || ""] as [string, string]),
    ...detailRows,
  ];
}

