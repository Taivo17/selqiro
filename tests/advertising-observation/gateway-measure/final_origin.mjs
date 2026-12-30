// The same live TLS receiver in both C4 trials. SNI and the exact HTTP
// stream determine the response. No case, DB or expected count is provided.
import {createServer} from 'node:tls';
import {existsSync,lstatSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {X509Certificate} from 'node:crypto';
import {Counts,source,final} from './final_counter.mjs';

const dir='/tmp/key-owner/';
const body=Buffer.from('<!doctype html><html><body><p>Local offer</p></body></html>');
const headers='Content-Type: text/html; charset=utf-8\r\nContent-Length: 59\r\nConnection: close\r\n\r\n';
const ok=Buffer.from('HTTP/1.1 200 OK\r\n'+headers);
const moved=Buffer.from('HTTP/1.1 301 Redirect\r\nLocation: https://'+final+'/offer\r\n'+headers);
const fail=()=>process.exit(62);
const emit=row=>process.stdout.write(row+'\n');
process.on('uncaughtException',fail);
process.on('unhandledRejection',fail);
setTimeout(fail,90000);
process.umask(0o077);
if (process.argv.length!==2 || process.getuid()!==12010 || process.getgid()!==12010 ||
    readdirSync('/sys/class/net').join(',')!=='lo' || body.length!==59) fail();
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
const dirty=()=>['request','prefix','release','stop','idle'].some(marker);
if (dirty()) fail();
const cert=owned(dir+'public.pem',0o600);
if (!cert.equals(owned('/tmp/fixture-ca.pem',0o444)) ||
    [source,final].some(name=>new X509Certificate(cert).checkHost(name)!==name)) fail();

const counts=new Counts();
let tcp=0,tls=0,ready=false,pending,route,prefix=false,finished=false;
const server=createServer({key:owned(dir+'test.pem',0o600),cert,minVersion:'TLSv1.2'});
server.on('error',fail);
server.on('tlsClientError',fail);
server.on('connection',socket=>{
  if (++tcp>2 || socket.remoteAddress!=='127.0.0.1' ||
      (tcp===1)!==(socket.remotePort===19473) || (tcp===2)!==ready) fail();
});
server.on('secureConnection',socket=>{
  if (++tls!==tcp) fail();
  const control=tls===1;
  const name=socket.servername;
  const request=counts.start(name);
  if (control && name!==final) fail();
  socket.on('error',fail);
  socket.on('data',chunk=>{
    if (!request.data(chunk)) return;
    if (dirty()) fail();
    if (control) {
      socket.end(Buffer.concat([ok,body]));
      return;
    }
    if (!ready || route || pending) fail();
    route=name;
    pending=socket;
    writeFileSync(dir+'request','',{mode:0o600,flag:'wx'});
  });
  socket.once('close',error=>{
    if (error) fail();
    request.close();
    if (control) {
      if (ready || dirty() || !socket.writableFinished) fail();
      ready=true;
      emit(counts.baseline());
    }
  });
});
server.listen(18443,'127.0.0.1',()=>emit('READY'));
const poll=setInterval(()=>{
  if (route===source && marker('prefix')) fail();
  if (pending && !prefix && marker('prefix')) {
    if (route!==final || pending.destroyed || marker('release') || marker('stop')) fail();
    prefix=true;
    pending.write(Buffer.concat([ok,body.subarray(0,32)]));
  }
  if (pending && marker('release')) {
    if (pending.destroyed || marker('stop') || prefix!==(route===final)) fail();
    const response=prefix ? body.subarray(32) : Buffer.concat([moved,body]);
    pending.end(response,err=>{
      if (err || finished) fail();
      finished=true;
      emit(prefix ? 'TAIL_SENT body=27' : 'REDIRECT_SENT case=redirect_origin status=301 body=59');
    });
    pending=null;
  }
  if (!marker('stop')) return;
  if (!finished || pending || !marker('request') || !marker('release')) fail();
  clearInterval(poll);
  server.close(error=>{
    if (error || !ready || tcp!==2 || tls!==2) fail();
    const result=counts.finish();
    if (route===source) emit('REDIRECT_ORIGIN exact_request=1 extra_bytes=0');
    emit(result);
    process.stdout.write('ORIGIN_PASS tcp=1 tls=1 http=1 valid=1\n',err=>process.exit(err?62:0));
  });
},25);
