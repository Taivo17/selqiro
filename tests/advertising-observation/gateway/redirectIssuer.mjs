// Test issuer only. Direct approval is always reread from its original
// source. Neither the gateway nor its HTML worker owns the lookup budget.
import {isDeepStrictEqual} from 'node:util';
import {redirectUrl} from './redirectProvider.mjs';
import helpers from '../../helpers/jobs-public-loader.cjs';

const load = helpers.loader();
const base = 'src/server/advertising-destination/';
const {currentLease} = load(base+'authority.ts');
const {adDraftUuid} = load('src/entities/advertising-draft/model/protocol.ts');
const {redirectTarget,readRedirectResult} = load(base+'redirectAuthority.ts');
const unavailable = Object.freeze({reason:'redirect_checks_required',redirectCount:1,
  publishable:false,canNavigate:false});

// A one-use in-process capability, created only after the trusted observer
// and direct authority agree. A copied object or a raw reservation cannot
// create a durable witness for a future independent check.
const verified = new WeakMap();
export function consumeTransition(key,parent) {
  const step = verified.get(key);
  verified.delete(key);
  if (!step || step.parent.reservationId!==parent || step.destinationUrl!==redirectUrl) return null;
  return {source:step.fromCheckId,at:step.observedAt,status:step.status};
}

// No retries. A timeout must settle even if the synthetic provider ignores
// cancellation. User cancellation is different from a provider outage.
async function lookup(step,checkId,budget,provider,signal,approved) {
  const {parent,fromCheckId,destinationUrl} = step;
  const key = parent.reservationId;
  if (typeof provider?.check!=='function' || typeof provider.read!=='function' ||
      typeof budget.finish!=='function' || typeof budget.ready!=='function' || signal.aborted ||
      await budget.begin(key,checkId)!==true) return null;
  // Either authority can change while acquiring the database locks.
  // A denied/failed reread is not a failure of the simulated provider.
  if (!await approved(signal).catch(() => false) ||
      await budget.ready(key,checkId).catch(() => false)!==true) {
    await budget.finish(key,checkId,'interrupted');
    return null;
  }
  const request = Object.freeze({checkId,fromCheckId,destinationUrl});
  const timeoutMs = 4000;
  const deadline = performance.now()+timeoutMs;
  const stop = AbortSignal.any([signal,AbortSignal.timeout(timeoutMs)]);
  const cancelled = Promise.withResolvers();
  const abort = () => cancelled.resolve(null);
  stop.addEventListener('abort',abort,{once:true});
  let proof, sent=false, delayMs=60000;
  try {
    if (!stop.aborted && Date.now()<parent.expiresAt) {
      sent = true;
      const raw = await Promise.race([provider.check(request,stop),cancelled.promise]);
      if (!stop.aborted && performance.now()<deadline) proof = readRedirectResult(step,raw,Date.now());
    }
  } catch (error) {
    // Only the trusted adapter's bounded numeric hint is relevant. Never
    // retain the exception body or pass it to the gateway.
    try {
      const hint = error?.retryAfterMs;
      if (Number.isSafeInteger(hint) && hint>=0) delayMs=Math.min(3600000,hint);
    } catch { /* malformed hint, keep the minimum */ }
  } finally {stop.removeEventListener('abort',abort);}
  const valid = proof?.checkId===checkId;
  const outcome = signal.aborted || !sent ? 'interrupted'
    : !valid ? 'failed' : proof.result.verdict==='threat_detected' ? 'threat' : 'clear';
  const recorded = await budget.finish(key,checkId,outcome,delayMs,proof?.result.expiresAt);
  return recorded===true && valid && outcome!=='interrupted' ? proof : null;
}

async function authorize(witness,direct,{budget,provider},signal) {
  const step = redirectTarget(witness,Date.now());
  // Only this one known synthetic target can leave the broker for a check.
  if (!step || step.destinationUrl !== redirectUrl) return null;
  const {parent,observedAt,status,fromCheckId} = step;
  const parentReservationId = parent.reservationId;
  const live = stop => !signal.aborted && !stop.aborted && Date.now() < parent.expiresAt;
  async function approved(stop) {
    if (!live(stop)) return false;
    const raw = await direct.read(parentReservationId,stop);
    return live(stop) && isDeepStrictEqual(parent,currentLease(raw,Date.now()));
  }

  if (!await approved(signal)) return null;
  const key = Object.freeze({});
  verified.set(key,step);
  let checkId;
  try {checkId = await budget.reserve(parentReservationId,key);}
  finally {verified.delete(key);}
  if (!adDraftUuid(checkId) || checkId === fromCheckId || checkId === parentReservationId ||
      !await approved(signal)) return null;
  const proof = await lookup(step,checkId,budget,provider,signal,approved);
  if (!proof || proof.checkId !== checkId || !await approved(signal)) return null;
  if (proof.result.verdict === 'threat_detected') return {blocked:true};

  async function current(stop,grant) {
    if (!live(stop) || await budget.beginRead(parentReservationId,checkId)!==true) return false;
    if (!live(stop)) {
      await budget.endRead(parentReservationId,checkId);
      return false;
    }
    const reply = await provider.read(checkId,stop);
    const latest = readRedirectResult(step,reply,Date.now());
    if (latest?.checkId===checkId && latest.result.verdict==='threat_detected' &&
        latest.result.checkedAt>=proof.result.checkedAt) {
      await budget.warn(parentReservationId,checkId,latest.result.expiresAt);
      return false;
    }
    // A foreign check cannot correct this proof. A failed read or a
    // mismatching result for our own check leaves the hold intact.
    if (latest && latest.checkId!==checkId) {
      await budget.endRead(parentReservationId,checkId);
      return false;
    }
    if (!isDeepStrictEqual(proof,latest) || await budget.endRead(parentReservationId,checkId)!==true ||
        !await approved(stop))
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
  const deadline = AbortSignal.timeout(20_000);
  const signal = AbortSignal.any([parentSignal,deadline]);
  let release, witness;
  const interrupted = {...unavailable,reason:'interrupted'};
  const stopped = Promise.withResolvers();
  const abort = () => stopped.resolve(null);
  // Cancellation stops provider I/O immediately, but the caller must not
  // tear down PostgreSQL before the interrupted dispatch is settled.
  // The hard chain deadline still bounds an unresponsive adapter.
  deadline.addEventListener('abort',abort,{once:true});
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
    deadline.removeEventListener('abort',abort);
  }
}
