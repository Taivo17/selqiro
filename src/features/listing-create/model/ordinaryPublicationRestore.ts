import { readOrdinaryPublicationResult } from "./ordinaryPublicationResult";

/** Restore makes one bounded read. A local timeout/abort is not proof that the
 * previous database request has ended, so it must not start an immediate retry.
 * A later deliberate check or eligible browser event can inspect the same intent. */
export async function readRestoredOrdinaryPublication<T>(
  read: (signal: AbortSignal) => Promise<T>, signal: AbortSignal,
): Promise<T> {
  return readOrdinaryPublicationResult(read, signal);
}
