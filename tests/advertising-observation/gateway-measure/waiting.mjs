// Observe the unmodified HTTPS fixture. Never supply or release its response.
import { subscribe } from 'node:diagnostics_channel';
import { existsSync } from 'node:fs';

const dir='/tmp/key-owner/';
const stop=()=>process.exit(63);
let seen=0, state='idle', current;
function held() {
  if(!current || seen!==1 || !existsSync(dir+'request') ||
     existsSync(dir+'release') || existsSync(dir+'stop')) stop();
  const {request,response,socket}=current;
  if(!request.complete || !socket.encrypted || response.headersSent ||
     response.writableEnded || socket.bytesWritten!==0) stop();
}
subscribe('http.server.request.start',event=>{
  if(++seen!==1 || state!=='idle') stop();
  current=event;
  const {response,server,socket}=event;
  if(!server.listening || socket.localPort!==18443 || !socket.encrypted) stop();
  state='request';
  response.once('finish',stop);
  response.once('close',()=>{
    if(state!=='held') stop();
    held();
    state='closed';
    console.log('HELD_CLOSED http_bytes=0');
  });
});
process.stdin.on('data',data=>{
  if(data.length!==1) stop();
  held();
  if(data[0]===80 && state==='request') { // P: before loss
    if(current.socket.destroyed || current.response.destroyed) stop();
    state='held';
    console.log('HELD_PENDING valid_get=1 http_bytes=0');
    return;
  }
  if(data[0]!==70 || state!=='closed' || !current.socket.destroyed) stop();
  state='ending';
  // Keep the original one-connection and one-request checks active until the
  // controller confirms all clients have exited. Drain before reporting.
  current.server.close(err=>{
    held();
    if(err || state!=='ending') stop();
    process.stdout.write('HELD_PASS tcp=1 tls=1 valid_get=1 http_bytes=0 retries=0\n',
      error=>process.exit(error?63:0));
  });
});
process.stdin.once('end',stop);
await import('./origin.mjs');
