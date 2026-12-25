import {readRedirectStatus, type RedirectStatus} from "../../../entities/advertising-observation/model/redirectStatus";

export type StatusRead = (signal: AbortSignal) => Promise<unknown>;
export type StatusState = Readonly<{kind:"loading" | "unavailable" | "stale"}>
  | Readonly<{kind:"ready"; snapshot:RedirectStatus}>;

const loading = Object.freeze({kind:"loading"} as const);

// Owned by one review and active profile. A timer may withdraw stale
// advice. Only opening the panel or an explicit refresh starts a read.
export function createStatusStore(read: StatusRead) {
  let state: StatusState = loading;
  let active: AbortController | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let mounted = false;
  const listeners = new Set<() => void>();

  function update(next: StatusState) {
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
      const snapshot = readRedirectStatus(result);
      if (!snapshot) return update({kind:"unavailable"});
      const until = snapshot.retryAt === null ? 60000 : Math.min(60000, snapshot.retryAt - snapshot.asOf);
      const remaining = until - (performance.now() - started);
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
    initial: () => loading,
    refresh,
    mount() {
      mounted = true;
      void refresh();
      return () => {
        mounted = false;
        cancel();
        state = loading;
      };
    },
  };
}
