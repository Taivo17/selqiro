import { randomUUID } from "node:crypto";
import { privateUploadHttp, type UploadFetch } from "../../../entities/listing/api/privateUploadHttp";
import { publicationStorageOrigin, isUploadUuid, PrivateUploadError } from "../../../entities/listing/model/privatePublicationUpload";
import type { UploadCleanupEvent, UploadCleanupOutcome, UploadCleanupSqlstate, UploadCleanupStage } from "../../../entities/listing/model/uploadCleanupReport";
import { readWebObjectBytes } from "../web/webObjectHttp";
import { WebImageError } from "../web/webImageContract";
import { row, fail, FinalError } from "./finalContract";

export type WorkerConfig = Readonly<{ projectOrigin: string; serviceKey: string }>;
export type CleanupOutcome = "deleted" | "network" | "timeout" | "storage" | "response";
export type CleanupResult = Readonly<{
  kind: "idle" | "deleted" | "retry_wait" | "needs_attention" | "reconcile";
}>;
export type CleanupOperations = Readonly<{
  claim(signal?: AbortSignal): Promise<unknown>;
  record(objectId: string, workKey: string, outcome: CleanupOutcome, signal?: AbortSignal): Promise<unknown>;
}>;
export type CleanupFailure = Readonly<{ outcome: UploadCleanupOutcome;
  httpStatus?: number; sqlstate?: UploadCleanupSqlstate; leaseSeconds?: number }>;
/** Carries finite allowlisted evidence, never a remote error body. */
export class CleanupOperationError extends Error {
  constructor(readonly evidence: CleanupFailure) { super("cleanup_operation_unconfirmed"); }
}
export type AccountCleanupRuntime = Readonly<{
  profile: "account_25s";
  recordSignal: AbortSignal;
  stopped(): "caller_aborted" | "work_deadline" | "pass_deadline" | null;
  onEvent(event: Omit<UploadCleanupEvent, "scope">): void;
}>;
const elapsed = (start: number) => Math.min(120000, Math.max(0, Math.floor(performance.now() - start)));

export function serviceConfig(c: WorkerConfig): Readonly<{ origin: string; headers: Record<string, string> }> {
  if (typeof window !== "undefined") return fail("configuration");
  let origin: string;
  try { origin = publicationStorageOrigin(c.projectOrigin); }
  catch { return fail("configuration"); }
  if (typeof c.serviceKey !== "string" || !c.serviceKey || c.serviceKey.length > 8192 || /\s/.test(c.serviceKey))
    return fail("configuration");
  return Object.freeze({ origin, headers: {
    apikey: c.serviceKey, authorization: "Bearer " + c.serviceKey, "content-type": "application/json",
  } });
}

/** One immutable claimed object. SQL owns eligibility, leases and bounded retries.
 * Account runtime is available only with explicitly scoped SQL operations; its
 * caller stops physical work at 20s and reserves 5s for the durable recorder.
 * Every other worker retains the original >55s lease requirement. */
