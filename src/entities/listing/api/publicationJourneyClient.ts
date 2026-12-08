import { supabaseBrowserClient } from "../../../shared/supabase/browserClient";
import { v2IntegrationEnabled } from "../../../shared/config/v2Integration";
import { LISTING_DETAILS_RESPONSE_BYTES, privateUploadHttp } from "./privateUploadHttp";
import type { PublicationActor } from "../model/publicationJourney";
import { isPublicationCapacityError } from "../model/publicationCapacity";
import {measurePhotoTask, type PhotoPerformanceStage} from "../model/photoPerformance";
import { isListingLocationExpiryResponse } from "../model/listingOfferLocationCommand";
import { PublicationRecoveryError, readPublicationCleanupReport, type PublicationRecoveryStage } from "../model/publicationRecovery";
import { readPublicationStatusFailure } from "../model/publicationStatusFailure";
import { PUBLICATION_STATUS_READ_BUDGET } from "../../../shared/config/publicationStatusReadBudget";
import { observeOrdinaryPublicationServerTiming, timeOrdinaryPublicationTask,
  type OrdinaryPublicationTimingObserver } from "../model/ordinaryPublicationTiming";

function photoRequestStage(action: string): PhotoPerformanceStage | null {
  switch (action) {
    case "prepare-with-terms": case "owner-images-add-prepare": return "prepare";
    case "image-prepare": return "image_prepare";
    case "image-verify": return "image_verify";
    case "status": case "owner-images-add-status": return "status";
    case "owner-images-add-append": return "append";
    case "owner-images-read": return "gallery";
    case "publish": return "publish";
    default: return null;
  }
}

function recoveryStage(action: string): PublicationRecoveryStage {
  if (action === "prepare-with-terms" || action === "prepare" || action === "owner-images-add-prepare") return "prepare";
  if (action === "status" || action === "owner-status" || action === "owner-images-add-status") return "status";
  if (action === "publish") return "publish";
  if (action === "cancel") return "cancel";
  if (action.startsWith("image-") || action.startsWith("owner-images-")) return "image";
  return "unknown";
}

/** The SDK auth promise can outlive a caller. Settle this wait on abort so a
 * timed-out status read releases its publication lock; never dispatch late HTTP. */
async function publicationSession(signal: AbortSignal) {
  const interrupted = () => new PublicationRecoveryError("outcome_unknown", {code: "unknown", stage: "auth"});
  if (signal.aborted) throw interrupted();
  let rejectInterrupted: (error: Error) => void = () => {};
  const deadline = new Promise<never>((_, reject) => { rejectInterrupted = reject; });
  const abort = () => rejectInterrupted(interrupted());
  signal.addEventListener("abort", abort, {once: true});
  const timer = setTimeout(() => rejectInterrupted(new PublicationRecoveryError("outcome_unknown",
    {code: "auth_timeout", stage: "auth"})), PUBLICATION_STATUS_READ_BUDGET.browserSessionMs);
  const auth = Promise.resolve().then(() => {
    if (signal.aborted) throw interrupted();
    return supabaseBrowserClient.auth.getSession();
  }).catch(error => {
    if (error instanceof PublicationRecoveryError) throw error;
    throw new PublicationRecoveryError("outcome_unknown", {code: "auth_failed", stage: "auth"});
  });
  try {
    if (signal.aborted) abort();
    return await Promise.race([auth, deadline]);
  } finally { clearTimeout(timer); signal.removeEventListener("abort", abort); }
}

