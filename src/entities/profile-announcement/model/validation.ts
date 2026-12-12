import {ANNOUNCEMENT_LIMITS as L, announcementFail, announcementRecord as record, announcementUuid as uuid,
  type AnnouncementActorInput, type AnnouncementCursor, type AnnouncementErrorCode,
  type AnnouncementListInput, type AnnouncementPhotoInput, type AnnouncementReadInput,
  type AnnouncementSaveInput, type AnnouncementUploadInput} from "./protocol";

export const ACTOR_KEYS = ["expectedUserId", "expectedIdentityId"] as const;
export function announcementTimestamp(value: unknown): value is string {
  return typeof value === "string" && value.length <= 40
    && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(value)
    && Number.isFinite(Date.parse(value));
}
export function copyAnnouncementCursor(value: unknown, code: AnnouncementErrorCode = "input"): AnnouncementCursor | null {
  if (value === null) return null;
  const r = record(value, ["at", "id"], code);
  if (!announcementTimestamp(r.at) || !uuid(r.id)) return announcementFail(code);
  return Object.freeze({at: r.at, id: r.id});
}
export function announcementActorFields(r: Record<string, unknown>, code: AnnouncementErrorCode = "input"): AnnouncementActorInput {
  if (!uuid(r.expectedUserId) || !uuid(r.expectedIdentityId)) return announcementFail(code);
  return Object.freeze({expectedUserId: r.expectedUserId, expectedIdentityId: r.expectedIdentityId});
}
export function copyAnnouncementActor(value: unknown): AnnouncementActorInput {
  return announcementActorFields(record(value, ACTOR_KEYS, "input"));
}
export function copyAnnouncementRead(value: unknown): AnnouncementReadInput {
  const r = record(value, [...ACTOR_KEYS, "announcementId"], "input"), actor = announcementActorFields(r);
  if (!uuid(r.announcementId)) return announcementFail("input");
  return Object.freeze({...actor, announcementId: r.announcementId});
}
export function copyAnnouncementPhoto(value: unknown): AnnouncementPhotoInput {
  const r = record(value, [...ACTOR_KEYS, "announcementId", "assetId"], "input"), actor = announcementActorFields(r);
  if (!uuid(r.announcementId) || !uuid(r.assetId)) return announcementFail("input");
  return Object.freeze({...actor, announcementId: r.announcementId, assetId: r.assetId});
}
export function copyAnnouncementList(value: unknown): AnnouncementListInput {
  const r = record(value, [...ACTOR_KEYS, "cursor", "limit"], "input"), actor = announcementActorFields(r);
  if (!Number.isSafeInteger(r.limit) || Number(r.limit) < 1 || Number(r.limit) > L.page) return announcementFail("input");
  return Object.freeze({...actor, cursor: copyAnnouncementCursor(r.cursor), limit: r.limit as number});
}
export function copyAnnouncementSave(value: unknown): AnnouncementSaveInput {
  const r = record(value, [...ACTOR_KEYS, "announcementId", "expectedRevision", "nextRevision", "text", "state", "assetIds"], "input");
  const actor = announcementActorFields(r);
  if (!uuid(r.announcementId) || !(r.expectedRevision === null || uuid(r.expectedRevision))
    || !uuid(r.nextRevision) || r.nextRevision === r.expectedRevision || typeof r.text !== "string"
    || r.text.trim().length < 1 || r.text.length > L.text || r.text.includes("\u0000")
    || !["draft", "published", "removed"].includes(String(r.state)) || !Array.isArray(r.assetIds)
    || r.assetIds.length > L.photos || r.assetIds.some(id => !uuid(id)) || new Set(r.assetIds).size !== r.assetIds.length)
    return announcementFail("input");
  return Object.freeze({...actor, announcementId: r.announcementId, expectedRevision: r.expectedRevision,
    nextRevision: r.nextRevision, text: r.text.trim(), state: r.state as AnnouncementSaveInput["state"],
    assetIds: Object.freeze([...r.assetIds]) as readonly string[]});
}
export function copyAnnouncementUpload(value: unknown): AnnouncementUploadInput {
  const r = record(value, [...ACTOR_KEYS, "announcementId", "expectedRevision", "assetId", "sourceSha256", "sourceBytes", "sourceMime", "imageBase64"], "input");
  const actor = announcementActorFields(r);
  if (!uuid(r.announcementId) || !uuid(r.expectedRevision) || !uuid(r.assetId)
    || typeof r.sourceSha256 !== "string" || !/^[0-9a-f]{64}$/.test(r.sourceSha256)
    || !Number.isSafeInteger(r.sourceBytes) || Number(r.sourceBytes) < 1 || Number(r.sourceBytes) > L.uploadBytes
    || !["image/jpeg", "image/png", "image/webp"].includes(String(r.sourceMime))
    || typeof r.imageBase64 !== "string" || r.imageBase64.length !== 4 * Math.ceil(Number(r.sourceBytes) / 3)
    || !/^[A-Za-z0-9+/]*={0,2}$/.test(r.imageBase64)) return announcementFail("input");
  return Object.freeze({...actor, announcementId: r.announcementId, expectedRevision: r.expectedRevision,
    assetId: r.assetId, sourceSha256: r.sourceSha256, sourceBytes: r.sourceBytes as number,
    sourceMime: r.sourceMime as AnnouncementUploadInput["sourceMime"], imageBase64: r.imageBase64});
}
