import {ANNOUNCEMENT_LIMITS as L, announcementFail, announcementRecord as record, announcementUuid as uuid,
  type AnnouncementActorInput, type AnnouncementPhoto, type AnnouncementPhotoReceipt, type AnnouncementPost,
  type AnnouncementSaveResult, type OwnerAnnouncementPage, type OwnerAnnouncementRead,
  type PublicAnnouncement, type PublicAnnouncementPage} from "./protocol";
import {announcementTimestamp, copyAnnouncementCursor} from "./validation";

const PUBLIC_KEYS = ["id", "identityId", "text", "firstPublishedAt", "updatedAt", "photos"];
const OWNER_KEYS = [...PUBLIC_KEYS, "userId", "revision", "state"];
function photos(value: unknown): readonly AnnouncementPhoto[] {
  if (!Array.isArray(value) || value.length > L.photos) return announcementFail("response");
  const seen = new Set<string>();
  return Object.freeze(value.map(value => {
    const r = record(value, ["id", "width", "height"]);
    if (!uuid(r.id) || seen.has(r.id) || !Number.isSafeInteger(r.width) || !Number.isSafeInteger(r.height)
      || Number(r.width) < 1 || Number(r.height) < 1 || Number(r.width) > 2048 || Number(r.height) > 2048) return announcementFail("response");
    seen.add(r.id);
    return Object.freeze({id: r.id, width: r.width as number, height: r.height as number});
  }));
}
function publicFields(r: Record<string, unknown>, identityId: string, owner: boolean) {
  if (!uuid(r.id) || r.identityId !== identityId || !uuid(r.identityId) || typeof r.text !== "string"
    || !r.text.trim() || r.text.length > L.text || r.text.includes("\u0000") || !announcementTimestamp(r.updatedAt)
    || !(announcementTimestamp(r.firstPublishedAt) || (owner && r.firstPublishedAt === null))) return announcementFail("response");
  return {id: r.id, identityId: r.identityId, text: r.text, firstPublishedAt: r.firstPublishedAt as string | null,
    updatedAt: r.updatedAt, photos: photos(r.photos)};
}
export function parsePublicAnnouncement(value: unknown, identityId: string): PublicAnnouncement {
  const r = record(value, PUBLIC_KEYS), fields = publicFields(r, identityId, false);
  return Object.freeze({...fields, firstPublishedAt: fields.firstPublishedAt!});
}
export function parseAnnouncementPost(value: unknown, actor: AnnouncementActorInput): AnnouncementPost {
  const r = record(value, OWNER_KEYS), fields = publicFields(r, actor.expectedIdentityId, true);
  if (r.userId !== actor.expectedUserId || !uuid(r.revision) || !["draft", "published", "removed"].includes(String(r.state))
    || (r.state === "published" && fields.firstPublishedAt === null)) return announcementFail("response");
  return Object.freeze({...fields, userId: actor.expectedUserId, revision: r.revision, state: r.state as AnnouncementPost["state"]});
}
function actorEnvelope(r: Record<string, unknown>, actor: AnnouncementActorInput) {
  if (r.userId !== actor.expectedUserId || r.identityId !== actor.expectedIdentityId) return announcementFail("response");
  return {userId: actor.expectedUserId, identityId: actor.expectedIdentityId};
}
export function parseOwnerAnnouncementRead(value: unknown, actor: AnnouncementActorInput, announcementId: string): OwnerAnnouncementRead {
  const r = record(value, ["userId", "identityId", "post"]), scope = actorEnvelope(r, actor);
  const post = r.post === null ? null : parseAnnouncementPost(r.post, actor);
  if (post && post.id !== announcementId) return announcementFail("response");
  return Object.freeze({...scope, post});
}
export function parseAnnouncementSaveResult(value: unknown, actor: AnnouncementActorInput, announcementId: string): AnnouncementSaveResult {
  const r = record(value, ["userId", "identityId", "post", "outcome"]);
  if (!["applied", "conflict", "replayed"].includes(String(r.outcome))) return announcementFail("response");
  const result = parseOwnerAnnouncementRead({userId: r.userId, identityId: r.identityId, post: r.post}, actor, announcementId);
  if (r.outcome !== "conflict" && !result.post) return announcementFail("response");
  return Object.freeze({...result, outcome: r.outcome as AnnouncementSaveResult["outcome"]});
}
function checkPageIds(items: readonly {id: string}[]) {
  if (new Set(items.map(item => item.id)).size !== items.length) return announcementFail("response");
}
export function parseOwnerAnnouncementPage(value: unknown, actor: AnnouncementActorInput, limit: number = L.page): OwnerAnnouncementPage {
  const r = record(value, ["userId", "identityId", "items", "nextCursor"]), scope = actorEnvelope(r, actor);
  if (!Array.isArray(r.items) || r.items.length > limit) return announcementFail("response");
  const items = Object.freeze(r.items.map(item => parseAnnouncementPost(item, actor))); checkPageIds(items);
  if (items.some(item => item.state === "removed")) return announcementFail("response");
  const nextCursor = copyAnnouncementCursor(r.nextCursor, "response"), last = items.at(-1);
  if (nextCursor && (!last || nextCursor.id !== last.id || nextCursor.at !== last.updatedAt)) return announcementFail("response");
  return Object.freeze({...scope, items, nextCursor});
}
export function parsePublicAnnouncementPage(value: unknown, identityId: string, limit: number = L.page): PublicAnnouncementPage {
  const r = record(value, ["items", "nextCursor"]);
  if (!Array.isArray(r.items) || r.items.length > limit) return announcementFail("response");
  const items = Object.freeze(r.items.map(item => parsePublicAnnouncement(item, identityId))); checkPageIds(items);
  const nextCursor = copyAnnouncementCursor(r.nextCursor, "response"), last = items.at(-1);
  if (nextCursor && (!last || nextCursor.id !== last.id || nextCursor.at !== last.firstPublishedAt)) return announcementFail("response");
  return Object.freeze({items, nextCursor});
}
export function parseAnnouncementPhotoReceipt(value: unknown, assetId: string): AnnouncementPhotoReceipt {
  const r = record(value, ["assetId", "status", "width", "height"]);
  if (r.assetId !== assetId || !uuid(r.assetId) || !["reserved", "writing", "ready"].includes(String(r.status))
    || ![r.width, r.height].every(n => n === null || (Number.isSafeInteger(n) && Number(n) > 0 && Number(n) <= 2048))
    || (r.status === "ready" && (r.width === null || r.height === null))) return announcementFail("response");
  return Object.freeze({assetId: r.assetId, status: r.status as AnnouncementPhotoReceipt["status"],
    width: r.width as number | null, height: r.height as number | null});
}
