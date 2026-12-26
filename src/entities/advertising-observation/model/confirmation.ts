// A lookup identifier cannot authorize a change. The reply concerns one
// past operation only and gives no permission to visit a URL or publish.
export const CONFIRMATION_WINDOW_MS = 24 * 60 * 60 * 1000;
export type ConfirmationResult = Readonly<{
  operationId:string;
  outcome:"removed"|"reblocked";
  confirmedAt:number;
  asOf:number;
}>;

export function isOperationId(value:unknown):value is string {
  return typeof value==="string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value);
}

export function readConfirmationResult(input:unknown,operationId:string):ConfirmationResult|null {
  try {
    const fields = ["operationId","outcome","confirmedAt","asOf"];
    if (!isOperationId(operationId) || !input || typeof input!=="object" || Array.isArray(input) ||
        Reflect.ownKeys(input).length!==fields.length || !fields.every(k => Object.hasOwn(input,k))) return null;
    const {operationId:id,outcome,confirmedAt,asOf} = input as ConfirmationResult;
    if (id!==operationId || (outcome!=="removed" && outcome!=="reblocked") ||
        !Number.isSafeInteger(confirmedAt) || !Number.isSafeInteger(asOf) ||
        confirmedAt<=0 || confirmedAt>asOf || asOf>8640000000000000 ||
        asOf-confirmedAt>=CONFIRMATION_WINDOW_MS) return null;
    return Object.freeze({operationId,outcome,confirmedAt,asOf});
  } catch {return null;}
}
