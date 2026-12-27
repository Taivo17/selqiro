// Trusted synthetic site. Only the public certificate and counters leave it.
import {X509Certificate} from 'node:crypto';
import {startOrigin} from '../gateway/origin.mjs';

if (!process.connected || Object.keys(process.env).sort().join(',')!=='LANG,TZ') process.exit(1);
const origin=await startOrigin();
const timer=setTimeout(()=>process.exit(1),25_000);
process.once('disconnect',()=>process.exit(1));
function counters() {
  const expected='shop.example.com';
  const valid=origin.received.filter(({method,url,headers,sni})=>
    method==='GET' && url==='/offer' && headers.host===expected && sni===expected &&
    headers.connection==='close' && !Object.hasOwn(headers,'authorization') &&
    !Object.hasOwn(headers,'cookie') && !Object.hasOwn(headers,'referer')).length;
  return {tcp:origin.connections,http:origin.received.length,valid};
}
let finishing=false;
process.on('message',async (message,handle)=>{
  if (finishing || handle) process.exit(1);
  if (message==='snapshot') return process.send(counters());
  if (message!=='finish') process.exit(1);
  finishing=true;
  await origin.close();
  clearTimeout(timer);
  process.send(counters(),err=>process.exit(err?1:0));
});
process.send({port:origin.port,cert:new X509Certificate(origin.cert).toString()});
