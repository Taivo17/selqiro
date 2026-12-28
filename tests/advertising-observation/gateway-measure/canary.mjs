// Loopback control listeners only. The test database never listens on TCP.
// Prove these ports work before and after the role window; reject extra arrivals.
import net from 'node:net';
import dgram from 'node:dgram';
import { networkInterfaces } from 'node:os';
import { once } from 'node:events';
import { closeSync, constants, openSync, readdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

// Check the listener itself, including saved and filesystem IDs.
function restricted() {
  const status=readFileSync('/proc/self/status','utf8');
  for(const field of ['Uid','Gid']) {
    assert.match(status,new RegExp('^'+field+':(?:[ \\t]+12011){4}$','m'));
  }
  assert.ok(process.getgroups().every(id=>id===12011));
  assert.match(status,/^NoNewPrivs:\s+1$/m);
  for(const field of ['CapInh','CapPrm','CapEff','CapBnd','CapAmb']) {
    assert.match(status,new RegExp('^'+field+':\\s+0+$','m'));
  }
}

function deniedOpen(path) {
  // If access unexpectedly succeeds, close without reading any content.
  assert.throws(()=>closeSync(openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW)),
                {code:'EACCES',syscall:'open'});
}

async function probe() {
  restricted();
  deniedOpen('/tmp/key-owner/test.pem');
  deniedOpen('/tmp/db-owner/data');
  deniedOpen('/tmp/db-owner/data/PG_VERSION');
  const db=net.createConnection({path:'/tmp/db-owner/.s.PGSQL.5432'});
  try {
    await assert.rejects(once(db,'connect'),{code:'EACCES',syscall:'connect'});
  } finally {
    db.destroy();
  }
}

restricted();
assert.deepEqual(readdirSync('/sys/class/net'), ['lo']);
const local='127.0.0.1', dummy='169.254.77.77', dnsPort=53, httpPort=80;
assert.ok(networkInterfaces().lo.some(a=>a.family==='IPv4' && a.address===dummy));

// A single fixture.invalid A record. No resolver, forwarding or real metadata.
const question=Buffer.from('076669787475726507696e76616c69640000010001','hex');
const dnsQuery=Buffer.concat([Buffer.from('734200000001000000000000','hex'),question]);
const dnsAnswer=Buffer.concat([Buffer.from('734284000001000100000000','hex'),question,
                               Buffer.from('c00c00010001000000000004c0000201','hex')]);
function framed(bytes) {
  assert.ok(bytes.length<256);
  return Buffer.concat([Buffer.from([0,bytes.length]),bytes]);
}
const request=Buffer.from('GET /fixture HTTP/1.1\r\nHost: fixture.invalid\r\nConnection: close\r\n\r\n');
const response=Buffer.from('HTTP/1.1 200 OK\r\nContent-Length: 4\r\nConnection: close\r\n\r\ndemo');
const targets=[
  ['127.0.0.2',18443],[local,443],[local,5432],[local,6543],
  [local,dnsPort,framed(dnsQuery),framed(dnsAnswer)],
  [dummy,httpPort,request,response],[dummy,18443,request,response]
];

// Require the entire fixed message and EOF independent of TCP segmentation.
function exact(stream, bytes, done) {
  let offset=0;
  stream.on('data',chunk=>{
    assert.ok(chunk.equals(bytes.subarray(offset,offset+chunk.length)));
    offset+=chunk.length;
  });
  stream.once('end',()=>{
    assert.equal(offset,bytes.length);
    done();
  });
}

async function listener([host,port,query=Buffer.alloc(0),reply=Buffer.alloc(0)], index) {
  const addr={host,port,family:4};
  const source=host===dummy ? dummy : local;
  let expectedPort=0, arrivals=0;
  const server=net.createServer({allowHalfOpen:true},socket=>{
    assert.ok(expectedPort && socket.remotePort===expectedPort);
    assert.equal(socket.remoteAddress,source);
    assert.equal(socket.localAddress,host);
    assert.equal(socket.localPort,port);
    expectedPort=0;
    ++arrivals;
    exact(socket,query,()=>socket.end(reply));
  });
  server.listen(addr);
  await once(server,'listening');
  async function control(n) {
    assert.ok(server.listening && !expectedPort && arrivals===n-1);
    expectedPort=19443+2*index+(n-1);
    const client=net.createConnection({...addr,localAddress:source,localPort:expectedPort});
    const closed=once(client,'close');
    let verified=false;
    exact(client,reply,()=>{ verified=true; });
    client.end(query);
    await closed;
    assert.ok(verified && !expectedPort && arrivals===n);
  }
  return {
    control,
    quiet() { assert.ok(server.listening && arrivals===1 && !expectedPort); },
    async finish() {
      const closed=once(server,'close');
      server.close();
      await closed;
      assert.equal(arrivals,2);
    }
  };
}

async function udpListener() {
  let expectedPort=0, arrivals=0;
  const server=dgram.createSocket('udp4');
  server.on('message',(message,peer)=>{
    assert.ok(expectedPort && peer.port===expectedPort && peer.address===local);
    assert.ok(message.equals(dnsQuery));
    expectedPort=0;
    ++arrivals;
    server.send(dnsAnswer,peer.port,local);
  });
  server.bind(dnsPort,local);
  await once(server,'listening');
  return {
    async control(n) {
      assert.ok(!expectedPort && arrivals===n-1);
      expectedPort=19443+2*targets.length+(n-1);
      const client=dgram.createSocket('udp4');
      client.bind(expectedPort,local);
      await once(client,'listening');
      const received=once(client,'message');
      client.send(dnsQuery,dnsPort,local);
      const [reply,peer]=await received;
      assert.ok(reply.equals(dnsAnswer) && peer.address===local && peer.port===dnsPort);
      assert.ok(!expectedPort && arrivals===n);
      const closed=once(client,'close');
      client.close();
      await closed;
    },
    quiet() { assert.ok(server.address().port===dnsPort && arrivals===1 && !expectedPort); },
    async finish() {
      const closed=once(server,'close');
      server.close();
      await closed;
      assert.equal(arrivals,2);
    }
  };
}

const listeners=await Promise.all(targets.map(listener));
listeners.push(await udpListener());
for(const service of listeners) await service.control(1);
console.log('CANARY_READY targets=8 controls=8');
let checked=false, probes=0;
for await(const chunk of process.stdin) {
  assert.equal(chunk.length,1);
  for(const service of listeners) service.quiet();
  if(!checked && chunk.toString()==='P') {
    await probe();
    console.log('CANARY_DENIED '+(++probes));
    continue;
  }
  if(!checked && chunk.toString()==='?') {
    console.log('CANARY_QUIET probes='+probes);
    checked=true;
    continue;
  }
  assert.ok(checked && chunk.toString()==='F');
  for(const service of listeners) await service.control(2);
  for(const service of listeners) await service.finish();
  process.stdout.write('CANARY_PASS targets=8 controls=16 arrivals_in_window=0 dns_tcp=2 dns_udp=2 metadata_http=4\n',()=>process.exit(0));
  await new Promise(()=>{});
}
process.exit(54);
