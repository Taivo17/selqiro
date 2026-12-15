import { NEWS_RETURN_HISTORY_LIMIT, type NewsResume } from "./newsState";
import { newsUuid } from "./types";

export type NewsReturnContext = Readonly<{
  version: 1; token: string; userId: string; identityId: string; createdAt: number;
  resume: NewsResume; anchor: string | null; anchorTop: number; scrollY: number; targetHref: string;
}>;
type Entry = Readonly<{role: "source" | "detail"; context: NewsReturnContext}>;
const KEY = "__selqiroNewsReturnV1", PENDING = "selqiro:news-return-pending:v1", MAX_AGE = 2 * 60 * 60 * 1000;
let pendingMemory: {entry: Entry; target: string; at: number} | null = null;
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= 10_000_000;
const cursor = (value: unknown): value is string | null => value === null || typeof value === "string" && value.length > 0 && value.length <= 2048 && /^[A-Za-z0-9+/=_-]+$/.test(value);
const cursors = (value: unknown): value is readonly (string | null)[] => Array.isArray(value) && value.length <= NEWS_RETURN_HISTORY_LIMIT && value.every(cursor);
const browser = () => typeof window !== "undefined" && !!window.location && !!window.history;
const path = () => browser() ? window.location.pathname + window.location.search + window.location.hash : "";
function resume(value: unknown): NewsResume | null {
  if (!record(value) || !newsUuid(value.snapshot) || !Number.isInteger(value.periodOffset) || Number(value.periodOffset) < 0
    || Number(value.periodOffset) > 5200 || !cursor(value.groupCursor) || !cursors(value.previousGroupCursors)) return null;
  let collection: NewsResume["collection"] = null;
  if (value.collection !== null) {
    const c = value.collection;
    if (!record(c) || !newsUuid(c.publisherIdentityId) || !["listings", "announcements"].includes(String(c.kind))
      || !cursor(c.cursor) || !cursors(c.previousCursors)) return null;
    collection = {publisherIdentityId: c.publisherIdentityId, kind: c.kind as "listings" | "announcements", cursor: c.cursor, previousCursors: [...c.previousCursors]};
  }
  return {snapshot: value.snapshot, periodOffset: value.periodOffset as number, groupCursor: value.groupCursor,
    previousGroupCursors: [...value.previousGroupCursors], collection};
}
/** Whitelist UI metadata only; unknown fields are discarded, not persisted. */
export function normalizeNewsReturn(value: unknown): NewsReturnContext | null {
  if (!record(value) || value.version !== 1 || typeof value.token !== "string" || !/^[a-zA-Z0-9-]{1,100}$/.test(value.token)
    || !newsUuid(value.userId) || !newsUuid(value.identityId) || !finite(value.anchorTop) || !finite(value.scrollY) || value.scrollY < 0
    || typeof value.createdAt !== "number" || !Number.isFinite(value.createdAt) || value.createdAt > Date.now() + 1000
    || Date.now() - value.createdAt > MAX_AGE || typeof value.targetHref !== "string"
    || !/^\/v2\/(?:listing\/-?[0-9]{1,19}|horse-offer\/[0-9a-f-]{36}|profile\/[^/?#\\]{1,480})$/.test(value.targetHref)
    || value.anchor !== null && (typeof value.anchor !== "string" || !/^(?:publisher|listing|horse_offer|announcement):[0-9a-f-]{1,40}$/.test(value.anchor))) return null;
  const saved = resume(value.resume);
  if (!saved) return null;
  return {version: 1, token: value.token, userId: value.userId, identityId: value.identityId, createdAt: value.createdAt,
    resume: saved, anchor: value.anchor as string | null, anchorTop: value.anchorTop, scrollY: value.scrollY, targetHref: value.targetHref};
}
function writeEntry(entry: Entry) {
  if (!browser()) return;
  try {window.history.replaceState({...window.history.state, [KEY]: entry}, "", window.location.href);} catch { /* Navigation still works. */ }
}
function readEntry(): Entry | null {
  if (!browser()) return null;
  const entry: unknown = window.history.state?.[KEY];
  if (!record(entry) || entry.role !== "source" && entry.role !== "detail") return null;
  const context = normalizeNewsReturn(entry.context);
  return context ? {role: entry.role, context} : null;
}
function pending(entry: Entry, target: string) {
  pendingMemory = {entry, target, at: Date.now()};
  try {window.sessionStorage.setItem(PENDING, JSON.stringify(pendingMemory));} catch { /* In-memory handoff remains. */ }
}
function take(role: Entry["role"]) {
  if (!browser()) return;
  let value: unknown = pendingMemory;
  try {const raw = window.sessionStorage.getItem(PENDING); if (raw && raw.length <= 100_000) value = JSON.parse(raw);} catch { /* Use memory. */ }
  if (!record(value) || value.target !== path() || typeof value.at !== "number" || Date.now() - value.at > 120_000
    || value.at > Date.now() + 1000 || !record(value.entry) || value.entry.role !== role) return;
  const context = normalizeNewsReturn(value.entry.context);
  if (context) writeEntry({role, context});
  pendingMemory = null;
  try {window.sessionStorage.removeItem(PENDING);} catch { /* No persistent handoff is needed. */ }
}
export function saveNewsReturn(input: Omit<NewsReturnContext, "version" | "token" | "createdAt" | "scrollY">) {
  if (!browser() || path() !== "/v2/news") return;
  const context = normalizeNewsReturn({...input, version: 1, token: crypto.randomUUID(), createdAt: Date.now(), scrollY: Math.max(0, window.scrollY)});
  if (!context) return;
  writeEntry({role: "source", context}); pending({role: "detail", context}, context.targetHref);
}
export function readNewsSourceReturn(userId: string, identityId: string): NewsReturnContext | null {
  if (path() !== "/v2/news") return null;
  take("source"); const entry = readEntry();
  if (!entry || entry.role !== "source" || entry.context.userId !== userId || entry.context.identityId !== identityId) return null;
  return entry.context;
}
export function readNewsDetailReturn(listingId: string): NewsReturnContext | null {
  if (!/^\/v2\/(?:listing|horse-offer)\//.test(path())) return null;
  take("detail"); const entry = readEntry();
  return entry?.role === "detail" && entry.context.targetHref === path()
    && path().split("/").at(-1) === listingId ? entry.context : null;
}
export function prepareNewsReturn(context: NewsReturnContext) {if (browser()) pending({role: "source", context}, "/v2/news");}
export function clearNewsReturn() {
  if (!browser()) return;
  pendingMemory = null;
  try {window.sessionStorage.removeItem(PENDING); const next = {...window.history.state}; delete next[KEY]; window.history.replaceState(next, "", window.location.href);} catch { /* A fresh read remains available. */ }
}
export function restoreNewsAnchor(context: Pick<NewsReturnContext, "anchor" | "anchorTop" | "scrollY">) {
  if (!browser()) return;
  const anchor = [...document.querySelectorAll<HTMLElement>("[data-news-anchor]")].find(element => element.dataset.newsAnchor === context.anchor);
  const strip = anchor?.closest<HTMLElement>("[data-news-offer-strip]");
  if (anchor && strip && strip.scrollWidth > strip.clientWidth) {
    const card = anchor.getBoundingClientRect(), viewport = strip.getBoundingClientRect();
    const left = card.left < viewport.left ? card.left - viewport.left : card.right > viewport.right ? card.right - viewport.right : 0;
    // Reveal the selected offer without scrollIntoView moving the page or changing focus.
    if (left) strip.scrollBy({left, behavior: "auto"});
  }
  window.scrollTo({top: anchor ? Math.max(0, window.scrollY + anchor.getBoundingClientRect().top - context.anchorTop) : context.scrollY, behavior: "auto"});
}
