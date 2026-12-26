import {readRedirectStatus, type RedirectStatus} from "../../../entities/advertising-observation/model/redirectStatus";
import {readRedirectCase, type RedirectCase} from "../../../entities/advertising-observation/model/redirectCase";

export type StatusRead = (signal: AbortSignal) => Promise<unknown>;
type ReadState<T> = Readonly<{kind:"loading" | "unavailable" | "stale"}>
  | Readonly<{kind:"ready"; snapshot:T}>;

const loading = Object.freeze({kind:"loading"} as const);
const idle = Object.freeze({kind:"idle"} as const);

export type StatusState = ReadState<RedirectStatus>;
export type CaseState = ReadState<RedirectCase> | typeof idle;

export function createStatusStore(read:StatusRead) {
  return createReader(read,readRedirectStatus,status => status,loading);
}

export function createCaseStore(read:StatusRead) {
  return createReader(read,readRedirectCase,record => record.status,idle);
}

// A timer can only withdraw advice. The ordinary status panel opens with
// a read, while case discovery always waits for the reviewer's request.
function createReader<T, Initial extends typeof idle | typeof loading>(
  read:StatusRead, parse:(raw:unknown) => T | null, statusOf:(value:T) => RedirectStatus, initial:Initial,
) {
  let state: ReadState<T> | Initial = initial;
  let active: AbortController | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let mounted = false;
  const listeners = new Set<() => void>();

  function update(next: ReadState<T>) {
    state = Object.freeze(next);
    listeners.forEach(listener => listener());
  }

  function cancel() {
    clearTimeout(timer);
    const previous = active;
    active = null;
    previous?.abort();
  }

  async function refresh() {
    if (!mounted || active) return;
    cancel();
    const operation = new AbortController();
    const started = performance.now();
    active = operation;
    update(loading);
    timer = setTimeout(() => {
      if (active !== operation) return;
      cancel();
      update({kind:"unavailable"});
    }, 8000);
    try {
      const result = await read(operation.signal);
      if (active !== operation) return;
      clearTimeout(timer);
      active = null;
      const snapshot = parse(result);
      if (!snapshot) return update({kind:"unavailable"});
      const {retryAt,asOf} = statusOf(snapshot);
      const until = retryAt === null ? 60000 : Math.min(60000, retryAt - asOf);
      const elapsed = performance.now() - started;
      if (elapsed >= 8000) return update({kind:"unavailable"});
      const remaining = until - elapsed;
      if (remaining <= 0) return update({kind:"stale"});
      timer = setTimeout(() => update({kind:"stale"}), remaining);
      update({kind:"ready",snapshot});
    } catch {
      if (active !== operation) return;
      cancel();
      update({kind:"unavailable"});
    }
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {listeners.delete(listener);};
    },
    snapshot: () => state,
    initial: () => initial,
    refresh,
    disconnect() {
      if (!mounted) return;
      cancel();
      update({kind:"unavailable"});
    },
    mount() {
      mounted = true;
      if (initial.kind==="loading") void refresh();
      return () => {
        mounted = false;
        cancel();
        state = initial;
      };
    },
  };
}
