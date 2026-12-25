// Test issuer only. Direct approval is always reread from its original
// source. Neither the gateway nor its HTML worker owns the lookup budget.
import {isDeepStrictEqual} from 'node:util';
import helpers from '../../helpers/jobs-public-loader.cjs';

const load = helpers.loader();
const base = 'src/server/advertising-destination/';
const {currentLease} = load(base+'authority.ts');
const {adDraftUuid} = load('src/entities/advertising-draft/model/protocol.ts');
const {redirectTarget,readRedirectResult} = load(base+'redirectAuthority.ts');
const unavailable = Object.freeze({reason:'redirect_checks_required',redirectCount:1,
  publishable:false,canNavigate:false});

async function authorize(witness,direct,{budget,provider},signal) {
  const step = redirectTarget(witness,Date.now());
  // Only this one known synthetic target can leave the broker for a check.
  if (!step || step.destinationUrl !== 'https://shop.example.com/final') return null;
  const {parent,observedAt,status,destinationUrl,fromCheckId} = step;
  const parentReservationId = parent.reservationId;
  const live = stop => !signal.aborted && !stop.aborted && Date.now() < parent.expiresAt;
  async function approved(stop) {
    if (!live(stop)) return false;
    const raw = await direct.read(parentReservationId,stop);
    return live(stop) && isDeepStrictEqual(parent,currentLease(raw,Date.now()));
  }

  if (!await approved(signal)) return null;
  const checkId = await budget.reserve(parentReservationId);
  if (!adDraftUuid(checkId) || checkId === fromCheckId || checkId === parentReservationId ||
      !await approved(signal)) return null;
  const request = Object.freeze({checkId,fromCheckId,destinationUrl});
  const raw = await provider.check(request,signal);
  const proof = readRedirectResult(step,raw,Date.now());
  if (!proof || proof.checkId !== checkId || !await approved(signal)) return null;
  if (proof.result.verdict === 'threat_detected') return {blocked:true};

  async function current(stop,grant) {
    if (!live(stop)) return false;
    const reply = await provider.read(checkId,stop);
    if (!isDeepStrictEqual(proof,readRedirectResult(step,reply,Date.now())) || !await approved(stop))
      return false;
    // The parent read can take time. Reconfirm this specific grant last,
    // including revocations committed during that read.
    if (grant && await budget.active(parentReservationId,checkId,grant) !== true) return false;
    return live(stop);
  }
  let attempted = false;
  let receipt;
  return {
    async take(stop) {
      if (attempted) return null;
      attempted = true;
      if (!await current(stop)) return null;
      const reservationId = await budget.claim(parentReservationId,checkId);
      if (!adDraftUuid(reservationId) || !await current(stop,reservationId)) return null;
      const issuedAt = Date.now();
      const plan = Object.freeze({...parent,reservationId,issuedAt,redirects:Object.freeze([proof]),
        expiresAt:Math.min(parent.expiresAt,proof.result.expiresAt)});
      receipt = Object.freeze({parentReservationId,observedAt,status,plan});
      return receipt;
    },
    async read(key,stop) {
      if (!receipt || receipt.plan.reservationId !== key || !await current(stop,key)) return null;
      return receipt;
    },
  };
}

// A single chain has a bounded lifetime even when a test adapter ignores
// cancellation. A lost answer can consume a slot but cannot trigger a retry.
export async function observeTransition(launch,origin,config,binding,direct,checks,parentSignal) {
  const signal = AbortSignal.any([parentSignal,AbortSignal.timeout(20_000)]);
  let release, witness;
  const interrupted = {...unavailable,reason:'interrupted'};
  const stopped = Promise.withResolvers();
  const abort = () => stopped.resolve(null);
  signal.addEventListener('abort',abort,{once:true});
  try {
    const capture = (socket,parent) => {
      if (release) throw Error('duplicate_witness');
      release = origin.watch(socket,observed => {
        witness = Object.freeze({parent,...observed});
      });
    };
    const first = await launch(config,binding,direct,signal,capture);
    if (first.reason !== 'redirect_checks_required' || !witness) return first;
    if (signal.aborted) return interrupted;
    const issuer = await Promise.race([authorize(witness,direct,checks,signal),stopped.promise]);
    if (signal.aborted) return interrupted;
    if (!issuer) return unavailable;
    if (issuer.blocked) return {...unavailable,reason:'threat_reported'};
    const reply = await launch({...config,witness},binding,issuer,signal);
    return {...reply,redirectCount:Math.max(1,reply.redirectCount)};
  } catch {
    return signal.aborted ? interrupted : unavailable;
  } finally {
    release?.();
    signal.removeEventListener('abort',abort);
  }
}
