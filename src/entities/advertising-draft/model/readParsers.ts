import {AD_DRAFT_LIMITS, adDraftFail, adDraftRecord, adDraftUuid, parseAdDraftFields,
  type AdDraftPhoto, type AdDraftRecord, type AdDraftSaveResult} from "./protocol";

export function parseAdDraftPhoto(value: unknown): AdDraftPhoto {
  const r = adDraftRecord(value, ["id", "name", "type", "lastModified", "byteLength", "width", "height", "sha256"], "outcome_unknown");
  if (!adDraftUuid(r.id) || typeof r.name !== "string" || r.name.length > 255 || r.type !== "image/webp"
    || !Number.isSafeInteger(r.lastModified) || Number(r.lastModified) < 0 || !Number.isFinite(new Date(Number(r.lastModified)).getTime())
    || !Number.isSafeInteger(r.byteLength) || Number(r.byteLength) < 1 || Number(r.byteLength) > AD_DRAFT_LIMITS.webBytes
    || ![r.width, r.height].every(n => Number.isSafeInteger(n) && Number(n) > 0 && Number(n) <= 2048)
    || typeof r.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(r.sha256)) return adDraftFail("outcome_unknown");
  return Object.freeze({...r}) as AdDraftPhoto;
}
export function parseAdDraftRecord(value: unknown): AdDraftRecord | null {
  if (value === null) return null;
  const r = adDraftRecord(value, ["revision", "savedAt", "draft"], "outcome_unknown");
  if (!adDraftUuid(r.revision) || !Number.isSafeInteger(r.savedAt) || Number(r.savedAt) < 0
    || !Number.isFinite(new Date(Number(r.savedAt)).getTime())) return adDraftFail("outcome_unknown");
  if (r.draft === null) return Object.freeze({revision: r.revision, savedAt: Number(r.savedAt), draft: null});
  const hasMobile = typeof r.draft === "object" && r.draft !== null && Object.hasOwn(r.draft, "mobilePhoto");
  const d = adDraftRecord(r.draft, ["draftId", "contentRevision", "fields", "photo", ...(hasMobile ? ["mobilePhoto"] : [])], "outcome_unknown");
  if (!adDraftUuid(d.draftId) || !adDraftUuid(d.contentRevision)) return adDraftFail("outcome_unknown");
  try {parseAdDraftFields(d.fields);} catch {return adDraftFail("outcome_unknown");}
  const photo = d.photo === null ? null : parseAdDraftPhoto(d.photo);
  const mobilePhoto = !hasMobile || d.mobilePhoto === null ? null : parseAdDraftPhoto(d.mobilePhoto);
  if (mobilePhoto && (!photo || photo.id === mobilePhoto.id)) return adDraftFail("outcome_unknown");
  return Object.freeze({revision: r.revision, savedAt: Number(r.savedAt), draft: Object.freeze({draftId: d.draftId,
    contentRevision: d.contentRevision, fields: d.fields as string, photo,
    ...(hasMobile ? {mobilePhoto} : {})})});
}
export function parseAdDraftRead(value: unknown) {
  const r = adDraftRecord(value, ["record"], "outcome_unknown");
  return Object.freeze({record: parseAdDraftRecord(r.record)});
}
export function parseAdDraftSave(value: unknown): AdDraftSaveResult {
  const r = adDraftRecord(value, ["outcome", "record"], "outcome_unknown");
  if (!["applied", "replayed", "conflict"].includes(String(r.outcome))) return adDraftFail("outcome_unknown");
  const record = parseAdDraftRecord(r.record);
  if (r.outcome !== "conflict" && record === null) return adDraftFail("outcome_unknown");
  return Object.freeze({outcome: r.outcome as AdDraftSaveResult["outcome"], record});
}