export async function publicationJourneyRequest(actor: PublicationActor, action: string, body: object, signal: AbortSignal,
  timing?: OrdinaryPublicationTimingObserver) {
  if (!v2IntegrationEnabled()) throw new PublicationRecoveryError("context_changed", {code: "context_refused", stage: "auth"});
  const {data, error} = await timeOrdinaryPublicationTask(timing, "auth", () => publicationSession(signal));
  if (signal.aborted) throw new PublicationRecoveryError("outcome_unknown", {code: "unknown", stage: "auth"});
  if (error) throw new PublicationRecoveryError("outcome_unknown", {code: "auth_failed", stage: "auth"});
  if (data.session?.user.id !== actor.userId || typeof data.session.access_token !== "string" || !data.session.access_token)
    throw new PublicationRecoveryError("context_changed", {code: "context_refused", stage: "auth"});
  const accessToken = data.session.access_token;
  const cleanupResponse = ["prepare-with-terms", "owner-images-add-prepare", "owner-cleanup-continue"].includes(action);
  let observed = false, acceptingTiming = true;
  const observedFetch = async (url: string, init: RequestInit) => {
    const response = await fetch(url, init);
    if (acceptingTiming && !observed) {
      observed = true;
      try { observeOrdinaryPublicationServerTiming(timing, response.headers.get("Server-Timing")); }
      catch { observeOrdinaryPublicationServerTiming(timing, null); }
    }
    return response;
  };
  const request = () => privateUploadHttp(timing ? observedFetch : fetch, window.location.origin + "/api/v2/publication/" + action, {
    method: "POST", headers: {authorization: "Bearer " + accessToken, "content-type": "application/json"}, body: JSON.stringify(body),
  }, {signal, timeoutMs: action === "status" ? PUBLICATION_STATUS_READ_BUDGET.httpMs : 120000, responseBytes: 65536,
    ...(action === "owner-edit-details-read" || action === "owner-edit-details-save"
      ? {responseProfile: "listing-details" as const, responseBytes: LISTING_DETAILS_RESPONSE_BYTES} : {}),
    ...(action === "status" ? {readErrorStatuses: [409, 429, 500, 502, 503, 504]}
      : cleanupResponse ? {readErrorStatuses: action === "owner-images-add-prepare" ? [403, 409, 503] : [409, 503]}
      : action.startsWith("owner-") ? {readErrorStatuses: [403, 409]} : {})});
  const stage = photoRequestStage(action);
  let r;
  try { r = await (stage ? measurePhotoTask(stage, request) : request()); }
  finally { acceptingTiming = false; if (!observed) observeOrdinaryPublicationServerTiming(timing, null); }
  const cleanupReport = cleanupResponse && r.status !== 401 && r.status !== 403
    ? readPublicationCleanupReport(r.json) : null;
  const statusReport = action === "status" && r.status >= 400 && r.status !== 401 && r.status !== 403
    ? readPublicationStatusFailure(r.json) : null;
  if (action === "prepare-with-terms" && r.status === 409 && isListingLocationExpiryResponse(r.json))
    throw new Error("offer_location_expired");
  if ((r.status === 403 || r.status === 409) && (action.startsWith("owner-") || action === "prepare-with-terms")
    && r.json && typeof r.json === "object") {
    const error = r.json as Record<string, unknown>;
    if (error.error === "owner_contract" && typeof error.code === "string" && typeof error.message === "string"
      && (action.startsWith("owner-") && ["40001", "42501", "22023", "55000", "PGRST202"].includes(error.code)
        || (action.startsWith("owner-") || r.status === 409) && isPublicationCapacityError(error))
      && /^[a-z_]{1,80}$/.test(error.message))
      throw {code: error.code, message: error.message, ...(cleanupReport ? {cleanupReport} : {})};
  }
  if (r.status === 403 || r.status === 401) throw new PublicationRecoveryError("context_changed",
    {code: "context_refused", stage: recoveryStage(action), httpStatus: r.status});
  if (r.status !== 200) throw new PublicationRecoveryError("outcome_unknown",
    {code: r.status >= 500 ? "service_unavailable" : "request_refused", stage: recoveryStage(action), httpStatus: r.status,
      ...(cleanupReport ? {cleanupReport} : {}), ...(statusReport ? {statusReport} : {})});
  return r.json;
}
export async function putPublicationPart(url: string, headers: Record<string, string>, bytes: Blob, signal: AbortSignal) {
  const controller = new AbortController();
  const abort = () => controller.abort(); signal.addEventListener("abort", abort, {once: true});
  const timer = setTimeout(abort, 120000);
  try {
    await measurePhotoTask("upload", async () => {
      if (signal.aborted) throw new Error("context_changed");
      const r = await fetch(url, {method: "PUT", headers, body: bytes, signal: controller.signal,
        credentials: "omit", cache: "no-store", redirect: "error", referrerPolicy: "no-referrer"});
      void r.body?.cancel().catch(() => {});
      if (r.status !== 200 || r.redirected || controller.signal.aborted) throw new Error("outcome_unknown");
    }, {inputBytes: bytes.size});
  } finally { clearTimeout(timer); signal.removeEventListener("abort", abort); controller.abort(); }
}
