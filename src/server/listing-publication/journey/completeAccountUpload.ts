import "server-only";
import { privateUploadHttp, type UploadFetch } from "../../../entities/listing/api/privateUploadHttp";
import { isUploadUuid, uploadRecord } from "../../../entities/listing/model/privatePublicationUpload";
import { createCleanupOne, serviceConfig, type WorkerConfig } from "../final/cleanupOne";

type Scope = Readonly<{ expectedUserId: string; expectedIdentityId: string }>;
type Config = WorkerConfig & Readonly<{ publicKey: string }>;
type CleanupScope = Readonly<{ claim: string; record: string; sourceOnly: boolean }>;
const sourceScope: CleanupScope = Object.freeze({ claim: "claim_listing_account_source_cleanup_v1",
  record: "record_listing_account_source_cleanup_v1", sourceOnly: true });
const terminalScope: CleanupScope = Object.freeze({ claim: "claim_listing_account_terminal_cleanup_v1",
  record: "record_listing_account_terminal_cleanup_v1", sourceOnly: false });

/** One authenticated account, deadline and object budget across fixed SQL
 * capabilities. Only a literal no-work claim advances to the next scope;
 * refusal, malformed work and uncertain completion stop the whole pass. */
function createAccountCompletion(config: Config, fetcher: UploadFetch, scopes: readonly CleanupScope[]) {
  const { origin, headers } = serviceConfig(config);
  return async (accessToken: string, input: Scope, signal?: AbortSignal): Promise<number> => {
    const controller = new AbortController(), abort = () => controller.abort();
    signal?.addEventListener("abort", abort, { once: true });
    if (signal?.aborted) abort();
    const timer = setTimeout(abort, 25_000);
    let completed = 0;
    try {
      const value = uploadRecord(input, ["expectedUserId", "expectedIdentityId"]);
      if (!Object.values(value).every(v => typeof v === "string" && v.length === 36 && isUploadUuid(v))
        || accessToken.match(/^[A-Za-z0-9._-]{1,8192}$/)?.[0] !== accessToken || controller.signal.aborted) return 0;
      // Copy before Auth awaits. Claims and records cannot substitute another
      // account or switch the profile's active identity during this pass.
      const args = Object.freeze({ p_expected_user_id: String(value.expectedUserId),
        p_expected_identity_id: String(value.expectedIdentityId) });
      const auth = await privateUploadHttp(fetcher, origin + "/auth/v1/user", { method: "GET",
        headers: { apikey: config.publicKey, authorization: "Bearer " + accessToken },
      }, { signal: controller.signal, responseBytes: 65536, timeoutMs: 5000 });
      if (auth.status !== 200 || uploadRecord(auth.json).id !== args.p_expected_user_id) return 0;
      const rpc = async (name: string, body: object, passSignal?: AbortSignal) => {
        const result = await privateUploadHttp(fetcher, origin + "/rest/v1/rpc/" + name,
          { method: "POST", headers, body: JSON.stringify(body) },
          { signal: passSignal, responseBytes: 4096, timeoutMs: 5000 });
        if (result.status !== 200) throw new Error("outcome_unknown");
        return result.json;
      };
      const workers = scopes.map(scope => createCleanupOne(config, fetcher, {
        claim: async passSignal => {
          const task = await rpc(scope.claim, args, passSignal);
          if (task === null) return null;
          const row = uploadRecord(task), path = row.object_path;
          // The old capability stays SOURCE-only. The terminal capability may
          // return SOURCE or WEB only after SQL proves deleted listing lineage;
          // cleanupOne still validates the full immutable path and lease.
          if (typeof path !== "string" || (scope.sourceOnly
            ? !path.endsWith("/source.upload")
            : !["/source.upload", "/web-v1.webp"].some(suffix => path.endsWith(suffix))))
            throw new Error("invalid_response");
          return task;
        },
        record: (objectId, workKey, outcome, passSignal) => rpc(scope.record, {
          ...args, p_object_id: objectId, p_work_key: workKey, p_result: outcome,
        }, passSignal),
      }));
      let scopeIndex = 0;
      while (completed < 20 && scopeIndex < workers.length && !controller.signal.aborted) {
        const result = await workers[scopeIndex](controller.signal);
        if (result.kind === "idle") { scopeIndex += 1; continue; }
        if (result.kind !== "deleted") break;
        completed += 1;
      }
    } catch { /* The durable queue retains failed, expired or uncertain work. */ }
    finally { clearTimeout(timer); signal?.removeEventListener("abort", abort); controller.abort(); }
    return completed;
  };
}

/** Existing narrow API: no terminal objects or WEB paths are accepted. */
export function createAccountSourceCompletion(config: Config, fetcher: UploadFetch = fetch) {
  return createAccountCompletion(config, fetcher, [sourceScope]);
}

/** Published SOURCE first, then completed uploads of deleted ordinary listings.
 * A count advances only after exact Storage deletion, fresh absence and a bound
 * durable record. SQL owns eligibility and capacity; no reservation is guessed. */
export function createAccountUploadCompletion(config: Config, fetcher: UploadFetch = fetch) {
  return createAccountCompletion(config, fetcher, [sourceScope, terminalScope]);
}
