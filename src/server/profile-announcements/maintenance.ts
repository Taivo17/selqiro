import "server-only";
import {randomUUID} from "node:crypto";
import {announcementObjectPath, announcementRecord as record, announcementUuid as uuid,
  ANNOUNCEMENT_LIMITS as L} from "../../entities/profile-announcement/model/protocol";
import type {MessageMediaConfig, MessageMediaFetch, MessageMediaTransport} from "../messaging-media/transport";
import {ANNOUNCEMENT_BUCKET as BUCKET} from "./bindings";
import {createAnnouncementTransport} from "./transport";

function exactAbsence(result: {status: number; bytes: Uint8Array}): boolean {
  if (result.status === 404) return true;
  if (result.status !== 400 || result.bytes.length > 1024) return false;
  try {
    const body = JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(result.bytes));
    const withCode = body && Object.prototype.hasOwnProperty.call(body, "code");
    const r = record(body, withCode ? ["statusCode", "code", "error", "message"] : ["statusCode", "error", "message"]);
    return r.statusCode === "404" && (!withCode || r.code === "NoSuchKey") && r.error === "not_found" && r.message === "Object not found";
  } catch {return false;}
}
/** SQL alone chooses detached/abandoned immutable keys after its grace period.
 * Claim tombstones prevent future attachment/redispatch. Unknown Storage delete
 * results remain claimed until an independent exact-absence read succeeds. */
export async function runAnnouncementMaintenance(config: MessageMediaConfig, fetcher: MessageMediaFetch = fetch,
  signal?: AbortSignal, injected?: MessageMediaTransport): Promise<void> {
  const controller = new AbortController(), abort = () => controller.abort();
  if (signal?.aborted) return;
  signal?.addEventListener("abort", abort, {once: true});
  const timer = setTimeout(abort, 20000);
  try {
    const transport = injected ?? createAnnouncementTransport(config, fetcher), claimId = randomUUID();
    const result = await transport.rpc("claim_profile_announcement_cleanup_v1", {p_claim_id: claimId}, null, controller.signal);
    if (!Array.isArray(result) || result.length > 2 || controller.signal.aborted) return;
    const seen = new Set<string>();
    const claims = result.map(value => {
      const r = record(value, ["assetId", "identityId", "objectPath", "claimId"]);
      if (!uuid(r.assetId) || !uuid(r.identityId) || r.claimId !== claimId || seen.has(r.assetId)
        || r.objectPath !== announcementObjectPath(r.identityId, r.assetId)) throw new Error("claim");
      seen.add(r.assetId); return {assetId: r.assetId, path: r.objectPath as string};
    });
    for (const claim of claims) {
      if (controller.signal.aborted) return;
      try {
        try {await transport.deleteObject(BUCKET, claim.path, controller.signal);} catch {if (controller.signal.aborted) return;}
        if (controller.signal.aborted || !exactAbsence(await transport.readObject(BUCKET, claim.path, L.webBytes, controller.signal))) continue;
        if (controller.signal.aborted) return;
        const completed = record(await transport.rpc("finish_profile_announcement_cleanup_v1", {
          p_asset_id: claim.assetId, p_claim_id: claimId}, null, controller.signal), ["assetId", "claimId", "status"]);
        if (completed.assetId !== claim.assetId || completed.claimId !== claimId || completed.status !== "deleted") return;
      } catch { /* Preserve the durable claim for a later bounded pass. */ }
    }
  } catch { /* Maintenance cannot invalidate an acknowledged owner operation. */ }
  finally {clearTimeout(timer); signal?.removeEventListener("abort", abort); controller.abort();}
}
