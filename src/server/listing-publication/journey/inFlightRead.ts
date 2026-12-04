/** Share only overlapping reads, never a completed result. Each caller has its
 * own cancellation; the shared read is cancelled only after every caller leaves.
 * The transport must itself enforce a finite deadline. No retries or queued work. */
export function createInFlightReadGroup(maxPending = 8, maxWaiters = 128) {
  type Entry = { controller: AbortController; promise: Promise<void>; waiters: number; settled: boolean };
  const pending = new Map<string, Entry>();
  if (!Number.isSafeInteger(maxPending) || maxPending < 1 || maxPending > 8
      || !Number.isSafeInteger(maxWaiters) || maxWaiters < 1 || maxWaiters > 128) throw new Error("invalid_read_group_limits");
  return async function read(key: string, operation: (signal: AbortSignal) => Promise<void>, signal?: AbortSignal): Promise<void> {
    if (signal?.aborted) throw new Error("read_aborted");
    if (key.length > 2048) throw new Error("invalid_read_group_key");
    let entry = pending.get(key);
    // Overflow retains ordinary independent reads; it never grows the map/queue.
    const tracked = entry ? entry.waiters < maxWaiters : pending.size < maxPending;
    if (!tracked) entry = undefined;
    if (!entry) {
      const controller = new AbortController();
      const next: Entry = { controller, promise: Promise.resolve(), waiters: 0, settled: false };
      next.promise = Promise.resolve().then(() => operation(controller.signal)).finally(() => {
        next.settled = true;
        if (pending.get(key) === next) pending.delete(key);
      });
      if (tracked) pending.set(key, next);
      entry = next;
    }
    const shared = entry; shared.waiters += 1;
    return new Promise<void>((resolve, reject) => {
      let finished = false;
      const finish = (success: boolean, error?: unknown) => {
        if (finished) return;
        finished = true; signal?.removeEventListener("abort", abort); shared.waiters -= 1;
        if (!shared.waiters && !shared.settled) {
          if (pending.get(key) === shared) pending.delete(key);
          shared.controller.abort();
        }
        if (success) resolve(); else reject(error);
      };
      const abort = () => finish(false, new Error("read_aborted"));
      signal?.addEventListener("abort", abort, { once: true });
      shared.promise.then(() => finish(true), error => finish(false, error));
      if (signal?.aborted) abort();
    });
  };
}
