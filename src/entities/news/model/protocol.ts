import type {PublicSearchCard} from "../../listing/model/publicSearchResponse";
import {parsePublicMarketplaceCard} from "../../listing/model/publicRead/publicMarketplace";
import {parsePublicService, type PublicServiceOffer} from "../../service/model/publicService";
import {parsePublicJob} from "../../job/model/jobParsers";
import type {PublicJob} from "../../job/model/types";
import type {PublicAnnouncement} from "../../profile-announcement/model/protocol";
import {announcementUuid} from "../../profile-announcement/model/protocol";
import {parsePublicAnnouncement} from "../../profile-announcement/model/readParsers";

export const NEWS_CONTRACT = "profile-news-v3" as const;
// Mixed publisher pages include independent listing, service and job previews.
// Keep the same bounded UTF-8 envelope on both sides of the HTTP endpoint.
export const NEWS_LIMITS = Object.freeze({groups: 10, previews: 4, items: 24, periodOffset: 5200, cursor: 2048,
  responseBytes: 1024 * 1024});
export type NewsCollectionKind = "listings" | "services" | "jobs" | "announcements";
export type NewsActor = Readonly<{expectedUserId: string; expectedIdentityId: string}>;
export type NewsRequest = NewsActor & Readonly<{
  mode: "groups" | "publisher" | "refresh-check";
  snapshot?: string; anchorSnapshot?: string; periodOffset?: number; cursor?: string | null;
  publisherIdentityId?: string; kind?: NewsCollectionKind;
}>;
export type NewsPublisher = Readonly<{identityId: string; slug: string; displayName: string; avatarUrl: string | null}>;
export type NewsGroup = Readonly<{publisher: NewsPublisher; anchor: string; previews: readonly PublicSearchCard[];
  services: readonly PublicServiceOffer[]; jobs: readonly PublicJob[]; announcement: PublicAnnouncement | null;
  hasMoreListings: boolean; hasMoreServices: boolean; hasMoreJobs: boolean; hasMoreAnnouncements: boolean}>;
type NewsCommon = Readonly<{contract: typeof NEWS_CONTRACT; actorUserId: string; actorIdentityId: string;
  snapshot: string; windowStart: string; windowEnd: string; periodOffset: number; expiresAt: string}>;
export type NewsGroupsPage = NewsCommon & Readonly<{mode: "groups"; groups: readonly NewsGroup[];
  nextCursor: string | null; hasOlder: boolean; hasFollowedProfiles: boolean}>;
export type NewsPublisherPage = NewsCommon & Readonly<{mode: "publisher"; publisher: NewsPublisher;
  kind: NewsCollectionKind; items: readonly PublicSearchCard[] | readonly PublicServiceOffer[] | readonly PublicJob[] | readonly PublicAnnouncement[]; nextCursor: string | null}>;
export type NewsRefreshResult = Readonly<{contract: typeof NEWS_CONTRACT; mode: "refresh-check";
  actorUserId: string; actorIdentityId: string; snapshot: string; hasNew: boolean}>;
