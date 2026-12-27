// The trusted synthetic site owns its key. It reports a response only
// after finishing its 302 response for the matching local client socket.
import {X509Certificate} from 'node:crypto';
import {startOrigin} from '../gateway/origin.mjs';

const fail=()=>process.exit(1);
if (!process.connected || Object.keys(process.env).sort().join(',')!=='LANG,TZ') fail();
const origin=await startOrigin();
let timer=setTimeout(fail,25_000);
process.once('disconnect',fail);
let redirect=false, finishing=false, release, response, consumed=false;
function counters() {
  const expected='shop.example.com';
  const valid=origin.received.filter(({method,url,headers,sni})=>
    method==='GET' && url==='/offer' && headers.host===expected && sni===expected &&
    headers.connection==='close' && !Object.hasOwn(headers,'authorization') &&
    !Object.hasOwn(headers,'cookie') && !Object.hasOwn(headers,'referer')).length;
  const counts={tcp:origin.connections,http:origin.received.length,valid};
  if (redirect) counts.final=origin.received.filter(req=>req.url==='/final').length;
  return counts;
}
process.on('message',async (message,handle)=>{
  if (finishing || handle) fail();
  if (message==='redirect') {
    if (redirect || origin.connections) fail();
    redirect=true;
    origin.serve('sameOrigin');
    clearTimeout(timer);
    timer=setTimeout(fail,60_000);
    return process.send('configured');
  }
  if (redirect && message && typeof message==='object') {
    const {localPort}=message;
    if (release || origin.received.length || Object.keys(message).length!==1 ||
        !Number.isInteger(localPort) || localPort<1024 || localPort>65535) fail();
    // startOrigin matches the TCP peer port on this server, then captures
    // Location and status from the response's finish event. Arm before TLS.
    release=origin.watch({localPort},observed=>{
      if (response || consumed || observed.status!==302 || observed.location!=='/final') fail();
      response={localPort,...observed};
    });
    return process.send('armed');
  }
  if (redirect && message==='witness') {
    const {tcp,http,valid,final}=counters();
    if (!response || consumed || tcp!==1 || http!==1 || valid!==1 || final!==0) fail();
    consumed=true;
    return process.send(response);
  }
  if (message==='snapshot') return process.send(counters());
  if (message!=='finish') fail();
  finishing=true;
  release?.();
  await origin.close();
  clearTimeout(timer);
  process.send(counters(),err=>process.exit(err?1:0));
});
process.send({port:origin.port,cert:new X509Certificate(origin.cert).toString()});
