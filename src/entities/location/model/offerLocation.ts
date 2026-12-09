import { exactLocationKeys, parseSelectedLocation, sameSelectedLocation,
  type LocationSuggestion, type SelectedLocation } from "./location";

export type OfferLocationKind = "listing" | "service" | "job" | "horse_offer";
export type OfferLocationActor = Readonly<{userId: string; identityId: string}>;
export type OfferLocationCommand = Readonly<{action: "select"; selection: LocationSuggestion}>
  | Readonly<{action: "keep"}> | Readonly<{action: "clear"}>;
export type DatabaseOfferLocationCommand = Readonly<{action: "select"; selection_id: string}>
  | Readonly<{action: "keep" | "clear" | "replay"}>;
export type OfferLocationFailure = "invalid" | "selectionExpired" | "authChanged" | "actorChanged"
  | "forbidden" | "conflict" | "rateLimited" | "unavailable" | "unknown";
export class OfferLocationError extends Error {
  constructor(readonly kind: OfferLocationFailure) { super(kind); this.name = "OfferLocationError"; }
}
export function offerLocationContextFailure(error: unknown): boolean {
  return error instanceof OfferLocationError && ["authChanged", "actorChanged", "forbidden"].includes(error.kind);
}
export const isOfferLocationKind = (value: unknown): value is OfferLocationKind =>
  value === "listing" || value === "service" || value === "job" || value === "horse_offer";

export function parseOfferLocationSuggestion(value: unknown): LocationSuggestion {
  if (!exactLocationKeys(value, ["location", "proof", "expires_at"])) throw new OfferLocationError("invalid");
  const location = parseSelectedLocation(value.location);
  if (!location || typeof value.proof !== "string" || !/^[A-Za-z0-9._-]{1,16384}$/.test(value.proof)
    || !Number.isSafeInteger(value.expires_at) || Number(value.expires_at) <= 0) throw new OfferLocationError("invalid");
  return Object.freeze({location, proof: value.proof, expires_at: Number(value.expires_at)});
}
export function parseOfferLocationCommand(value: unknown): OfferLocationCommand {
  if (exactLocationKeys(value, ["action"]) && (value.action === "keep" || value.action === "clear"))
    return Object.freeze({action: value.action});
  if (exactLocationKeys(value, ["action", "selection"]) && value.action === "select")
    return Object.freeze({action: "select", selection: parseOfferLocationSuggestion(value.selection)});
  throw new OfferLocationError("invalid");
}

type Baseline = Readonly<{countryCode: string | null; countryQuery: string; placeQuery: string}>;
export type OfferLocationDraft = Readonly<Baseline & {
  mode: "keep" | "editing" | "select" | "clear";
  selection: LocationSuggestion | null;
  savedLocation: SelectedLocation | null;
  initialized: boolean;
  baseline: Baseline;
}>;
const emptyBaseline = (): Baseline => Object.freeze({countryCode: null, countryQuery: "", placeQuery: ""});
export function newOfferLocationDraft(): OfferLocationDraft {
  const baseline = emptyBaseline();
  return Object.freeze({...baseline, mode: "clear", selection: null, savedLocation: null, initialized: false, baseline});
}
export function restoredOfferLocationDraft(location: SelectedLocation | null,
  legacy: {country: string; city: string; countryCode?: string | null} = {country: "", city: ""}): OfferLocationDraft {
  const savedLocation = location === null ? null : parseSelectedLocation(location);
  if (location !== null && !savedLocation) throw new OfferLocationError("invalid");
  const baseline = Object.freeze({countryCode: savedLocation?.country_code ?? legacy.countryCode ?? null,
    countryQuery: savedLocation?.country_name ?? legacy.country, placeQuery: savedLocation?.place_name ?? legacy.city});
  return Object.freeze({...baseline, mode: "keep", selection: null, savedLocation, initialized: true, baseline});
}
/** Only an untouched new draft may adopt a late default. Clearing is an explicit choice. */
export function prefillOfferLocation(draft: OfferLocationDraft, value: LocationSuggestion | null): OfferLocationDraft {
  if (draft.initialized) return draft;
  if (value === null) return Object.freeze({...draft, initialized: true});
  return selectOfferLocation(draft, value);
}
export function selectOfferLocation(draft: OfferLocationDraft, value: LocationSuggestion): OfferLocationDraft {
  const selection = parseOfferLocationSuggestion(value), location = selection.location;
  return Object.freeze({...draft, initialized: true, mode: "select", selection,
    countryCode: location.country_code, countryQuery: location.country_name, placeQuery: location.place_name});
}
export function changeOfferLocationCountry(draft: OfferLocationDraft, text: string, code: string | null = null): OfferLocationDraft {
  return Object.freeze({...draft, initialized: true, mode: "editing", countryCode: code, countryQuery: text,
    placeQuery: "", selection: null});
}
export function changeOfferLocationPlace(draft: OfferLocationDraft, text: string): OfferLocationDraft {
  return Object.freeze({...draft, initialized: true, mode: "editing", placeQuery: text, selection: null});
}
export function clearOfferLocation(draft: OfferLocationDraft): OfferLocationDraft {
  return Object.freeze({...draft, ...emptyBaseline(), initialized: true, mode: "clear", selection: null});
}
export function restoreOfferLocation(draft: OfferLocationDraft): OfferLocationDraft {
  return Object.freeze({...draft, ...draft.baseline, initialized: true, mode: "keep", selection: null});
}
export function selectedOfferLocation(draft: OfferLocationDraft): SelectedLocation | null {
  return draft.mode === "select" ? draft.selection?.location ?? null : draft.mode === "keep" ? draft.savedLocation : null;
}
export function validOfferLocationDraft(draft: OfferLocationDraft): boolean {
  return draft.initialized && draft.mode !== "editing" && (draft.mode !== "select" || !!draft.selection);
}
export function offerLocationCommand(draft: OfferLocationDraft): OfferLocationCommand {
  if (!validOfferLocationDraft(draft)) throw new OfferLocationError("invalid");
  return draft.mode === "select" ? Object.freeze({action: "select", selection: draft.selection!})
    : Object.freeze({action: draft.mode === "keep" ? "keep" : "clear"});
}
export function offerLocationDirty(draft: OfferLocationDraft): boolean {
  return draft.mode === "editing" || !sameSelectedLocation(draft.savedLocation, selectedOfferLocation(draft))
    || draft.countryQuery !== draft.baseline.countryQuery || draft.placeQuery !== draft.baseline.placeQuery;
}
