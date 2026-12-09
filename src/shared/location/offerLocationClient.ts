import { awaitBoundedRead } from "../async/awaitBoundedRead";
import { supabaseBrowserClient } from "../supabase/browserClient";
import { exactLocationKeys, type LocationSuggestion } from "../../entities/location/model/location";
import { OfferLocationError, parseOfferLocationSuggestion, type OfferLocationActor,
  type OfferLocationFailure, type OfferLocationKind } from "../../entities/location/model/offerLocation";
import { LocationLookupFailure, parseLocationSuggestions, type LocationLookupRequest } from "./lookupSession";
import { parseHorseOfferLocationDefault, type HorseOfferLocationDefault } from "../../entities/horse-offer/model/horseOfferLocationDefault";

const failures: readonly OfferLocationFailure[] = ["invalid", "selectionExpired", "authChanged", "actorChanged",
  "forbidden", "conflict", "rateLimited", "unavailable", "unknown"];
async function post(actor: OfferLocationActor, action: "initial" | "suggest" | "horse-default", input: object, signal: AbortSignal): Promise<unknown> {
  if (signal.aborted) throw new OfferLocationError("unknown");
  const {data, error} = await awaitBoundedRead(() => supabaseBrowserClient.auth.getSession(), signal, 12000,
    {timeout: () => new OfferLocationError("unavailable"), aborted: () => new OfferLocationError("unknown")});
  if (signal.aborted) throw new OfferLocationError("unknown");
  if (error || !data.session?.access_token || data.session.user.id !== actor.userId) throw new OfferLocationError("authChanged");
  const controller = new AbortController(), abort = () => controller.abort(), timer = setTimeout(abort, 30000);
  signal.addEventListener("abort", abort, {once: true});
  if (signal.aborted) abort();
  try {
    const response = await fetch(`/api/v2/offer-location/${action}`, {method: "POST", credentials: "same-origin",
      cache: "no-store", redirect: "error", signal: controller.signal,
      headers: {"Content-Type": "application/json", Accept: "application/json", Authorization: `Bearer ${data.session.access_token}`},
      body: JSON.stringify({user_id: actor.userId, identity_id: actor.identityId, ...input})});
    const reader = response.body?.getReader();
    if (!reader) throw new OfferLocationError("unknown");
    const chunks: Uint8Array[] = []; let length = 0;
    let value: unknown;
    try {
      while (true) {const part = await reader.read(); if (part.done) break;
        length += part.value.byteLength; if (length > 262144) throw new OfferLocationError("unknown"); chunks.push(part.value);}
      const bytes = new Uint8Array(length); let offset = 0;
      for (const chunk of chunks) {bytes.set(chunk, offset); offset += chunk.byteLength;}
      value = JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(bytes));
    } finally {void reader.cancel().catch(() => {});}
    if (signal.aborted || controller.signal.aborted) throw new OfferLocationError("unknown");
    if (!response.ok) throw new OfferLocationError(exactLocationKeys(value, ["error"])
      && failures.includes(value.error as OfferLocationFailure) ? value.error as OfferLocationFailure : "unknown");
    return value;
  } catch (error) {throw error instanceof OfferLocationError ? error : new OfferLocationError("unknown");}
  finally {clearTimeout(timer); signal.removeEventListener("abort", abort); controller.abort();}
}

/** Called once by the owning new-draft lifecycle, never by profile or search subscriptions. */
export async function readOfferLocationDefault(actor: OfferLocationActor, kind: OfferLocationKind,
  signal: AbortSignal): Promise<LocationSuggestion | null> {
  const value = await post(actor, "initial", {offer_kind: kind}, signal);
  if (!exactLocationKeys(value, ["selection"])) throw new OfferLocationError("unknown");
  return value.selection === null ? null : parseOfferLocationSuggestion(value.selection);
}
export async function readHorseOfferLocationDefault(actor: OfferLocationActor,
  signal: AbortSignal): Promise<HorseOfferLocationDefault | null> {
  const value = await post(actor, "horse-default", {}, signal);
  if (!exactLocationKeys(value, ["location"])) throw new OfferLocationError("unknown");
  return parseHorseOfferLocationDefault(value.location);
}
export async function suggestOfferLocation(actor: OfferLocationActor, kind: OfferLocationKind, request: LocationLookupRequest) {
  try {
    return parseLocationSuggestions(await post(actor, "suggest", {offer_kind: kind, country_code: request.countryCode,
      query: request.query, language: request.language}, request.signal), request.countryCode);
  } catch (error) {
    const kind = error instanceof OfferLocationError ? error.kind : "unknown";
    throw new LocationLookupFailure(kind === "selectionExpired" || kind === "conflict" ? "unknown" : kind);
  }
}
