// The only dial-capable part of the test broker. No URL, job payload,
// file access outside these two source files, TLS key or SQL dependencies.
import {once} from 'node:events';
import {createConnection} from 'node:net';
import {connectOrigin} from '../gateway/loopback.mjs';

const port=Number(process.argv[2]);
if (!process.connected || !process.permission || process.permission.has('child') ||
    process.permission.has('fs.write') || process.permission.has('fs.read','/') ||
    Object.keys(process.env).sort().join(',')!=='LANG,TZ' ||
    process.argv.length!==3 || !Number.isInteger(port) || port<1024 || port>65535 ||
    port===5432 || port===6543) process.exit(1);

setTimeout(()=>process.exit(1),12_000);
process.once('disconnect',()=>process.exit(1));
// The launcher applies the restrictions before Node starts. Check them
// against the same live controls used by the independent issuer. The
// private fixture path is a denial test only, never a connection string.
async function denial(options,expected) {
  let socket;
  try {
    socket=createConnection(options);
    await once(socket,'connect',{signal:AbortSignal.timeout(1200)});
    return false;
  } catch (e) {return e.code===expected;}
  finally {socket?.destroy();}
}
const [tests,handle]=await once(process,'message');
if (handle || !Array.isArray(tests) || tests.length!==3 ||
    typeof tests[0]!=='string' || !/^\/tmp\/selqiro-advertising-fixture-[A-Za-z0-9]{6}\/\.s\.PGSQL\.5432$/.test(tests[0]) ||
    !tests.slice(1).every(n=>Number.isInteger(n) && n>=1024 && n<=65535) ||
    new Set([port,...tests.slice(1)]).size!==3) process.exit(87);
if (!await denial({path:tests[0]},'EPERM')) process.exit(88);
for (const target of tests.slice(1)) {
  if (!await denial({host:'127.0.0.1',family:4,port:target},'EACCES')) process.exit(89);
}
process.once('message',async (message,handle)=>{
  if (handle) process.exit(1);
  if (message==='end') process.exit(0);
  if (message!=='open') process.exit(1);
  const socket=await connectOrigin(port,AbortSignal.timeout(2000));
  process.send('socket',socket,{keepOpen:false},err=>process.exit(err?1:0));
});
process.send('restricted');
