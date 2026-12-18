import { discoveryUuid, type DiscoveryTab } from "./discoveryLocation";
import { validFeaturedRef, type FeaturedOfferRef } from "./featuredDiscoveryResponse";
import { clearLocationReturn } from "./locationSearchReturn";
import { parseDiscoveryCursor, type DiscoveryCursor } from "./locationSearchResponse";

export type FeaturedMode = "rail" | "all";
export type FeaturedReturn = Readonly<{
  version: 1; token: string; tab: DiscoveryTab; sourceUrl: string; scopeKey: string; audienceKey: string;
  seed: string; offerRef: FeaturedOfferRef; cursor: DiscoveryCursor | null; mode: FeaturedMode;
  scrollLeft: number; top: number; scrollY: number; createdAt: number;
}>;
type Visit = Readonly<{version: 1; tab: DiscoveryTab; sourceUrl: string; scopeKey: string; audienceKey: string; seed: string; createdAt: number}>;
type Entry = Readonly<{role: "source" | "consumed" | "detail"; context: FeaturedReturn}>;
type Pending = Readonly<{role: "browse"; target: string; at: number; visit: Visit}>
  | Readonly<{role: "source" | "detail" | "resume"; target: string; at: number; context: FeaturedReturn}>;
type Scope = Readonly<{tab: DiscoveryTab; scopeKey: string; audienceKey: string}>;

const VISIT_HISTORY = "__selqiroFeaturedVisitV1", RETURN_HISTORY = "__selqiroFeaturedReturnV1";
const PENDING_STORAGE = "selqiro:featured-pending:v1", MAX_AGE = 2 * 60 * 60 * 1000, PENDING_AGE = 120_000;
let pendingMemory: Pending | null = null;
const browser = () => typeof window !== "undefined" && !!window.location && !!window.history;
const currentUrl = () => browser() ? window.location.pathname + window.location.search + window.location.hash : "";
const validTab = (value: unknown): value is DiscoveryTab => value === "products" || value === "services" || value === "jobs";
const text = (value: unknown, maximum: number): value is string => typeof value === "string" && value.length > 0
  && value.length <= maximum && !/[\u0000-\u001f\u007f]/.test(value);
const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= 10_000_000;
const fresh = (value: unknown, maximum: number, now: number): value is number => typeof value === "number" && Number.isFinite(value)
  && value >= 0 && value <= now + 1000 && now - value <= maximum;
function record(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value) || Object.getPrototypeOf(value) !== Object.prototype) return false;
  const descriptors = Object.getOwnPropertyDescriptors(value);
  return Reflect.ownKeys(value).length === Object.keys(descriptors).length
    && Object.values(descriptors).every(item => "value" in item && item.enumerable);
}
function only(value: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}

export function featuredMode(params: URLSearchParams): FeaturedMode | "invalid" {
  const values = params.getAll("featured");
  return values.length === 0 ? "rail" : values.length === 1 && values[0] === "all" ? "all" : "invalid";
}

/** Preserve every search constraint; the visit seed belongs to history, never this URL. */
export function featuredViewUrl(tab: DiscoveryTab, params: URLSearchParams, all: boolean): string {
  if (!validTab(tab)) throw new Error("featured_tab_invalid");
  const next = new URLSearchParams(params);
  if (all) next.set("featured", "all"); else next.delete("featured");
  const query = next.toString();
  return `/v2/${tab}${query ? `?${query}` : ""}`;
}

