// Fixed local origin. No request values or key material enter the test log.
import {createServer} from 'node:https';
import {existsSync,lstatSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {X509Certificate} from 'node:crypto';

const host='shop.example.com';
const dir='/tmp/key-owner/';
const body=Buffer.from('<!doctype html><html><body><p>Local offer</p></body></html>');
const fail=()=>process.exit(62);
process.on('uncaughtException',fail);
process.on('unhandledRejection',fail);
setTimeout(fail,90_000);
process.umask(0o077);
if (process.getuid()!==12010 || process.getgid()!==12010 ||
    readdirSync('/sys/class/net').join(',')!=='lo') fail();
function owned(path,mode) {
  const stat=lstatSync(path);
  if (!stat.isFile() || stat.uid!==12010 || (stat.mode&0o777)!==mode) fail();
  return readFileSync(path);
}
function marker(name) {
  const path=dir+name;
  if (!existsSync(path)) return false;
  const stat=lstatSync(path);
  if (!stat.isFile() || stat.uid!==12010 || stat.size!==0) fail();
  return true;
}
if (['request','release','stop'].some(marker)) fail();
const cert=owned(dir+'public.pem',0o600);
if (!cert.equals(owned('/tmp/fixture-ca.pem',0o444)) ||
    new X509Certificate(cert).checkHost(host)!==host) fail();
let tcp=0,tls=0,http=0,valid=0,pending,finished=false;
const server=createServer({key:owned(dir+'test.pem',0o600),cert,minVersion:'TLSv1.2'});
server.on('connection',socket=>{
  if (++tcp!==1 || socket.remoteAddress!=='127.0.0.1') fail();
});
server.on('secureConnection',socket=>{
  if (++tls!==1 || socket.servername!==host) fail();
});
for (const event of ['error','tlsClientError','clientError','connect','upgrade','checkContinue','checkExpectation'])
  server.on(event,fail);
server.on('request',(req,res)=>{
  if (++http!==1 || req.method!=='GET' || req.url!=='/offer' ||
      req.httpVersion!=='1.1' || req.socket.servername!==host) fail();
  const names=req.rawHeaders.filter((_,i)=>i%2===0).map(x=>x.toLowerCase()).sort().join(',');
  if (req.headers.host!==host || !(names==='host' ||
      (names==='connection,host' && req.headers.connection.toLowerCase()==='close'))) fail();
  req.on('data',fail);
  req.on('error',fail);
  res.on('error',fail);
  req.once('end',()=>{
    if (!req.complete || marker('release') || marker('stop')) fail();
    valid++;
    pending=res;
    writeFileSync(dir+'request','',{mode:0o600,flag:'wx'});
  });
});
server.listen(18443,'127.0.0.1',()=>process.stdout.write('READY\n'));
const poll=setInterval(()=>{
  if (pending && marker('release')) {
    if (pending.destroyed || marker('stop')) fail();
    pending.sendDate=false;
    pending.once('finish',()=>{finished=true;});
    pending.writeHead(200,{'Content-Type':'text/html; charset=utf-8',
      'Content-Length':body.length,'Connection':'close'});
    pending.end(body);
    pending=null;
  }
  if (!marker('stop')) return;
  if (!finished || pending || !marker('request') || !marker('release')) fail();
  clearInterval(poll);
  server.close(error=>{
    if (error || tcp!==1 || tls!==1 || http!==1 || valid!==1) fail();
    process.stdout.write('ORIGIN_PASS tcp=1 tls=1 http=1 valid=1\n',err=>process.exit(err?62:0));
  });
},25);
