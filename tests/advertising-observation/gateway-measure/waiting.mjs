// Observe the interrupted test response. Never release the remaining bytes.
import { subscribe } from 'node:diagnostics_channel';
import { existsSync } from 'node:fs';

const dir='/tmp/key-owner/';
const stop=()=>process.exit(63);
let seen=0, state='idle', current, written, partial;
function held() {
  if(!current || seen!==1 || !existsSync(dir+'request') ||
     existsSync(dir+'prefix')!==partial ||
     existsSync(dir+'release') || existsSync(dir+'stop')) stop();
  const {request,response,socket}=current;
  if(!request.complete || !socket.encrypted || response.headersSent!==partial ||
     response.writableEnded || socket.bytesWritten!==written) stop();
}
const amount=()=>partial?'body=32 declared=59':'http_bytes=0';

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
    console.log('HELD_CLOSED '+amount());
  });
});
process.stdin.on('data',data=>{
  if(data.length!==1) stop();
  if((data[0]===80 || data[0]===83) && state==='request') {
    partial=data[0]===83; // S follows a verified prefix receipt from the gateway.
    written=current.socket.bytesWritten;
    if(current.socket.destroyed || current.response.destroyed ||
       (partial ? written<=32 : written!==0)) stop();
    held();
    state='held';
    console.log((partial?'HELD_PARTIAL':'HELD_PENDING')+' valid_get=1 '+amount());
    return;
  }
  if(data[0]!==70 || state!=='closed' || !current.socket.destroyed) stop();
  held();
  state='ending';
  // Keep the one-connection and one-request checks active until all clients exit.
  current.server.close(err=>{
    held();
    if(err || state!=='ending') stop();
    process.stdout.write('HELD_PASS tcp=1 tls=1 valid_get=1 '+amount()+' retries=0\n',
      error=>process.exit(error?63:0));
  });
});
process.stdin.once('end',stop);
await import('./origin.mjs');