function sourceUrl(value: unknown, tab: DiscoveryTab): string | null {
  if (!text(value, 8192) || !value.startsWith("/") || /[\\\u0000-\u001f\u007f]/.test(value)) return null;
  try {
    const url = new URL(value, "https://featured.invalid");
    const relative = url.pathname + url.search + url.hash;
    return url.origin === "https://featured.invalid" && !url.username && !url.password && url.pathname === `/v2/${tab}`
      && relative === value && featuredMode(url.searchParams) !== "invalid" ? relative : null;
  } catch {return null;}
}
function tabFromUrl(value: string): DiscoveryTab | null {
  for (const tab of ["products", "services", "jobs"] as const) if (sourceUrl(value, tab)) return tab;
  return null;
}
function offerAllowed(tab: DiscoveryTab, ref: FeaturedOfferRef): boolean {
  return tab === "products" ? ref.kind === "listing" || ref.kind === "horse_offer" : ref.kind === (tab === "services" ? "service" : "job");
}
function detailHref(ref: FeaturedOfferRef): string {
  return `/v2/${ref.kind === "horse_offer" ? "horse-offer" : ref.kind}/${encodeURIComponent(ref.id)}`;
}
function newSeed(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // This is a rotation identifier, not an authorization token.
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, character => {
    const value = Math.floor(Math.random() * 16);
    return (character === "x" ? value : value & 3 | 8).toString(16);
  });
}
function normalizeVisit(value: unknown, now = Date.now()): Visit | null {
  try {
    if (!record(value) || !only(value, ["version", "tab", "sourceUrl", "scopeKey", "audienceKey", "seed", "createdAt"])
      || value.version !== 1 || !validTab(value.tab) || !text(value.scopeKey, 8192) || !text(value.audienceKey, 1024)
      || !discoveryUuid(value.seed) || !fresh(value.createdAt, MAX_AGE, now)) return null;
    const url = sourceUrl(value.sourceUrl, value.tab);
    return url ? {version: 1, tab: value.tab, sourceUrl: url, scopeKey: value.scopeKey,
      audienceKey: value.audienceKey, seed: value.seed, createdAt: value.createdAt} : null;
  } catch {return null;}
}

