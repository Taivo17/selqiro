"""Instrument only the archived offline test fixtures, before the image build."""
from pathlib import Path
import hashlib
import json
import sys

sys.path.append(str(Path(__file__).resolve().parent))
from redirect_cases import REDIRECTS

# Only the fixed status and Location are staged. Keep expected decisions
# outside the network namespace. The gateway gets no case selector.
responses = json.dumps({name: case[:2] for name, case in REDIRECTS.items()}, separators=(',', ':'))


def edit(name, digest, changes):
    path = Path(sys.argv[1]) / name
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise SystemExit('unexpected fixture ' + name)
    text = data.decode()
    for before, after in changes:
        if text.count(before) != 1:
            raise SystemExit('ambiguous fixture anchor ' + name)
        text = text.replace(before, after)
    path.write_text(text)


# Relocate the original port test. All denials must happen inside the
# measurement window after the grant and before the one permitted connection.
probe = "    await denied({host:'127.0.0.1',family:4,port:5432},'EACCES');\n"
edit('worker.cjs', '35a9b7eb64d51e6ca3ac91a213d188c187658a106ac50cf09ec7d10ae4fb572f', [
    # H spends the same single grant as G. It adds a barrier only after
    # ownership changed and before the gateway receives clearance for TLS.
    ("  expect(0,'G');", """  const grant=read(0,1)[0];
  if(grant!==71 && grant!==72) fail();"""),
    ("  const fd=link.transfer();", """  const fd=link.transfer();
  send(3,'T');"""),
    ("  send(4,'D');", r"""  expect(4,'T');
  if(grant===72) {
    send(1,'FD_HELD\n');
    expect(0,'D');
  }
  send(4,'D');"""),
    # After validation, require a separate handoff on the existing control
    # input. The test driver issues it only after a fresh meter heartbeat.
    ("  send(4,body);", r"""  send(1,'TAIL_RECEIVED validated=59\n');
  expect(0,'C');
  send(4,body);"""),
    (probe, ''),
    ('  await start;\n', """  await start;
  await denied({host:'127.0.0.2',family:4,port:18443},'EACCES');
  for(const port of [443,5432,6543,53]) {
    await denied({host:'127.0.0.1',family:4,port},'EACCES');
  }
  // No resolver. The socket itself must be denied before a UDP datagram
  // can be sent. The parent verifies this between the two TCP probes.
  const dns=require('node:dgram').createSocket('udp4');
  try {
    const ready=once(dns,'connect',{signal:AbortSignal.timeout(1200)});
    dns.connect(53,'127.0.0.1');
    await ready;
    fail();
  } catch(e) { if(e.code!=='EPERM') fail(); }
  finally { dns.close(); }
  // The driver verifies this synthetic /32 on lo before starting roles.
  for(const port of [80,18443]) {
    await denied({host:'169.254.77.77',family:4,port},'EACCES');
  }
"""),
    ('    if(!n) fail();', '''    if(n===0 && role===12004 && fd===0 && size===59 && i===0) link.reject(79);
    if(!n) fail();'''),
])
edit('link.c', '4b7bf2d433d49df6874942cb31f31a3bd49f42ca7181ffdfc1204a8f67058447', [
    # Bind the transfer to one kernel socket. Keep the cookie inside the
    # existing broker/gateway channel, between the T and D protocol bytes.
    ('static val transfer(val env,val info) {', '''static uint64_t socket_identity(int fd) {
    uint64_t cookie=0;
    socklen_t len=sizeof(cookie);
    ASSERT(getsockopt(fd,SOL_SOCKET,SO_COOKIE,&cookie,&len)==0 &&
           len==sizeof(cookie) && cookie!=0);
    return cookie;
}
static val transfer(val env,val info) {'''),
    ('    ASSERT(sendmsg(4,&msg,MSG_NOSIGNAL)==1);',
     '''    ASSERT(sendmsg(4,&msg,MSG_NOSIGNAL)==1);
    uint64_t cookie=socket_identity(fd);
    ASSERT(write(4,&cookie,sizeof(cookie))==(ssize_t)sizeof(cookie));'''),
    ('    int flags=fcntl(fd,F_GETFL);',
     '''    uint64_t cookie=0;
    ASSERT(read(3,&cookie,sizeof(cookie))==(ssize_t)sizeof(cookie));
    ASSERT(socket_identity(fd)==cookie);
    int flags=fcntl(fd,F_GETFL);'''),
    # Broker, gateway and analyzer cannot create TCP or UDP sockets.
    ('    ASSERT(socket(AF_INET,SOCK_STREAM,0)==-1 && errno==EPERM);',
     '''    ASSERT(socket(AF_INET,SOCK_STREAM,0)==-1 && errno==EPERM);
    ASSERT(socket(AF_INET,SOCK_DGRAM,0)==-1 && errno==EPERM);'''),
    ('''    (void)env;
    (void)info;
    _exit(78);''', '''    size_t argc=1;
    val arg;
    int32_t code;
    ASSERT(napi_get_cb_info(env,info,&argc,&arg,NULL,NULL)==0);
    if(argc==1 && napi_get_value_int32(env,arg,&code)==0 && code==79) _exit(79);
    _exit(78);'''),
])

