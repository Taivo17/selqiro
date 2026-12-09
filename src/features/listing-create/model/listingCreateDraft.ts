import { DEFAULT_LISTING_CREATE_CONTENT_TYPE, type ListingCreateContentType } from "./contentType";
import { createListingCreateTextField } from "./fieldProvenance";
import { createOrdinaryListingFieldState } from "./ordinaryListingFields";
import { createHorseOfferBasicFieldState } from "./horseOfferFields";
import { createHorseOfferUseFieldState } from "./horseOfferUseFields";
import { createHorseOfferDisclosureFieldState } from "./horseOfferDisclosureFields";
import { createHorseOfferPriceFieldState } from "./horseOfferPriceFields";
import { createHorseOfferLocationFieldState } from "./horseOfferLocationFields";
import { createHorseOfferPublicationConfirmationState } from "./horseOfferPublicationGate";
import type { HorseOfferType } from "./horseOfferType";
import { newHorseLocationDraft } from "../../../entities/horse-offer/model/verifiedLocation";
import { newOfferLocationDraft } from "../../../entities/location/model/offerLocation";

/** Ordinary fields and original photos have a separate same-browser editable
 * cache. Publication captures its own immutable intent; neither cache is auth. */
export function createListingCreateDraft() {
  return {
    contentType: DEFAULT_LISTING_CREATE_CONTENT_TYPE as ListingCreateContentType,
    title: createListingCreateTextField(), description: createListingCreateTextField(),
    files: [] as File[], ordinaryFields: createOrdinaryListingFieldState(), ordinaryLocation: newOfferLocationDraft(),
    horseOfferType: null as HorseOfferType | null,
    horseOfferFields: createHorseOfferBasicFieldState(),
    horseOfferUseFields: createHorseOfferUseFieldState(),
    horseOfferDisclosureFields: createHorseOfferDisclosureFieldState(),
    horseOfferPriceFields: createHorseOfferPriceFieldState(),
    horseOfferLocationFields: createHorseOfferLocationFieldState(),
    horseLocations: {specific: newHorseLocationDraft(), wanted: newHorseLocationDraft()},
    horseOfferPublicationConfirmations: createHorseOfferPublicationConfirmationState(),
  };
}
export type ListingCreateDraft = ReturnType<typeof createListingCreateDraft>;