/** Only bounded navigation metadata survives; no offer records, titles, media or credentials are stored. */
export function normalizeFeaturedReturn(value: unknown, now = Date.now()): FeaturedReturn | null {
  try {
    if (!record(value) || !only(value, ["version", "token", "tab", "sourceUrl", "scopeKey", "audienceKey", "seed",
      "offerRef", "cursor", "mode", "scrollLeft", "top", "scrollY", "createdAt"])
      || value.version !== 1 || !validTab(value.tab) || !discoveryUuid(value.token) || !discoveryUuid(value.seed)
      || !text(value.scopeKey, 8192) || !text(value.audienceKey, 1024) || !fresh(value.createdAt, MAX_AGE, now)
      || !record(value.offerRef) || !only(value.offerRef, ["kind", "id"]) || !validFeaturedRef(value.offerRef)
      || !offerAllowed(value.tab, value.offerRef) || value.mode !== "rail" && value.mode !== "all"
      || !finite(value.top) || !finite(value.scrollLeft) || value.scrollLeft < 0 || !finite(value.scrollY) || value.scrollY < 0) return null;
    const url = sourceUrl(value.sourceUrl, value.tab);
    if (!url || featuredMode(new URL(url, "https://featured.invalid").searchParams) !== value.mode) return null;
    const cursor = parseDiscoveryCursor(value.cursor);
    if (value.mode === "rail" && cursor !== null) return null;
    return {version: 1, token: value.token, tab: value.tab, sourceUrl: url, scopeKey: value.scopeKey,
      audienceKey: value.audienceKey, seed: value.seed, offerRef: {kind: value.offerRef.kind, id: value.offerRef.id},
      cursor, mode: value.mode, scrollLeft: value.scrollLeft, top: value.top, scrollY: value.scrollY, createdAt: value.createdAt};
  } catch {return null;}
}
function historyValue(key: string): unknown {
  if (!browser()) return null;
  try {const state: unknown = window.history.state; return record(state) ? state[key] : null;} catch {return null;}
}
function writeHistory(key: string, value: unknown): void {
  if (!browser()) return;
  try {
    const state: unknown = window.history.state, next = {...(record(state) ? state : {})};
    if (value === null) delete next[key]; else next[key] = value;
    window.history.replaceState(next, "", window.location.href);
  } catch { /* Optional metadata never blocks native navigation. */ }
}
function readEntry(): Entry | null {
  try {
    const value = historyValue(RETURN_HISTORY);
    if (!record(value) || !only(value, ["role", "context"]) || value.role !== "source" && value.role !== "consumed" && value.role !== "detail") return null;
    const context = normalizeFeaturedReturn(value.context);
    return context ? {role: value.role, context} : null;
  } catch {return null;}
}
function writePending(value: Pending | null): void {
  pendingMemory = value;
  if (!browser()) return;
  try {
    if (value) window.sessionStorage.setItem(PENDING_STORAGE, JSON.stringify(value));
    else window.sessionStorage.removeItem(PENDING_STORAGE);
  } catch { /* Same-tab handoff continues in memory when session storage is blocked. */ }
}
function readPending(): Pending | null {
  if (!browser()) return null;
  let value: unknown = pendingMemory;
  try {
    const raw = window.sessionStorage.getItem(PENDING_STORAGE);
    if (raw) {
      if (raw.length > 48_000) {writePending(null); return null;}
      try {value = JSON.parse(raw);} catch {writePending(null); return null;}
    }
  } catch { /* Fall back to the same-tab handoff. */ }
  try {
    if (!record(value) || !fresh(value.at, value.role === "resume" ? MAX_AGE : PENDING_AGE, Date.now()) || !text(value.target, 8192)) {writePending(null); return null;}
    if (value.role === "browse" && only(value, ["role", "target", "at", "visit"])) {
      const visit = normalizeVisit(value.visit);
      if (visit && visit.sourceUrl === value.target) return {role: "browse", target: value.target, at: value.at, visit};
    } else if ((value.role === "source" || value.role === "detail" || value.role === "resume") && only(value, ["role", "target", "at", "context"])) {
      const context = normalizeFeaturedReturn(value.context);
      if (context && value.target === (value.role === "detail" ? detailHref(context.offerRef) : context.sourceUrl))
        return {role: value.role, target: value.target, at: value.at, context};
    }
  } catch { /* Invalid metadata is retired instead of becoming navigation input. */ }
  writePending(null); return null;
}
function matches(context: Pick<FeaturedReturn, "tab" | "scopeKey" | "audienceKey">, scope: Scope): boolean {
  return context.tab === scope.tab && context.scopeKey === scope.scopeKey && context.audienceKey === scope.audienceKey;
}

export function readFeaturedVisit(input: Scope & {preferredSeed?: string | null}): {seed: string; context: FeaturedReturn | null} {
  const fallback = () => discoveryUuid(input.preferredSeed) ? input.preferredSeed : newSeed();
  const url = currentUrl();
  if (!browser() || !validTab(input.tab) || !sourceUrl(url, input.tab) || !text(input.scopeKey, 8192) || !text(input.audienceKey, 1024))
    return {seed: fallback(), context: null};
  const pending = readPending();
  if (pending?.target === url && pending.role !== "detail") {
    if (pending.role === "browse") {
      if (matches(pending.visit, input)) writeHistory(VISIT_HISTORY, pending.visit);
    } else if (matches(pending.context, input)) {
      const source = readEntry();
      // A repeated native Back can re-arm this original entry. A fresh same-URL visit has no matching witness.
      if (pending.role === "source" || source && source.role !== "detail" && source.context.token === pending.context.token
        && source.context.sourceUrl === url && matches(source.context, input))
        writeHistory(RETURN_HISTORY, {role: "source", context: pending.context});
    }
    writePending(null);
  }
  const entry = readEntry();
  const source = entry && entry.role !== "detail" && entry.context.sourceUrl === url && matches(entry.context, input) ? entry.context : null;
  const context = entry?.role === "source" ? source : null;
  if (entry && !source) writeHistory(RETURN_HISTORY, null);
  const existing = normalizeVisit(historyValue(VISIT_HISTORY));
  // Filters may replace this entry's URL. Keep its ordering seed, but never borrow a different audience's context.
  const visit = existing?.tab === input.tab && existing.audienceKey === input.audienceKey ? existing : null;
  const seed = source?.seed ?? visit?.seed ?? fallback();
  writeHistory(VISIT_HISTORY, {version: 1, tab: input.tab, sourceUrl: url, scopeKey: input.scopeKey,
    audienceKey: input.audienceKey, seed, createdAt: source?.createdAt ?? visit?.createdAt ?? Date.now()});
  return {seed, context};
}

