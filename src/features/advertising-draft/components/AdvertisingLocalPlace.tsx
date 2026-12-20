"use client";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { type LocationSuggestion } from "../../../entities/location/model/location";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { LocationLookupSession, locationLookupKey, locationQuery } from "../../../shared/location/lookupSession";
import { selectDiscoveryCenter, suggestDiscoveryLocations } from "../../../shared/discovery/discoveryLocationClient";
import { useDiscoveryCenter } from "../../../shared/discovery/useDiscoveryCenter";
import { advertisingDraftMessages } from "../model/messages";

type Props = Readonly<{countryCode: string; centerId: string; disabled: boolean; invalid: boolean; onSelect: (id: string) => void}>;
const control = "mt-2 min-h-12 w-full min-w-0 rounded-2xl border border-neutral-300 bg-white px-4 py-3 text-base outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 disabled:bg-neutral-50 disabled:text-neutral-500";

/** A town choice is resolved to the shared server-issued center identifier.
 * Free text and coordinates never become target authority. */
export default function AdvertisingLocalPlace(props: Props) {
  const {language, t} = useV2Translation(advertisingDraftMessages), id = useId();
  const read = useMemo(() => ({value: {countryCode: props.countryCode, centerId: props.centerId || null}, error: null, legacyPlace: ""}), [props.countryCode, props.centerId]);
  const resolved = useDiscoveryCenter(read);
  const [query, setQuery] = useState(""), [editing, setEditing] = useState(false), [open, setOpen] = useState(false);
  const [composing, setComposing] = useState(false), [selectedIndex, setSelectedIndex] = useState(-1);
  const [pending, setPending] = useState(false), [selectionError, setSelectionError] = useState(false);
  const request = useRef<AbortController | null>(null), root = useRef<HTMLDivElement>(null);
  const active = useRef(false);
  const [lookup] = useState(() => new LocationLookupSession(async input =>
    (await suggestDiscoveryLocations(input)).filter(item => item.location.source_kind === "city" && item.location.precision === "locality")));
  const state = useSyncExternalStore(lookup.subscribe, lookup.getSnapshot, lookup.getSnapshot);
  const input = useMemo(() => ({countryCode: props.countryCode || null, query, language, actorKey: "advertising-local-town",
    enabled: editing && open && !props.disabled && !pending, composing}), [props.countryCode, query, language, editing, open, props.disabled, pending, composing]);
  const key = locationLookupKey(input), suggestions = state.key === key && state.status === "ready" ? state.suggestions : [];
  const index = selectedIndex < suggestions.length ? selectedIndex : -1;
  const lookupError = state.key === key && state.status === "error";
  useEffect(() => {lookup.update(input);}, [lookup, input]);
  useEffect(() => {active.current = true; return () => {active.current = false; lookup.suspend(); request.current?.abort();};}, [lookup]);
  useEffect(() => {if (props.disabled) request.current?.abort();}, [props.disabled]);

  function edit(value: string) {
    request.current?.abort(); setPending(false); setSelectionError(false);
    setQuery(value); setEditing(true); setOpen(true); setSelectedIndex(-1);
    if (props.centerId) props.onSelect("");
  }
  async function choose(suggestion: LocationSuggestion) {
    if (props.disabled || pending || suggestion.location.country_code !== props.countryCode || suggestion.location.source_kind !== "city") return;
    request.current?.abort(); const controller = new AbortController(); request.current = controller;
    controller.signal.addEventListener("abort", () => {if (active.current) setPending(false);}, {once: true});
    setPending(true); setSelectionError(false);
    try {
      const center = await selectDiscoveryCenter(props.countryCode, suggestion, controller.signal);
      if (controller.signal.aborted) return;
      if (center.location.source_kind !== "city" || center.location.precision !== "locality") throw new Error("local_town_required");
      props.onSelect(center.id); setQuery(center.location.place_name); setEditing(false); setOpen(false); setPending(false);
    } catch {if (!controller.signal.aborted) {setPending(false); setSelectionError(true);}}
  }
  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || composing) {if (event.key === "Enter") event.preventDefault(); return;}
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault(); setOpen(true); setSelectedIndex(suggestions.length ? event.key === "ArrowDown" ? (index + 1) % suggestions.length : index <= 0 ? suggestions.length - 1 : index - 1 : -1);
    } else if (event.key === "Enter") {event.preventDefault(); if (open && index >= 0) void choose(suggestions[index]); else setOpen(true);}
    else if (event.key === "Escape") {event.preventDefault(); setOpen(false); setSelectedIndex(-1);}
  }
  const selectedLabel = resolved.center?.location.place_name ?? query;
  const status = pending || resolved.pending ? t("placeLoading") : selectionError || lookupError || resolved.error ? t("placeUnavailable")
    : editing && state.key === key && state.status === "loading" ? t("placeSearching")
      : editing && state.key === key && state.status === "ready" && !suggestions.length ? t("placeNoResults")
        : editing && Array.from(locationQuery(query)).length < 2 ? t("placeMinimum") : editing ? t("placeChooseSuggestion") : "";
  return <div ref={root} className="relative min-w-0" onBlur={event => {if (!root.current?.contains(event.relatedTarget as Node | null)) setOpen(false);}}>
    <label htmlFor={`${id}-input`} className="text-sm font-bold">{t("localTown")}</label>
    <input id={`${id}-input`} value={editing ? query : selectedLabel} disabled={props.disabled || !props.countryCode}
      onChange={event => edit(event.target.value)} onFocus={() => setOpen(true)} onKeyDown={keyDown}
      onCompositionStart={() => setComposing(true)} onCompositionEnd={() => setComposing(false)}
      role="combobox" aria-autocomplete="list" aria-expanded={open && suggestions.length > 0}
      aria-controls={open && suggestions.length ? `${id}-list` : undefined}
      aria-activedescendant={open && index >= 0 ? `${id}-option-${index}` : undefined}
      aria-invalid={props.invalid || !!resolved.error} aria-describedby={`${id}-help ${id}-status`}
      autoComplete="off" spellCheck={false} maxLength={120} className={control} placeholder={t("localTownPlaceholder")} />
    {open && suggestions.length ? <ul role="listbox" id={`${id}-list`} aria-label={t("localTown")}
      className="absolute z-30 mt-2 max-h-72 w-full overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-1 shadow-xl">
      {suggestions.map((item, i) => <li role="option" id={`${id}-option-${i}`} key={item.proof} aria-selected={i === index}
        onMouseDown={event => event.preventDefault()} onClick={() => void choose(item)}
        className={`cursor-pointer rounded-xl px-3 py-3 text-sm ${i === index ? "bg-emerald-50" : "hover:bg-neutral-50"}`}>
        <span className="block font-bold">{item.location.place_name}</span>
        <span className="mt-1 block text-xs text-neutral-500">{[item.location.region_name, item.location.country_name].filter(Boolean).join(", ")}</span>
      </li>)}
    </ul> : null}
    <p id={`${id}-help`} className="mt-2 text-sm leading-6 text-neutral-500">{t("localTownHelp")}</p>
    <p id={`${id}-status`} role="status" aria-live="polite" className="mt-2 text-sm text-neutral-600">{status}</p>
    {(lookupError || selectionError || resolved.error) ? <button type="button" disabled={props.disabled} className="mt-2 min-h-11 rounded-full border px-4 text-sm font-bold"
      onClick={() => {setSelectionError(false); if (props.centerId) resolved.retry(); else {setOpen(true); lookup.retry({...input, enabled: true});}}}>{t("retry")}</button> : null}
    <p className="mt-3 text-xs text-neutral-500">{t("locationAttribution")} <a href="https://www.geoapify.com/" target="_blank" rel="noreferrer" className="underline">Geoapify</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">© OpenStreetMap contributors</a></p>
  </div>;
}
