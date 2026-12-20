import {clampCoverFit} from "../../../shared/profile-media/coverFit";

/** Non-destructive display choices only; never publication or link authority. */
export type AdDraftImageFit = Readonly<{
  mode: "contain" | "cover";
  focus_x: number;
  focus_y: number;
  zoom: number;
}>;
export type AdDraftPresentation = Readonly<{
  format: "card" | "banner";
  desktop: AdDraftImageFit;
  mobile: AdDraftImageFit;
}>;

export const DEFAULT_AD_DRAFT_IMAGE_FIT: AdDraftImageFit = Object.freeze({mode: "contain", focus_x: 500, focus_y: 500, zoom: 1000});
export const DEFAULT_AD_DRAFT_PRESENTATION: AdDraftPresentation = Object.freeze({format: "banner",
  desktop: DEFAULT_AD_DRAFT_IMAGE_FIT, mobile: DEFAULT_AD_DRAFT_IMAGE_FIT});
export const LEGACY_AD_DRAFT_PRESENTATION: AdDraftPresentation = Object.freeze({...DEFAULT_AD_DRAFT_PRESENTATION, format: "card"});

const exact = (value: unknown, keys: readonly string[]): value is Record<string, unknown> => !!value
  && typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === keys.length
  && keys.every(key => Object.hasOwn(value, key));
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;

/** Wire/storage values are rejected, never silently repaired or clamped. */
export function parseAdDraftImageFit(value: unknown): AdDraftImageFit | null {
  if (!exact(value, ["mode", "focus_x", "focus_y", "zoom"]) || value.mode !== "contain" && value.mode !== "cover"
    || !integer(value.focus_x, 0, 1000) || !integer(value.focus_y, 0, 1000) || !integer(value.zoom, 1000, 2000)) return null;
  return Object.freeze({mode: value.mode as AdDraftImageFit["mode"], focus_x: value.focus_x, focus_y: value.focus_y, zoom: value.zoom});
}

export function parseAdDraftPresentation(value: unknown): AdDraftPresentation | null {
  if (!exact(value, ["format", "desktop", "mobile"]) || value.format !== "card" && value.format !== "banner") return null;
  const desktop = parseAdDraftImageFit(value.desktop), mobile = parseAdDraftImageFit(value.mobile);
  return desktop && mobile ? Object.freeze({format: value.format as AdDraftPresentation["format"], desktop, mobile}) : null;
}

/** Interactive controls can round and bound motion before writing a draft. */
export function clampAdDraftImageFit(value: AdDraftImageFit): AdDraftImageFit {
  return Object.freeze({mode: value.mode === "cover" ? "cover" : "contain", ...clampCoverFit(value)});
}
