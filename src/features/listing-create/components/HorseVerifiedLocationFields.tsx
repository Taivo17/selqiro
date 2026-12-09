"use client";
import { changeOfferLocationPlace, selectOfferLocation, restoreOfferLocation,
  type OfferLocationActor, type OfferLocationDraft } from "../../../entities/location/model/offerLocation";
import { checkedHorseLocationSelection, clearHorseLocation } from "../../../entities/horse-offer/model/verifiedLocation";
import CountryPlaceSelector from "../../../shared/location/CountryPlaceSelector";
import { suggestOfferLocation } from "../../../shared/location/offerLocationClient";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";

const messages = {
  et: {horse: "Hobuse asukoht", wanted: "Soovitud piirkond", help: "Vali asula või piirkond, et pakkumine oleks leitav lähedusest otsides. Täpset aadressi ei avaldata.",
    wantedHelp: "Vali piirkond, kust hobust otsid. Otsingus näidatakse selle piirkonna ligikaudset kaugust."},
  en: {horse: "Horse location", wanted: "Preferred area", help: "Choose a town or region so this offer can appear in nearby search. Your exact address is not published.",
    wantedHelp: "Choose the area where you are looking for a horse. Search shows the approximate distance to that area."},
};
export default function HorseVerifiedLocationFields({actor, draft, wanted, disabled, canRestore = false, onChange}: {
  actor: OfferLocationActor; draft: OfferLocationDraft; wanted: boolean; disabled: boolean; canRestore?: boolean;
  onChange: (draft: OfferLocationDraft) => void;
}) {
  const {t} = useV2Translation(messages);
  return <section className="rounded-[28px] border border-neutral-200 bg-white p-5 sm:p-6">
    <h3 className="text-xl font-black">{t(wanted ? "wanted" : "horse")}</h3>
    <p className="mb-4 mt-2 text-sm leading-6 text-neutral-600">{t(wanted ? "wantedHelp" : "help")}</p>
    <CountryPlaceSelector context="offer" value={draft} savedLocation={draft.savedLocation} disabled={disabled}
      actorKey={`${actor.userId}/${actor.identityId}/horse_offer/${wanted ? "wanted" : "specific"}`} countryLocked
      canRestore={canRestore} lookup={request => suggestOfferLocation(actor, "horse_offer", request)}
      onCountryInput={() => {}} onCountrySelect={() => {}}
      onPlaceInput={text => onChange(changeOfferLocationPlace(draft, text))}
      onSelect={value => onChange(selectOfferLocation(draft, checkedHorseLocationSelection(value)))}
      onClear={() => onChange(clearHorseLocation(draft))} onRestore={() => onChange(restoreOfferLocation(draft))}/>
  </section>;
}
