import { supabaseBrowserClient } from "../../../shared/supabase/browserClient";
import { v2IntegrationEnabled } from "../../../shared/config/v2Integration";
import { privateUploadHttp } from "../../listing/api/privateUploadHttp";
import type { PublicationActor } from "../../listing/model/publicationJourney";
import { measurePhotoTask, type PhotoPerformanceStage } from "../../listing/model/photoPerformance";
import { observeHorsePublicationServerTiming, timeHorsePublicationTask,
  type HorsePublicationTimingObserver } from "../model/horsePublicationTiming";

const actions = new Set(["prepare", "status", "publish", "cancel", "image-prepare", "image-verify", "owner-read",
  "owner-activity", "owner-set-status", "owner-renew", "owner-location"]);
const stages: Record<string, PhotoPerformanceStage> = {prepare: "prepare", status: "status", publish: "publish",
  "image-prepare": "image_prepare", "image-verify": "image_verify", "owner-read": "gallery"};

/** Horse UUIDs never enter the ordinary listing transport. Authentication is
 * checked again for every step; transport failure never implies rollback. */
export async function horsePublicationRequest(actor: PublicationActor, action: string, body: object, signal: AbortSignal,
  timing?: HorsePublicationTimingObserver) {
  if (!actions.has(action) || !v2IntegrationEnabled() || signal.aborted) throw new Error("context_changed");
  const {data, error} = await timeHorsePublicationTask(timing, "auth", () => supabaseBrowserClient.auth.getSession());
  if (signal.aborted || error || data.session?.user.id !== actor.userId) throw new Error("context_changed");
  let observed = false, acceptingTiming = true;
  const observedFetch = async (url: string, init: RequestInit) => {
    const response = await fetch(url, init);
    if (acceptingTiming && !observed) {
      observed = true;
      try {observeHorsePublicationServerTiming(timing, response.headers.get("Server-Timing"));}
      catch {observeHorsePublicationServerTiming(timing, null);}
    }
    return response;
  };
  const work = () => privateUploadHttp(timing ? observedFetch : fetch, window.location.origin + "/api/v2/horse-publication/" + action, {
    method: "POST", headers: {authorization: "Bearer " + data.session!.access_token, "content-type": "application/json"}, body: JSON.stringify(body),
  }, {signal, timeoutMs: 120000, responseBytes: 65536, readErrorStatuses: [400, 403, 409, 422, 429, 503]});
  let result;
  try {result = await (stages[action] ? measurePhotoTask(stages[action], work) : work());}
  finally {acceptingTiming = false; if (!observed) observeHorsePublicationServerTiming(timing, null);}
  if (result.status === 200) return result.json;
  const failure = result.json && typeof result.json === "object" ? result.json as Record<string, unknown> : null;
  if (failure?.error === "policy_changed") throw new Error("policies_changed");
  if (failure?.error === "capacity") throw new Error(failure.message === "publication_retained_bytes_limit" ? "storage_limited" : "temporarily_limited");
  if (result.status === 409 && failure?.error === "refused" && failure.code === "22023"
    && failure.message === "horse_location_reselect") throw new Error("location_reselect");
  if (failure && typeof failure.code === "string" && ["40001", "42501", "22023", "23514", "55000"].includes(failure.code)) {
    const e = new Error(failure.code === "40001" ? "revision_conflict" : failure.code === "42501" ? "context_changed" : "details_rejected");
    Object.assign(e, {code: failure.code}); throw e;
  }
  if (failure?.error === "refused") throw new Error("details_rejected");
  if (result.status === 401 || result.status === 403) throw new Error("context_changed");
  if (result.status === 429) throw new Error("temporarily_limited");
  throw new Error("outcome_unknown");
}
