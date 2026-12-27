// Fixed local origin only. The gateway never supplies a destination, port
// or reservation identifier. The broker owns both the choice and the socket.
import {connectOrigin} from './loopback.mjs';
import {createRequire} from 'node:module';

const {loader} = createRequire(import.meta.url)('../../helpers/jobs-public-loader.cjs');
const load = loader();
const {redirectObservationAuthority} = load('src/server/advertising-destination/redirectAuthority.ts');
const {directObservationAuthority} = load('src/server/advertising-destination/directAuthority.ts');

// The issuer arbitrates across processes. This second check protects the
// broker's own decision to dial even if the gateway mishandles its checks.
export function singleConnection(port, binding, transport, signal, witness, dial = connectOrigin) {
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error('invalid_fixture_port');
  const target = witness ? 'https://shop.example.com/final' : 'https://shop.example.com/offer';
  const authority = witness ? redirectObservationAuthority(witness,transport)
    : directObservationAuthority(binding,transport);
  let key, claimed = false, busy = false, ended = false, reads = 0;
  let spent = false;
  return async command => {
    const take = command === 'take';
    if (ended || busy || signal.aborted || (take ? claimed : command !== 'read' || !key || reads >= 4))
      throw Error('invalid_broker_order');
    busy = true;
    claimed = true;
    try {
      if (!take) reads++;
      const plan = await (take ? authority.take(signal) : authority.read(key,signal));
      const destination = witness ? plan?.redirects[0]?.destinationUrl : plan?.saved.destinationUrl;
      if (!plan || destination !== target || signal.aborted) {
        ended = true;
        return {plan:null};
      }
      if (take) key = plan.reservationId;
      // The child's independent validator also requires the parent receipt.
      const reply = witness ? {parentReservationId:witness.parent.reservationId,
        observedAt:witness.observedAt,status:witness.status,plan} : plan;
      if (reads !== 2) return {plan:reply};
      // The second successful read is the last check before the one dial.
      // No explicit "connect" command exists. Never refund a failed handoff.
      if (spent) throw Error('connection_spent');
      spent = true;
      const socket = await dial(port,signal);
      if (signal.aborted || Date.now() >= plan.expiresAt) {
        socket.destroy();
        ended = true;
        return {plan:null};
      }
      return {plan:reply,socket};
    } catch (error) {
      ended = true;
      throw error;
    } finally {busy = false;}
  };
}
