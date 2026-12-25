import "server-only";
import {isDeepStrictEqual} from "node:util";
import {adDraftRecord, adDraftUuid} from "../../entities/advertising-draft/model/protocol";
import {AD_LINK_SAFETY_POLICY_VERSION, parseAdLinkSafetyResult} from "../../entities/advertising-link-safety/model/protocol";
import {currentLease, type ObservationAuthority, type ObservationLease} from "./authority";
import {isDirectLease, type DirectObservationTransport} from "./directAuthority";
import {nextAdRedirect} from "./policy";

// A trusted observer must witness this response on the original connection.
// No route, client or page can submit a transition or choose a destination.
export type RedirectWitness = Readonly<{
  parent: ObservationLease; observedAt: number; status: number; location: string;
}>;

export function redirectTarget(value: unknown, now: number) {
  try {
    const raw = adDraftRecord(value, ["parent", "observedAt", "status", "location"]);
    const parent = currentLease(raw.parent, now);
    const check = parent?.lookup.check;
    if (!parent || !check || !isDirectLease(parent)
      || typeof raw.observedAt !== "number" || !Number.isSafeInteger(raw.observedAt)
      || raw.observedAt < parent.issuedAt || raw.observedAt > now) return null;
    const step = nextAdRedirect([parent.saved.destinationUrl], raw.status, raw.location);
    if ("reason" in step) return null;
    return Object.freeze({parent, observedAt: raw.observedAt, destinationUrl: step.next,
      fromCheckId: check.id, status: raw.status as number});
  } catch {return null;}
}

type Transition = NonNullable<ReturnType<typeof redirectTarget>>;

// Validate the independently budgeted result before asking for a socket grant.
export function readRedirectResult(step: Transition, value: unknown, now: number) {
  try {
    const r = adDraftRecord(value, ["checkId", "fromCheckId", "policyVersion", "destinationUrl", "result"]);
    const result = parseAdLinkSafetyResult(r.result);
    if (!Number.isSafeInteger(now) || now >= step.parent.expiresAt
      || !adDraftUuid(r.checkId) || r.checkId === step.fromCheckId || r.checkId === step.parent.reservationId
      || r.fromCheckId !== step.fromCheckId || r.policyVersion !== AD_LINK_SAFETY_POLICY_VERSION
      || r.destinationUrl !== step.destinationUrl
      || result.checkedAt < step.observedAt || result.checkedAt > now || result.expiresAt <= now) return null;
    return Object.freeze({checkId: r.checkId, fromCheckId: step.fromCheckId,
      policyVersion: AD_LINK_SAFETY_POLICY_VERSION, destinationUrl: step.destinationUrl, result});
  } catch {return null;}
}

function currentGrant(step: Transition, value: unknown, now: number) {
  try {
    const raw = adDraftRecord(value, ["parentReservationId", "observedAt", "status", "plan"]);
    const parent = step.parent;
    if (raw.parentReservationId !== parent.reservationId || raw.observedAt !== step.observedAt
      || raw.status !== step.status) return null;
    const plan = currentLease(raw.plan, now);
    if (!plan || plan.redirects.length !== 1 || !isDeepStrictEqual(plan.saved, parent.saved)
      || !isDeepStrictEqual(plan.lookup, parent.lookup) || plan.expiresAt > parent.expiresAt
      || plan.reservationId === parent.reservationId || plan.reservationId === step.fromCheckId) return null;
    const proof = readRedirectResult(step, plan.redirects[0], now);
    if (!proof || proof.result.verdict !== "no_known_threats" || plan.reservationId === proof.checkId || plan.expiresAt > proof.result.expiresAt) return null;
    return plan;
  } catch {return null;}
}

// Both the broker and the second single-use process validate the same grant.
// take/read never initiate a lookup. The trusted issuer must revalidate the
// direct reservation and the new result, and arbitrate competing claims.
export function redirectObservationAuthority(witness: RedirectWitness,
  transport: DirectObservationTransport): ObservationAuthority {
  const step = redirectTarget(witness, Date.now());
  let attempted = false;
  let owner: AbortSignal | undefined;
  let initial: ObservationLease | null = null;
  let reading = false;
  async function receive(signal: AbortSignal, send: () => Promise<unknown>) {
    if (!step || !owner || owner.aborted || signal.aborted || Date.now() >= step.parent.expiresAt) return null;
    const stopped = Promise.withResolvers<null>();
    const cancel = () => stopped.resolve(null);
    signal.addEventListener("abort", cancel, {once: true});
    owner.addEventListener("abort", cancel, {once: true});
    try {
      const raw = await Promise.race([stopped.promise, send()]);
      return signal.aborted || owner.aborted ? null : currentGrant(step, raw, Date.now());
    } catch {return null;}
    finally {
      signal.removeEventListener("abort", cancel);
      owner.removeEventListener("abort", cancel);
    }
  }
  return Object.freeze({
    async take(signal: AbortSignal) {
      if (attempted || !(signal instanceof AbortSignal)) return null;
      attempted = true;
      owner = signal;
      initial = await receive(signal, () => transport.take(signal));
      return initial;
    },
    async read(key: string, signal: AbortSignal) {
      if (!initial || key !== initial.reservationId || reading || !(signal instanceof AbortSignal)) return null;
      reading = true;
      try {
        const next = await receive(signal, () => transport.read(key, signal));
        if (!next || !isDeepStrictEqual(next, initial)) initial = null;
        return initial;
      } finally {reading = false;}
    },
  });
}
