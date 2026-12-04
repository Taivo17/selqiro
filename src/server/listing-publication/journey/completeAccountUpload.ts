import "server-only";
import { privateUploadHttp, type UploadFetch } from "../../../entities/listing/api/privateUploadHttp";
import { isUploadUuid, uploadRecord, PrivateUploadError } from "../../../entities/listing/model/privatePublicationUpload";
import { UPLOAD_CLEANUP_BUDGETS, UPLOAD_CLEANUP_SQLSTATES,
  type UploadCleanupOutcome, type UploadCleanupStop, type UploadCleanupSqlstate,
} from "../../../entities/listing/model/uploadCleanupReport";
import { createCleanupOne, serviceConfig, CleanupOperationError, type CleanupFailure, type WorkerConfig } from "../final/cleanupOne";
import { cleanupElapsed, createUploadCleanupDiagnostics, type UploadCleanupReportObserver } from "./uploadCleanupDiagnostics";

type Scope = Readonly<{ expectedUserId: string; expectedIdentityId: string }>;
type Config = WorkerConfig & Readonly<{ publicKey: string }>;
type CleanupScope = Readonly<{ claim: string; record: string; sourceOnly: boolean; reportScope: "source" | "terminal" }>;
const sourceScope: CleanupScope = Object.freeze({ claim: "claim_listing_account_source_cleanup_v1",
  record: "record_listing_account_source_cleanup_v1", sourceOnly: true, reportScope: "source" });
const terminalScope: CleanupScope = Object.freeze({ claim: "claim_listing_account_terminal_cleanup_v1",
  record: "record_listing_account_terminal_cleanup_v1", sourceOnly: false, reportScope: "terminal" });
const successfulEvents: readonly UploadCleanupOutcome[] = ["accepted", "no_work", "delete_acknowledged", "absent", "recorded_deleted"];

/** One authenticated account, hard 25s deadline and object budget across fixed
 * SQL capabilities. Physical work ends at 20s, preserving up to 5s to durably
 * record a known claim. Only a literal no-work claim advances to another scope. */
