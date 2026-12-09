import { getCurrentRelativeUrl, isListingReturnNavigation, readListingReturnContext } from "../../features/listing-navigation/model/listingReturnContext";
import { readServiceSourceReturn } from "../../features/service-navigation/model/serviceReturnContext";
import { parseDiscoveryCursor, type DiscoveryCursor } from "./locationSearchResponse";

export type DiscoveryTab = "products" | "services" | "jobs";
export type LocationReturn = Readonly<{version: 1; token: string; tab: DiscoveryTab; url: string; key: string;
  cardId: string; cursor: DiscoveryCursor | null; top: number; createdAt: number; witness: string | null}>;
const HISTORY = "__selqiroLocationSearchReturnV1", STORAGE = "selqiro:location-search-return:v1";
let memory: LocationReturn | null = null;
const plain = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;
function existingWitness(tab: DiscoveryTab, returning: boolean): string | null {
  if (tab === "products") {const context = readListingReturnContext();
    return context?.source === "products" && context.sourceUrl === getCurrentRelativeUrl() && (!returning || isListingReturnNavigation(context)) ? context.token : null;}
  if (tab === "services") return readServiceSourceReturn("services")?.token ?? null;
  return null;
}
export function normalizeLocationReturn(value: unknown, tab: DiscoveryTab, key: string, url: string, now = Date.now()): LocationReturn | null {
  try {
    if (!plain(value) || Object.keys(value).sort().join(",") !== "cardId,createdAt,cursor,key,tab,token,top,url,version,witness"
      || value.version !== 1 || value.tab !== tab || value.key !== key || value.url !== url
      || typeof value.url !== "string" || value.url.length > 8192 || (value.url !== `/v2/${tab}` && !value.url.startsWith(`/v2/${tab}?`))
      || typeof value.key !== "string" || value.key.length > 8192 || typeof value.token !== "string" || !/^[a-zA-Z0-9-]{1,100}$/.test(value.token)
      || typeof value.cardId !== "string" || !/^[a-zA-Z0-9:_-]{1,100}$/.test(value.cardId)
      || typeof value.top !== "number" || !Number.isFinite(value.top) || Math.abs(value.top) > 10000000
      || typeof value.createdAt !== "number" || !Number.isFinite(value.createdAt) || value.createdAt > now + 1000 || now - value.createdAt > 7200000
      || value.witness !== null && (typeof value.witness !== "string" || !/^[a-zA-Z0-9-]{1,100}$/.test(value.witness))) return null;
    const cursor = parseDiscoveryCursor(value.cursor);
    return {...value, cursor} as LocationReturn;
  } catch {return null;}
}
/** One clicked page, not rows or an unbounded page history, is sufficient to return without replaying earlier pages. */
export function saveLocationReturn(input: {tab: DiscoveryTab; key: string; cardId: string; cursor: DiscoveryCursor | null; top: number}): void {
  if (typeof window === "undefined") return;
  const url = window.location.pathname + window.location.search;
  const token = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  const value = normalizeLocationReturn({...input, version: 1, url, token, createdAt: Date.now(), witness: existingWitness(input.tab, false)}, input.tab, input.key, url);
  if (!value) return;
  memory = value;
  try {window.sessionStorage.setItem(STORAGE, JSON.stringify(value));} catch { /* Optional metadata has a same-tab memory fallback. */ }
  try {window.history.replaceState({...window.history.state, [HISTORY]: value.token}, "", window.location.href);} catch { /* The detail link still works. */ }
}
export function readLocationReturn(tab: DiscoveryTab, key: string): LocationReturn | null {
  if (typeof window === "undefined") return null;
  const url = window.location.pathname + window.location.search;
  let value: unknown = memory;
  try {const raw = window.sessionStorage.getItem(STORAGE); if (raw && raw.length <= 40000) value = JSON.parse(raw);} catch { /* Use memory if storage is blocked. */ }
  const entry = normalizeLocationReturn(value, tab, key, url);
  if (!entry) return null;
  const sourceToken: unknown = plain(window.history.state) ? window.history.state[HISTORY] : null;
  return sourceToken === entry.token || entry.witness !== null && existingWitness(tab, true) === entry.witness ? entry : null;
}
export function clearLocationReturn(token?: string): void {
  if (typeof window === "undefined") return;
  if (token && memory && memory.token !== token) return;
  memory = null;
  try {const raw = window.sessionStorage.getItem(STORAGE); if (!token || !raw || JSON.parse(raw)?.token === token) window.sessionStorage.removeItem(STORAGE);} catch { /* Metadata is optional. */ }
  try {if (!token || window.history.state?.[HISTORY] === token) {const state = {...window.history.state}; delete state[HISTORY]; window.history.replaceState(state, "", window.location.href);}} catch { /* Metadata is optional. */ }
}
