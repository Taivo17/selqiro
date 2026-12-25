import "server-only";
import {currentLease, type ObservationAuthority} from "./authority";
import {directObservationAuthority, type DirectObservationBinding, type DirectObservationTransport} from "./directAuthority";
import {redirectObservationAuthority, type RedirectWitness} from "./redirectAuthority";
import {exchangePinnedPage, exchangeForAnalyzer, type IsolatedAssessment} from "./exchange";
import type {assessLandingPage} from "./landing";
import {resolvePublicAddress} from "./network";
import {nextAdRedirect, type AdDestinationAssessment} from "./policy";

const MAX_OBSERVATION_MS = 8000;
type Reason = AdDestinationAssessment["reason"] | ReturnType<typeof assessLandingPage>
  | "reservation_required" | "authority_changed" | "address_unavailable" | "response_rejected"
  | "interrupted" | "observation_failed";
type Observation = Readonly<{
  reason: Reason; redirectCount: number; publishable: false; canNavigate: false;
}>;

function outcome(reason: Reason, redirectCount = 0): Observation {
  return Object.freeze({reason, redirectCount, publishable: false, canNavigate: false});
}

async function observe(authority: ObservationAuthority, signal: AbortSignal, deadline: number,
  analyzer?: IsolatedAssessment, resume = false): Promise<Observation> {
  const active = () => !signal.aborted && performance.now() < deadline;
  if (!active()) return outcome("interrupted");
  const raw = await authority.take(signal);
  const initial = currentLease(raw, Date.now());
  if (!initial) return outcome("reservation_required");
  const {reservationId, saved, redirects} = initial;
  const binding = JSON.stringify(initial);
  const current = async () => {
    if (!active()) return false;
    const latest = await authority.read(reservationId, signal);
    const copy = currentLease(latest, Date.now());
    return active() && !!copy && JSON.stringify(copy) === binding;
  };

  const chain = [saved.destinationUrl];
  // Only the independently authorized continuation starts at hop one.
  // Never replay the original request or use this grant for a third page.
  if (resume) {
    if (!analyzer || redirects.length !== 1) return outcome("reservation_required");
    chain.push(redirects[0].destinationUrl);
  }
  for (;;) {
    const index = chain.length - 1;
    const target = chain[index];
    if (index && redirects[index - 1]?.destinationUrl !== target)
      return outcome("redirect_checks_required", index);
    if (!await current()) return outcome("authority_changed", index);
    const pin = await resolvePublicAddress(new URL(target).hostname, signal);
    if (!pin) return outcome("address_unavailable", index);
    if (!await current()) return outcome("authority_changed", index);
    const reply = analyzer
      ? await exchangeForAnalyzer(target, pin, signal, async (bytes, stop) =>
        await current() ? analyzer(bytes, stop) : null)
      : await exchangePinnedPage(target, pin, signal);
    if (!await current()) return outcome("authority_changed", index);
    if (reply.kind === "rejected") return outcome("response_rejected", index);
    if (reply.kind === "page") {
      if (index !== redirects.length) return outcome("target_mismatch", index);
      return outcome(reply.assessment, index);
    }
    const step = nextAdRedirect(chain, reply.status, reply.location);
    if ("reason" in step) return outcome(step.reason, index);
    chain.push(step.next);
  }
}

/** For an isolated, credential-free worker only. There is deliberately no
 * URL argument, public route, timer-based retry or persistent raw trace.
 * Even a stalled authority cannot keep this operation alive indefinitely. */
export async function inspectReservedDestination(authority: ObservationAuthority,
  parent?: AbortSignal): Promise<Observation> {
  return run(authority, parent);
}

/** Trusted gateway only. A single closure binds one direct authority, one
 * attempt and one isolated assessor. No URL or network options from a worker.
 * Independent processes still need the issuer's atomic take operation. */
export function createDirectGateway(binding: DirectObservationBinding, transport: DirectObservationTransport,
  analyzer: IsolatedAssessment) {
  return singleUseGateway(directObservationAuthority(binding, transport), analyzer, false);
}

/** Separate one-hop continuation for an isolated gateway. No automatic follow. */
export function createRedirectGateway(witness: RedirectWitness, transport: DirectObservationTransport,
  analyzer: IsolatedAssessment) {
  return singleUseGateway(redirectObservationAuthority(witness, transport), analyzer, true);
}

function singleUseGateway(authority: ObservationAuthority, analyzer: IsolatedAssessment, resume: boolean) {
  let started = false;
  return async (parent?: AbortSignal): Promise<Observation> => {
    if (started || typeof analyzer !== "function") return outcome("reservation_required");
    started = true;
    return run(authority, parent, analyzer, resume);
  };
}

async function run(authority: ObservationAuthority, parent?: AbortSignal, analyzer?: IsolatedAssessment, resume = false): Promise<Observation> {
  if (parent?.aborted) return outcome("interrupted");
  const control = new AbortController();
  const deadline = performance.now() + MAX_OBSERVATION_MS;
  const abort = () => control.abort();
  const timeout = setTimeout(abort, MAX_OBSERVATION_MS);
  parent?.addEventListener("abort", abort, {once: true});
  try {
    const stopped = new Promise<Observation>(resolve => {
      control.signal.addEventListener("abort", () => resolve(outcome("interrupted")), {once: true});
    });
    const result = await Promise.race([stopped, observe(authority, control.signal, deadline, analyzer, resume)]);
    return control.signal.aborted || performance.now() >= deadline ? outcome("interrupted") : result;
  } catch {return outcome("observation_failed");}
  finally {
    clearTimeout(timeout);
    parent?.removeEventListener("abort", abort);
    control.abort();
  }
}
