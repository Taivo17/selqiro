import { clearOfferLocation, newOfferLocationDraft, parseOfferLocationSuggestion,
  selectedOfferLocation, type OfferLocationDraft } from "../../location/model/offerLocation";
import type { LocationSuggestion } from "../../location/model/location";
import type { HorseOfferLocationValue } from "../../../features/listing-create/model/horseOfferLocationFields";

/** Horse publication currently belongs to the Estonian market. A public
 * locality is independent of the legacy, private exact horse coordinates. */
export function newHorseLocationDraft(): OfferLocationDraft {
  return Object.freeze({...newOfferLocationDraft(), countryCode: "EE", countryQuery: "Eesti"});
}
export function clearHorseLocation(draft: OfferLocationDraft): OfferLocationDraft {
  return Object.freeze({...clearOfferLocation(draft), countryCode: "EE", countryQuery: "Eesti"});
}
export function checkedHorseLocationSelection(value: LocationSuggestion): LocationSuggestion {
  const selection = parseOfferLocationSuggestion(value);
  if (selection.location.country_code !== "EE") throw new Error("horse_location_country");
  return selection;
}
export function horseLocationFields(draft: OfferLocationDraft): HorseOfferLocationValue {
  const location = selectedOfferLocation(draft);
  if (location && location.country_code !== "EE") throw new Error("horse_location_country");
  return {countryCode: "EE", cityOrMunicipality: location?.place_name ?? draft.placeQuery,
    region: location?.region_name ?? ""};
}
