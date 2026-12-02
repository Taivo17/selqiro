/** A short, abortable pause for a second read. Callers must classify the first
 * failure and restrict recovery to reads; this helper never dispatches work. */
export function waitForReadRetry(signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const aborted = () => new DOMException("Read cancelled", "AbortError");
    if (signal.aborted) {reject(aborted()); return;}
    const cancel = () => {clearTimeout(timer); signal.removeEventListener("abort", cancel); reject(aborted());};
    const timer = setTimeout(() => {signal.removeEventListener("abort", cancel); resolve();}, 350);
    signal.addEventListener("abort", cancel, {once: true});
  });
}
