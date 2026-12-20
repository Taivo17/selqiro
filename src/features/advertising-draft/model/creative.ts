import { isLocationCountry } from "../../../entities/location/model/countries";
import { ADVERTISING_DESTINATION_MAX_LENGTH, normalizeAdvertisingDestination } from "./destination";

export { normalizeAdvertisingDestination } from "./destination";
export type { AdvertisingDestination } from "./destination";

export type AdvertisingDraftFields = {
  advertiserName: string;
  headline: string;
  description: string;
  destinationUrl: string;
  countryCode: string;
  surface: "products" | "services" | "jobs" | "";
};

export const ADVERTISING_DRAFT_LIMITS = Object.freeze({
  advertiserName: 80, headline: 80, description: 180, destinationUrl: ADVERTISING_DESTINATION_MAX_LENGTH,
});
export const EMPTY_ADVERTISING_DRAFT_FIELDS: AdvertisingDraftFields = Object.freeze({
  advertiserName: "", headline: "", description: "", destinationUrl: "", countryCode: "", surface: "",
});

export type AdvertisingDraftIssue = "advertiserRequired" | "advertiserTooLong"
  | "headlineRequired" | "headlineTooLong" | "descriptionRequired" | "descriptionTooLong"
  | "destinationInvalid" | "countryRequired" | "surfaceRequired";
export type AdvertisingDraftIssues = Partial<Record<keyof AdvertisingDraftFields, AdvertisingDraftIssue>>;

const keys = Object.keys(EMPTY_ADVERTISING_DRAFT_FIELDS);
const surfaces: readonly string[] = ["products", "services", "jobs", ""];
const exactObject = (value: unknown, allowed: readonly string[]): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value)
  && Object.keys(value).length === allowed.length && Object.keys(value).every(key => allowed.includes(key));

function bindFields(value: unknown): AdvertisingDraftFields | null {
  if (!exactObject(value, keys) || keys.some(key => typeof value[key] !== "string")) return null;
  for (const [field, limit] of Object.entries(ADVERTISING_DRAFT_LIMITS)) {
    if ((value[field] as string).length > limit) return null;
  }
  if (value.countryCode !== "" && !isLocationCountry(value.countryCode) || !surfaces.includes(value.surface as string)) return null;
  return Object.freeze({
    advertiserName: value.advertiserName as string, headline: value.headline as string,
    description: value.description as string, destinationUrl: value.destinationUrl as string,
    countryCode: value.countryCode as string, surface: value.surface as AdvertisingDraftFields["surface"],
  });
}

/** Incomplete text and a partly typed URL may be saved. Readiness is a separate
 * preview check, never payment, moderation, ownership or publication authority. */
export function serializeAdvertisingDraftFields(fields: AdvertisingDraftFields): string {
  const bound = bindFields(fields);
  if (!bound) throw new Error("advertising_draft_invalid");
  return JSON.stringify({version: 1, fields: bound});
}

export function parseAdvertisingDraftFields(serialized: unknown): AdvertisingDraftFields | null {
  // Escaped JSON can occupy up to six characters for one original code unit.
  if (typeof serialized !== "string" || serialized.length > 16000) return null;
  try {
    const value: unknown = JSON.parse(serialized);
    if (!exactObject(value, ["version", "fields"]) || value.version !== 1) return null;
    return bindFields(value.fields);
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
  if (!description.trim()) issues.description = "descriptionRequired";
  else if (description.length > ADVERTISING_DRAFT_LIMITS.description) issues.description = "descriptionTooLong";
  if (!normalizeAdvertisingDestination(fields?.destinationUrl)) issues.destinationUrl = "destinationInvalid";
  if (!isLocationCountry(fields?.countryCode)) issues.countryCode = "countryRequired";
  if (!fields?.surface || !surfaces.includes(fields.surface)) issues.surface = "surfaceRequired";
  return Object.freeze(issues);
}
