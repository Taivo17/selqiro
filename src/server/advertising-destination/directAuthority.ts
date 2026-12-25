import "server-only";
import {isDeepStrictEqual} from "node:util";
import {adDraftRecord, adDraftUuid} from "../../entities/advertising-draft/model/protocol";
import {currentLease, type ObservationAuthority, type ObservationLease} from "./authority";

const MAX_DIRECT_LEASE_MS = 60_000;

export type DirectObservationBinding = Readonly<{
  reviewId: string; reviewVersion: string; draftRevision: string; checkId: string;
}>;
export type DirectObservationTransport = Readonly<{
  take(signal: AbortSignal): Promise<unknown>;
  read(reservationId: string, signal: AbortSignal): Promise<unknown>;
}>;

function copyBinding(value: unknown): DirectObservationBinding | null {
  try {
    const {reviewId, reviewVersion, draftRevision, checkId} =
      adDraftRecord(value, ["reviewId", "reviewVersion", "draftRevision", "checkId"]);
    if (!adDraftUuid(reviewId) || !adDraftUuid(reviewVersion) || !adDraftUuid(draftRevision)
      || !adDraftUuid(checkId)) return null;
    return Object.freeze({reviewId, reviewVersion, draftRevision, checkId});
  } catch {return null;}
}

// A lost take response may still mean the database consumed the reservation.
// Discard late replies even when the transport does not honor cancellation.
async function receive(signal: AbortSignal, send: () => Promise<unknown>): Promise<ObservationLease | null> {
  if (!(signal instanceof AbortSignal) || signal.aborted) return null;
  const {promise: stopped, resolve} = Promise.withResolvers<null>();
  const cancel = () => resolve(null);
  signal.addEventListener("abort", cancel, {once: true});
  try {
    const raw = await Promise.race([stopped, send()]);
    return signal.aborted ? null : currentLease(raw, Date.now());
  } catch {return null;}
  finally {signal.removeEventListener("abort", cancel);}
}

// A continuation must meet the same direct-only constraints as the first hop.
export function isDirectLease(plan: ObservationLease): boolean {
  const check = plan.lookup.check;
  return plan.redirects.length === 0 && check?.source === "lookup"
    && check.result?.verdict === "no_known_threats"
    && plan.expiresAt - plan.issuedAt <= MAX_DIRECT_LEASE_MS
    && plan.expiresAt <= check.result.expiresAt;
}

/** One direct observation. A trusted issuer outside the worker authenticates
 * the administrator, checks the approved snapshot and arbitrates all workers
 * in the database. The adapter receives no credentials or client URL. */
export function directObservationAuthority(binding: DirectObservationBinding,
  transport: DirectObservationTransport): ObservationAuthority {
  const expected = copyBinding(binding);
  let attempted = false;
  let initial: ObservationLease | null = null;
  let owner: AbortSignal | undefined;
  return Object.freeze({
    async take(signal: AbortSignal) {
      if (attempted || !expected) return null;
      attempted = true;
      const plan = await receive(signal, () => transport.take(signal));
      if (!plan || signal.aborted || !isDirectLease(plan) || plan.saved.reviewId !== expected.reviewId
        || plan.saved.reviewVersion !== expected.reviewVersion || plan.saved.draftRevision !== expected.draftRevision
        || plan.lookup.check?.id !== expected.checkId) return null;
      initial = plan;
      owner = signal;
      return plan;
    },
    async read(reservationId: string, signal: AbortSignal) {
      if (!initial || owner?.aborted || reservationId !== initial.reservationId) return null;
      // The initial snapshot is only a comparison target. Every read needs
      // independent, exact, unexpired confirmation from the issuer.
      const next = await receive(signal, () => transport.read(reservationId, signal));
      if (!next || signal.aborted || owner?.aborted || !isDeepStrictEqual(next, initial)) {
        initial = null;
        return null;
      }
      return next;
    },
  });
}
