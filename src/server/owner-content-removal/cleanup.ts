import "server-only";
import type {OwnerContentRemovalCommand} from "../../entities/owner-content-removal/model/contract";
import {isUploadUuid, uploadRecord} from "../../entities/listing/model/privatePublicationUpload";
import {isHostedPublicationRuntime, type PublicationRuntimeConfig} from "../listing-publication/journey/integrationRuntime";
import {createAccountUploadCompletion} from "../listing-publication/journey/completeAccountUpload";
import type {MessageMediaFetch} from "../messaging-media/transport";
import {createServiceCleanupPass} from "../service-publication/settleServiceCleanup";
import {createHorseCleanupPass} from "../horse-publication/settleHorseCleanup";
import {createOwnerRemovalService, removalArgs} from "./service";

/** Use the existing exact-object queue and physical deletion proof. The caller
 * cannot supply a bucket or object path. Unverified legacy URLs remain retained. */
export async function settleOwnerRemoval(config: PublicationRuntimeConfig, token: string,
  command: OwnerContentRemovalCommand, fetcher: MessageMediaFetch = fetch): Promise<void> {
  if (command.contentType === "job") return;
  try {
    const service = createOwnerRemovalService(config, fetcher);
    const raw = await service.rpc(token, "get_my_removed_content_cleanup_v1", removalArgs(command), undefined, 5000);
    const actor = {expectedUserId: command.expectedUserId, expectedIdentityId: command.expectedIdentityId};
    const completeUploads = isHostedPublicationRuntime(config) ? createAccountUploadCompletion(config, fetcher) : null;
    if (raw === null) {if (completeUploads) await completeUploads(token, actor); return;}
    const r = uploadRecord(raw, ["schema_version", "actor_user_id", "identity_id", "content_type", "content_id",
      "request_key", "attempt_id", "attempt_request_key"]);
    if (r.schema_version !== 1 || r.actor_user_id !== command.expectedUserId || r.identity_id !== command.expectedIdentityId
      || r.content_type !== command.contentType || r.content_id !== command.contentId || r.request_key !== command.requestKey
      || !isUploadUuid(r.attempt_id) || !isUploadUuid(r.attempt_request_key)) return;
    const cleanup = command.contentType === "service" ? createServiceCleanupPass(config, fetcher) : createHorseCleanupPass(config, fetcher);
    // Both existing workers claim exact objects with leases. Their separate
    // bounds fit inside after(); terminal upload cleanup also covers a removed
    // draft's cancelled attempt, which has no published gallery to visit.
    await Promise.allSettled([cleanup(token, {...actor, attemptId: r.attempt_id, requestKey: r.attempt_request_key}),
      completeUploads ? completeUploads(token, actor) : Promise.resolve(0)]);
  } catch { /* Content removal is committed; retained cleanup evidence stays authoritative. */ }
}
