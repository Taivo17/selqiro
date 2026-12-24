// These are exclusively local canaries. One TCP listener stands in for a
// database, but neither a database nor any database protocol is used.
import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import {createSocket} from 'node:dgram';
import {once} from 'node:events';
import {mkdtempSync, rmSync} from 'node:fs';
import {createConnection, createServer} from 'node:net';
import {join} from 'node:path';
import {compileFirewall, installFirewall} from './firewall.mjs';

const loopback = '127.0.0.1';
const targets = (dir, ports) => [
  ...ports.map(port => ({host:loopback, family:4, port})),
  {path:join(dir, 'canary.sock')},
];

async function probe(options) {
  let socket;
  try {
    socket = createConnection(options);
    socket.resume();
    // Wait for the listener's FIN so the parent has recorded the connection.
    await once(socket, 'end', {signal:AbortSignal.timeout(1500)});
    return 'connected';
  } catch (error) {return error.code;}
  finally {socket?.destroy();}
}

async function udpBind() {
  let socket;
  try {
    socket = createSocket('udp4');
    socket.bind(0,loopback);
    await once(socket,'listening',{signal:AbortSignal.timeout(1500)});
    return 'bound';
  } catch (error) {return error.code;}
  finally {
    try {socket?.close();} catch { /* No handle when creation itself failed. */ }
  }
}

if (process.argv[2] === '--firewall-child') {
  if (!process.connected || Object.keys(process.env).sort().join(',') !== 'LANG,TZ') process.exit(1);
  const directory = process.cwd();
  process.once('message', async ports => {
    if (!Array.isArray(ports) || ports.length !== 2 || new Set(ports).size !== 2 ||
      !ports.every(port => Number.isInteger(port) && port > 1023 && port <= 65535)) process.exit(1);
    const [web, database, unix] = await Promise.all(targets(directory,ports).map(probe));
    const udp = await udpBind();
    process.send({web,database,unix,udp}, error => process.exit(error ? 1 : 0));
  });
  if (installFirewall(directory) !== true) process.exit(1);
  process.send('ready');
} else {
  const {test} = await import('node:test');
  test('the gateway cannot open another TCP, database, Unix or UDP socket', {timeout:20000}, async () => {
    const directory = mkdtempSync('/tmp/selqiro-egress-');
    const listeners = [];
    const hits = [0,0];
    let child;
    try {
      compileFirewall(directory);
      for (const [index, endpoint] of targets(directory,[0,0]).slice(0,2).entries()) {
        const server = createServer(socket => {
          hits[index]++;
          socket.end();
        });
        listeners.push(server);
        server.listen(endpoint);
        await once(server,'listening',{signal:AbortSignal.timeout(1500)});
      }
      const ports = listeners.slice(0,2).map(server => server.address().port);
      assert.deepEqual(await Promise.all(targets(directory,ports).slice(0,2).map(probe)),
        ['connected','connected']);
      assert.deepEqual(hits,[1,1]);
      // Some outer test environments already prohibit Unix listeners or
      // UDP. The two TCP canaries above must both have been reachable.
      assert.ok(['bound','EPERM','EACCES'].includes(await udpBind()));

      const messages = [];
      child = fork(import.meta.filename,['--firewall-child'],{
        cwd:directory, env:{LANG:'C',TZ:'UTC'}, stdio:['ignore','ignore','ignore','ipc'],
        execArgv:['--jitless','--single-threaded','--min-semi-space-size=16','--max-semi-space-size=16'],
        timeout:5000, killSignal:'SIGKILL',
      });
      child.on('message', message => {
        messages.push(message);
        if (message === 'ready' && messages.length === 1) child.send(ports);
      });
      assert.deepEqual(await once(child,'close'),[0,null]);
      assert.deepEqual(messages,['ready',{web:'EPERM',database:'EPERM',unix:'EPERM',udp:'EPERM'}]);
      assert.deepEqual(hits,[1,1]);
    } finally {
      if (child && child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
      await Promise.all(listeners.map(server => new Promise(resolve => server.close(resolve))));
      rmSync(directory,{recursive:true,force:true});
    }
  });
}
