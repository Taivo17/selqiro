// The client can consume exactly one TCP handle obtained over the broker's
// private IPC channel. No DNS, connect fallback, shared agent or second hop.
import {Socket} from 'node:net';
import {Agent} from 'node:https';
import {connect,createSecureContext} from 'node:tls';

export function approvedSocket(port,cert) {
  if (!Number.isInteger(port) || port < 1024 || port > 65535 || typeof cert !== 'string')
    throw Error('invalid_local_origin');
  const secureContext = createSecureContext({ca:cert,minVersion:'TLSv1.2'});
  const agent = new Agent({keepAlive:false,maxSockets:1,maxCachedSessions:0});
  let received, used = false, violation = false;
  function forbidden() {
    violation = true;
    received?.destroy();
    throw Error('invalid_socket_use');
  }
  function accept(socket) {
    if (violation || used || received || !(socket instanceof Socket) || socket.destroyed || socket.connecting ||
        socket.remoteAddress !== '127.0.0.1' || socket.remotePort !== port ||
        socket.readableLength !== 0 || !socket.readable || !socket.writable) {
      socket?.destroy?.();
      forbidden();
    }
    socket.on('error', () => socket.destroy());
    received = socket;
  }
  agent.createConnection = (options, callback) => {
    if (violation || used || !received || received.destroyed || options.servername !== 'shop.example.com' ||
        options.rejectUnauthorized !== true || options.port !== port) return forbidden();
    used = true;
    // This TCP connection is already established. Wait for TLS to complete
    // before handing the stream to HTTP so pending handshake bytes cannot
    // be mistaken for unsolicited HTTP data on a previously used socket.
    const stream = connect({socket:received,secureContext,servername:options.servername,
      rejectUnauthorized:true,checkServerIdentity:options.checkServerIdentity});
    const fail = () => {
      stream.removeListener('secureConnect',ready);
      stream.removeListener('close',fail);
      stream.removeListener('error',fail);
      stream.destroy();
      callback(Error('local_tls_failed'));
    };
    const ready = () => {
      if (!stream.authorized || stream.destroyed || stream.readableLength) return fail();
      stream.removeListener('close',fail);
      stream.removeListener('error',fail);
      callback(null,stream);
    };
    stream.once('error',fail);
    stream.once('close',fail);
    stream.once('secureConnect',ready);
  };
  return {
    accept,agent,forbidden,violated:() => violation,
    close() {agent.destroy();received?.destroy();},
  };
}
