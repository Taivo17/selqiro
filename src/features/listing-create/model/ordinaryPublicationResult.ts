/** One read-only reconciliation after an uncertain final reply. This deadline
 * does not establish whether the earlier publication committed or rolled back. */
export async function readOrdinaryPublicationResult<T>(
  read: (signal: AbortSignal) => Promise<T>, signal: AbortSignal,
): Promise<T> {
  if (signal.aborted) throw new Error("context_changed");
  const controller = new AbortController();
  let rejectDeadline: (error: Error) => void = () => {};
  const deadline = new Promise<never>((_, reject) => { rejectDeadline = reject; });
  const abort = () => { controller.abort(); rejectDeadline(new Error("context_changed")); };
  signal.addEventListener("abort", abort, {once: true});
  const timer = setTimeout(() => {
    controller.abort(); rejectDeadline(new Error("outcome_unknown"));
  }, 8000);
  try {
    return await Promise.race([read(controller.signal), deadline]);
  } finally {
    clearTimeout(timer); signal.removeEventListener("abort", abort); controller.abort();
  }
}
