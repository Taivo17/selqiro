import { createListingCreateDraft, type ListingCreateDraft } from "./listingCreateDraft";
import { parseOfferLocationSuggestion, type OfferLocationDraft } from "../../../entities/location/model/offerLocation";
import { parseSelectedLocation } from "../../../entities/location/model/location";
import { isListingCondition } from "../../../entities/listing/model/listingCondition";
import { isListingRentalPeriod, isListingTransactionKind } from "../../../entities/listing/model/listingOfferTerms";
import type { EditableDraftBinding, EditableDraftData } from "../../../shared/drafts/editableDraftStore";

const fail = (): never => {throw new Error("editable_draft_unavailable");};
const object = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return fail();
  return value as Record<string, unknown>;
};
const exact = (value: unknown, keys: readonly string[]) => {
  const record = object(value);
  if (Object.keys(record).length !== keys.length || Object.keys(record).some(key => !keys.includes(key))) return fail();
  return record;
};
const text = (value: unknown, max = 16384): string => typeof value === "string" && value.length <= max ? value : fail();
const country = (value: unknown): string | null => value === null || typeof value === "string" && /^[A-Z]{2}$/.test(value) ? value : fail();
function textField(value: unknown): ListingCreateDraft["title"] {
  const r = exact(value, ["value", "source"]);
  if (!["empty", "user", "ai"].includes(String(r.source))) return fail();
  return {value: text(r.value, 65536), source: r.source as ListingCreateDraft["title"]["source"]};
}
function fields(value: unknown): ListingCreateDraft["ordinaryFields"] {
  const r = object(value), required = ["categoryPath", "transactionKind", "rentalPeriod", "condition", "priceKind", "amountInput",
    "currencyInput", "country", "city", "detailValues"];
  if (required.some(key => !Object.hasOwn(r, key)) || Object.keys(r).some(key => ![...required, "retainedCurrencyInput"].includes(key))
    || !Array.isArray(r.categoryPath) || r.categoryPath.length > 3
    || r.transactionKind !== "" && !isListingTransactionKind(r.transactionKind)
    || r.rentalPeriod !== "" && !isListingRentalPeriod(r.rentalPeriod)
    || r.condition !== "" && !isListingCondition(r.condition)
    || !["fixed", "free", "negotiable", "unspecified"].includes(String(r.priceKind))) return fail();
  const details = object(r.detailValues);
  if (Object.keys(details).length > 100) return fail();
  const detailValues = Object.fromEntries(Object.entries(details).map(([key, val]) => [text(key, 128), text(val)]));
  return {categoryPath: r.categoryPath.map(item => text(item, 128)), transactionKind: r.transactionKind,
    rentalPeriod: r.rentalPeriod, condition: r.condition, priceKind: r.priceKind as ListingCreateDraft["ordinaryFields"]["priceKind"],
    amountInput: text(r.amountInput, 128),
    currencyInput: text(r.currencyInput, 16), retainedCurrencyInput: text(r.retainedCurrencyInput ?? "", 16),
    country: text(r.country, 256), city: text(r.city, 256), detailValues};
}
function location(value: unknown): OfferLocationDraft {
  const r = exact(value, ["countryCode", "countryQuery", "placeQuery", "mode", "selection", "savedLocation", "initialized", "baseline"]);
  const base = exact(r.baseline, ["countryCode", "countryQuery", "placeQuery"]);
  if (!["keep", "editing", "select", "clear"].includes(String(r.mode)) || typeof r.initialized !== "boolean") return fail();
  const selected = r.selection === null ? null : parseOfferLocationSuggestion(r.selection);
  const saved = r.savedLocation === null ? null : parseSelectedLocation(r.savedLocation);
  if (r.savedLocation !== null && !saved || r.mode === "select" && !selected) return fail();
  // Retain original expiry. Restoring a draft never extends a location proof.
  return {countryCode: country(r.countryCode), countryQuery: text(r.countryQuery, 256), placeQuery: text(r.placeQuery, 256),
    mode: r.mode as OfferLocationDraft["mode"], selection: selected, savedLocation: saved, initialized: r.initialized,
    baseline: {countryCode: country(base.countryCode), countryQuery: text(base.countryQuery, 256), placeQuery: text(base.placeQuery, 256)}};
}
export function captureOrdinaryEditableDraft(value: ListingCreateDraft, binding: EditableDraftBinding,
  photoIds: WeakMap<File, string>, uuid: () => string): EditableDraftData {
  if (value.contentType !== "listing") return fail();
  const saved = {version: 1, title: textField(value.title), description: textField(value.description),
    ordinaryFields: fields(value.ordinaryFields), ordinaryLocation: location(value.ordinaryLocation)};
  return {...binding, fields: JSON.stringify(saved), photos: value.files.map(file => {
    let id = photoIds.get(file); if (!id) {id = uuid(); photoIds.set(file, id);}
    return {id, name: file.name, type: file.type, lastModified: file.lastModified,
      bytes: file.slice(0, file.size, file.type)};
  })};
}
export function restoreOrdinaryEditableDraft(data: EditableDraftData, photoIds: WeakMap<File, string>): ListingCreateDraft {
  const r = exact(JSON.parse(data.fields), ["version", "title", "description", "ordinaryFields", "ordinaryLocation"]);
  if (r.version !== 1) return fail();
  const restored = {...createListingCreateDraft(), title: textField(r.title), description: textField(r.description),
    ordinaryFields: fields(r.ordinaryFields), ordinaryLocation: location(r.ordinaryLocation),
    files: data.photos.map(photo => {
      const file = new File([photo.bytes], photo.name, {type: photo.type, lastModified: photo.lastModified});
      photoIds.set(file, photo.id); return file;
    })};
  return restored;
}
export function sameEditableDraftBinding(a: EditableDraftBinding | null | undefined, b: EditableDraftBinding | null | undefined): boolean {
  return !!a && !!b && a.draftId === b.draftId && a.contentRevision === b.contentRevision;
}
