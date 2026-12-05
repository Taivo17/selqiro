"use client";

import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { v2IntegrationEnabled } from "../../../shared/config/v2Integration";
import { listingEditMessages, translateListingEditMessage } from "../model/listingEditMessages";
import { MessageState } from "./ListingEditStates";
import IntegratedListingEditPage from "./IntegratedListingEditPage";

/** One current editor. Missing readiness cannot activate the retired direct-table writer. */
export default function ListingEditPage({ listingId }: { listingId: string }) {
  const { language, t } = useV2Translation(listingEditMessages);
  return v2IntegrationEnabled() ? <IntegratedListingEditPage listingId={listingId} /> : <MessageState
    title={t("editLoadTitle")} text={translateListingEditMessage(language, "edit.unavailable")}
    actionHref="/v2/my-area" actionLabel={t("backToMyArea")} />;
}
