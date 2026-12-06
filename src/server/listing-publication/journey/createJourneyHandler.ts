import { listingLocationExpired, listingLocationProofExpired,
  listingLocationSqlExpired } from "../attempts/prepareWithLocation";
import { createFinalListingService } from "../final/finalizeListing";
import { isId, receipt, type FinalReceipt } from "../final/finalContract";
import { isUploadUuid, uploadRecord, PrivateUploadError } from "../../../entities/listing/model/privatePublicationUpload";
import { isPublicationCapacityError } from "../../../entities/listing/model/publicationCapacity";
import { LISTING_DETAILS_RESPONSE_BYTES, privateUploadHttp, type UploadFetch } from "../../../entities/listing/api/privateUploadHttp";
import { assertPublicationActor, isHostedPublicationRuntime, type PublicationRuntimeConfig } from "./integrationRuntime";
import type { MultipartPublicationImages } from "./journeyTypes";
import { isGalleryOrdinal, isGalleryRevision, photoAdditionActions, validatePhotoAdditionInput } from "./photoAdditionContract";
import { createPublicationTiming, timePublicationStage } from "./publicationTiming";
import { hasCommittedPhotoAppend,
  type AfterPublicationResponse } from "./completePublishedSource";
import { createAccountUploadCompletion } from "./completeAccountUpload";
import { createUnavailableUploadCleanupReport } from "./uploadCleanupDiagnostics";
import { parseUploadCleanupReport, type UploadCleanupReport } from "../../../entities/listing/model/uploadCleanupReport";
import { parseListingCleanupSummary } from "../../../entities/listing/model/listingCleanupContinuation";
import { listingDetailsActions, prepareListingDetailsArgs, listingDetailsPreparationError } from "./listingDetailsContract";
import { prepareListingWithTermsArgs, listingOwnerTermsKeys } from "./listingOfferTermsContract";
import { publicationStatusUpstreamFailure, publicationStatusTransportFailure,
  type PublicationStatusFailure } from "../../../entities/listing/model/publicationStatusFailure";
import { PUBLICATION_STATUS_READ_BUDGET } from "../../../shared/config/publicationStatusReadBudget";

class StatusReadFailure extends Error {
  constructor(readonly statusReport: PublicationStatusFailure) { super("outcome_unknown"); }
  get status(): 409 | 503 { return [400, 404, 409, 422].includes(this.statusReport.upstreamHttpStatus ?? 0) ? 409 : 503; }
}

const ownerActions = {
  ...photoAdditionActions,
  ...listingDetailsActions,
  "owner-edit-read": {name: "get_my_listing_edit_v1", keys: ["p_listing_id", "p_expected_identity_id", "p_expected_actor_id"]},
  "owner-edit-save": {name: "save_my_listing_edit_with_terms_v1", keys: ["p_listing_id", "p_expected_identity_id", "p_expected_actor_id", "p_expected_basics", "p_basics"]},
  "owner-set-status": {name: "set_my_managed_listing_status_v2", keys: ["p_listing_id", "p_expected_identity_id", "p_expected_user_id", "p_expected_status", "p_status"]},
  "owner-renew": {name: "renew_my_managed_listing_activity_v2", keys: ["p_listing_id", "p_expected_identity_id", "p_expected_user_id", "p_expected_active_until"]},
  "owner-cleanup-status": {name: "get_my_listing_cleanup_summary_v1", keys: ["p_expected_identity_id", "p_expected_user_id"]},
  "owner-cleanup-continue": {name: "get_my_listing_cleanup_summary_v1", keys: ["p_expected_identity_id", "p_expected_user_id"]},
  "owner-retired-images-status": {name: "get_my_listing_retired_web_cleanup_v1", keys: ["p_expected_user_id", "p_expected_identity_id", "p_attempt_id", "p_request_key"]},
  "owner-images-read": {name: "get_my_managed_listing_images_v1", keys: ["p_expected_user_id", "p_expected_identity_id", "p_listing_id", "p_attempt_id"]},
  "owner-images-primary": {name: "set_my_managed_listing_primary_image_v1", keys: ["p_expected_user_id", "p_expected_identity_id", "p_listing_id", "p_attempt_id", "p_expected_revision", "p_ordinal"]},
  "owner-images-remove": {name: "remove_my_managed_listing_image_v1", keys: ["p_expected_user_id", "p_expected_identity_id", "p_listing_id", "p_attempt_id", "p_expected_revision", "p_ordinal"]},
} as const;
const actions = new Set(["prepare-with-terms", "status", "cancel", "image-prepare", "image-verify", "publish", "remove", "cleanup", "owner-status", ...Object.keys(ownerActions)]);
const response = (value: unknown, status = 200) => Response.json(value, {status,
  headers: {"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"}});