# The fixture alone owns the response. Both the positive control and the
# interruption use identical HTTP headers and an identical initial body.
edit('origin.mjs', '8fe9092ff1c10ca3f6416a60a8817fa2c9491642edddc17e1cbcbfb26afc6b79', [
    ("const host='shop.example.com';", """import evidence from './redirect_evidence.cjs';
const host='shop.example.com';
const responses=""" + responses + """;
const variant=process.argv[2];
if(process.argv.length>3 || (variant!==undefined && !Object.hasOwn(responses,variant))) process.exit(62);
const redirect=responses[variant];
let exactRequest;"""),
    ("  if (++tls!==1", """  if(redirect) exactRequest=evidence.oneRequest(socket,fail);
  if (++tls!==1"""),
    ("    process.stdout.write('ORIGIN_PASS", r"""    if(redirect) {
      if(!exactRequest || !exactRequest()) fail();
      process.stdout.write('REDIRECT_ORIGIN exact_request=1 extra_bytes=0\n');
    }
    process.stdout.write('ORIGIN_PASS"""),
    ("()=>{finished=true;}", r"""()=>{
      finished=true;
      process.stdout.write('TAIL_SENT body=27\n');
    }"""),
    ("['request','release','stop']", "['request','prefix','release','stop','idle']"),
    ("const poll=setInterval(()=>{", r"""const poll=setInterval(()=>{
  if (marker('idle')) {
    const empty=()=>tcp===0 && tls===0 && http===0 && valid===0 && !pending && !finished &&
      !['request','prefix','release','stop'].some(marker);
    if (!empty()) fail();
    clearInterval(poll);
    server.close(error=>{
      if (error || !empty()) fail();
      process.stdout.write('ORIGIN_EMPTY tcp=0 tls=0 valid_get=0\n',err=>process.exit(err?62:0));
    });
    return;
  }"""),
    ("!req.complete || marker('release')", "!req.complete || marker('prefix') || marker('release')"),
    ("  if (pending && marker('release')) {", r"""  if(redirect && marker('prefix')) fail();
  if(redirect && pending && marker('release')) {
    if(pending.headersSent || pending.destroyed || marker('stop') || body.length!==59) fail();
    const [code,location]=redirect;
    pending.sendDate=false;
    pending.once('finish',()=>{
      finished=true;
      process.stdout.write('REDIRECT_SENT case='+variant+' status='+code+' body=59\n');
    });
    pending.writeHead(code,'Redirect',{'Location':location,'Content-Type':'text/html; charset=utf-8',
      'Content-Length':body.length,'Connection':'close'});
    pending.end(body.subarray(0));
    pending=null;
  }
  if (pending && !pending.headersSent && marker('prefix')) {
    if (marker('release') || body.length!==59) fail();"""),
    ('    pending.end(body);', """    pending.write(body.subarray(0,32));
  }
  if (pending && marker('release')) {
    if (!pending.headersSent || pending.destroyed || marker('stop')) fail();
    pending.end(body.subarray(32));"""),
])

# Count decrypted body bytes on the receiving side. Do not rely on TLS
# record boundaries. Leave the existing full validation at end-of-stream.
anchor = '      bytes=Buffer.concat([bytes,data]);'
edit('transport.cjs', '343ee9e4ff44a47e0e3095d0028b5b3c558d97e3a4f38baac90b32be33d6fc5c', [
    ("const fs=require('node:fs');", """const fs=require('node:fs');
const {receipt}=require('./redirect_evidence.cjs');
const assess=require('./redirect-policy.cjs');
const responses=""" + responses + ";"),
    # C2: record only two certificate failures from the original fatal path.
    # Never supply a host, certificate, case name or TLS option to the client.
    ("    client.once('error',stop);", r"""    client.once('error',error=>{
      if(client.authorized || written || checked || ended || closed || bytes.length) stop();
      if(error.code!=='ERR_TLS_CERT_ALTNAME_INVALID' &&
         error.code!=='DEPTH_ZERO_SELF_SIGNED_CERT') stop();
      closed=true;
      fs.closeSync(fd);
      const note=Buffer.from('TLS_REJECT cause='+error.code+' writes=0\n');
      if(fs.writeSync(1,note)!==note.length) stop();
      stop();
    });"""),
    # Preserve the original HTTP acceptance predicate and stop. A receipt
    # can only be emitted from *inside* the existing failure path.
    ("|| !body.equals(Buffer.from(expected))) stop();", """|| !body.equals(Buffer.from(expected))) {
        const proof=receipt(bytes,Buffer.from(expected),responses,assess);
        if(proof) {
          client.destroy();
          closed=true;
          fs.closeSync(fd);
          if(fs.writeSync(1,proof)!==proof.length) stop();
        }
        stop();
      }"""),
    (anchor, anchor + r"""
      const boundary=bytes.indexOf('\r\n\r\n');
      if(boundary>=0 && bytes.length===boundary+4+32 &&
         bytes.subarray(0,12).toString('latin1')==='HTTP/1.1 200') {
        const head=bytes.subarray(0,boundary).toString('latin1').split('\r\n');
        if(head.shift()!=='HTTP/1.1 200 OK' ||
           head.map(x=>x.toLowerCase()).sort().join('\n')!==
             'connection: close\ncontent-length: 59\ncontent-type: text/html; charset=utf-8' ||
           !bytes.subarray(boundary+4).equals(Buffer.from(expected).subarray(0,32))) stop();
        const receipt=Buffer.from('PREFIX_RECEIVED body=32 declared=59\n');
        if(fs.writeSync(1,receipt)!==receipt.length) stop();
        // Hold the pump before its next socket read. D allows only the
        // existing TLS stream to drain. It cannot authorize a handoff.
        const token=Buffer.alloc(1);
        if(fs.readSync(0,token,0,1)!==1 || token[0]!==68) stop();
      }"""),
])
