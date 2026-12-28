// A loopback listener only. The test database never listens on TCP.
// Prove this port works before and after the role window; reject extra arrivals.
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
const addr={host:'127.0.0.1',port:5432,family:4};
let controls=0, client, testing=false;
const server=net.createServer(socket=>{
  assert.ok(testing && client && socket.remotePort===(testing==='before'?19443:19444));
  assert.equal(socket.remoteAddress,addr.host);
  assert.equal(++controls, testing==='before'?1:2);
  socket.on('data',()=>process.exit(53));
  socket.end();
});
async function control(stage,n) {
  testing=stage;
  client=net.createConnection({...addr,localAddress:addr.host,localPort:n===1?19443:19444});
  const closed=once(client,'close');
  client.resume();
  await closed;
  assert.equal(controls,n);
  testing=false;
  client=undefined;
}
server.listen(addr);
await once(server,'listening');
await control('before',1);
console.log('CANARY_READY');
let checked=false, probes=0;
for await(const chunk of process.stdin) {
  assert.equal(chunk.length,1);
  assert.ok(server.listening && !testing && controls===1);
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
  await control('after',2);
  server.close();
  await once(server,'close');
  process.stdout.write('CANARY_PASS controls=2 arrivals_in_window=0\n',()=>process.exit(0));
  await new Promise(()=>{});
}
process.exit(54);