async function readBody(req: Request) {
  if (req.headers.get("content-type")?.split(";")[0].trim() !== "application/json" || !req.body) throw new Error("input");
  const declared = req.headers.get("content-length");
  if (declared !== null && (!/^\d+$/.test(declared) || Number(declared) > 131072)) throw new Error("input");
  const reader = req.body.getReader(); let length = 0; const chunks: Uint8Array[] = [];
  try {
    while (true) { const r = await reader.read(); if (r.done) break;
      length += r.value.length; if (length > 131072) throw new Error("input"); chunks.push(r.value); }
    const bytes = new Uint8Array(length); let offset = 0;
    for (const c of chunks) { bytes.set(c, offset); offset += c.length; }
    return uploadRecord(JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(bytes)));
  } finally { void reader.cancel().catch(() => {}); }
}
function actorArgs(v: Record<string, unknown>, last: "requestKey" | "listingId") {
  uploadRecord(v, ["expectedUserId", "expectedIdentityId", last]);
  if (!isUploadUuid(v.expectedUserId) || !isUploadUuid(v.expectedIdentityId)
      || (last === "requestKey" ? !isUploadUuid(v[last]) : !isId(v[last]))) throw new Error("input");
  return {p_expected_user_id: v.expectedUserId, p_expected_identity_id: v.expectedIdentityId,
    [last === "requestKey" ? "p_request_key" : "p_listing_id"]: v[last]};
}
function ownerContract(action: keyof typeof ownerActions, input: Record<string, unknown>) {
  const definition = ownerActions[action], keys: string[] = [...definition.keys];
  if (action === "owner-edit-save") keys.push(...listingOwnerTermsKeys(input));
  try { uploadRecord(input, keys); } catch { throw new Error("input"); }
  if (!isUploadUuid(input.p_expected_identity_id)
    || !isUploadUuid(input[action.startsWith("owner-edit-") ? "p_expected_actor_id" : "p_expected_user_id"])
    || !["owner-cleanup-status", "owner-cleanup-continue", "owner-retired-images-status"].includes(action)
      && !isId(input.p_listing_id)) throw new Error("input");
  if (action.startsWith("owner-images-") && ![input.p_expected_user_id, input.p_expected_identity_id, input.p_attempt_id]
    .every(value => typeof value === "string" && value.length === 36 && isUploadUuid(value))) throw new Error("input");
  if (action === "owner-retired-images-status" && !Object.values(input)
    .every(value => typeof value === "string" && value.length === 36 && isUploadUuid(value))) throw new Error("input");
  if (action === "owner-images-primary" || action === "owner-images-remove") {
    if (!isGalleryRevision(input.p_expected_revision) || !isGalleryOrdinal(input.p_ordinal)) throw new Error("input");
  }
  validatePhotoAdditionInput(action, input);
  return {name: definition.name, args: input};
}
function ownerContractError(value: unknown): {code: string; message: string} | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const r = value as Record<string, unknown>;
  // Preserve only known CAS/authorization classes, never raw server details.
  if (isPublicationCapacityError(r)) return {code: r.code, message: r.message};
  if (r.code === "40001" && ["listing_basics_conflict", "listing_price_conflict", "listing_terms_conflict", "listing_activity_conflict", "listing_status_conflict", "listing_images_conflict", "listing_details_conflict"].includes(String(r.message)))
    return {code: "40001", message: String(r.message)};
  if (r.code === "42501") return {code: "42501", message: "listing_activity_identity_required"};
  if (r.code === "22023" || r.code === "22P05") return {code: "22023", message: "listing_activity_deadline_invalid"};
  if (r.code === "55000" && ["listing_activity_active_status_required", "listing_images_unavailable"].includes(String(r.message)))
    return {code: "55000", message: String(r.message)};
  if (r.code === "PGRST202" || r.code === "42883") return {code: "PGRST202", message: "owner_contract_unavailable"};
  return null;
}
/** The one application boundary for the closed integrated publication journey.
 * Unknown writes are never retried. Only a known capacity refusal may receive
 * one identical prepare after confirmed upload cleanup; journals stay intact. */
