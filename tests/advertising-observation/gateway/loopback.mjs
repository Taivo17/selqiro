// No database, issuer or TLS dependencies. Only IPv4 loopback.
import {createConnection} from 'node:net';
import {once} from 'node:events';

export async function connectOrigin(port, signal) {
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
