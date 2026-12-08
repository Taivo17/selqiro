import { exactLocationKeys, locationText, type SelectedLocation } from "../../location/model/location";
import { OfferLocationError } from "../../location/model/offerLocation";
import { EE_HORSE_OFFER_MARKET_COUNTRY_CODE } from "./types";

/** A coarse editable hint only. The horse command never adopts a profile's
 * exact address, coordinates, provider identifier or generic location proof. */
export type HorseOfferLocationDefault = Readonly<{
  countryCode: typeof EE_HORSE_OFFER_MARKET_COUNTRY_CODE;
  cityOrMunicipality: string;
  region: string;
}>;

export function parseHorseOfferLocationDefault(value: unknown): HorseOfferLocationDefault | null {
  if (value === null) return null;
  if (!exactLocationKeys(value, ["countryCode", "cityOrMunicipality", "region"])
    || value.countryCode !== EE_HORSE_OFFER_MARKET_COUNTRY_CODE
    || !locationText(value.cityOrMunicipality, 160, true) || !locationText(value.region, 160, true)
    || (!value.cityOrMunicipality && !value.region)) throw new OfferLocationError("unknown");
  return Object.freeze({countryCode: EE_HORSE_OFFER_MARKET_COUNTRY_CODE,
    cityOrMunicipality: value.cityOrMunicipality, region: value.region});
}

export function horseOfferLocationDefault(location: SelectedLocation | null): HorseOfferLocationDefault | null {
  if (!location || location.country_code !== EE_HORSE_OFFER_MARKET_COUNTRY_CODE) return null;
  return parseHorseOfferLocationDefault({countryCode: EE_HORSE_OFFER_MARKET_COUNTRY_CODE,
    cityOrMunicipality: location.precision === "locality" ? location.place_name : "",
    region: location.precision === "region" ? location.place_name : location.region_name});
}
