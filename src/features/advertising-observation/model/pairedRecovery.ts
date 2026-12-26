import {readCaseReview, type CaseAction} from "../../../entities/advertising-observation/model/redirectReview";
import {createConfirmationJournal} from "./confirmationJournal";
import {createReviewStore, type CaseCheck, type ReviewState} from "./reviewStore";
import type {StatusRead} from "./statusStore";

// The server issues the opaque key for this reviewer, profile and incident.
// Each transport is already bound to its own authorized case.
export type RecoveryCase = Readonly<{
  caseKey:string;
  reference:string;
  read:StatusRead;
  run:(action:CaseAction,signal:AbortSignal,operationId?:string) => Promise<unknown>;
  check:CaseCheck;
}>;
type Tab = Parameters<typeof createConfirmationJournal>[1];
type Review = ReturnType<typeof createReviewStore>;

function validCase(item:RecoveryCase) {
  return !!item && typeof item.caseKey==="string" && /^[0-9a-f]{64}$/.test(item.caseKey) &&
    typeof item.reference==="string" && /^[0-9A-F]{12}$/.test(item.reference) &&
    typeof item.read==="function" && typeof item.run==="function" && typeof item.check==="function";
}

export function isCasePair(cases:readonly RecoveryCase[]):cases is readonly [RecoveryCase,RecoveryCase] {
  return Array.isArray(cases) && cases.length===2 && validCase(cases[0]) && validCase(cases[1]) &&
    cases[0].caseKey!==cases[1].caseKey && cases[0].reference!==cases[1].reference;
}

// Never infer ownership from arrival order, a matching label, or success alone.
function unwrap(raw:unknown,caseKey:string,operationId?:string):unknown {
  if (!raw || typeof raw!=="object" || Array.isArray(raw)) return null;
  const keys = operationId===undefined ? ["caseKey","value"] : ["caseKey","operationId","value"];
  if (Reflect.ownKeys(raw).length!==keys.length || !keys.every(key => Object.hasOwn(raw,key))) return null;
  const reply = raw as {caseKey:unknown;operationId?:unknown;value:unknown};
  if (reply.caseKey!==caseKey || (operationId!==undefined && reply.operationId!==operationId)) return null;
  return reply.value;
}

export function createPairedReview(item:RecoveryCase,tab?:Tab) {
  if (!validCase(item)) throw Error("invalid_case_binding");
  const {caseKey,reference,read,run,check} = item;
  return createReviewStore(
    async signal => {
      const review = readCaseReview(unwrap(await read(signal),caseKey));
      return review?.record.reference===reference ? review : null;
    },
    async (action,signal,id) => unwrap(await run(action,signal,id),caseKey,id)===true,
    async ({operationId},signal) => unwrap(await check({operationId},signal),caseKey,operationId),
    createConfirmationJournal(caseKey,tab),
  );
}

type Panel = Readonly<{store:Review;state:ReviewState}>;

// Offered only for two pending receipts. Neither read waits for the other.
// The store rejects a click from a snapshot superseded since rendering.
export function pairedLookup(a:Panel,b:Panel) {
  const available = ({state}:Panel) => state.kind!=="prompt" && "canCheck" in state && state.canCheck;
  if (!available(a) || !available(b) || a.store===b.store) return null;
  return () => {
    void a.store.checkResult(a.state);
    void b.store.checkResult(b.state);
  };
}
