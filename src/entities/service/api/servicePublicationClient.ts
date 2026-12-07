import { supabaseBrowserClient } from "../../../shared/supabase/browserClient";
import { v2IntegrationEnabled } from "../../../shared/config/v2Integration";
import { privateUploadHttp } from "../../listing/api/privateUploadHttp";
import { serviceOwnerPageHttp } from "./serviceOwnerPageHttp";
import type { PublicationActor } from "../../listing/model/publicationJourney";
import { isUploadUuid } from "../../listing/model/privatePublicationUpload";
import { measurePhotoTask, type PhotoPerformanceStage } from "../../listing/model/photoPerformance";
import { bindServiceActivityReceipt, bindServiceOwnerPage, isServiceRevision } from "../model/servicePublication";
import { bindServiceOwnerLocationEnvelope } from "../model/serviceOfferLocation";
import { publicationCapacityReason } from "../../listing/model/publicationCapacity";
import { serviceCleanupFailure } from "../model/serviceCleanupFailure";
import { awaitBoundedRead } from "../../../shared/async/awaitBoundedRead";
import { PUBLICATION_STATUS_READ_BUDGET } from "../../../shared/config/publicationStatusReadBudget";
import { PublicationRecoveryError } from "../../listing/model/publicationRecovery";
import { readPublicationStatusFailure, publicationStatusTransportFailure } from "../../listing/model/publicationStatusFailure";
import { observeServicePublicationServerTiming, timeServicePublicationTask,
  type ServicePublicationTimingObserver } from "../model/servicePublicationTiming";

const actions = new Set(["prepare", "status", "publish", "cancel", "image-prepare", "image-verify", "owner-read", "owner-list", "owner-set-status",
  "owner-activity-read", "owner-activity-list", "activity-read", "activity-renew", "prepare-with-location", "owner-read-with-location"]);
const stages: Record<string, PhotoPerformanceStage> = { prepare: "prepare", status: "status", publish: "publish",
  "image-prepare": "image_prepare", "image-verify": "image_verify", "owner-read": "gallery",
  "prepare-with-location": "prepare", "owner-read-with-location": "gallery" };
async function actorSession(actor: PublicationActor, signal: AbortSignal) {
  if (!v2IntegrationEnabled() || signal.aborted || !isUploadUuid(actor.userId) || !isUploadUuid(actor.identityId)) throw new Error("context_changed");
  const { data, error } = await awaitBoundedRead(() => supabaseBrowserClient.auth.getSession(), signal,
    PUBLICATION_STATUS_READ_BUDGET.browserSessionMs, {
      timeout: () => new PublicationRecoveryError("outcome_unknown", {code: "auth_timeout", stage: "auth"}),
      aborted: () => new Error("context_changed"),
    });
  if (signal.aborted) throw new Error("context_changed");
  if (error) throw new PublicationRecoveryError("outcome_unknown", {code: "auth_failed", stage: "auth"});
  if (data.session?.user.id !== actor.userId || !data.session.access_token) throw new Error("context_changed");
  return data.session;
}
/** Service UUIDs use only their own content authority. Every request rechecks
 * authentication; a network failure leaves the operation outcome unknown. */
export async function servicePublicationRequest(actor: PublicationActor, action: string, body: object, signal: AbortSignal,
  timing?: ServicePublicationTimingObserver): Promise<unknown> {
  if (!actions.has(action)) throw new Error("context_changed");
  const session = await timeServicePublicationTask(timing, "auth", () => actorSession(actor, signal));
  const page = action === "owner-list" || action === "owner-activity-list";
  let observed = false, acceptingTiming = true;
  const observedFetch = async (url: string, init: RequestInit) => {
    const response = await fetch(url, init);
    if (acceptingTiming) {
      observed = true;
      try { observeServicePublicationServerTiming(timing, response.headers.get("Server-Timing")); }
      catch { observeServicePublicationServerTiming(timing, null); }
    }
    return response;
  };
  const work = () => (page ? serviceOwnerPageHttp : privateUploadHttp)(observedFetch, window.location.origin + "/api/v2/service-publication/" + action, {
    method: "POST", headers: { authorization: "Bearer " + session.access_token, "content-type": "application/json" }, body: JSON.stringify(body),
  }, { signal, timeoutMs: action === "status" ? PUBLICATION_STATUS_READ_BUDGET.httpMs : 120000,
    responseBytes: page ? 4 * 1024 * 1024 : 65536,
    readErrorStatuses: action === "status" ? [400, 401, 403, 409, 429, 500, 503, 504] : [400, 401, 403, 409, 422, 429, 503] });
  let result;
  try {result = await (stages[action] ? measurePhotoTask(stages[action], work) : work());}
  catch (error) {
    if (action !== "status") throw error;
    if (signal.aborted) throw new Error("context_changed");
    const code = error && typeof error === "object" && "code" in error ? error.code : null;
    throw new PublicationRecoveryError("outcome_unknown", {code: "network_failure", stage: "status",
      ...(["outcome_unknown", "aborted", "invalid_response"].includes(String(code))
        ? {statusReport: publicationStatusTransportFailure(code as "outcome_unknown" | "aborted" | "invalid_response")} : {})});
  } finally { acceptingTiming = false; if (!observed) observeServicePublicationServerTiming(timing, null); }
  if (result.status === 200) return result.json;
  const failure = result.json && typeof result.json === "object" ? result.json as Record<string, unknown> : null;
  const failed = (message: string) => serviceCleanupFailure(message,
    action === "prepare" || action === "prepare-with-location" ? failure : null);
  if (failure?.error === "location_expired") throw new Error("location_expired");
  if (failure?.error === "policy_changed") throw new Error("policies_changed");
  if (failure?.error === "capacity") throw failed(publicationCapacityReason(failure) ?? "outcome_unknown");
  if (failure && typeof failure.code === "string" && ["40001", "42501", "22023", "23514", "55000"].includes(failure.code)) {
    const error = new Error(failure.code === "40001" ? "revision_conflict" : failure.code === "42501" ? "context_changed" : "details_rejected");
    Object.assign(error, { code: failure.code }); throw error;
  }
  if (failure?.error === "refused") throw new Error("details_rejected");
  if (result.status === 401 || result.status === 403) throw new Error("context_changed");
  if (action === "status") {
    const statusReport = readPublicationStatusFailure(failure);
    throw new PublicationRecoveryError("outcome_unknown", {code: result.status >= 500 ? "service_unavailable" : "request_refused",
      stage: "status", httpStatus: result.status, ...(statusReport ? {statusReport} : {})});
  }
  if (result.status === 429) throw new Error("temporarily_limited");
  throw failed("outcome_unknown");
}
export async function readServiceOwner(actor: PublicationActor, serviceId: string, signal: AbortSignal) {
  if (!isUploadUuid(serviceId)) throw new Error("details_invalid");
  return bindServiceOwnerLocationEnvelope(await servicePublicationRequest(actor, "owner-read-with-location", {
    expectedUserId: actor.userId, expectedIdentityId: actor.identityId, serviceId,
  }, signal), actor, serviceId);
}
export async function listServiceOwners(actor: PublicationActor, signal: AbortSignal, offset = 0, limit = 50) {
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > 1000000 || !Number.isSafeInteger(limit) || limit < 1 || limit > 50) throw new Error("details_invalid");
  return bindServiceOwnerPage(await servicePublicationRequest(actor, "owner-list", {
    expectedUserId: actor.userId, expectedIdentityId: actor.identityId, resultOffset: offset, resultLimit: limit,
  }, signal), actor, offset, limit);
}
/** No automatic retry: an uncertain status change must be checked by reading
 * the service again before the owner decides the next action. */
