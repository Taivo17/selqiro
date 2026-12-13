import { supabaseBrowserClient } from "../../../shared/supabase/browserClient";
import { v2IntegrationEnabled } from "../../../shared/config/v2Integration";
import { privateUploadHttp } from "../../listing/api/privateUploadHttp";
import { identityChangePending } from "../../../features/v2-shell/model/identityEvents";
import type { PublicationActor } from "../../listing/model/publicationJourney";
import { OwnerContentRemovalError } from "../model/contract";

/** Shared bounded authentication and transport. Callers validate their separate
 * UUID/revision or bigint/snapshot contracts before entering this function. */
export async function ownerRemovalRequest(route: "owner-content-removal" | "owner-legacy-listing-removal",
  action: "prepare" | "read" | "remove", actor: PublicationActor, body: object, signal?: AbortSignal): Promise<unknown> {
  if (!["owner-content-removal", "owner-legacy-listing-removal"].includes(route)
    || !["prepare", "read", "remove"].includes(action) || route === "owner-content-removal" && action === "prepare")
    throw new OwnerContentRemovalError("invalid");
  if (!v2IntegrationEnabled() || identityChangePending(actor.userId) || signal?.aborted)
    throw new OwnerContentRemovalError("forbidden");
  const control = new AbortController();
  const abort = () => control.abort(); signal?.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(abort, action === "remove" ? 60_000 : 25_000);
  let rejectAbort: (error: Error) => void = () => {};
  const aborted = new Promise<never>((_, reject) => { rejectAbort = reject; });
  const authAbort = () => rejectAbort(new OwnerContentRemovalError("unknown"));
  control.signal.addEventListener("abort", authAbort, { once: true });
  try {
    const { data, error } = await Promise.race([supabaseBrowserClient.auth.getSession(), aborted]);
    if (control.signal.aborted || identityChangePending(actor.userId) || error
      || data.session?.user.id !== actor.userId || !data.session.access_token)
      throw new OwnerContentRemovalError("forbidden");
    const result = await privateUploadHttp(fetch, window.location.origin + `/api/v2/${route}/${action}`, {
      method: "POST", headers: { authorization: `Bearer ${data.session.access_token}`, "content-type": "application/json" },
      body: JSON.stringify(body),
    }, { signal: control.signal, timeoutMs: action === "remove" ? 55_000 : 20_000, responseBytes: 16_384 });
    if (control.signal.aborted) throw new OwnerContentRemovalError("unknown");
    if (identityChangePending(actor.userId)) throw new OwnerContentRemovalError("forbidden");
    if (result.status === 401 || result.status === 403) throw new OwnerContentRemovalError("forbidden");
    if (result.status !== 200) throw new OwnerContentRemovalError("unknown");
    return result.json;
  } catch (error) {
    if (error instanceof OwnerContentRemovalError) throw error;
    throw new OwnerContentRemovalError("unknown");
  } finally {
    clearTimeout(timer); signal?.removeEventListener("abort", abort);
    control.signal.removeEventListener("abort", authAbort);
  }
}
