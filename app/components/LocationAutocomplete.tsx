"use client";

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { getCatalogTranslation } from "../../lib/i18n/useTranslation";
import type { Language } from "../../lib/i18n/translations";
import { LocationLookupSession, locationLookupKey, locationQuery } from "../../src/shared/location/lookupSession";
import { legacyLocationSelection, lookupLegacyLocations, resolveLegacyLocationCountry, type LegacyLocationSelection } from "./legacyLocationDiscovery";

const messages = {
  en: {searchLocation: "Search location…", searching: "Searching…", chooseCountry: "Choose a country before searching for a place.",
    unavailable: "Locations could not be loaded. Your entered text is still here.", rateLimited: "Location search is busy. Please try again shortly.",
    retry: "Try again", noPlaces: "No matching places found. You can keep your entered text.", attribution: "Location data:", and: "and"},
  et: {searchLocation: "Otsi asukohta…", searching: "Otsin…", chooseCountry: "Vali enne asukoha otsimist riik.",
    unavailable: "Asukohti ei saanud laadida. Sinu sisestatud tekst on alles.", rateLimited: "Asukohaotsing on hetkel hõivatud. Proovi mõne aja pärast uuesti.",
    retry: "Proovi uuesti", noPlaces: "Sobivaid asukohti ei leitud. Võid jätta alles sisestatud teksti.", attribution: "Asukohaandmed:", and: "ja"},
} as const;

export type LocationSearchScope = "all" | "locality";
export type SelectedLocation = LegacyLocationSelection;
type Props = {country?: string; value: string; placeholder?: string; searchScope?: LocationSearchScope; language?: Language;
  onTextChange: (value: string) => void; onSelect: (location: SelectedLocation) => void};

/** Existing editors receive only a coarse legacy preview. Choosing here does
 * not register a public center or grant a verified profile/offer location. */
export default function LocationAutocomplete({country = "Estonia", value, placeholder, searchScope = "all", language = "et", onTextChange, onSelect}: Props) {
  const t = (key: keyof typeof messages.en) => getCatalogTranslation(language, messages, key);
  const id = useId().replace(/:/g, ""), root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false), [userTyped, setUserTyped] = useState(false);
  const [composing, setComposing] = useState(false), [selectedIndex, setSelectedIndex] = useState(-1);
  const [session] = useState(() => new LocationLookupSession(lookupLegacyLocations, 350));
  const state = useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot);
  const countryCode = useMemo(() => resolveLegacyLocationCountry(country), [country]);
  const input = useMemo(() => ({countryCode, query: value, language, actorKey: `legacy-preview:${country}:${searchScope}`,
    enabled: userTyped && open, composing}), [countryCode, value, language, country, searchScope, userTyped, open, composing]);
  const key = locationLookupKey(input), current = state.key === key;
  const suggestions = current && state.status === "ready" ? state.suggestions : [];
  const places = suggestions.filter(suggestion => searchScope !== "locality" || suggestion.location.precision === "locality")
    .map(suggestion => legacyLocationSelection(country, suggestion.location));
  const loading = current && state.status === "loading", error = current && state.status === "error" ? state.error : null;
  const expanded = open && places.length > 0;
  useEffect(() => {session.update(input);}, [session, input]);
  useEffect(() => () => {session.suspend();}, [session]);
  useEffect(() => {setSelectedIndex(-1);}, [key, state]);

  const choose = (index: number) => {
    const place = places[index]; if (!place || !current || composing) return;
    session.suspend(); setUserTyped(false); setOpen(false); setSelectedIndex(-1); onSelect(place);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || composing) {if (event.key === "Enter") event.preventDefault(); return;}
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault(); setOpen(true);
      setSelectedIndex(index => places.length ? (event.key === "ArrowDown" ? (index + 1) % places.length
        : index <= 0 ? places.length - 1 : index - 1) : -1);
    } else if (event.key === "Enter" && expanded && selectedIndex >= 0) {event.preventDefault(); choose(selectedIndex);}
    else if (event.key === "Escape") {event.preventDefault(); session.suspend(); setOpen(false); setSelectedIndex(-1);}
  };
  const status = open && userTyped && !countryCode ? t("chooseCountry")
    : error ? t(error === "rateLimited" ? "rateLimited" : "unavailable")
    : current && state.status === "ready" && !places.length && Array.from(locationQuery(value)).length >= 2 ? t("noPlaces") : "";

  return <div ref={root} className="relative" onBlur={event => {
    if (!root.current?.contains(event.relatedTarget as Node | null)) {setOpen(false); setSelectedIndex(-1);}
  }}>
    <input id={`${id}-input`} role="combobox" value={value} onKeyDown={onKeyDown} autoComplete="off" maxLength={160}
      onChange={event => {session.suspend(); setUserTyped(true); setOpen(true); setSelectedIndex(-1); onTextChange(event.target.value);}}
      onFocus={() => {if (userTyped) setOpen(true);}}
      onCompositionStart={() => {session.suspend(); setComposing(true);}}
      onCompositionEnd={() => setComposing(false)}
      placeholder={placeholder ?? t("searchLocation")} aria-label={placeholder ?? t("searchLocation")}
      aria-autocomplete="list" aria-expanded={expanded} aria-controls={expanded ? `${id}-list` : undefined}
      aria-activedescendant={expanded && selectedIndex >= 0 ? `${id}-option-${selectedIndex}` : undefined}
      aria-describedby={`${id}-status`} className="w-full rounded-2xl border border-black/10 px-4 py-4 outline-none"/>
    {loading ? <div role="status" className="absolute right-4 top-4 text-sm text-black/40">{t("searching")}</div> : null}
    <p id={`${id}-status`} role="status" aria-live="polite" className="mt-2 text-sm text-neutral-600">{status}</p>
    {error && open ? <button type="button" className="mt-2 rounded-full border border-neutral-300 px-4 py-2 text-sm font-bold"
      onClick={() => session.retry(input)}>{t("retry")}</button> : null}
    {expanded ? <div id={`${id}-list`} role="listbox" aria-label={placeholder ?? t("searchLocation")}
      className="absolute z-50 mt-2 max-h-72 w-full overflow-auto rounded-2xl border border-black/10 bg-white shadow-lg">
      {places.map((place, index) => <button key={place.provider_place_id} id={`${id}-option-${index}`} type="button" role="option"
        aria-selected={selectedIndex === index} onMouseDown={event => event.preventDefault()} onClick={() => choose(index)}
        className={`block w-full border-b border-black/5 px-4 py-3 text-left hover:bg-black/5 ${selectedIndex === index ? "bg-emerald-50" : ""}`}>
        <span className="block font-medium">{place.city}</span><span className="block text-sm text-black/50">{place.display_name}</span>
      </button>)}
    </div> : null}
    <p className="mt-2 text-xs text-neutral-500">{t("attribution")} <a href="https://www.geoapify.com/" target="_blank" rel="noreferrer" className="underline">Geoapify</a>
      {" "}{t("and")}{" "}<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">© OpenStreetMap contributors</a>.</p>
  </div>;
}
