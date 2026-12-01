"use client";
import { useCallback } from "react";
import CountryPlaceSelector from "./CountryPlaceSelector";
import { suggestOfferLocation } from "./offerLocationClient";
import { changeOfferLocationCountry, changeOfferLocationPlace, clearOfferLocation, restoreOfferLocation, selectOfferLocation,
  type OfferLocationActor, type OfferLocationDraft, type OfferLocationKind } from "../../entities/location/model/offerLocation";
import type { LocationLookupRequest } from "./lookupSession";

type Props = {kind: OfferLocationKind; actor: OfferLocationActor; draft: OfferLocationDraft;
  disabled: boolean; invalid?: boolean; onChange: (draft: OfferLocationDraft) => void};
/** This control never reads or changes the profile. Its owner supplies one independent draft. */
export default function OfferLocationFields({kind, actor, draft, disabled, invalid, onChange}: Props) {
  const lookup = useCallback((request: LocationLookupRequest) => suggestOfferLocation(actor, kind, request),
    [actor.userId, actor.identityId, kind]);
  return <CountryPlaceSelector context="offer" value={draft} savedLocation={draft.savedLocation}
    canRestore={!!(draft.savedLocation || draft.baseline.countryQuery || draft.baseline.placeQuery)}
    disabled={disabled} invalid={invalid} actorKey={`${actor.userId}:${actor.identityId}:${kind}`} lookup={lookup}
    onCountryInput={text => onChange(changeOfferLocationCountry(draft, text))}
    onCountrySelect={(code, name) => onChange(changeOfferLocationCountry(draft, name, code))}
    onPlaceInput={text => onChange(changeOfferLocationPlace(draft, text))}
    onSelect={value => onChange(selectOfferLocation(draft, value))}
    onClear={() => onChange(clearOfferLocation(draft))} onRestore={() => onChange(restoreOfferLocation(draft))}/>;
}
