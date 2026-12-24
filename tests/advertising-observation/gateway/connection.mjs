// Fixed local origin only. The gateway never supplies a destination, port
// or reservation identifier. The broker owns both the choice and the socket.
import {createConnection} from 'node:net';
import {once} from 'node:events';
import {createRequire} from 'node:module';

const {loader} = createRequire(import.meta.url)('../../helpers/jobs-public-loader.cjs');
const {directObservationAuthority} = loader()('src/server/advertising-destination/directAuthority.ts');
const target = 'https://shop.example.com/offer';

async function connectOrigin(port, signal) {
  const socket = createConnection({host:'127.0.0.1',family:4,port,signal});
  // The promise listener is removed on abort or successful connect. Keep
  // a reset or late abort during IPC transfer local to this one socket.
  socket.on('error', () => socket.destroy());
  socket.pause();
  try {
    await once(socket,'connect',{signal});
    if (socket.remoteAddress !== '127.0.0.1' || socket.remotePort !== port || signal.aborted)
      throw Error('wrong_local_peer');
    return socket;
  } catch (error) {
    socket.destroy();
    throw error;
  }
}

// The issuer arbitrates across processes. This second check protects the
// broker's own decision to dial even if the gateway mishandles its checks.
export function singleConnection(port, binding, transport, signal) {
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error('invalid_fixture_port');
  const authority = directObservationAuthority(binding,transport);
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
      if (!plan || plan.saved.destinationUrl !== target || signal.aborted) {
        ended = true;
        return {plan:null};
      }
      if (take) key = plan.reservationId;
      if (reads !== 2) return {plan};
      // The second successful read is the last check before the one dial.
      // No explicit "connect" command exists. Never refund a failed handoff.
      if (spent) throw Error('connection_spent');
      spent = true;
      const socket = await connectOrigin(port,signal);
      if (signal.aborted || Date.now() >= plan.expiresAt) {
        socket.destroy();
        ended = true;
        return {plan:null};
      }
      return {plan,socket};
    } catch (error) {
      ended = true;
      throw error;
    } finally {busy = false;}
  };
}
