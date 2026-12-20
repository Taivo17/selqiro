import "server-only";
import {randomUUID} from "node:crypto";
import {AD_DRAFT_LIMITS, adDraftObjectPath, adDraftRecord, adDraftUuid} from "../../entities/advertising-draft/model/protocol";
import type {MessageMediaConfig, MessageMediaFetch} from "../messaging-media/transport";
import {AD_DRAFT_BUCKET as BUCKET} from "./bindings";
import {createAdDraftTransport, type AdDraftTransport} from "./transport";

function exactAbsence(result: {status: number; bytes: Uint8Array}) {
  if (result.status === 404) return true;
  if (result.status !== 400 || result.bytes.length > 1024) return false;
  try {
    const raw = JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(result.bytes));
    const withCode = raw && Object.hasOwn(raw, "code");
    const r = adDraftRecord(raw, withCode ? ["statusCode", "code", "error", "message"] : ["statusCode", "error", "message"]);
    return r.statusCode === "404" && (!withCode || r.code === "NoSuchKey") && r.error === "not_found" && r.message === "Object not found";
  } catch {return false;}
}
/** Durable claims retain keys across owner deletion. Only SQL-selected, retired,
 * detached objects past their grace period can reach Storage deletion. */
export async function runAdDraftMaintenance(config: MessageMediaConfig, fetcher: MessageMediaFetch = fetch,
  signal?: AbortSignal, injected?: AdDraftTransport): Promise<void> {
  const controller = new AbortController(), abort = () => controller.abort();
  if (signal?.aborted) return;
  signal?.addEventListener("abort", abort, {once: true});
  const timer = setTimeout(abort, 20000);
  try {
    const transport = injected ?? createAdDraftTransport(config, fetcher), claimId = randomUUID();
    const raw = await transport.rpc("claim_advertising_draft_cleanup_v1", {p_claim_id: claimId}, controller.signal);
    if (!Array.isArray(raw) || raw.length > 2 || controller.signal.aborted) return;
    const seen = new Set<string>();
    const claims = raw.map(value => {
      const r = adDraftRecord(value, ["photoId", "identityId", "objectPath", "claimId"]);
      if (!adDraftUuid(r.photoId) || !adDraftUuid(r.identityId) || seen.has(r.photoId) || r.claimId !== claimId
        || r.objectPath !== adDraftObjectPath(r.identityId, r.photoId)) throw new Error("claim");
      seen.add(r.photoId); return {id: r.photoId, path: r.objectPath as string};
    });
    for (const claim of claims) {
      if (controller.signal.aborted) return;
      try {
        try {await transport.deleteObject(BUCKET, claim.path, controller.signal);} catch {if (controller.signal.aborted) return;}
        if (controller.signal.aborted || !exactAbsence(await transport.readObject(BUCKET, claim.path, AD_DRAFT_LIMITS.webBytes, controller.signal))) continue;
        if (controller.signal.aborted) return;
        const done = adDraftRecord(await transport.rpc("finish_advertising_draft_cleanup_v1", {
          p_photo_id: claim.id, p_claim_id: claimId}, controller.signal), ["photoId", "claimId", "status"]);
        if (done.photoId !== claim.id || done.claimId !== claimId || done.status !== "deleted") return;
      } catch { /* The immutable claim remains retryable after unknown outcomes. */ }
    }
  } catch { /* Cleanup cannot invalidate an acknowledged save. */ }
  finally {clearTimeout(timer); signal?.removeEventListener("abort", abort); controller.abort();}
}
