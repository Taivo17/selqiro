import { getListingCurrency } from "./listingCurrencies.generated";

type OfferKind = "service" | "job";
type Actor = Readonly<{ userId: string; identityId: string }>;
type PreferenceStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function key(kind: OfferKind, actor: Actor): string | null {
  if (!uuid.test(actor.userId) || !uuid.test(actor.identityId)) return null;
  return `selqiro:v2:${kind}-currency:1:${actor.userId}:${actor.identityId}`;
}
function browserStorage(): PreferenceStorage | null {
  try { return typeof window === "undefined" ? null : window.localStorage; }
  catch { return null; }
}

/** A default for a fresh form only. Restored drafts and saved prices remain authoritative.
 * Each offer type, account and active profile has its own preference in this browser. */
export function readOfferCurrencyPreference(kind: OfferKind, actor: Actor,
  storage: PreferenceStorage | null = browserStorage()): string {
  const name = key(kind, actor);
  if (!storage || !name) return "";
  try { return getListingCurrency(storage.getItem(name))?.code ?? ""; }
  catch { return ""; }
}

/** Call only after an accepted manual currency change in a new form. Choosing
 * an unspecified currency clears it; removing a price must not call this. */
export function rememberOfferCurrency(kind: OfferKind, actor: Actor, currency: string,
  storage: PreferenceStorage | null = browserStorage()): boolean {
  const name = key(kind, actor);
  if (!storage || !name || currency !== "" && !getListingCurrency(currency)) return false;
  try {
    if (currency === "") storage.removeItem(name);
    else storage.setItem(name, currency);
    return true;
  } catch { return false; }
}