export function createJourneyRequestHandler(c: PublicationRuntimeConfig, images: MultipartPublicationImages,
    fetcher: UploadFetch = fetch, afterResponse?: AfterPublicationResponse) {
  const final = createFinalListingService(c, fetcher);
  const completeUploads = isHostedPublicationRuntime(c) ? createAccountUploadCompletion(c, fetcher) : null;
  async function refreshFinalReceipt(known: FinalReceipt, expectedUserId: unknown,
      headers: Record<string, string>, signal: AbortSignal): Promise<FinalReceipt> {
    const r = await privateUploadHttp(fetcher, c.projectOrigin + "/rest/v1/rpc/get_my_managed_listing_v2",
      {method: "POST", headers, body: JSON.stringify({p_expected_user_id: expectedUserId,
        p_expected_identity_id: known.identity_id, p_listing_id: known.listing_id})},
      {signal, responseBytes: 65536, timeoutMs: 5000});
    if (r.status !== 200) throw new Error("outcome_unknown");
    const owner = uploadRecord(r.json, ["receipt", "activity", "images"]);
    const current = receipt(owner.receipt, {identityId: known.identity_id, userId: known.actor_user_id,
      attemptId: known.attempt_id, requestKey: known.request_key, listingId: known.listing_id});
    const order = {published: 0, deleting: 1, deleted: 2};
    if (current.published_at !== known.published_at || order[current.state] < order[known.state]
        || current.state === known.state && current.files_remaining > known.files_remaining) throw new Error("invalid_response");
    // Keep the content operation's replay fact. Cleanup/readback is not another
    // publication, and only the authoritative owner receipt can advance its state.
    return Object.freeze({...current, ...(known.replayed === undefined ? {} : {replayed: known.replayed})});
  }
  async function settle(token: string, command: unknown, signal: AbortSignal) {
    const controller = new AbortController(), abort = () => controller.abort();
    signal.addEventListener("abort", abort, {once: true});
    if (signal.aborted) abort();
    const timer = setTimeout(abort, 20_000);
    try { return await images.settle(token, command, controller.signal); }
    finally { clearTimeout(timer); signal.removeEventListener("abort", abort); controller.abort(); }
  }
  return async (request: Request, action: string): Promise<Response> => {
    if (!actions.has(action)) return response({error: "not_found"}, 404);
    if (request.method !== "POST") return response({error: "method"}, 405);
    // Next may normalize Request.url to localhost while retaining the real Host.
    // Match the configured origin and actual Host; forwarded headers are not trusted.
    if (request.headers.get("origin") !== c.appOrigin || request.headers.get("host") !== new URL(c.appOrigin).host)
      return response({error: "origin"}, 403);
    const authorization = request.headers.get("authorization") ?? "";
    if (!/^Bearer [A-Za-z0-9._-]{1,8192}$/.test(authorization)) return response({error: "unauthorized"}, 401);
    const token = authorization.slice(7);
    const timing = ["prepare-with-terms", "status", "publish", "image-prepare", "image-verify"].includes(action)
      || action.startsWith("owner-images-")
      ? createPublicationTiming() : undefined;
    let cleanupReport: UploadCleanupReport | null = null;
    const reply = (value: unknown, status = 200) => {
      // Only this request's bounded, identifier-free observation is retained.
      // Confirmed publication receipts and authorization failures stay unchanged.
      const error = value && typeof value === "object" && "error" in value ? value.error : null;
      const result = response(status >= 400 && status !== 401 && status !== 403 && cleanupReport
        && typeof error === "string" && !["context_changed", "unauthorized"].includes(error)
        ? { ...value as object, cleanupReport } : value, status);
      try { const header = timing?.header(); if (header) result.headers.set("Server-Timing", header); }
      catch { /* An unavailable timing header cannot change a publication result. */ }
      return result;
    };
    const completeAccountUploads = async (expectedUserId: string, expectedIdentityId: string) => {
      if (!completeUploads) { cleanupReport = createUnavailableUploadCleanupReport(); return 0; }
      return completeUploads(token, { expectedUserId, expectedIdentityId }, request.signal,
        report => { cleanupReport = parseUploadCleanupReport(report); });
    };
    try {
      const input = await readBody(request);
      const expectedUserId = Object.hasOwn(ownerActions, action)
        ? input[action.startsWith("owner-edit-") ? "p_expected_actor_id" : "p_expected_user_id"]
        : input.expectedUserId;
      await timePublicationStage(timing?.record, "gate", () =>
        assertPublicationActor(c, token, expectedUserId, request.signal, fetcher));
      const headers = {apikey: c.publicKey, authorization, "content-type": "application/json"};
      if (Object.hasOwn(ownerActions, action)) {
        const bound = ownerContract(action as keyof typeof ownerActions, input);
        if (action === "owner-edit-details-save")
          bound.args = await prepareListingDetailsArgs(c, token, bound.args, request.signal, fetcher);
        const callOwner = () => timePublicationStage(timing?.record, "owner_rpc", () => privateUploadHttp(fetcher, c.projectOrigin + "/rest/v1/rpc/" + bound.name,
          {method: "POST", headers, body: JSON.stringify(bound.args)}, {signal: request.signal, responseBytes: 65536,
            ...(action === "owner-cleanup-continue" ? {timeoutMs: 5000} : {}),
            ...(action === "owner-edit-details-read" || action === "owner-edit-details-save"
              ? {responseProfile: "listing-details" as const, responseBytes: LISTING_DETAILS_RESPONSE_BYTES} : {}),
            // A continuation denial is authoritative from its HTTP status.
            // Never parse its body or attach earlier cleanup evidence to it.
            readErrorStatuses: action === "owner-cleanup-continue"
              ? [400, 404, 409, 422, 500, 503] : [400, 401, 403, 404, 409, 422, 500, 503]}));
        let r = await callOwner();
        if (action === "owner-cleanup-continue" && (r.status === 401 || r.status === 403)) throw new Error("unauthorized");
        if (action === "owner-cleanup-continue" && r.status === 200) {
          // An explicit owner mutation runs one already bounded cleanup pass.
          // The existing status action remains read-only. Validate the actor's
          // summary first, and never retry a claim/delete/record with unknown result.
          if (!parseListingCleanupSummary(r.json)) throw new Error("invalid_response");
          await completeAccountUploads(String(input.p_expected_user_id), String(input.p_expected_identity_id));
          r = await callOwner();
          if (r.status === 401 || r.status === 403) throw new Error("unauthorized");
          if (r.status === 200) {
            const summary = parseListingCleanupSummary(r.json);
            if (!summary || !cleanupReport) throw new Error("invalid_response");
            return reply({schema_version: 1, summary, cleanup: cleanupReport});
          }
        }
        if (action === "owner-images-add-prepare" && r.status !== 200
          && isPublicationCapacityError(r.json) && r.json.message === "publication_retained_bytes_limit") {
          // This exact allocator exception rolled back before creating a child.
          // SQL rechecks all limits and the unchanged gallery revision on retry.
          if (await timePublicationStage(timing?.record, "capacity_cleanup", () =>
            completeAccountUploads(String(input.p_expected_user_id), String(input.p_expected_identity_id))) > 0)
            r = await callOwner();
        }
        if (r.status === 200) {
          if (action === "owner-images-add-append" && completeUploads && afterResponse
            && hasCommittedPhotoAppend(r.json, input)) {
            const scope = { expectedUserId: String(input.p_expected_user_id),
              expectedIdentityId: String(input.p_expected_identity_id) };
            try { afterResponse(async () => {
              // The framework retains this bounded job after sending the ACK.
              // It has its own deadline and does not inherit request aborts.
              await completeUploads(token, scope);
            }); } catch { /* Keep the committed append; the existing ledger retains its SOURCE. */ }
          }
          return reply(r.json);
        }
        const error = action === "owner-edit-details-save" && listingLocationSqlExpired(r.json)
          ? {code: "22023", message: "listing_details_location_expired"} : ownerContractError(r.json);
        if (error) return reply({error: "owner_contract", ...error}, error.code === "42501" ? 403 : 409);
        return reply({error: "outcome_unknown"}, 503);
      }
      const rpc = async (name: string, args: unknown) => {
        const r = await privateUploadHttp(fetcher, c.projectOrigin + "/rest/v1/rpc/" + name,
          {method: "POST", headers, body: JSON.stringify(args)}, {signal: request.signal, responseBytes: 65536});
        if (r.status === 401 || r.status === 403) throw new Error("unauthorized");
        if ([400,404,409,422].includes(r.status)) throw new Error("refused");
        if (r.status !== 200) throw new Error("outcome_unknown"); return r.json;
      };
      if (action === "prepare-with-terms") {
        const args = await timePublicationStage(timing?.record, "location_prepare", () =>
          prepareListingWithTermsArgs(c, token, input, request.signal, fetcher));
        const name = "prepare_my_listing_publication_with_terms_v1";
        const callPrepare = () => timePublicationStage(timing?.record, "prepare_rpc", () =>
          privateUploadHttp(fetcher, c.projectOrigin + "/rest/v1/rpc/" + name,
          { method: "POST", headers, body: JSON.stringify(args) }, { signal: request.signal, responseBytes: 65536,
            readErrorStatuses: [400, 401, 403, 404, 409, 422, 500, 503] }));
        let prepared = await callPrepare();
        if (prepared.status !== 200 && isPublicationCapacityError(prepared.json)
          && prepared.json.message === "publication_retained_bytes_limit") {
          // Only a definite allocator refusal permits one identical command.
          // Failed/lost replies never authorize replay or quota release.
          if (await timePublicationStage(timing?.record, "capacity_cleanup", () =>
            completeAccountUploads(String(input.expectedUserId), String(input.expectedIdentityId))) > 0)
            prepared = await callPrepare();
        }
        if (prepared.status === 200) return reply(prepared.json);
        if (listingLocationSqlExpired(prepared.json))
          return reply(listingLocationExpired, 409);
        if (isPublicationCapacityError(prepared.json))
          return reply({ error: "owner_contract", code: prepared.json.code, message: prepared.json.message }, 409);
        if (prepared.status === 401 || prepared.status === 403) throw new Error("unauthorized");
        if ([400, 404, 409, 422].includes(prepared.status)) throw new Error("refused");
        throw new Error("outcome_unknown");
      }
      if (action === "status" || action === "cancel") {
        const args = actorArgs(input, "requestKey");
        const read = async () => {
          if (action === "cancel") return rpc("cancel_my_listing_publication_journey_with_terms_v1", args);
          let result: Awaited<ReturnType<typeof privateUploadHttp>>;
          try {
            result = await privateUploadHttp(fetcher, c.projectOrigin + "/rest/v1/rpc/get_my_listing_publication_journey_with_terms_v1",
              {method: "POST", headers, body: JSON.stringify(args)}, {signal: request.signal, responseBytes: 65536,
                timeoutMs: PUBLICATION_STATUS_READ_BUDGET.rpcMs,
                readErrorStatuses: [400, 404, 409, 422, 429, 500, 502, 503]});
          } catch (error) {
            if (error instanceof PrivateUploadError && ["outcome_unknown", "aborted", "invalid_response"].includes(error.code))
              throw new StatusReadFailure(publicationStatusTransportFailure(error.code as "outcome_unknown" | "aborted" | "invalid_response"));
            throw error;
          }
          if (result.status === 401 || result.status === 403) throw new Error("unauthorized");
          if (result.status !== 200) {
            const report = publicationStatusUpstreamFailure(result.status, result.json);
            if (report) throw new StatusReadFailure(report);
            throw new Error("outcome_unknown");
          }
          return result.json;
        };
        const result = action === "status" ? await timePublicationStage(timing?.record, "status_rpc", read) : await read();
        if (action === "cancel") {
          const state = uploadRecord(result);
          if (state.intent_closed === true && state.snapshot) {
            const snapshot = uploadRecord(state.snapshot);
            try { await settle(token, {...input, attemptId: snapshot.attempt_id}, request.signal); }
            catch { /* Keep the committed cancellation result; its cleanup ledger is durable. */ }
          }
        }
        return reply(result);
      }
      if (action === "owner-status") return response(await rpc("get_my_managed_listing_v2", actorArgs(input, "listingId")));
      if (action === "image-prepare" || action === "image-verify") return reply(await images[action === "image-prepare" ? "prepare" : "verify"](token, input, request.signal, timing?.record));
      if (action === "cleanup") return response(await settle(token, input, request.signal));
      if (action === "publish" || action === "remove") {
        const result = action === "publish"
          ? await timePublicationStage(timing?.record, "publish_rpc", () => final.publish(token, input, request.signal))
          : await final.remove(token, input, request.signal);
        if (completeUploads && afterResponse && ((action === "publish" && result.state === "published")
          || (action === "remove" && result.content_deleted))) {
          const scope = { expectedUserId: String(input.expectedUserId), expectedIdentityId: String(input.expectedIdentityId) };
          try { afterResponse(async () => { await completeUploads(token, scope); }); }
          catch { /* Keep the committed receipt and durable upload cleanup queue. */ }
          // A validated publication receipt already confirms the content commit.
          // Next retains the existing bounded cleanup job after the response;
          // the durable ledger also survives a scheduling failure. Do not delay
          // publication success for a second cleanup pass or owner readback.
          if (action === "publish") return reply(result);
        }
        // Content commit and file cleanup remain separately observable. A bounded
        // first pass is retained for removal and runtimes without afterResponse.
        try {
          await settle(token, {expectedUserId: input.expectedUserId, expectedIdentityId: input.expectedIdentityId,
            attemptId: result.attempt_id, requestKey: result.request_key}, request.signal);
          return reply(await refreshFinalReceipt(result, input.expectedUserId, headers, request.signal));
        }
        catch { /* Do not turn a known content commit into an invented rollback. */ }
        return reply(result);
      }
      return response({error: "not_found"}, 404);
    } catch (error) {
      if (action === "status" && error instanceof StatusReadFailure)
        return reply({error: error.status === 409 ? "refused" : "outcome_unknown", statusReport: error.statusReport}, error.status);
      if (action === "owner-edit-details-save") {
        const known = listingDetailsPreparationError(error);
        if (known) return reply({error: "owner_contract", ...known}, known.code === "42501" ? 403 : 409);
      }
      if (action === "prepare-with-terms" && listingLocationProofExpired(error)) return reply(listingLocationExpired, 409);
      const code = error && typeof error === "object" && "code" in error ? String(error.code)
        : error instanceof Error ? error.message : "outcome_unknown";
      if (code === "integration_unverified") return reply({error: "integration_unverified"}, 503);
      if (["unauthorized", "context_changed"].includes(code)) return reply({error: code}, 403);
      if (["input", "context", "images", "count", "bytes", "invalid_input", "refused"].includes(code))
        return reply({error: "refused"}, 409);
      return reply({error: "outcome_unknown"}, 503);
    }
  };
}
