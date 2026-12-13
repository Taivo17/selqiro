import type { PublicationActor } from "../../listing/model/publicationJourney";
import { isUploadUuid, uploadRecord } from "../../listing/model/privatePublicationUpload";

export type OwnerContentRemovalType = "horse_offer" | "service" | "job";
export type OwnerContentRemovalInput = Readonly<{
  actor: Readonly<PublicationActor>; contentType: OwnerContentRemovalType; contentId: string;
  expectedRevision: string; requestKey: string;
}>;
export type OwnerContentRemovalCommand = Readonly<{
  expectedUserId: string; expectedIdentityId: string; contentType: OwnerContentRemovalType;
  contentId: string; expectedRevision: string; requestKey: string;
}>;
export type OwnerContentRemovalReceipt = OwnerContentRemovalInput & Readonly<{
  state: "removed" | "not_found"; filesRemaining: number; removedAt: string | null;
}>;
export class OwnerContentRemovalError extends Error {
  constructor(readonly code: "invalid" | "forbidden" | "conflict" | "unknown") { super(`owner_content_removal_${code}`); }
}
const revision = (value: unknown): value is string => typeof value === "string" && /^[1-9][0-9]{0,18}$/.test(value)
  && BigInt(value) <= BigInt("9223372036854775807");

export function ownerContentRemovalInput(value: OwnerContentRemovalInput): OwnerContentRemovalInput {
  if (!value || !["horse_offer", "service", "job"].includes(value.contentType)
    || !isUploadUuid(value.contentId) || !isUploadUuid(value.requestKey)
    || !isUploadUuid(value.actor?.userId) || !isUploadUuid(value.actor?.identityId)
    || !revision(value.expectedRevision)) throw new OwnerContentRemovalError("invalid");
  return Object.freeze({ actor: Object.freeze({ ...value.actor }), contentType: value.contentType,
    contentId: value.contentId, expectedRevision: value.expectedRevision, requestKey: value.requestKey });
}

export function copyOwnerContentRemovalCommand(value: unknown): OwnerContentRemovalCommand {
  try {
    const r = uploadRecord(value, ["expectedUserId", "expectedIdentityId", "contentType", "contentId", "expectedRevision", "requestKey"]);
    const input = ownerContentRemovalInput({ actor: { userId: r.expectedUserId as string, identityId: r.expectedIdentityId as string },
      contentType: r.contentType as OwnerContentRemovalType, contentId: r.contentId as string,
      expectedRevision: r.expectedRevision as string, requestKey: r.requestKey as string });
    return Object.freeze({ expectedUserId: input.actor.userId, expectedIdentityId: input.actor.identityId,
      contentType: input.contentType, contentId: input.contentId, expectedRevision: input.expectedRevision, requestKey: input.requestKey });
  } catch { throw new OwnerContentRemovalError("invalid"); }
}

export function parseOwnerContentRemovalReceipt(value: unknown, input: OwnerContentRemovalInput | OwnerContentRemovalCommand): OwnerContentRemovalReceipt {
  const command = ownerContentRemovalInput("actor" in input ? input : { actor: { userId: input.expectedUserId,
    identityId: input.expectedIdentityId }, contentType: input.contentType, contentId: input.contentId,
    expectedRevision: input.expectedRevision, requestKey: input.requestKey });
  try {
    const r = uploadRecord(value, ["schema_version", "actor_user_id", "identity_id", "content_type", "content_id",
      "expected_revision", "request_key", "state", "files_remaining", "removed_at"]);
    if (r.schema_version !== 1 || r.actor_user_id !== command.actor.userId || r.identity_id !== command.actor.identityId
      || r.content_type !== command.contentType || r.content_id !== command.contentId
      || r.expected_revision !== command.expectedRevision || r.request_key !== command.requestKey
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
