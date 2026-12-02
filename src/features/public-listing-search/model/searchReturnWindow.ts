import { getCurrentRelativeUrl, isListingReturnNavigation, readListingReturnContext,
  type ListingReturnContext } from "../../listing-navigation/model/listingReturnContext";
import { PUBLIC_SEARCH_MAX_OFFSET } from "../../../entities/listing/model/publicSearch";

export type SearchReturnWindow = {firstOffset: number; loadedOffset: number; targetOffset: number};
const KEY = "selqiro:listing-search-window:v1";
const offset = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= PUBLIC_SEARCH_MAX_OFFSET;

/** Only numeric page positions enter session storage, never cached public rows. */
export function saveSearchReturnWindow(context: ListingReturnContext | null, window: SearchReturnWindow) {
  if (!context || context.source !== "products" || typeof globalThis.window === "undefined") return;
  try {globalThis.window.sessionStorage.setItem(KEY, JSON.stringify({token: context.token, ...window}));} catch { /* Optional navigation convenience. */ }
}
export function readSearchReturnWindow(firstOffset: number): SearchReturnWindow | null {
  if (typeof window === "undefined") return null;
  const context = readListingReturnContext();
  if (!context || context.source !== "products" || context.sourceUrl !== getCurrentRelativeUrl() || !isListingReturnNavigation(context)) return null;
  try {
    const value = JSON.parse(window.sessionStorage.getItem(KEY) ?? "null");
    if (!value || value.token !== context.token || value.firstOffset !== firstOffset
      || !offset(value.firstOffset) || !offset(value.loadedOffset) || !offset(value.targetOffset)
      || value.targetOffset < value.firstOffset || value.loadedOffset < value.targetOffset) return null;
    return {firstOffset: value.firstOffset, loadedOffset: value.loadedOffset, targetOffset: value.targetOffset};
  } catch {return null;}
}