export function createCleanupOne(config: WorkerConfig, fetcher: UploadFetch = fetch,
    operations?: CleanupOperations, runtime?: AccountCleanupRuntime) {
  const { origin, headers } = serviceConfig(config);
  if (operations && (typeof operations.claim !== "function" || typeof operations.record !== "function")
    || runtime && (!operations || runtime.profile !== "account_25s" || !runtime.recordSignal
      || typeof runtime.stopped !== "function" || typeof runtime.onEvent !== "function")) return fail("configuration");

  return async function cleanupOne(signal?: AbortSignal): Promise<CleanupResult> {
    const emit = (stage: UploadCleanupStage, evidence: CleanupFailure, start: number) => {
      try { runtime?.onEvent(Object.freeze({ stage, ...evidence, elapsedMs: elapsed(start) })); }
      catch { /* Diagnostics cannot change the cleanup result. */ }
    };
    const failure = (error: unknown): CleanupFailure => {
      // A local deadline is evidence about local I/O only, never remote absence.
      if (error instanceof CleanupOperationError) return error.evidence;
      if (error instanceof WebImageError && error.code === "unauthorized") return { outcome: "unauthorized" };
      if (error instanceof FinalError && error.code === "response"
        || error instanceof PrivateUploadError && error.code === "invalid_response"
        || error instanceof WebImageError && error.code === "invalid_response") return { outcome: "invalid_response" };
      const stopped = runtime?.stopped();
      return { outcome: stopped ?? "transport_unknown" };
    };
    if (signal?.aborted) { emit("claim", failure(null), performance.now()); return Object.freeze({ kind: "reconcile" }); }
    const rpc = async (name: string, args: object) => {
      const r = await privateUploadHttp(fetcher, origin + "/rest/v1/rpc/" + name,
        { method: "POST", headers, body: JSON.stringify(args) }, { signal });
      if (r.status !== 200) return fail("outcome_unknown");
      return r.json;
    };
    let task: Readonly<Record<string, unknown>>;
    let claimStage: "claim" | "lease" = "claim";
    const claimStarted = performance.now();
    try {
      const claim = operations ? await operations.claim(signal) : await rpc("claim_listing_cleanup_v1", {});
      if (claim === null) { emit("claim", { outcome: "no_work", httpStatus: 200 }, claimStarted); return Object.freeze({ kind: "idle" }); }
      const value = row(claim, ["schema_version", "object_id", "work_key", "bucket_id", "object_path", "try_count", "lease_until_epoch"]);
      const path = value.object_path, now = Math.floor(Date.now() / 1000);
      if (value.schema_version !== 1 || ![value.object_id, value.work_key].every(v => typeof v === "string" && v.length === 36 && isUploadUuid(v))
          || value.bucket_id !== "listing-publication-private" || typeof path !== "string"
          || path.match(/^v1\/[0-9a-f-]{36}\/[0-9a-f-]{36}\/(?:source\.upload|web-v1\.webp)$/)?.[0] !== path
          || !path.split("/").slice(1, 3).every(isUploadUuid)
          || !Number.isSafeInteger(value.try_count) || Number(value.try_count) < 1 || Number(value.try_count) > 8
          || !Number.isSafeInteger(value.lease_until_epoch)) return fail("response");
      const remaining = Number(value.lease_until_epoch) - now;
      claimStage = "lease";
      // Account physical I/O cannot outlive its 20s work signal. The >30s
      // minimum also covers its still-live 5s recorder window and clock margin.
      if (remaining <= (runtime ? 30 : 55) || remaining > 65)
        throw new CleanupOperationError({ outcome: "lease_rejected",
          ...(Math.abs(remaining) <= 120000 ? { leaseSeconds: remaining } : {}) });
      // Preserve the validated object/work/path even if an injected operation
      // retains and later changes the object it returned.
      task = Object.freeze({ ...value });
      emit("claim", { outcome: "accepted", httpStatus: 200, leaseSeconds: remaining }, claimStarted);
    } catch (error) { emit(claimStage, failure(error), claimStarted); return Object.freeze({ kind: "reconcile" }); }

    let outcome: CleanupOutcome = "storage";
    let physicalStage: "delete" | "absence" = "delete", stageStarted = performance.now(), observedStatus: number | undefined;
    try {
      if (signal?.aborted) throw new CleanupOperationError(failure(null));
      const r = await privateUploadHttp(fetcher, origin + "/storage/v1/object/" + task.bucket_id,
        { method: "DELETE", headers, body: JSON.stringify({ prefixes: [task.object_path] }) },
        { signal, timeoutMs: 10000 });
      observedStatus = r.status;
      if (r.status === 200 && Array.isArray(r.json) && r.json.length <= 1
          && r.json.every(value => row(value).name === task.object_path)) {
        emit("delete", { outcome: "delete_acknowledged", httpStatus: r.status }, stageStarted);
        physicalStage = "absence"; stageStarted = performance.now(); observedStatus = undefined;
        // A fresh cacheNonce is independent of the lease/work key. Strict Storage
        // absence is required here; the recorder also proves authoritative DB absence.
        const inspect: UploadFetch = async (url, init) => {
          const response = await fetcher(url, init); observedStatus = response.status; return response;
        };
        const bytes = await readWebObjectBytes(inspect,
          origin + "/storage/v1/object/authenticated/" + task.bucket_id + "/" + task.object_path
            + "?cacheNonce=" + randomUUID(),
          headers, 4 * 1024 * 1024, null, signal);
        outcome = bytes === null ? "deleted" : "response";
        emit("absence", { outcome: bytes === null ? "absent" : "present",
          ...(observedStatus === undefined ? {} : { httpStatus: observedStatus }) }, stageStarted);
      } else {
        emit("delete", { outcome: r.status === 200 ? "invalid_response" : "http_rejected", httpStatus: r.status }, stageStarted);
      }
    } catch (error) {
      outcome = signal?.aborted ? "timeout" : "network";
      emit(physicalStage, { ...failure(error), ...(observedStatus === undefined ? {} : { httpStatus: observedStatus }) }, stageStarted);
    }

    const recordStarted = performance.now();
    try {
      // Work cancellation has a separate recorder allowance in the account
      // profile. Caller cancellation or the hard pass deadline still stops it.
      const recordSignal = runtime?.recordSignal ?? signal;
      const saved = row(operations
        ? await operations.record(String(task.object_id), String(task.work_key), outcome, recordSignal)
        : await rpc("record_listing_cleanup_v1", {
          p_object_id: task.object_id, p_work_key: task.work_key, p_result: outcome,
        }), ["object_id", "work_key", "state"]);
      if (saved.object_id !== task.object_id || saved.work_key !== task.work_key
          || !["deleted", "retry_wait", "needs_attention"].includes(String(saved.state))
          || (saved.state === "deleted") !== (outcome === "deleted")) return fail("response");
      const kind = saved.state as "deleted" | "retry_wait" | "needs_attention";
      emit("record", { outcome: kind === "deleted" ? "recorded_deleted" : kind === "retry_wait"
        ? "recorded_retry_wait" : "recorded_needs_attention", httpStatus: 200 }, recordStarted);
      return Object.freeze({ kind });
    } catch (error) { emit("record", failure(error), recordStarted); return Object.freeze({ kind: "reconcile" }); }
  };
}
