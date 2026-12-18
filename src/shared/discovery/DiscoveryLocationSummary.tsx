"use client";
import { getLocationCountryName } from "../../entities/location/model/countries";
import { useV2Translation } from "../i18n/V2LanguageProvider";
import type { DiscoveryCenter, DiscoveryLocationRead } from "./discoveryLocation";
import { discoveryMessages } from "./discoveryMessages";

type Props = {read: DiscoveryLocationRead; center: DiscoveryCenter | null; pending: boolean;
  error: string | null; onOpen: () => void; remote?: boolean};

/** The selected search boundary stays visible while its full controls are folded away. */
export default function DiscoveryLocationSummary({read, center, pending, error, onOpen, remote}: Props) {
  const {language, t} = useV2Translation(discoveryMessages);
  const country = getLocationCountryName(read.value.countryCode, language);
  const place = pending ? t("resolving") : error ? t("checkLocation")
    : remote ? t("remoteCountry") : center ? `${center.location.place_name} · ${t("nearest")}` : t("countryOnly");
  return <button data-discovery-location-summary type="button" aria-haspopup="dialog" onClick={onOpen}
    aria-label={`${t("changeLocation")}: ${country} · ${place}`}
    className={`flex min-h-11 max-w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 ${error ? "font-semibold text-red-700" : "text-neutral-700"}`}>
    <svg aria-hidden="true" className="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>
    <span className="min-w-0 break-words"><span className="font-semibold">{country}</span> · {place}</span>
    <svg aria-hidden="true" className="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m9 5 7 7-7 7"/></svg>
  </button>;
}
