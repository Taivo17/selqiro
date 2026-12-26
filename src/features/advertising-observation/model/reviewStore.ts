import {readCaseReview, type CaseAction} from "../../../entities/advertising-observation/model/redirectReview";
import type {RedirectCase} from "../../../entities/advertising-observation/model/redirectCase";
import {readConfirmationResult, type ConfirmationResult} from "../../../entities/advertising-observation/model/confirmation";
import {createConfirmationJournal, type ConfirmationJournal} from "./confirmationJournal";
import {createCaseStore, type StatusRead} from "./statusStore";

export type CaseRun = (action:CaseAction,signal:AbortSignal,operationId?:string) => Promise<boolean>;
export type CaseCheck = (input:Readonly<{operationId:string}>,signal:AbortSignal) => Promise<unknown>;
export type ReviewState =
  | Readonly<{kind:"idle" | "loading" | "confirmed" | "checkingResult" | "notSent"}>
  | Readonly<{kind:"unavailable" | "stale" | "uncertain" | "unknown"; canCheck?:boolean}>
  | Readonly<{kind:"receipt"} & Omit<ConfirmationResult,"operationId">>
  | Readonly<{kind:"ready" | "prompt"; snapshot:RedirectCase; action:CaseAction["kind"] | null; canCheck?:boolean}>
  | Readonly<{kind:"running"; action:CaseAction["kind"]}>;

const idle = Object.freeze({kind:"idle"} as const);

// Keep the short-lived action and the read-only recovery key out of the
// render state. A submit consumes its prompt before any asynchronous work.
export function createReviewStore(read:StatusRead,run:CaseRun,check?:CaseCheck,
  journal:ConfirmationJournal = createConfirmationJournal()) {
  let state:ReviewState = idle;
  let pending:CaseAction | null = null;
  let active:AbortController | null = null;
  let followUp:string | null = null;
  let mounted = false;
  let receiptTimer:ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();
  const reader = createCaseStore(async signal => {
    const expected = followUp;
    followUp = null;
    const review = readCaseReview(await read(signal));
    if (signal.aborted || !review || (expected && review.record.reference!==expected)) return null;
    pending = review.action;
    return review.record;
  });

  function update(next:ReviewState) {
    clearTimeout(receiptTimer);
    state = Object.freeze(next);
    if (state.kind==="receipt") receiptTimer = setTimeout(() => update({kind:"stale"}),60000);
    listeners.forEach(listener => listener());
  }

  function sync() {
    const next = reader.snapshot();
    if (active || (next.kind==="stale" && state.kind!=="ready" && state.kind!=="prompt" && state.kind!=="loading")) return;
    const recovery = check && journal.current() ? {canCheck:true} : {};
    if (next.kind==="ready") {
      update({...next,...recovery,action:pending?.kind ?? null});
    } else {
      pending = null;
      update(next.kind==="unavailable" || next.kind==="stale" ? {...next,...recovery} : next);
    }
  }

  async function bounded(operation:AbortController,ms:number,request:() => Promise<unknown>) {
    const {signal} = operation;
    if (signal.aborted) return null;
    const interrupted = new Promise<null>(resolve => signal.addEventListener("abort",() => resolve(null),{once:true}));
    const timer = setTimeout(() => operation.abort(),ms);
    try {return await Promise.race([request(),interrupted]);}
    catch {return null;}
    finally {clearTimeout(timer);}
  }

  // This path has no write or destination lookup. It never interprets a
  // missing case, another operation, or an interrupted read as success.
  async function checkResult(expected:ReviewState = state) {
    if (!check || !mounted || active || expected!==state || state.kind==="prompt" ||
        !("canCheck" in state) || !state.canCheck) return;
    pending = null;
    const operationId = journal.current();
    if (!operationId) return update({kind:"unknown"});
    const operation = new AbortController();
    active = operation;
    update({kind:"checkingResult"});
    const raw = await bounded(operation,8000,() => check({operationId},operation.signal));
    if (active!==operation || !mounted) return;
    active = null;
    const live = journal.current()===operationId;
    const result = live && !operation.signal.aborted && readConfirmationResult(raw,operationId);
    if (!result) return update({kind:"unknown",canCheck:live});
    journal.clear(operationId);
    const {outcome,confirmedAt,asOf} = result;
    update({kind:"receipt",outcome,confirmedAt,asOf});
  }

  async function submit(expected:ReviewState = state) {
    if (!mounted || active || expected!==state || state.kind!=="prompt" || !pending) return;
    const action = pending;
    const reference = state.snapshot.reference;
    pending = null;
    const operationId = action.kind==="confirm" ? journal.begin() : undefined;
    if (operationId===null) return update({kind:"notSent"});
    const operation = new AbortController();
    active = operation;
    const {signal} = operation;
    update({kind:"running",action:action.kind});
    const confirmed = await bounded(operation,12000,() => run(action,signal,operationId));
    if (active!==operation || !mounted) return;
    active = null;
    if (operationId) {
      if (confirmed===true && !signal.aborted) {
        journal.clear(operationId);
        update({kind:"confirmed"});
      } else {
        update({kind:"uncertain",canCheck:!!check && journal.current()===operationId});
      }
      return;
    }
    // A recheck reply can never authorize release. Read the current
    // case exactly once even when the acknowledgement was lost.
    followUp = reference;
    await reader.refresh();
  }

  return {
    initial:() => idle,
    snapshot:() => state,
    subscribe(listener:() => void) {
      listeners.add(listener);
      return () => {listeners.delete(listener);};
    },
    mount() {
      mounted = true;
      const unsubscribe = reader.subscribe(sync);
      const close = reader.mount();
      if (check) {
        journal.restore();
        if (journal.current()) update({kind:"uncertain",canCheck:true});
      }
      return () => {
        mounted = false;
        unsubscribe();
        close();
        clearTimeout(receiptTimer);
        active?.abort();
        active = null;
        pending = null;
        followUp = null;
        state = idle;
      };
    },
    async refresh() {
      if (mounted && !active) await reader.refresh();
    },
    ask(expected:ReviewState = state) {
      if (mounted && state===expected && state.kind==="ready" && pending) update({...state,kind:"prompt"});
    },
    cancel(expected:ReviewState = state) {
      if (mounted && state===expected && state.kind==="prompt") update({...state,kind:"ready"});
    },
    submit,
    checkResult,
  };
}
