// Loopback control listeners only. The test database never listens on TCP.
// Prove these ports work before and after the role window; reject extra arrivals.
import net from 'node:net';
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
const local='127.0.0.1';
const targets=[['127.0.0.2',18443],[local,443],[local,5432],[local,6543]];

async function listener([host,port], index) {
  const addr={host,port,family:4};
  let expectedPort=0, arrivals=0;
  const server=net.createServer(socket=>{
    assert.ok(expectedPort && socket.remotePort===expectedPort);
    assert.equal(socket.remoteAddress,local);
    assert.equal(socket.localAddress,host);
    assert.equal(socket.localPort,port);
    expectedPort=0;
    ++arrivals;
    socket.on('data',()=>process.exit(53));
    socket.end();
  });
  server.listen(addr);
  await once(server,'listening');
  async function control(n) {
    assert.ok(server.listening && !expectedPort && arrivals===n-1);
    expectedPort=19443+2*index+(n-1);
    const client=net.createConnection({...addr,localAddress:local,localPort:expectedPort});
    const closed=once(client,'close');
    client.resume();
    await closed;
    assert.ok(!expectedPort && arrivals===n);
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

const listeners=await Promise.all(targets.map(listener));
for(const service of listeners) await service.control(1);
console.log('CANARY_READY targets=4 controls=4');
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
  process.stdout.write('CANARY_PASS targets=4 controls=8 arrivals_in_window=0\n',()=>process.exit(0));
  await new Promise(()=>{});
}
process.exit(54);
