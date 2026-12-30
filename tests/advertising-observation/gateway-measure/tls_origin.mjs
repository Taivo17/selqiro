// C2 only. Present one known-bad, disposable identity to the unchanged TLS
// verifier. Keep the listener alive until the controller has reaped all roles.
import { spawnSync } from 'node:child_process';
import { X509Certificate } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { createSecureContext, createServer } from 'node:tls';

const fail=()=>process.exit(64);
process.on('uncaughtException',fail);
process.on('unhandledRejection',fail);
setTimeout(fail,90_000);
process.umask(0o077);
const mode=process.argv[2];
const host='shop.example.com';
const dir='/tmp/key-owner/';
if (process.argv.length!==3 || !['tls_name','tls_cert'].includes(mode) ||
    process.getuid()!==12010 || process.getgid()!==12010 ||
    readdirSync('/sys/class/net').join(',')!=='lo') fail();

function credentials() {
  for (const [file,perm] of [['test.pem',0o600],['public.pem',0o600],['ca.pem',0o444]]) {
    const st=lstatSync(dir+file);
    if (!st.isFile() || st.uid!==12010 || (st.mode&0o777)!==perm) fail();
  }
  const trusted=readFileSync(dir+'public.pem');
  const root=new X509Certificate(trusted);
  if (!trusted.equals(readFileSync('/tmp/fixture-ca.pem')) || root.checkHost(host)!==host) fail();
  const wrongName=mode==='tls_name';
  const name=wrongName?'wrong.example.com':host;
  // OpenSSL writes the fresh leaf key and certificate only into a private
  // pipe. The name control uses the existing temporary issuer. The trust
  // control has the correct name but signs itself with an unrelated key.
  const result=spawnSync('/usr/bin/openssl',[
    'req','-new','-batch','-x509','-days','1','-sha256',
    '-newkey','ec','-pkeyopt','ec_paramgen_curve:prime256v1','-noenc','-keyout','-',
    '-subj','/CN='+name,'-addext','subjectAltName=DNS:'+name,
    '-addext','extendedKeyUsage=serverAuth','-addext','basicConstraints=critical,CA:FALSE',
    ...(wrongName?['-CA',dir+'public.pem','-CAkey',dir+'test.pem']:[])
  ],{timeout:5000,stdio:['ignore','pipe','ignore'],maxBuffer:16384});
  if (result.status!==0 || result.error || result.signal) fail();
  const at=result.stdout.indexOf('-----BEGIN CERTIFICATE-----');
  if (at<=0) fail();
  const cert=result.stdout.subarray(at);
  const leaf=new X509Certificate(cert);
  if (leaf.ca || leaf.checkHost(name)!==name || Boolean(leaf.checkHost(host))===wrongName ||
      leaf.verify(root.publicKey)!==wrongName || leaf.verify(leaf.publicKey)===wrongName) fail();
  return {key:result.stdout.subarray(0,at),cert,minVersion:'TLSv1.2'};
}

const options=credentials();
const context=createSecureContext(options);
let tcp=0,hello=0,bytes=0,secure=0,interrupted=0,closed=false,ending=false;
const server=createServer({...options,SNICallback(name,done) {
  if (++hello!==1 || name!==host) fail();
  done(null,context);
}});
options.key.fill(0);
server.on('error',fail);
server.on('connection',raw=>{
  if (++tcp!==1 || raw.remoteAddress!=='127.0.0.1') fail();
  raw.once('close',()=>{closed=true;});
});
// Client-side verification may abort before or after the server's secure
// event. Only the gateway can attest the actual certificate error code.
server.on('tlsClientError',err=>{
  if (++interrupted!==1 || secure || err.code!=='ECONNRESET') fail();
});
server.on('secureConnection',socket=>{
  if (++secure!==1 || interrupted || socket.servername!==host) fail();
  socket.on('error',err=>{if (err.code!=='ECONNRESET' && err.code!=='EPIPE') fail();});
  // Count every decrypted application byte, including incomplete requests.
  socket.on('data',data=>{bytes+=data.length; fail();});
});
process.stdin.once('end',fail);
process.stdin.on('data',data=>{
  if (ending || data.length!==1 || data[0]!==70 || !server.listening) fail();
  ending=true;
  server.close(err=>setImmediate(()=>{
    if (err || tcp!==1 || hello!==1 || secure+interrupted!==1 || bytes!==0 || !closed) fail();
    process.stdout.write('TLS_ORIGIN tcp=1 hello=1 http=0 bytes=0\n',error=>process.exit(error?64:0));
  }));
});
server.listen(18443,'127.0.0.1',()=>process.stdout.write('READY\n'));
