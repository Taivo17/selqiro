"use client";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { getLocationCountryName, searchLocationCountries } from "../../entities/location/model/countries";
import { locationLabel, type LocationSuggestion } from "../../entities/location/model/location";
import { useV2Translation } from "../i18n/V2LanguageProvider";
import { LocationLookupSession, locationLookupKey, locationQuery } from "../location/lookupSession";
import { discoveryMessages } from "./discoveryMessages";
import type { DiscoveryCenter, DiscoveryLocation, DiscoveryLocationRead } from "./discoveryLocation";
import { DiscoveryLocationError, selectDiscoveryCenter, suggestDiscoveryLocations } from "./discoveryLocationClient";

type Props = {read: DiscoveryLocationRead; center: DiscoveryCenter | null; pending: boolean;
  error: string | null; onChange: (value: DiscoveryLocation) => void; onEditing: (value: boolean) => void; onRetry: () => void;
  remote?: boolean; services?: boolean; submitOnConfirmedEnter?: boolean};
const control = "mt-2 min-h-12 w-full min-w-0 rounded-2xl border border-neutral-300 bg-white px-4 py-3 text-base outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20";
const button = "min-h-11 rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";

/** Anonymous place search owns no profile state. Only a selected server-issued center enters the URL. */
export default function DiscoveryLocationPicker(props: Props) {
  const {language, t} = useV2Translation(discoveryMessages), id = useId().replace(/:/g, ""), listId = `${id}-places`;
  const {countryCode, centerId} = props.read.value, contextKey = `${countryCode}:${centerId ?? ""}:${props.read.error ?? ""}:${props.read.legacyPlace}`;
  const [draft, setDraft] = useState({key: contextKey, query: "", editing: false});
  const editing = draft.key === contextKey && draft.editing;
  const query = editing ? draft.query : props.center?.location.place_name ?? props.read.legacyPlace;
  const [menu, setMenu] = useState({key: contextKey, open: false});
  const [active, setActive] = useState<{key: string; suggestions: readonly LocationSuggestion[]; index: number}>({key: "", suggestions: [], index: -1});
  const [composing, setComposing] = useState(false);
  const open = menu.key === contextKey && menu.open;
  const setOpen = (value: boolean) => setMenu({key: contextKey, open: value});
  const [selection, setSelection] = useState<{key: string; pending: boolean; error: "invalid" | "unavailable" | "rateLimited" | null}>({key: "", pending: false, error: null});
  const root = useRef<HTMLElement>(null), input = useRef<HTMLInputElement>(null), selectRequest = useRef<AbortController | null>(null);
  const current = useRef({contextKey, query});
  useLayoutEffect(() => {current.current = {contextKey, query};}, [contextKey, query]);
  const [lookup] = useState(() => new LocationLookupSession(suggestDiscoveryLocations));
  const state = useSyncExternalStore(lookup.subscribe, lookup.getSnapshot, lookup.getSnapshot);
  const lookupInput = useMemo(() => ({countryCode, query, language, actorKey: "public-discovery", enabled: editing && open, composing}),
    [countryCode, query, language, editing, open, composing]);
  const lookupKey = locationLookupKey(lookupInput);
  const suggestions = state.key === lookupKey && state.status === "ready" ? state.suggestions : [];
  const index = active.key === lookupKey && active.suggestions === suggestions ? active.index : -1;
  const setIndex = (value: number | ((previous: number) => number)) => setActive({key: lookupKey, suggestions, index: typeof value === "function" ? value(index) : value});
  const pending = selection.key === contextKey && selection.pending;
  const lookupError = state.key === lookupKey && state.status === "error" ? state.error : null;
  const selectionError = selection.key === contextKey ? selection.error : null;
  const countryName = getLocationCountryName(countryCode, language);
  const countries = useMemo(() => searchLocationCountries("", language, 249), [language]);
  useEffect(() => {lookup.update(lookupInput);}, [lookup, lookupInput]);
  useEffect(() => () => {lookup.suspend(); selectRequest.current?.abort();}, [lookup]);
  useLayoutEffect(() => {selectRequest.current?.abort();}, [contextKey]);
  const {onEditing} = props;
  // Closing a filter sheet cancels an unconfirmed edit; the last confirmed URL remains authoritative.
  useEffect(() => {onEditing(editing || pending); return () => onEditing(false);}, [editing, pending, onEditing]);
  useEffect(() => {if (open && index >= 0) document.getElementById(`${listId}-${index}`)?.scrollIntoView({block: "nearest"});}, [open, index, listId]);
  function edit(value: string) {
    // An intentional clear uses the same country view as the explicit button.
    // A blank value during IME composition is still an unfinished place edit.
    if (!composing && !locationQuery(value)) {countryView(); return;}
    selectRequest.current?.abort(); setSelection({key: contextKey, pending: false, error: null});
    props.onEditing(true); setDraft({key: contextKey, query: value, editing: true}); setOpen(true); setIndex(-1);
  }
  function countryView(code = countryCode) {
    selectRequest.current?.abort(); lookup.suspend(); setSelection({key: "", pending: false, error: null});
    setDraft({key: contextKey, query: "", editing: false}); setOpen(false); props.onEditing(false);
    props.onChange({countryCode: code, centerId: null});
  }
  async function choose(suggestion: LocationSuggestion) {
    if (!editing || pending || suggestion.location.country_code !== countryCode) return;
    selectRequest.current?.abort(); const controller = new AbortController(); selectRequest.current = controller;
    const ownQuery = query, ownKey = contextKey;
    setSelection({key: ownKey, pending: true, error: null}); props.onEditing(true); setOpen(false);
    try {
      const center = await selectDiscoveryCenter(countryCode, suggestion, controller.signal);
      if (controller.signal.aborted || current.current.contextKey !== ownKey || current.current.query !== ownQuery) return;
      setSelection({key: ownKey, pending: false, error: null});
      setDraft({key: ownKey, query: center.location.place_name, editing: false}); props.onEditing(false);
      props.onChange({countryCode, centerId: center.id});
    } catch (error) {
      if (controller.signal.aborted || current.current.contextKey !== ownKey || current.current.query !== ownQuery) return;
      setSelection({key: ownKey, pending: false, error: error instanceof DiscoveryLocationError && error.kind === "invalid" ? "invalid"
        : error instanceof DiscoveryLocationError && error.kind === "rateLimited" ? "rateLimited" : "unavailable"});
    }
  }
  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || composing) {if (event.key === "Enter") event.preventDefault(); return;}
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {event.preventDefault(); setOpen(true);
      setIndex(value => suggestions.length ? (event.key === "ArrowDown" ? (value + 1) % suggestions.length : value <= 0 ? suggestions.length - 1 : value - 1) : -1);}
    else if (event.key === "Enter") {
      // Only a composing form opts in; typing or confirming a new place still consumes Enter.
      if (props.submitOnConfirmedEnter && !editing && !pending && !props.pending && !props.error) return;
      event.preventDefault(); if (open && index >= 0 && suggestions[index]) void choose(suggestions[index]); else setOpen(true);
    }
    else if (event.key === "Escape" && open) {event.preventDefault(); setOpen(false); setIndex(-1);}
  }
  const status = pending ? t("selecting") : selectionError ? t(selectionError === "rateLimited" ? "rateLimited" : selectionError === "invalid" ? "chooseError" : "lookupError")
    : lookupError ? t(lookupError === "rateLimited" ? "rateLimited" : "lookupError")
      : editing && open && state.key === lookupKey && state.status === "loading" ? t("loadingPlace")
        : editing && open && state.key === lookupKey && state.status === "ready" && !suggestions.length ? t("noPlaces")
          : editing && Array.from(locationQuery(query)).length < 2 ? t("minimum") : editing ? t("selectPlace") : "";
  return <section ref={root} aria-label={t("place")} className="space-y-4 rounded-[26px] border border-neutral-200 bg-white p-4 shadow-sm sm:p-5"
    onBlur={event => {
      // Keep the lookup and its retry action alive while focus moves between picker controls.
      if (!root.current?.contains(event.relatedTarget as Node | null)) setOpen(false);
    }}>
    <div className="grid min-w-0 gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <label className="block min-w-0 text-sm font-bold">{t("country")}
        <select value={countryCode} className={control} onChange={event => countryView(event.target.value)}>
          {countries.map(country => <option key={country.code} value={country.code}>{country.name}</option>)}
        </select>
      </label>
      <div className="relative min-w-0">
        <label htmlFor={`${id}-input`} className="text-sm font-bold">{t("place")}</label>
        <input ref={input} id={`${id}-input`} role="combobox" aria-autocomplete="list" aria-expanded={open && suggestions.length > 0}
          aria-controls={open && suggestions.length ? listId : undefined} aria-activedescendant={open && index >= 0 && index < suggestions.length ? `${listId}-${index}` : undefined}
          aria-describedby={`${id}-status`} aria-invalid={!!props.error && !editing} value={query} maxLength={120} className={control}
          placeholder={t("placeHint")} autoComplete="off" spellCheck={false} onChange={event => edit(event.target.value)} onFocus={() => setOpen(true)}
          onKeyDown={keyDown} onCompositionStart={() => setComposing(true)}
          onCompositionEnd={event => {setComposing(false); if (!locationQuery(event.currentTarget.value)) countryView();}} />
        {open && suggestions.length ? <ul role="listbox" id={listId} aria-label={t("place")} className="absolute z-40 mt-2 max-h-72 w-full overflow-y-auto rounded-2xl border bg-white p-1 shadow-xl">
          {suggestions.map((item, i) => <li role="option" id={`${listId}-${i}`} key={item.proof} aria-selected={i === index}
            onMouseDown={event => event.preventDefault()} onClick={() => void choose(item)}
            className={`cursor-pointer rounded-xl px-3 py-3 text-sm ${i === index ? "bg-emerald-50" : "hover:bg-neutral-50"}`}>
            <span className="block font-bold">{item.location.place_name}</span>
            <span className="mt-1 block text-xs text-neutral-600">{[item.location.region_name, item.location.country_name].filter(Boolean).join(", ")}</span>
          </li>)}
        </ul> : null}
      </div>
    </div>
    <div id={`${id}-status`} role="status" aria-live="polite" className="space-y-2 text-sm leading-6 text-neutral-600">
      {status ? <p>{status}</p> : null}
      {props.pending && !editing ? <p>{t("resolving")}</p> : null}
      {props.error && !editing ? <p className="font-semibold text-red-700">{t(props.read.error === "choosePlace" ? "legacy" : "chooseError")}</p> : null}
      {!editing && props.center && !props.pending && !props.error ? <p className="font-semibold text-neutral-900">{t("selected", {place: locationLabel(props.center.location)})}</p> : null}
      <p>{t("boundary", {country: countryName})} {props.remote ? t("remoteHelp") : !centerId && !editing && !props.error ? t("countryOnly") : t("approximate")}</p>
      {props.services && centerId && !props.error ? <p>{t("serviceDistance")}</p> : null}
    </div>
    <div className="flex flex-wrap gap-2">
      {(centerId || editing || props.error) ? <button type="button" className={button} onClick={() => countryView()}>{t("countryView", {country: countryName})}</button> : null}
      {props.error === "unavailable" && !editing ? <button type="button" className={button} onClick={props.onRetry}>{t("retry")}</button> : null}
      {(lookupError || selectionError) && editing ? <button type="button" className={button} onClick={() => {setSelection({key: contextKey, pending: false, error: null}); setOpen(true); lookup.retry({...lookupInput, enabled: true});}}>{t("retry")}</button> : null}
    </div>
    <p className="text-xs text-neutral-500">{t("attribution")} <a href="https://www.geoapify.com/" target="_blank" rel="noreferrer" className="underline">Geoapify</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">© OpenStreetMap contributors</a></p>
  </section>;
}
