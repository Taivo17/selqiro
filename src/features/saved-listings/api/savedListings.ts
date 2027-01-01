import { serviceOwnerPageHttp } from "../../../entities/service/api/serviceOwnerPageHttp";
import { publicationStorageOrigin } from "../../../entities/listing/model/privatePublicationUpload";
import { listingId } from "../../../entities/listing/model/publicRead/priceRead";
import { uuid } from "../../../entities/listing/model/publicRead/publicDetailV1";
import { awaitBoundedRead } from "../../../shared/async/awaitBoundedRead";
import { v2IntegrationEnabled } from "../../../shared/config/v2Integration";
import { supabaseBrowserClient } from "../../../shared/supabase/browserClient";
import { identityChangePending } from "../../v2-shell/model/identityEvents";
import { parseList, parseStatus, type Change } from "../model/contract";
export type { SavedItem, SavedStatus } from "../model/contract";

const changed = () => new Error("saved_actor_changed");
class TemporaryReadError extends Error {}
const temporaryStatuses = new Set([408, 500, 502, 503, 504]);

// Pin each attempt to the account and active profile on screen. The RPC
// independently verifies both under the authenticated caller.
async function request(identity: string, user: string, action: Change | "list",
  id: string | null, cursor: string | null, signal = new AbortController().signal) {
  if (signal.aborted || !v2IntegrationEnabled() || identityChangePending(user)) throw changed();
  const origin = publicationStorageOrigin(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!key || !/^[a-zA-Z0-9._-]{1,8192}$/.test(key)) throw changed();
  const payload = {
    p_user_id: uuid(user), p_identity_id: uuid(identity), p_action: action,
    p_listing_id: action === "list" ? null : listingId(id), p_cursor: cursor,
  };
  const { data: { session }, error } = await awaitBoundedRead(() => supabaseBrowserClient.auth.getSession(),
    signal, 8000, { timeout: changed, aborted: changed });
  if (signal.aborted || error || !session?.access_token || session.user.id !== user || identityChangePending(user)) throw changed();
  const reading = action === "list" || action === "status";
  let connectionFailed = false;
  const response = await serviceOwnerPageHttp(async (url, init) => {
    try { return await fetch(url, init); }
    catch (cause) {
      connectionFailed = cause instanceof TypeError && !init.signal?.aborted;
      throw cause;
    }
  }, origin + "/rest/v1/rpc/saved_listings_v1", {
    method: "POST", headers: { apikey: key, authorization: "Bearer " + session.access_token, "content-type": "application/json" },
    body: JSON.stringify(payload),
  }, { signal, timeoutMs: 15000, responseBytes: action === "list" ? 4 * 1024 * 1024 : 1024,
    allowCorsEncodedLength: reading }).catch(cause => {
    if (reading && connectionFailed && !signal.aborted) throw new TemporaryReadError();
    throw cause;
  });
  if (signal.aborted || identityChangePending(user)) throw changed();
  if (reading && temporaryStatuses.has(response.status)) throw new TemporaryReadError();
  if (response.status !== 200) throw changed();
  return response.json;
}

// One more read within the original time limit. Closing the panel or changing
// profiles cancels the wait. Invalid payloads and access denials never retry.
function read(identity: string, user: string, action: "list" | "status",
  id: string | null, cursor: string | null, signal = new AbortController().signal) {
  return awaitBoundedRead(async pending => {
    try { return await request(identity, user, action, id, cursor, pending); }
    catch (error) {
      if (!(error instanceof TemporaryReadError) || pending.aborted) throw error;
      await new Promise<void>((resolve, reject) => {
        const cancel = () => { clearTimeout(timer); reject(changed()); };
        const timer = setTimeout(() => {
          pending.removeEventListener("abort", cancel);
          resolve();
        }, 400);
        pending.addEventListener("abort", cancel, {once: true});
      });
      return request(identity, user, action, id, cursor, pending);
    }
  }, signal, 23000, { timeout: changed, aborted: changed });
}

export async function listSaved(identity: string, cursor: string | null, signal: AbortSignal | undefined, user: string) {
  return parseList(await read(identity, user, "list", null, cursor, signal), cursor);
}

export async function savedStatus(identity: string, id: string, user: string, signal?: AbortSignal) {
  return parseStatus(await read(identity, user, "status", id, null, signal), "status");
}

// Never replay a mutation. The UI can resolve an uncertain result by reading.
export async function setSaved(identity: string, id: string, saved: boolean, user: string, signal?: AbortSignal) {
  const action = saved ? "save" : "remove";
  return parseStatus(await request(identity, user, action, id, null, signal), action);
}
