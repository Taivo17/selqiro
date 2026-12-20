"use client";
import {useMemo} from "react";
import {getLocationCountryName} from "../../../entities/location/model/countries";
import {useDiscoveryCenter} from "../../../shared/discovery/useDiscoveryCenter";
import {useV2Translation} from "../../../shared/i18n/V2LanguageProvider";
import type {AdvertisingDraftFields} from "../../advertising-draft/model/creative";
import {advertisingReviewMessages} from "../model/messages";

export default function ReviewTarget({fields}: {fields: AdvertisingDraftFields}) {
  const {language, t} = useV2Translation(advertisingReviewMessages);
  const read = useMemo(() => ({value: {countryCode: fields.countryCode, centerId: fields.scope === "local" ? fields.centerId : null},
    error: null, legacyPlace: ""}), [fields.countryCode, fields.centerId, fields.scope]);
  const place = useDiscoveryCenter(read);
  return <section className="rounded-2xl border border-neutral-200 bg-white p-4">
    <h3 className="text-sm font-bold">{t("target")}</h3>
    <p className="mt-2 text-sm leading-6 text-neutral-700">{getLocationCountryName(fields.countryCode, language)} · {fields.surface ? t(fields.surface) : ""} · {t(fields.scope)}</p>
    {fields.scope === "local" ? <p className="mt-1 text-sm leading-6 text-neutral-600">{place.pending ? t("placeLoading")
      : place.center?.location.place_name ?? t("placeUnavailable")} · {t("radius", {radius: fields.radiusKm})}</p> : null}
  </section>;
}