export type NewsResponse = NewsGroupsPage | NewsPublisherPage | NewsRefreshResult;
export type NewsErrorCode = "input" | "response";
export class NewsError extends Error {
  constructor(readonly code: NewsErrorCode) {super(`news_${code}_invalid`); this.name = "NewsError";}
}
export function newsFail(code: NewsErrorCode): never {throw new NewsError(code);}
function fail(): never {return newsFail("response");}
function check(value: unknown): asserts value {if (!value) fail();}
function record(value: unknown, keys: readonly string[]): Record<string, unknown> {
  check(value && typeof value === "object" && !Array.isArray(value));
  const r = value as Record<string, unknown>;
  check(Object.keys(r).length === keys.length && keys.every(k => Object.hasOwn(r, k))); return r;
}
function timestamp(value: unknown): value is string {
  return typeof value === "string" && value.length <= 64 && Number.isFinite(Date.parse(value))
    && /^\d{4}-\d{2}-\d{2}T/.test(value);
}
function cursor(value: unknown): string | null {
  check(value === null || (typeof value === "string" && value.length > 0 && value.length <= NEWS_LIMITS.cursor
    && /^[A-Za-z0-9+/=_-]+$/.test(value))); return value as string | null;
}
export function parseNewsRequest(value: unknown): NewsRequest {
  if (!value || typeof value !== "object" || Array.isArray(value)) return newsFail("input");
  const r = value as Record<string, unknown>, base = ["expectedUserId", "expectedIdentityId", "mode"];
  const allowed = r.mode === "groups" ? [...base, "snapshot", "anchorSnapshot", "periodOffset", "cursor"]
    : r.mode === "publisher" ? [...base, "snapshot", "periodOffset", "cursor", "publisherIdentityId", "kind"]
    : r.mode === "refresh-check" ? [...base, "snapshot"] : [];
  if (!allowed.length || Object.keys(r).some(k => !allowed.includes(k)) || base.some(k => !Object.hasOwn(r, k))
    || !announcementUuid(r.expectedUserId) || !announcementUuid(r.expectedIdentityId)
    || (r.snapshot !== undefined && !announcementUuid(r.snapshot))
    || (r.anchorSnapshot !== undefined && (!announcementUuid(r.anchorSnapshot) || r.snapshot !== undefined || r.cursor != null))
    || (r.mode !== "groups" && !announcementUuid(r.snapshot))
    || (r.cursor !== undefined && r.cursor !== null && (typeof r.cursor !== "string" || !r.cursor.length
      || r.cursor.length > NEWS_LIMITS.cursor || !/^[A-Za-z0-9+/=_-]+$/.test(r.cursor)))
    || (r.mode === "groups" && r.cursor && !r.snapshot)
    || (r.periodOffset !== undefined && (!Number.isSafeInteger(r.periodOffset)
      || Number(r.periodOffset) < 0 || Number(r.periodOffset) > NEWS_LIMITS.periodOffset))
    || (r.mode === "publisher" && (!announcementUuid(r.publisherIdentityId)
      || (r.kind !== "listings" && r.kind !== "services" && r.kind !== "jobs" && r.kind !== "announcements")))) return newsFail("input");
  return Object.freeze({...r}) as NewsRequest;
}
function publisher(value: unknown): NewsPublisher {
  const r = record(value, ["identityId", "slug", "displayName", "avatarUrl"]);
  check(announcementUuid(r.identityId) && typeof r.slug === "string" && r.slug.length > 0 && r.slug.length <= 160
    && typeof r.displayName === "string" && r.displayName.length > 0 && r.displayName.length <= 300);
  check(r.avatarUrl === null || (typeof r.avatarUrl === "string" && r.avatarUrl.length <= 4096
    && (/^https?:\/\//.test(r.avatarUrl) || /^\/(?!\/)/.test(r.avatarUrl))));
  return Object.freeze(r as NewsPublisher);
}
function cards(value: unknown, limit: number): readonly PublicSearchCard[] {
  check(Array.isArray(value) && value.length <= limit);
  const items = value.map(parsePublicMarketplaceCard);
  check(new Set(items.map(i => `${i.contentType}:${i.id}`)).size === items.length);
  return Object.freeze(items);
}
function services(value: unknown, limit: number, identityId: string): readonly PublicServiceOffer[] {
  check(Array.isArray(value) && value.length <= limit);
  const items = value.map(value => {
    const item = parsePublicService(value);
    check(item !== null && item.identityId === identityId && item.images.length <= 1
      && [...item.description].length <= 280); return item;
  });
  check(new Set(items.map(item => item.id)).size === items.length);
  return Object.freeze(items);
}
function jobs(value: unknown, limit: number, identityId: string): readonly PublicJob[] {
  check(Array.isArray(value) && value.length <= limit);
  const items = value.map(value => {
    const item = parsePublicJob(value);
    check(item.identity_id === identityId && [...item.content.description].length <= 280); return item;
  });
  check(new Set(items.map(item => item.content_id)).size === items.length);
  return Object.freeze(items);
}
function group(value: unknown): NewsGroup {
  const r = record(value, ["publisher", "anchor", "previews", "services", "jobs", "announcement",
    "hasMoreListings", "hasMoreServices", "hasMoreJobs", "hasMoreAnnouncements"]);
  const author = publisher(r.publisher), previews = cards(r.previews, NEWS_LIMITS.previews);
  const serviceItems = services(r.services, NEWS_LIMITS.previews, author.identityId);
  const jobItems = jobs(r.jobs, NEWS_LIMITS.previews, author.identityId);
  check(timestamp(r.anchor) && typeof r.hasMoreListings === "boolean" && typeof r.hasMoreServices === "boolean"
    && typeof r.hasMoreJobs === "boolean" && typeof r.hasMoreAnnouncements === "boolean");
  const announcement = r.announcement === null ? null : parsePublicAnnouncement(r.announcement, author.identityId);
  check(previews.length > 0 || serviceItems.length > 0 || jobItems.length > 0 || announcement !== null);
  check(!r.hasMoreListings || previews.length === NEWS_LIMITS.previews);
  check(!r.hasMoreServices || serviceItems.length === NEWS_LIMITS.previews);
  check(!r.hasMoreJobs || jobItems.length === NEWS_LIMITS.previews);
  check(!r.hasMoreAnnouncements || announcement !== null);
  return Object.freeze({publisher: author, anchor: r.anchor, previews, services: serviceItems, jobs: jobItems, announcement,
    hasMoreListings: r.hasMoreListings, hasMoreServices: r.hasMoreServices, hasMoreJobs: r.hasMoreJobs, hasMoreAnnouncements: r.hasMoreAnnouncements});
}
const COMMON = ["contract", "mode", "actorUserId", "actorIdentityId", "snapshot", "windowStart", "windowEnd", "periodOffset", "expiresAt"];
function common(r: Record<string, unknown>): NewsCommon {
  check(r.contract === NEWS_CONTRACT && announcementUuid(r.actorUserId) && announcementUuid(r.actorIdentityId)
    && announcementUuid(r.snapshot) && timestamp(r.windowStart) && timestamp(r.windowEnd) && timestamp(r.expiresAt)
    && Date.parse(r.windowStart) < Date.parse(r.windowEnd) && Number.isSafeInteger(r.periodOffset)
    && Number(r.periodOffset) >= 0 && Number(r.periodOffset) <= NEWS_LIMITS.periodOffset);
  return {contract: NEWS_CONTRACT, actorUserId: r.actorUserId, actorIdentityId: r.actorIdentityId, snapshot: r.snapshot,
    windowStart: r.windowStart, windowEnd: r.windowEnd, periodOffset: r.periodOffset as number, expiresAt: r.expiresAt};
}
/** Decode the original database wire, not an already normalised card envelope. */
export function parseNewsResponse(value: unknown): NewsResponse {
  check(value && typeof value === "object" && !Array.isArray(value));
  const mode = (value as Record<string, unknown>).mode;
  if (mode === "refresh-check") {
    const r = record(value, ["contract", "mode", "actorUserId", "actorIdentityId", "snapshot", "hasNew"]);
    check(r.contract === NEWS_CONTRACT && announcementUuid(r.actorUserId) && announcementUuid(r.actorIdentityId)
      && announcementUuid(r.snapshot) && typeof r.hasNew === "boolean");
    return Object.freeze(r as NewsRefreshResult);
  }
  if (mode === "groups") {
    const r = record(value, [...COMMON, "groups", "nextCursor", "hasOlder", "hasFollowedProfiles"]), c = common(r);
    check(Array.isArray(r.groups) && r.groups.length <= NEWS_LIMITS.groups && typeof r.hasOlder === "boolean"
      && typeof r.hasFollowedProfiles === "boolean");
    const groups = Object.freeze(r.groups.map(group));
    check(new Set(groups.map(g => g.publisher.identityId)).size === groups.length);
    const nextCursor = cursor(r.nextCursor); check(nextCursor === null || groups.length === NEWS_LIMITS.groups);
    return Object.freeze({...c, mode, groups, nextCursor, hasOlder: r.hasOlder, hasFollowedProfiles: r.hasFollowedProfiles});
  }
  if (mode === "publisher") {
    const r = record(value, [...COMMON, "publisher", "kind", "items", "nextCursor"]), c = common(r), author = publisher(r.publisher);
    check(r.kind === "listings" || r.kind === "services" || r.kind === "jobs" || r.kind === "announcements");
    check(Array.isArray(r.items) && r.items.length <= NEWS_LIMITS.items);
    const items = r.kind === "listings" ? cards(r.items, NEWS_LIMITS.items)
      : r.kind === "services" ? services(r.items, NEWS_LIMITS.items, author.identityId)
      : r.kind === "jobs" ? jobs(r.items, NEWS_LIMITS.items, author.identityId)
      : Object.freeze(r.items.map(item => parsePublicAnnouncement(item, author.identityId)));
    check(new Set(items.map(i => "content_id" in i ? i.content_id : i.id)).size === items.length || r.kind === "listings");
    const nextCursor = cursor(r.nextCursor); check(nextCursor === null || items.length === NEWS_LIMITS.items);
    return Object.freeze({...c, mode, publisher: author, kind: r.kind, items, nextCursor});
  }
  return fail();
}