export async function setServiceOwnerStatus(actor: PublicationActor, serviceId: string, expectedRevision: string,
  expectedStatus: "published" | "archived", status: "published" | "archived", signal: AbortSignal) {
  if (!isUploadUuid(serviceId) || !isServiceRevision(expectedRevision)
    || !["published", "archived"].includes(expectedStatus) || !["published", "archived"].includes(status)) throw new Error("details_invalid");
  return bindServiceActivityReceipt(await servicePublicationRequest(actor, "owner-set-status", {
    expectedUserId: actor.userId, expectedIdentityId: actor.identityId, serviceId, expectedRevision, expectedStatus, status,
  }, signal), actor, serviceId, expectedRevision, expectedStatus, status);
}
/** Auth headers only go to the same application's exact owner-media route.
 * Historical public service images remain same-project bounded reads. */
export async function fetchServiceOwnerImage(actor: PublicationActor, source: string, signal: AbortSignal): Promise<Blob> {
  const session = await actorSession(actor, signal);
  let url: URL; try { url = new URL(source, window.location.origin); } catch { throw new Error("image_unavailable"); }
  if (url.username || url.password || url.search || url.hash) throw new Error("image_unavailable");
  const managed = url.origin === window.location.origin && /^\/api\/v2\/service-owner-media\/[0-9a-f-]{36}\/[0-9]$/.test(url.pathname)
    && isUploadUuid(url.pathname.split("/")[4]);
  let legacy = false;
  try { legacy = url.origin === new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).origin
    && url.protocol === "https:" && url.pathname.startsWith("/storage/v1/object/public/service-images/"); } catch { /* Invalid configuration fails closed. */ }
  if (!managed && !legacy) throw new Error("image_unavailable");
  const deadline = new AbortController(), timer = setTimeout(() => deadline.abort(), 30000);
  const abort = () => deadline.abort(); signal.addEventListener("abort", abort, { once: true });
  try {
    if (signal.aborted) throw new Error("context_changed");
    const response = await fetch(url.href, { headers: managed ? { authorization: "Bearer " + session.access_token,
      "x-selqiro-user": actor.userId, "x-selqiro-identity": actor.identityId } : {},
      signal: deadline.signal, cache: "no-store", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer" });
    const mime = response.headers.get("content-type")?.split(";")[0].trim() ?? "";
    if (response.status !== 200 || !response.body || (managed ? mime !== "image/webp" : !["image/webp", "image/jpeg", "image/png"].includes(mime))) {
      void response.body?.cancel().catch(() => {}); throw new Error("image_unavailable");
    }
    const reader = response.body.getReader(), chunks: Uint8Array<ArrayBuffer>[] = []; let length = 0;
    try {
      while (true) {
        const part = await reader.read(); if (part.done) break;
        length += part.value.byteLength;
        if (signal.aborted || deadline.signal.aborted || length > (managed ? 4 : 25) * 1024 * 1024) throw new Error("image_unavailable");
        chunks.push(new Uint8Array(part.value));
      }
    } finally { void reader.cancel().catch(() => {}); }
    if (!length || signal.aborted || deadline.signal.aborted) throw new Error("image_unavailable");
    return new Blob(chunks, { type: mime });
  } finally { clearTimeout(timer); signal.removeEventListener("abort", abort); deadline.abort(); }
}