export function prepareFeaturedBrowse(href: string, input: {seed: string; scopeKey: string; audienceKey: string}): void {
  const tab = tabFromUrl(href);
  if (!browser() || !tab || !sourceUrl(currentUrl(), tab)) return;
  const visit = normalizeVisit({version: 1, tab, sourceUrl: href, scopeKey: input.scopeKey,
    audienceKey: input.audienceKey, seed: input.seed, createdAt: Date.now()});
  if (visit) writePending({role: "browse", target: href, at: Date.now(), visit});
}

export function saveFeaturedReturn(input: Omit<FeaturedReturn, "version" | "token" | "sourceUrl" | "createdAt" | "scrollY"> & {scrollY?: number}): FeaturedReturn | null {
  if (!browser()) return null;
  const context = normalizeFeaturedReturn({version: 1, token: newSeed(), tab: input.tab, sourceUrl: currentUrl(),
    scopeKey: input.scopeKey, audienceKey: input.audienceKey, seed: input.seed,
    offerRef: {kind: input.offerRef.kind, id: input.offerRef.id}, cursor: input.cursor, mode: input.mode,
    scrollLeft: input.scrollLeft, top: input.top, scrollY: input.scrollY ?? Math.max(0, window.scrollY), createdAt: Date.now()});
  if (!context) return null;
  clearLocationReturn();
  writeHistory(RETURN_HISTORY, {role: "source", context});
  writeHistory(VISIT_HISTORY, {version: 1, tab: context.tab, sourceUrl: context.sourceUrl, scopeKey: context.scopeKey,
    audienceKey: context.audienceKey, seed: context.seed, createdAt: context.createdAt});
  writePending({role: "detail", target: detailHref(context.offerRef), at: Date.now(), context});
  return context;
}

export function readFeaturedDetailReturn(id: string): FeaturedReturn | null {
  const url = currentUrl();
  if (!browser() || !/^\/v2\/(?:listing|horse-offer|service|job)\/[^/?#]+$/.test(url) || url.split("/").at(-1) !== id) return null;
  const pending = readPending();
  if (pending?.role === "detail" && pending.target === url && pending.context.offerRef.id === id) {
    writeHistory(RETURN_HISTORY, {role: "detail", context: pending.context});
    writePending(null);
  }
  const entry = readEntry();
  const context = entry?.role === "detail" && entry.context.offerRef.id === id && detailHref(entry.context.offerRef) === url ? entry.context : null;
  if (context) writePending({role: "resume", target: context.sourceUrl, at: Date.now(), context});
  return context;
}

export function prepareFeaturedSourceReturn(value: FeaturedReturn): void {
  const context = normalizeFeaturedReturn(value);
  if (!browser() || !context || detailHref(context.offerRef) !== currentUrl()) return;
  writePending({role: "source", target: context.sourceUrl, at: Date.now(), context});
}

/** Keep bounded entry metadata so an explicit detail traversal can re-arm it, without replaying on ordinary reads. */
export function consumeFeaturedReturn(token: string): void {
  const entry = readEntry();
  if (entry?.role === "source" && entry.context.token === token && entry.context.sourceUrl === currentUrl())
    writeHistory(RETURN_HISTORY, {role: "consumed", context: entry.context});
  const pending = readPending();
  if (pending && pending.role !== "browse" && pending.context.token === token) writePending(null);
}
