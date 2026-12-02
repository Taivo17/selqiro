import type { PublicationActor } from "../../../entities/listing/model/publicationJourney";
import { getListingCurrency } from "../../../shared/currency/listingCurrencies.generated";

type PreferenceStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function key(actor: PublicationActor): string | null {
  if (!uuid.test(actor.userId) || !uuid.test(actor.identityId)) return null;
  return `selqiro:v2:listing-currency:1:${actor.userId}:${actor.identityId}`;
}
function browserStorage(): PreferenceStorage | null {
  try { return typeof window === "undefined" ? null : window.localStorage; }
  catch { return null; }
}

/** A convenience for the next new draft, never an authority for a saved price.
 * Account/profile keys prevent another seller using this browser inheriting it. */
export function readListingCurrencyPreference(actor: PublicationActor,
  storage: PreferenceStorage | null = browserStorage()): string {
  const name = key(actor);
  if (!storage || !name) return "";
  try {
    const stored = storage.getItem(name);
    return getListingCurrency(stored)?.code ?? "";
  } catch { return ""; }
}

/** Only explicit currency-selector events call this. Switching to a free or
 * negotiable price does not erase the preference. An explicit empty choice does. */
export function rememberListingCurrency(actor: PublicationActor, currency: string,
  storage: PreferenceStorage | null = browserStorage()): boolean {
  const name = key(actor);
  if (!storage || !name || (currency !== "" && !getListingCurrency(currency))) return false;
  try {
    if (currency === "") storage.removeItem(name);
    else storage.setItem(name, currency);
    return true;
  } catch { return false; }
}
