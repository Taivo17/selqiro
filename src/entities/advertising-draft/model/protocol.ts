/** Private draft transport only. No value in this contract authorizes payment,
 * moderation, publication or delivery of an advertisement. */
import {isLocationCountry} from "../../location/model/countries";
import {LEGACY_AD_DRAFT_PRESENTATION, parseAdDraftPresentation} from "./presentation";

export const AD_DRAFT_LIMITS = Object.freeze({uploadBytes: 2 * 1024 * 1024, webBytes: 4 * 1024 * 1024,
  requestBytes: 2_820_000, fieldsChars: 16000, responseBytes: 65536});
export type AdDraftErrorCode = "input" | "unauthorized" | "context_changed" | "conflict" | "refused"
  | "unavailable" | "outcome_unknown" | "image_rejected" | "image_busy";
export class AdDraftError extends Error {
  constructor(readonly code: AdDraftErrorCode) {super(code); this.name = "AdDraftError";}
}
export function adDraftFail(code: AdDraftErrorCode): never {throw new AdDraftError(code);}
export const adDraftUuid = (v: unknown): v is string => typeof v === "string"
  && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
export function adDraftRecord(value: unknown, keys: readonly string[], code: AdDraftErrorCode = "input"): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return adDraftFail(code);
  const r = value as Record<string, unknown>;
  if (Object.keys(r).length !== keys.length || keys.some(k => !Object.hasOwn(r, k))) return adDraftFail(code);
  return r;
}
export type AdDraftActor = Readonly<{expectedUserId: string; expectedIdentityId: string}>;
export type AdDraftPhoto = Readonly<{id: string; name: string; type: "image/webp"; lastModified: number;
  byteLength: number; width: number; height: number; sha256: string}>;
export type AdDraftContent = Readonly<{draftId: string; contentRevision: string; fields: string; photo: AdDraftPhoto | null;
  mobilePhoto?: AdDraftPhoto | null}>;
export type AdDraftRecord = Readonly<{revision: string; savedAt: number; draft: AdDraftContent | null}>;
export type AdDraftSave = AdDraftActor & Readonly<{expectedRevision: string | null; nextRevision: string;
  draft: Readonly<{draftId: string; contentRevision: string; fields: string; photoId: string | null;
    mobilePhotoId?: string | null}> | null}>;
export type AdDraftUpload = AdDraftActor & Readonly<{expectedRevision: string | null; draftId: string; photoId: string;
  name: string; lastModified: number; sourceSha256: string; sourceBytes: number;
  sourceMime: "image/jpeg" | "image/png" | "image/webp"; imageBase64: string}>;
