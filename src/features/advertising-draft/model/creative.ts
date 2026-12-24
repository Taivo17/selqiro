import { isLocationCountry } from "../../../entities/location/model/countries";
import { ADVERTISING_DESTINATION_MAX_LENGTH } from "./destination";
import { reviewDestinationTarget } from "../../../entities/advertising-draft/model/reviewDestination";
import {DEFAULT_AD_DRAFT_PRESENTATION, LEGACY_AD_DRAFT_PRESENTATION, parseAdDraftPresentation,
  type AdDraftPresentation} from "../../../entities/advertising-draft/model/presentation";

export { normalizeAdvertisingDestination } from "./destination";
export type { AdvertisingDestination } from "./destination";

type AdvertisingDraftTextFields = {
  advertiserName: string;
  headline: string;
  description: string;
  destinationUrl: string;
  countryCode: string;
  surface: "products" | "services" | "jobs" | "";
  scope: "country" | "local";
  centerId: string;
  radiusKm: "10" | "25" | "50";
};
export type AdvertisingDraftTextField = keyof AdvertisingDraftTextFields;
export type AdvertisingDraftFields = AdvertisingDraftTextFields & {presentation: AdDraftPresentation};

export const ADVERTISING_DRAFT_LIMITS = Object.freeze({
  advertiserName: 80, headline: 80, description: 180, destinationUrl: ADVERTISING_DESTINATION_MAX_LENGTH,
});
export const EMPTY_ADVERTISING_DRAFT_FIELDS: AdvertisingDraftFields = Object.freeze({
  advertiserName: "", headline: "", description: "", destinationUrl: "", countryCode: "", surface: "",
  scope: "country", centerId: "", radiusKm: "25",
  presentation: DEFAULT_AD_DRAFT_PRESENTATION,
});

export type AdvertisingDraftIssue = "advertiserRequired" | "advertiserTooLong"
  | "headlineRequired" | "headlineTooLong" | "descriptionRequired" | "descriptionTooLong"
  | "destinationInvalid" | "countryRequired" | "surfaceRequired" | "placeRequired";
export type AdvertisingDraftIssues = Partial<Record<keyof AdvertisingDraftFields, AdvertisingDraftIssue>>;

const keys = Object.keys(EMPTY_ADVERTISING_DRAFT_FIELDS).filter(key => key !== "presentation");
const legacyKeys = keys.filter(key => !["scope", "centerId", "radiusKm"].includes(key));
const surfaces: readonly string[] = ["products", "services", "jobs", ""];
const centerId = (value: string) => value === "" || /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value)
  && value !== "00000000-0000-0000-0000-000000000000";
const exactObject = (value: unknown, allowed: readonly string[]): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value)
  && Object.keys(value).length === allowed.length && Object.keys(value).every(key => allowed.includes(key));

function bindFields(value: unknown): AdvertisingDraftTextFields | null {
  if (!exactObject(value, keys) || keys.some(key => typeof value[key] !== "string")) return null;
  for (const [field, limit] of Object.entries(ADVERTISING_DRAFT_LIMITS)) {
    if ((value[field] as string).length > limit) return null;
  }
  if (value.countryCode !== "" && !isLocationCountry(value.countryCode) || !surfaces.includes(value.surface as string)) return null;
  if (!["country", "local"].includes(value.scope as string) || !["10", "25", "50"].includes(value.radiusKm as string)
    || !centerId(value.centerId as string) || value.centerId !== "" && (!value.countryCode || value.scope !== "local")) return null;
  return Object.freeze({
    advertiserName: value.advertiserName as string, headline: value.headline as string,
    description: value.description as string, destinationUrl: value.destinationUrl as string,
    countryCode: value.countryCode as string, surface: value.surface as AdvertisingDraftFields["surface"],
    scope: value.scope as AdvertisingDraftFields["scope"], centerId: value.centerId as string,
    radiusKm: value.radiusKm as AdvertisingDraftFields["radiusKm"],
  });
}

/** Incomplete text and a partly typed URL may be saved. Readiness is a separate
 * preview check, never payment, moderation, ownership or publication authority. */
export function serializeAdvertisingDraftFields(fields: AdvertisingDraftFields): string {
  if (!exactObject(fields, [...keys, "presentation"])) throw new Error("advertising_draft_invalid");
  const {presentation: value, ...textFields} = fields;
  const bound = bindFields(textFields), presentation = parseAdDraftPresentation(value);
  if (!bound || !presentation) throw new Error("advertising_draft_invalid");
  return JSON.stringify({version: 3, fields: bound, presentation});
}

export function parseAdvertisingDraftFields(serialized: unknown): AdvertisingDraftFields | null {
  // Escaped JSON can occupy up to six characters for one original code unit.
  if (typeof serialized !== "string" || serialized.length > 16000) return null;
  try {
    const value: unknown = JSON.parse(serialized);
    if (exactObject(value, ["version", "fields", "presentation"]) && value.version === 3) {
      const fields = bindFields(value.fields), presentation = parseAdDraftPresentation(value.presentation);
      return fields && presentation ? Object.freeze({...fields, presentation}) : null;
    }
    if (!exactObject(value, ["version", "fields"])) return null;
    const fields = value.version === 1 && exactObject(value.fields, legacyKeys)
      ? bindFields({...value.fields, scope: "country", centerId: "", radiusKm: "25"})
      : value.version === 2 ? bindFields(value.fields) : null;
    return fields ? Object.freeze({...fields, presentation: LEGACY_AD_DRAFT_PRESENTATION}) : null;
  } catch {
    return null;
  }
}

/** These issues describe creative completeness for a private preview only.
 * A known country does not imply that advertising is sold in that market. */
export function validateAdvertisingDraftFields(fields: AdvertisingDraftFields): AdvertisingDraftIssues {
  const issues: AdvertisingDraftIssues = {};
  const text = (value: unknown) => typeof value === "string" ? value : "";
  const advertiser = text(fields?.advertiserName), headline = text(fields?.headline), description = text(fields?.description);
  if (!advertiser.trim()) issues.advertiserName = "advertiserRequired";
  else if (advertiser.length > ADVERTISING_DRAFT_LIMITS.advertiserName) issues.advertiserName = "advertiserTooLong";
  if (!headline.trim()) issues.headline = "headlineRequired";
  else if (headline.length > ADVERTISING_DRAFT_LIMITS.headline) issues.headline = "headlineTooLong";
  if (!description.trim() && fields?.presentation?.format !== "banner") issues.description = "descriptionRequired";
  else if (description.length > ADVERTISING_DRAFT_LIMITS.description) issues.description = "descriptionTooLong";
  if (!reviewDestinationTarget(fields?.destinationUrl)) issues.destinationUrl = "destinationInvalid";
  if (!isLocationCountry(fields?.countryCode)) issues.countryCode = "countryRequired";
  if (!fields?.surface || !surfaces.includes(fields.surface)) issues.surface = "surfaceRequired";
  if (fields?.scope === "local" && (!fields.centerId || !centerId(fields.centerId))) issues.centerId = "placeRequired";
  return Object.freeze(issues);
}
