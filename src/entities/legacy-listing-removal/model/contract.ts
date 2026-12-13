import { isRenewableListingId } from "../../listing/model/listingActivity";
import { isUploadUuid, uploadRecord } from "../../listing/model/privatePublicationUpload";
import { OwnerContentRemovalError } from "../../owner-content-removal/model/contract";

export type LegacyListingRemovalScope = Readonly<{ expectedUserId: string; expectedIdentityId: string; listingId: string }>;
export type LegacyListingRemovalCommand = LegacyListingRemovalScope & Readonly<{ expectedRevision: string; requestKey: string }>;
export type LegacyListingRemovalSnapshot = LegacyListingRemovalScope & Readonly<{ title: string; revisionHash: string }>;
export type LegacyListingRemovalReceipt = LegacyListingRemovalCommand & Readonly<{
  state: "removed" | "not_found"; filesRemaining: number; removedAt: string | null;
}>;
const scopeKeys = ["expectedUserId", "expectedIdentityId", "listingId"];
const hash = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
function scopeFrom(r: Record<string, unknown>): LegacyListingRemovalScope {
  if (!isUploadUuid(r.expectedUserId) || !isUploadUuid(r.expectedIdentityId) || !isRenewableListingId(r.listingId))
    throw new OwnerContentRemovalError("invalid");
  return Object.freeze({ expectedUserId: r.expectedUserId, expectedIdentityId: r.expectedIdentityId, listingId: r.listingId });
}
export function copyLegacyListingRemovalScope(value: unknown): LegacyListingRemovalScope {
  try { return scopeFrom(uploadRecord(value, scopeKeys)); } catch { throw new OwnerContentRemovalError("invalid"); }
}
export function copyLegacyListingRemovalCommand(value: unknown): LegacyListingRemovalCommand {
  try {
    const r = uploadRecord(value, [...scopeKeys, "expectedRevision", "requestKey"]), scope = scopeFrom(r);
    if (!hash(r.expectedRevision) || !isUploadUuid(r.requestKey)) throw new Error("command");
    return Object.freeze({ ...scope, expectedRevision: r.expectedRevision, requestKey: r.requestKey });
  } catch { throw new OwnerContentRemovalError("invalid"); }
}
export function parseLegacyListingRemovalSnapshot(value: unknown, input: LegacyListingRemovalScope): LegacyListingRemovalSnapshot {
  const scope = copyLegacyListingRemovalScope(input);
  try {
    const r = uploadRecord(value, ["schema_version", "actor_user_id", "identity_id", "listing_id", "title", "revision_hash"]);
    if (r.schema_version !== 1 || r.actor_user_id !== scope.expectedUserId || r.identity_id !== scope.expectedIdentityId
      || r.listing_id !== scope.listingId || typeof r.title !== "string" || r.title.length > 4096 || !hash(r.revision_hash))
      throw new Error("snapshot");
    return Object.freeze({ ...scope, title: r.title, revisionHash: r.revision_hash });
  } catch { throw new OwnerContentRemovalError("unknown"); }
}
export function parseLegacyListingRemovalReceipt(value: unknown, input: LegacyListingRemovalCommand): LegacyListingRemovalReceipt {
  const command = copyLegacyListingRemovalCommand(input);
  try {
    const r = uploadRecord(value, ["schema_version", "actor_user_id", "identity_id", "listing_id", "expected_revision",
      "request_key", "state", "files_remaining", "removed_at"]);
    if (r.schema_version !== 1 || r.actor_user_id !== command.expectedUserId || r.identity_id !== command.expectedIdentityId
      || r.listing_id !== command.listingId || r.expected_revision !== command.expectedRevision || r.request_key !== command.requestKey
      || !["removed", "not_found"].includes(String(r.state)) || !Number.isSafeInteger(r.files_remaining)
      || Number(r.files_remaining) < 0 || Number(r.files_remaining) > 2147483647
      || (r.state === "not_found" ? r.removed_at !== null || r.files_remaining !== 0
        : typeof r.removed_at !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?Z$/.test(r.removed_at)
          || !Number.isFinite(Date.parse(r.removed_at))
          || new Date(r.removed_at).toISOString().slice(0, 19) !== r.removed_at.slice(0, 19))) throw new Error("receipt");
    return Object.freeze({ ...command, state: r.state as "removed" | "not_found",
      filesRemaining: r.files_remaining as number, removedAt: r.removed_at as string | null });
  } catch { throw new OwnerContentRemovalError("unknown"); }
}
