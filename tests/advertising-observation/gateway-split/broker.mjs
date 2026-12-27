// Disposable broker. No SQL, credentials, site server, or inherited test client.
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {closeSync,openSync,accessSync,constants} from 'node:fs';
import {createRequire} from 'node:module';
import {createConnection,Socket} from 'node:net';
import {join} from 'node:path';
import {launch} from '../gateway/gateway.mjs';

if (!process.connected || Object.keys(process.env).sort().join(',')!=='LANG,TZ' ||
    process.env.LANG!=='C' || process.env.TZ!=='UTC') process.exit(1);
const dir=process.cwd();
let lock;
try {lock=createRequire(import.meta.url)(join(dir,'broker-firewall.node'));}
catch {process.exit(70);}
if (typeof lock!=='function') process.exit(70);
const guard=join(dir,'opener-guard');
try {accessSync(guard,constants.X_OK);} catch {process.exit(86);}
const fail=()=>process.exit(1);
process.once('disconnect',fail);

// Only the live local controls. A refused connection,
// timeout or missing file is not evidence that the broker was contained.
async function blocked(endpoint) {
  let socket;
  try {
    socket=createConnection(typeof endpoint==='string'?{path:endpoint}:
      {host:'127.0.0.1',family:4,port:endpoint});
    await once(socket,'connect',{signal:AbortSignal.timeout(1200)});
    return false;
  } catch (e) {return e.code==='EPERM';}
  finally {socket?.destroy();}
}
function unreadable() {
  try {closeSync(openSync('private-control','r'));return false;}
  catch (e) {return e.code==='EPERM';}
}

async function run({port,cert,binding,probes,watch=false,witness}) {
  if (typeof watch!=='boolean' || (watch && witness)) fail();
  if ([5432,6543].includes(port) || !Array.isArray(probes) || probes.length!==3 ||
      typeof probes[0]!=='string' || !/^\/tmp\/selqiro-advertising-fixture-[A-Za-z0-9]{6}\/\.s\.PGSQL\.5432$/.test(probes[0]) ||
      new Set([port,...probes.slice(1)]).size!==3 ||
      ![port,...probes.slice(1)].every(p=>Number.isInteger(p)&&p>1023&&p<65536)) fail();
  // Positive control in the same process, before any untrusted work.
  closeSync(openSync('private-control','r'));
  const file=join(import.meta.dirname,'open-once.mjs');
  const helper=fork(file,[String(port)],{
    execPath:guard,cwd:dir,env:{LANG:'C',TZ:'UTC'},stdio:['ignore','ignore','ignore','ipc'],
    execArgv:['--permission','--allow-fs-read='+file,
      '--allow-fs-read='+join(import.meta.dirname,'../gateway/loopback.mjs')],
  });
  const closed=once(helper,'close');
  helper.on('error',()=>process.exit(86));
  helper.once('exit',code=>{
    if (Number.isInteger(code) && code>=80 && code<=89) process.exit(code);
  });
  let spent=false, ready=false, reads=0, taken=false;
  async function ask(action) {
    if (!ready || !process.connected) fail();
    if (action==='take') {
      if (taken) fail();
      taken=true;
    } else if (action!=='read' || !taken || ++reads>4) fail();
    const response=once(process,'message',{signal:AbortSignal.timeout(2500)});
    process.send(action);
    const [lease,handle]=await response;
    if (handle) fail();
    return lease;
  }
  const isolated={
    async lock(worker) {
      const fds=[worker.channel.fd,helper.channel.fd];
      if (!fds.every(n=>Number.isInteger(n)&&n>=4) || fds[0]===fds[1] ||
          lock(worker.pid,...fds)!==true) fail();
      // Neither lock can be substituted by a timeout or a missing listener.
      const check=once(helper,'message',{signal:AbortSignal.timeout(3000)});
      helper.send(probes);
      const [tag,handle]=await check;
      if (tag!=='restricted' || handle) fail();
      const denied=await Promise.all(probes.map(blocked));
      if (!denied.every(Boolean) || !unreadable()) fail();
      ready=true;
      process.send('both-protected');
      return true;
    },
    async dial(selected,signal) {
      if (!ready || !taken || reads!==2 || selected!==port || spent || signal.aborted) fail();
      spent=true;
      const response=once(helper,'message',{signal:AbortSignal.any([signal,AbortSignal.timeout(3000)])});
      helper.send('open');
      const [tag,socket]=await response;
      if (tag!=='socket' || !(socket instanceof Socket) || socket.remotePort!==port ||
          socket.remoteAddress!=='127.0.0.1' || socket.destroyed || signal.aborted) fail();
      socket.on('error',()=>socket.destroy());
      socket.pause();
      if (watch) {
        // Wait until the independent origin is observing this specific peer.
        // Never send a URL, a socket or credentials to the issuer.
        const armed=once(process,'message',{signal:AbortSignal.any([signal,AbortSignal.timeout(3000)])});
        process.send({localPort:socket.localPort});
        const [confirmation,handle]=await armed;
        if (handle || confirmation!=='armed' || signal.aborted) fail();
      }
      return socket;
    },
  };
  const transport={take:()=>ask('take'),read:()=>ask('read')};
  const reply=await launch({directory:dir,port,cert,witness},binding,transport,
    AbortSignal.timeout(11_000),undefined,isolated);
  if (!ready) fail();
  if (!spent) helper.send('end');
  const [code,signal]=await closed;
  if (code!==0 || signal!==null) fail();
  process.send({reply,spent},err=>process.exit(err?1:0));
}
process.once('message',(setup,handle)=>{
  if (handle) fail();
  run(setup).catch(fail);
});
process.send('waiting');
