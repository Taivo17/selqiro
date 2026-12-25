import {readRedirectStatus,type RedirectStatus} from "./redirectStatus";

// For display only. The reader never accepts the label as a credential or search input.
export type RedirectCase = Readonly<{reference:string; status:RedirectStatus}>;

export function readRedirectCase(input:unknown):RedirectCase|null {
  try {
    if (!input || typeof input!=="object" || Array.isArray(input) ||
        Reflect.ownKeys(input).length!==2 || !Object.hasOwn(input,"reference") ||
        !Object.hasOwn(input,"status")) return null;
    const {reference,status} = input as RedirectCase;
    if (typeof reference!=="string" || !/^[0-9A-F]{12}$/.test(reference)) return null;
    const snapshot = readRedirectStatus(status);
    return snapshot ? Object.freeze({reference,status:snapshot}) : null;
  } catch {return null;}
}
