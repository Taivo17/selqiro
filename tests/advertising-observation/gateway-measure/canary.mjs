// A loopback listener only. The test database never listens on TCP.
// Prove this port works before and after the role window; reject extra arrivals.
import net from 'node:net';
import { once } from 'node:events';
import { readdirSync } from 'node:fs';
import assert from 'node:assert/strict';

assert.equal(process.getuid(),12010);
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
let checked=false;
for await(const chunk of process.stdin) {
  assert.equal(chunk.length,1);
  if(!checked && chunk.toString()==='?') {
    assert.ok(server.listening && !testing && controls===1);
    console.log('CANARY_QUIET');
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
