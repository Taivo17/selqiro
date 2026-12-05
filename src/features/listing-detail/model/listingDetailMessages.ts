import type { MessageCatalog } from "../../../../lib/i18n/useTranslation";

/** Ordinary listing details apply equally to sellers, buyers and other advertisers. */
export const listingDetailMessages = {
  en: {
    locationHelp: "The location may be approximate. Agree the exact place with the advertiser.",
    descriptionMissing: "No description has been added.",
    privateAccount: "Private individual",
    businessAccount: "Business",
  },
  et: {
    locationHelp: "Asukoht võib olla ligikaudne. Täpne koht lepi kokku kuulutuse avaldajaga.",
    descriptionMissing: "Kirjeldust pole lisatud.",
    privateAccount: "Eraisik",
    businessAccount: "Ettevõte",
  },
} as const satisfies MessageCatalog;
