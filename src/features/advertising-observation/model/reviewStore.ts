import {readCaseReview, type CaseAction} from "../../../entities/advertising-observation/model/redirectReview";
import type {RedirectCase} from "../../../entities/advertising-observation/model/redirectCase";
import {createCaseStore, type StatusRead} from "./statusStore";

export type CaseRun = (action:CaseAction,signal:AbortSignal) => Promise<boolean>;
export type ReviewState =
  | Readonly<{kind:"idle" | "loading" | "unavailable" | "stale" | "confirmed" | "uncertain"}>
  | Readonly<{kind:"ready" | "prompt"; snapshot:RedirectCase; action:CaseAction["kind"] | null}>
  | Readonly<{kind:"running"; action:CaseAction["kind"]}>;

const idle = Object.freeze({kind:"idle"} as const);

// Keep the short-lived action out of the render state. A prompt belongs to
// exactly one read, and a submit consumes it before any asynchronous work.
export function createReviewStore(read:StatusRead,run:CaseRun) {
  let state:ReviewState = idle;
  let pending:CaseAction | null = null;
  let active:AbortController | null = null;
  let followUp:string | null = null;
  let mounted = false;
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
    state = Object.freeze(next);
    listeners.forEach(listener => listener());
  }

  function sync() {
    const next = reader.snapshot();
    if (active || (next.kind==="stale" && (state.kind==="confirmed" || state.kind==="uncertain"))) return;
    if (next.kind==="ready") {
      update({...next,action:pending?.kind ?? null});
    } else {
      pending = null;
      update(next);
    }
  }

  async function submit(expected:ReviewState = state) {
    if (!mounted || active || expected!==state || state.kind!=="prompt" || !pending) return;
    const action = pending;
    const reference = state.snapshot.reference;
    pending = null;
    const operation = new AbortController();
    active = operation;
    const {signal} = operation;
    const interrupted = new Promise<false>(resolve => signal.addEventListener("abort",() => resolve(false),{once:true}));
    const timer = setTimeout(() => operation.abort(),12000);
    update({kind:"running",action:action.kind});
    let confirmed = false;
    try {
      if (!signal.aborted) confirmed = (await Promise.race([run(action,signal),interrupted]))===true;
    } catch {
      // An interrupted response cannot establish the outcome of a write.
    } finally {clearTimeout(timer);}
    if (active!==operation || !mounted) return;
    active = null;
    if (action.kind==="confirm") {
      update({kind:confirmed && !signal.aborted ? "confirmed" : "uncertain"});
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
      return () => {
        mounted = false;
        unsubscribe();
        close();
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
  };
}
