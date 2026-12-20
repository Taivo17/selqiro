import "server-only";
import {adDraftFail, adDraftObjectPath, adDraftRecord, AD_DRAFT_LIMITS,
  type AdDraftActor, type AdDraftPhotoIdentity, type AdDraftPhoto} from "../../entities/advertising-draft/model/protocol";
import {parseAdDraftPhoto} from "../../entities/advertising-draft/model/readParsers";

export const AD_DRAFT_BUCKET = "listing-publication-private";
export type AdDraftAsset = Readonly<{draftId: string; userId: string; identityId: string; photoId: string;
  objectPath: string; name: string; lastModified: number; sourceSha256: string; sourceBytes: number; sourceMime: string;
  status: "reserved" | "writing" | "ready" | "retired"; sha256: string | null; bytes: number | null;
  width: number | null; height: number | null}>;
export const adActorArgs = (actor: AdDraftActor, verifiedUserId = actor.expectedUserId) => ({
  p_actor_user_id: verifiedUserId, p_identity_id: actor.expectedIdentityId});
export const adPhotoArgs = (actor: AdDraftPhotoIdentity, verifiedUserId = actor.expectedUserId) => ({
  ...adActorArgs(actor, verifiedUserId), p_draft_id: actor.draftId, p_photo_id: actor.photoId});
const KEYS = ["draftId", "userId", "identityId", "photoId", "objectPath", "name", "lastModified", "sourceSha256", "sourceBytes",
  "sourceMime", "status", "sha256", "bytes", "width", "height"];
export function parseAdDraftAsset(value: unknown, command: AdDraftPhotoIdentity, prepared = false): AdDraftAsset & {writeAllowed?: boolean} {
  const r = adDraftRecord(value, prepared ? [...KEYS, "writeAllowed"] : KEYS, "outcome_unknown");
  if (r.draftId !== command.draftId || r.photoId !== command.photoId || r.userId !== command.expectedUserId
    || r.identityId !== command.expectedIdentityId || r.objectPath !== adDraftObjectPath(command.expectedIdentityId, command.photoId)
    || typeof r.name !== "string" || r.name.length > 255 || !Number.isSafeInteger(r.lastModified) || Number(r.lastModified) < 0
    || typeof r.sourceSha256 !== "string" || !/^[0-9a-f]{64}$/.test(r.sourceSha256)
    || !Number.isSafeInteger(r.sourceBytes) || Number(r.sourceBytes) < 1 || Number(r.sourceBytes) > AD_DRAFT_LIMITS.uploadBytes
    || !["image/jpeg", "image/png", "image/webp"].includes(String(r.sourceMime))
    || !["reserved", "writing", "ready", "retired"].includes(String(r.status))
    || (prepared && typeof r.writeAllowed !== "boolean") || (r.writeAllowed === true && r.status !== "writing")) return adDraftFail("outcome_unknown");
  if (["writing", "ready"].includes(String(r.status)) || [r.sha256, r.bytes, r.width, r.height].some(v => v !== null))
    parseAdDraftPhoto({id: r.photoId, name: r.name, type: "image/webp", lastModified: r.lastModified,
      byteLength: r.bytes, width: r.width, height: r.height, sha256: r.sha256});
  return Object.freeze({...r}) as AdDraftAsset & {writeAllowed?: boolean};
}
export function adAssetPhoto(asset: AdDraftAsset): AdDraftPhoto {
  if (asset.status !== "ready") return adDraftFail("outcome_unknown");
  return parseAdDraftPhoto({id: asset.photoId, name: asset.name, type: "image/webp", lastModified: asset.lastModified,
    byteLength: asset.bytes, width: asset.width, height: asset.height, sha256: asset.sha256});
}