function createAccountCompletion(config: Config, fetcher: UploadFetch, scopes: readonly CleanupScope[]) {
  const { origin, headers } = serviceConfig(config);
  return async (accessToken: string, input: Scope, signal?: AbortSignal,
      onReport?: UploadCleanupReportObserver): Promise<number> => {
    const diagnostics = createUploadCleanupDiagnostics(onReport);
    const pass = new AbortController(), work = new AbortController();
    let callerAborted = false, passExpired = false, workExpired = false;
    const abortCaller = () => { callerAborted = true; pass.abort(); work.abort(); };
    const stopped = () => callerAborted ? "caller_aborted" as const : passExpired ? "pass_deadline" as const
      : workExpired ? "work_deadline" as const : null;
    signal?.addEventListener("abort", abortCaller, { once: true });
    if (signal?.aborted) abortCaller();
    const workTimer = setTimeout(() => { workExpired = true; work.abort(); }, UPLOAD_CLEANUP_BUDGETS.workMs);
    const passTimer = setTimeout(() => { passExpired = true; pass.abort(); work.abort(); }, UPLOAD_CLEANUP_BUDGETS.passMs);
    let completed = 0;
    let finalStop: UploadCleanupStop = { scope: "account", stage: "input", outcome: "invalid_input" };
    let failureStop: UploadCleanupStop | null = null;

    /** Each request has its own known timer. Generic network/protocol failure
     * remains unknown; neither a timeout nor a lost response proves rollback. */
    const boundedHttp = async (url: string, init: RequestInit, parent: AbortSignal,
        timeoutMs: number, timeoutOutcome: "auth_deadline" | "claim_deadline" | "record_deadline",
        responseBytes: number, readErrorStatuses?: readonly number[]) => {
      const local = new AbortController();
      let expired = false, status: number | undefined;
      const abort = () => local.abort();
      parent.addEventListener("abort", abort, { once: true });
      if (parent.aborted) abort();
      const timer = setTimeout(() => { expired = true; local.abort(); }, timeoutMs);
      try {
        const observe: UploadFetch = async (requestUrl, requestInit) => {
          const response = await fetcher(requestUrl, requestInit);
          if (Number.isInteger(response.status) && response.status >= 100 && response.status <= 599) status = response.status;
          return response;
        };
        return await privateUploadHttp(observe, url, init,
          { signal: local.signal, responseBytes, timeoutMs, readErrorStatuses });
      } catch (error) {
        const stop = parent.aborted ? stopped() : null;
        const outcome: UploadCleanupOutcome = stop ?? (expired ? timeoutOutcome
          : error instanceof PrivateUploadError && error.code === "invalid_response" ? "invalid_response" : "transport_unknown");
        throw new CleanupOperationError({ outcome, ...(status === undefined ? {} : { httpStatus: status }) });
      } finally { clearTimeout(timer); parent.removeEventListener("abort", abort); local.abort(); }
    };
    const safeHttpFailure = (status: number, json: unknown): CleanupFailure => {
      let sqlstate: UploadCleanupSqlstate | undefined;
      if (json && typeof json === "object" && !Array.isArray(json)) {
        const code = (json as Record<string, unknown>).code;
        if ((UPLOAD_CLEANUP_SQLSTATES as readonly unknown[]).includes(code)) sqlstate = code as UploadCleanupSqlstate;
      }
      return { outcome: "http_rejected", httpStatus: status, ...(sqlstate ? { sqlstate } : {}) };
    };
    try {
      const value = uploadRecord(input, ["expectedUserId", "expectedIdentityId"]);
      if (!Object.values(value).every(v => typeof v === "string" && v.length === 36 && isUploadUuid(v))
        || typeof accessToken !== "string" || accessToken.match(/^[A-Za-z0-9._-]{1,8192}$/)?.[0] !== accessToken) return 0;
      if (pass.signal.aborted) { finalStop = { scope: "account", stage: "input", outcome: stopped() ?? "caller_aborted" }; return 0; }
      // Copy before Auth awaits. The current identity is never replaced with an
      // old listing's identity; SQL separately checks access to historical rows.
      const args = Object.freeze({ p_expected_user_id: String(value.expectedUserId),
        p_expected_identity_id: String(value.expectedIdentityId) });
      const authStarted = performance.now();
      finalStop = { scope: "account", stage: "authentication", outcome: "transport_unknown" };
      try {
        const auth = await boundedHttp(origin + "/auth/v1/user", { method: "GET",
          headers: { apikey: config.publicKey, authorization: "Bearer " + accessToken },
        }, work.signal, 5000, "auth_deadline", 65536);
        if (auth.status !== 200) {
          const evidence = safeHttpFailure(auth.status, null);
          diagnostics.event("account", { stage: "authentication", ...evidence, elapsedMs: cleanupElapsed(authStarted) });
          finalStop = { scope: "account", stage: "authentication", outcome: evidence.outcome }; return 0;
        }
        if (uploadRecord(auth.json).id !== args.p_expected_user_id) {
          diagnostics.event("account", { stage: "authentication", outcome: "unauthorized", httpStatus: 200, elapsedMs: cleanupElapsed(authStarted) });
          finalStop = { scope: "account", stage: "authentication", outcome: "unauthorized" }; return 0;
        }
        diagnostics.event("account", { stage: "authentication", outcome: "accepted", httpStatus: 200, elapsedMs: cleanupElapsed(authStarted) });
      } catch (error) {
        const evidence: CleanupFailure = error instanceof CleanupOperationError ? error.evidence : { outcome: "invalid_response" };
        diagnostics.event("account", { stage: "authentication", ...evidence, elapsedMs: cleanupElapsed(authStarted) });
        finalStop = { scope: "account", stage: "authentication", outcome: evidence.outcome }; return 0;
      }
      const rpc = async (name: string, body: object, rpcSignal: AbortSignal, kind: "claim" | "record") => {
        const result = await boundedHttp(origin + "/rest/v1/rpc/" + name,
          { method: "POST", headers, body: JSON.stringify(body) }, rpcSignal,
          kind === "claim" ? UPLOAD_CLEANUP_BUDGETS.claimMs : UPLOAD_CLEANUP_BUDGETS.recordMs,
          kind === "claim" ? "claim_deadline" : "record_deadline", 4096,
          [400, 401, 403, 404, 409, 422, 500, 503]);
        if (result.status !== 200) throw new CleanupOperationError(safeHttpFailure(result.status, result.json));
        return result.json;
      };
      const workers = scopes.map(scope => createCleanupOne(config, fetcher, {
        claim: async claimSignal => {
          const task = await rpc(scope.claim, args, claimSignal ?? work.signal, "claim");
          if (task === null) return null;
          let path: unknown;
          try { path = uploadRecord(task).object_path; }
          catch { throw new CleanupOperationError({ outcome: "invalid_response" }); }
          if (typeof path !== "string" || (scope.sourceOnly
            ? !path.endsWith("/source.upload")
            : !["/source.upload", "/web-v1.webp"].some(suffix => path.endsWith(suffix))))
            throw new CleanupOperationError({ outcome: "invalid_response" });
          return task;
        },
        record: (objectId, workKey, outcome, recordSignal) => rpc(scope.record, {
          ...args, p_object_id: objectId, p_work_key: workKey, p_result: outcome,
        }, recordSignal ?? pass.signal, "record"),
      }, { profile: "account_25s", recordSignal: pass.signal, stopped,
        onEvent: event => {
          diagnostics.event(scope.reportScope, event);
          if (!successfulEvents.includes(event.outcome)) {
            // A successful retry-state record must not obscure the stage that
            // caused it. An uncertain recorder remains the final failed stage.
            if (!failureStop || !["recorded_retry_wait", "recorded_needs_attention"].includes(event.outcome))
              failureStop = { scope: scope.reportScope, stage: event.stage, outcome: event.outcome };
          }
        },
      }));
      let scopeIndex = 0;
      finalStop = { scope: "account", stage: "pass", outcome: "complete" };
      while (completed < 20 && scopeIndex < workers.length && !work.signal.aborted && !pass.signal.aborted) {
        failureStop = null;
        const result = await workers[scopeIndex](work.signal);
        if (result.kind === "idle") { scopeIndex += 1; continue; }
        if (result.kind !== "deleted") {
          finalStop = failureStop ?? { scope: scopes[scopeIndex].reportScope, stage: "record", outcome: "internal_unknown" };
          break;
        }
        completed += 1;
        diagnostics.confirmed(scopes[scopeIndex].reportScope);
      }
      if (finalStop.outcome === "complete" && stopped()) finalStop = { scope: "account", stage: "pass", outcome: stopped()! };
      else if (completed === 20) finalStop = { scope: "account", stage: "pass", outcome: "object_limit" };
    } catch {
      // An unexpected local failure is never reported as a completed pass.
      if (finalStop.outcome === "complete") finalStop = { scope: "account", stage: "pass", outcome: "internal_unknown" };
      // No uncertain result grants permission to repeat or release quota.
    }
    finally {
      clearTimeout(workTimer); clearTimeout(passTimer); signal?.removeEventListener("abort", abortCaller);
      pass.abort(); work.abort(); diagnostics.finish(finalStop);
    }
    return completed;
  };
}

/** Existing narrow API: no terminal objects or WEB paths are accepted. */
export function createAccountSourceCompletion(config: Config, fetcher: UploadFetch = fetch) {
  return createAccountCompletion(config, fetcher, [sourceScope]);
}

/** Published SOURCE first, then completed uploads of deleted ordinary listings.
 * Counts require exact deletion, strict fresh absence and a bound durable record. */
export function createAccountUploadCompletion(config: Config, fetcher: UploadFetch = fetch) {
  return createAccountCompletion(config, fetcher, [sourceScope, terminalScope]);
}