export type AdDraftPhotoRead = AdDraftActor & Readonly<{revision: string; photoId: string}>;
export type AdDraftPhotoIdentity = AdDraftActor & Readonly<{draftId: string; photoId: string}>;
export type AdDraftPhotoVerify = AdDraftPhotoIdentity & Readonly<{sourceSha256: string}>;
export type AdDraftSaveResult = Readonly<{outcome: "applied" | "replayed" | "conflict"; record: AdDraftRecord | null}>;
export const AD_ACTOR_KEYS = ["expectedUserId", "expectedIdentityId"] as const;
function actor(r: Record<string, unknown>): AdDraftActor {
  if (!adDraftUuid(r.expectedUserId) || !adDraftUuid(r.expectedIdentityId)) return adDraftFail("input");
  return {expectedUserId: r.expectedUserId, expectedIdentityId: r.expectedIdentityId};
}
const nullableId = (v: unknown) => v === null || adDraftUuid(v);
export function parseAdDraftEnvelope(value: unknown) {
  if (typeof value !== "string" || value.length > AD_DRAFT_LIMITS.fieldsChars) return adDraftFail("input");
  let parsed: unknown; try {parsed = JSON.parse(value);} catch {return adDraftFail("input");}
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return adDraftFail("input");
  const version = (parsed as Record<string, unknown>).version;
  const envelope = adDraftRecord(parsed, version === 3 ? ["version", "fields", "presentation"] : ["version", "fields"]);
  if (envelope.version !== 2 && envelope.version !== 3) return adDraftFail("input");
  const presentation = envelope.version === 3 ? parseAdDraftPresentation(envelope.presentation) : LEGACY_AD_DRAFT_PRESENTATION;
  if (!presentation) return adDraftFail("input");
  const f = adDraftRecord(envelope.fields, ["advertiserName", "headline", "description", "destinationUrl", "countryCode", "surface", "scope", "centerId", "radiusKm"]);
  if (Object.values(f).some(v => typeof v !== "string")) return adDraftFail("input");
  for (const [k, max] of Object.entries({advertiserName: 80, headline: 80, description: 180, destinationUrl: 2048}))
    if ((f[k] as string).length > max) return adDraftFail("input");
  if ((f.countryCode !== "" && !isLocationCountry(f.countryCode)) || !["", "products", "services", "jobs"].includes(String(f.surface))
    || !["country", "local"].includes(String(f.scope)) || !["10", "25", "50"].includes(String(f.radiusKm))
    || (f.centerId !== "" && !adDraftUuid(f.centerId)) || (f.scope === "country" && f.centerId !== "")
    || (f.centerId !== "" && f.countryCode === "")) return adDraftFail("input");
  const fields = f as Record<"advertiserName" | "headline" | "description" | "destinationUrl" | "countryCode" | "surface" | "scope" | "centerId" | "radiusKm", string>;
  return {version: envelope.version, fields, presentation} as const;
}
export function parseAdDraftFields(value: unknown) {
  return parseAdDraftEnvelope(value).fields;
}
export function copyAdDraftRead(value: unknown): AdDraftActor {return actor(adDraftRecord(value, AD_ACTOR_KEYS));}
export function copyAdDraftSave(value: unknown): AdDraftSave {
  const r = adDraftRecord(value, [...AD_ACTOR_KEYS, "expectedRevision", "nextRevision", "draft"]), a = actor(r);
  if (!nullableId(r.expectedRevision) || !adDraftUuid(r.nextRevision) || r.nextRevision === r.expectedRevision) return adDraftFail("input");
  if (r.draft === null) return {...a, expectedRevision: r.expectedRevision as string | null, nextRevision: r.nextRevision, draft: null};
  const hasMobile = typeof r.draft === "object" && r.draft !== null && Object.hasOwn(r.draft, "mobilePhotoId");
  const d = adDraftRecord(r.draft, ["draftId", "contentRevision", "fields", "photoId", ...(hasMobile ? ["mobilePhotoId"] : [])]);
  if (!adDraftUuid(d.draftId) || !adDraftUuid(d.contentRevision) || !nullableId(d.photoId)) return adDraftFail("input");
  if (hasMobile && (!nullableId(d.mobilePhotoId) || (d.mobilePhotoId !== null
    && (d.photoId === null || d.mobilePhotoId === d.photoId)))) return adDraftFail("input");
  parseAdDraftFields(d.fields);
  return {...a, expectedRevision: r.expectedRevision as string | null, nextRevision: r.nextRevision,
    draft: {draftId: d.draftId, contentRevision: d.contentRevision, fields: d.fields as string, photoId: d.photoId as string | null,
      ...(hasMobile ? {mobilePhotoId: d.mobilePhotoId as string | null} : {})}};
}
export function copyAdDraftUpload(value: unknown): AdDraftUpload {
  const r = adDraftRecord(value, [...AD_ACTOR_KEYS, "expectedRevision", "draftId", "photoId", "name", "lastModified", "sourceSha256", "sourceBytes", "sourceMime", "imageBase64"]), a = actor(r);
  if (!nullableId(r.expectedRevision) || !adDraftUuid(r.draftId) || !adDraftUuid(r.photoId)
    || typeof r.name !== "string" || r.name.length > 255 || /[\u0000-\u001f]/.test(r.name)
    || !Number.isSafeInteger(r.lastModified) || Number(r.lastModified) < 0 || !Number.isFinite(new Date(Number(r.lastModified)).getTime())
    || typeof r.sourceSha256 !== "string" || !/^[0-9a-f]{64}$/.test(r.sourceSha256)
    || !Number.isSafeInteger(r.sourceBytes) || Number(r.sourceBytes) < 1 || Number(r.sourceBytes) > AD_DRAFT_LIMITS.uploadBytes
    || !["image/jpeg", "image/png", "image/webp"].includes(String(r.sourceMime))
    || typeof r.imageBase64 !== "string" || r.imageBase64.length > 4 * Math.ceil(AD_DRAFT_LIMITS.uploadBytes / 3)
    || r.imageBase64.length % 4 !== 0 || /[^A-Za-z0-9+/=]/.test(r.imageBase64)) return adDraftFail("input");
  return {...r, ...a} as AdDraftUpload;
}
export function copyAdDraftPhotoRead(value: unknown): AdDraftPhotoRead {
  const r = adDraftRecord(value, [...AD_ACTOR_KEYS, "revision", "photoId"]), a = actor(r);
  if (!adDraftUuid(r.revision) || !adDraftUuid(r.photoId)) return adDraftFail("input");
  return {...a, revision: r.revision, photoId: r.photoId};
}
export function copyAdDraftPhotoVerify(value: unknown): AdDraftPhotoVerify {
  const r = adDraftRecord(value, [...AD_ACTOR_KEYS, "draftId", "photoId", "sourceSha256"]), a = actor(r);
  if (!adDraftUuid(r.draftId) || !adDraftUuid(r.photoId) || typeof r.sourceSha256 !== "string"
    || !/^[0-9a-f]{64}$/.test(r.sourceSha256)) return adDraftFail("input");
  return {...a, draftId: r.draftId, photoId: r.photoId, sourceSha256: r.sourceSha256};
}
export function adDraftObjectPath(identityId: string, photoId: string) {
  if (!adDraftUuid(identityId) || !adDraftUuid(photoId)) return adDraftFail("input");
  return `advertising-drafts-v1/${identityId}/${photoId}.webp`;
}
