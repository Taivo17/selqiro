import {readRedirectCase,type RedirectCase} from "./redirectCase";

export type CaseAction = Readonly<{kind:"recheck"|"confirm"; issuedAt:number; proof:string}>;
export type CaseReview = Readonly<{record:RedirectCase; action:CaseAction|null}>;

export function readCaseAction(input:unknown):CaseAction|null {
  try {
    if (!input || typeof input!=="object" || Array.isArray(input) ||
        Reflect.ownKeys(input).length!==3 ||
        !["kind","issuedAt","proof"].every(key => Object.hasOwn(input,key))) return null;
    const {kind,issuedAt,proof} = input as CaseAction;
    if ((kind!=="recheck" && kind!=="confirm") || !Number.isSafeInteger(issuedAt) ||
        issuedAt<=0 || issuedAt>8640000000000000 || typeof proof!=="string" ||
        !/^[0-9a-f]{64}$/.test(proof)) return null;
    return Object.freeze({kind,issuedAt,proof});
  } catch {return null;}
}

// A display reference is never a command. An actionable response must bind
// the exact proposed step to the same snapshot as the explanation.
export function readCaseReview(input:unknown):CaseReview|null {
  try {
    if (!input || typeof input!=="object" || Array.isArray(input) ||
        Reflect.ownKeys(input).length!==2 || !Object.hasOwn(input,"record") ||
        !Object.hasOwn(input,"action")) return null;
    const {record:raw,action:proposed} = input as CaseReview;
    const record = readRedirectCase(raw);
    if (!record) return null;
    const {next,asOf} = record.status;
    if (next!=="recheck" && next!=="confirm")
      return proposed===null ? Object.freeze({record,action:null}) : null;
    const action = readCaseAction(proposed);
    return action?.kind===next && action.issuedAt===asOf ? Object.freeze({record,action}) : null;
  } catch {return null;}
}
