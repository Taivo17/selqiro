/** A bounded local read wait. Expiry never proves remote cancellation or rollback. */
export async function awaitBoundedRead<T>(read: (signal: AbortSignal) => PromiseLike<T>, signal: AbortSignal,
  milliseconds: number, errors: Readonly<{timeout: () => Error; aborted: () => Error}>): Promise<T> {
  if (signal.aborted) throw errors.aborted();
  const controller = new AbortController();
  let rejectWait: (error: Error) => void = () => {};
  const interrupted = new Promise<never>((_, reject) => {rejectWait = reject;});
  const abort = () => {rejectWait(errors.aborted()); controller.abort();};
  signal.addEventListener("abort", abort, {once: true});
  const timer = setTimeout(() => {rejectWait(errors.timeout()); controller.abort();}, milliseconds);
  try {
    if (signal.aborted) abort();
    return await Promise.race([Promise.resolve().then(() => {
      if (controller.signal.aborted) throw errors.aborted();
      return read(controller.signal);
    }), interrupted]);
  } finally {clearTimeout(timer); signal.removeEventListener("abort", abort); controller.abort();}
}
