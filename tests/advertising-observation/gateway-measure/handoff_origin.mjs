// C3 only. A raw listener rejects even one byte of TLS or application data.
// Keep accepting until the controller has reaped all four process trees.
import { readdirSync } from 'node:fs';
import { createServer } from 'node:net';

const fail=()=>process.exit(64);
process.on('uncaughtException',fail);
process.on('unhandledRejection',fail);
setTimeout(fail,90_000);
if (process.argv.length!==2 || process.getuid()!==12010 || process.getgid()!==12010 ||
    readdirSync('/sys/class/net').join(',')!=='lo') fail();

let tcp=0,eof=0,closed=false,ending=false;
const server=createServer(socket=>{
  if (++tcp!==1 || socket.remoteAddress!=='127.0.0.1') fail();
  socket.on('error',fail);
  socket.on('data',fail);
  socket.once('end',()=>{++eof;});
  socket.once('close',error=>{
    if (error || eof!==1 || socket.bytesRead || socket.bytesWritten) fail();
    closed=true;
  });
});
server.on('error',fail);
process.stdin.once('end',fail);
process.stdin.on('data',data=>{
  if (ending || data.length!==1 || data[0]!==70 || !server.listening) fail();
  ending=true;
  server.close(err=>setImmediate(()=>{
    if (err || tcp!==1 || eof!==1 || !closed) fail();
    process.stdout.write('HANDOFF_ORIGIN tcp=1 eof=1 bytes=0\n',error=>process.exit(error?64:0));
  }));
});
server.listen(18443,'127.0.0.1',()=>process.stdout.write('READY\n'));
