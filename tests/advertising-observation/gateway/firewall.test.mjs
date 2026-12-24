import test, {before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {request} from 'node:https';
import {join} from 'node:path';
import {checkServerIdentity} from 'node:tls';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {prepareAnalyzer} from './analyzer.mjs';
import {singleConnection} from './connection.mjs';
import {approvedSocket} from './localTLS.mjs';
import {startOrigin} from './origin.mjs';

const {id,lease} = fixture;
const binding = {reviewId:id(1),reviewVersion:id(2),draftRevision:id(3),checkId:id(4)};
let origin;
before(async () => {origin = await startOrigin();});
after(async () => origin?.close());

function broker({signal = new AbortController().signal, read, plan = lease()} = {}) {
  const events = [];
  const step = singleConnection(origin.port,binding,{
    async take() {events.push('take');return plan;},
    async read(key) {
      events.push('read');
      if (key !== plan.reservationId) return null;
      return read ? read(events.length - 1,plan) : plan;
    },
  },signal);
  return {step,events};
}

async function acquire(step) {
  assert.equal((await step('take')).socket,undefined);
  assert.equal((await step('read')).socket,undefined);
  return (await step('read')).socket;
}

test('no filter means no readiness or claim, even with a working HTML inspector', {timeout:14000}, async () => {
  const build = prepareAnalyzer(); // Deliberately omit the separate gateway filter.
  const messages = [];
  let child;
  try {
    child = fork(join(import.meta.dirname,'process.mjs'),[],{
      cwd:build.directory,env:{LANG:'C',TZ:'UTC'},stdio:['ignore','ignore','ignore','ipc'],
      execArgv:['--jitless','--single-threaded','--min-semi-space-size=16','--max-semi-space-size=16'],
      timeout:10000,killSignal:'SIGKILL',
    });
    child.on('message',message => messages.push(message));
    child.send({directory:build.directory,port:origin.port,cert:origin.cert.toString('ascii'),binding});
    assert.deepEqual(await once(child,'close'),[0,null]);
    assert.deepEqual(messages,[{reason:'observation_failed',redirectCount:0,publishable:false,canNavigate:false}]);
    assert.equal(origin.connections,0);
  } finally {
    if (child && child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
    build.remove();
  }
});

test('the broker accepts neither a destination argument nor a claim replay', async () => {
  for (const command of ['connect','read',{action:'take',port:origin.port},'https://shop.example.com/offer']) {
    const {step,events} = broker();
    await assert.rejects(step(command),/invalid_broker_order/);
    assert.deepEqual(events,[]);
  }
  const {step,events} = broker();
  await step('take');
  await assert.rejects(step('take'),/invalid_broker_order/);
  assert.deepEqual(events,['take']);
  assert.equal(origin.connections,0);
});

test('changed second confirmation, other check or cancellation never crosses the dial boundary', async () => {
  const stale = broker({read:(n,plan) => n===2 ? {...plan,reservationId:id(77)} : plan});
  assert.equal(await acquire(stale.step),undefined);
  await assert.rejects(stale.step('read'),/invalid_broker_order/);
  const mismatch = lease();
  mismatch.lookup.check.id = id(88);
  assert.equal((await broker({plan:mismatch}).step('take')).plan,null);
  const stop = new AbortController();
  const aborted = broker({signal:stop.signal,read:(n,plan) => {
    if (n === 2) stop.abort();
    return plan;
  }});
  assert.equal(await acquire(aborted.step),undefined);
  assert.equal(origin.connections,0);
});

test('one connected descriptor, even when two reads race and the result is discarded', async () => {
  const {step} = broker();
  await step('take');
  await step('read');
  const first = step('read');
  await assert.rejects(step('read'),/invalid_broker_order/);
  const {socket} = await first;
  assert.equal(socket.remotePort,origin.port);
  socket.destroy();
  assert.equal((await step('read')).socket,undefined);
  assert.equal((await step('read')).socket,undefined);
  await assert.rejects(step('read'),/invalid_broker_order/);
  assert.equal(origin.connections,1);
  assert.equal(origin.received.length,0);
});

test('missing, foreign and repeated handoffs cannot create a usable alternative',async () => {
  const second = await startOrigin();
  const channel = approvedSocket(origin.port,origin.cert.toString('ascii'));
  const other = approvedSocket(second.port,second.cert.toString('ascii'));
  try {
    assert.throws(() => channel.accept(),/invalid_socket_use/);
    const late = await acquire(broker().step);
    assert.throws(() => channel.accept(late),/invalid_socket_use/);
    assert.ok(late.destroyed);
    const socket = await acquire(broker().step);
    assert.throws(() => other.accept(socket),/invalid_socket_use/);
    assert.ok(socket.destroyed);
    const good = await acquire(broker().step);
    const single = approvedSocket(origin.port,origin.cert.toString('ascii'));
    try {
      single.accept(good);
      assert.throws(() => single.accept(good),/invalid_socket_use/);
      assert.ok(good.destroyed);
    } finally {single.close();}
    assert.equal(second.connections,0);
    assert.equal(origin.received.length,0);
  } finally {channel.close();other.close();await second.close();}
});

test('late cancellation destroys an undelivered socket without reissuing it',async () => {
  const control = new AbortController();
  const {step} = broker({signal:control.signal});
  const socket = await acquire(step);
  const closed = new Promise(resolve => socket.once('close',resolve));
  control.abort();
  await closed;
  assert.ok(socket.destroyed);
  await assert.rejects(step('read'),/invalid_broker_order/);
  assert.equal(origin.received.length,0);
});

test('a different certificate for the same name fails before the HTTP request', {timeout:9000}, async () => {
  const other = await startOrigin();
  const channel = approvedSocket(origin.port,other.cert.toString('ascii'));
  const count = origin.connections;
  try {
    channel.accept(await acquire(broker().step));
    const req = request({hostname:'127.0.0.1',port:origin.port,servername:'shop.example.com',
      path:'/offer',agent:channel.agent,checkServerIdentity,rejectUnauthorized:true,
      signal:AbortSignal.timeout(3000)});
    req.end();
    const [error] = await once(req,'error');
    assert.equal(error.message,'local_tls_failed');
    assert.equal(origin.received.length,0);
    assert.equal(origin.connections,count+1);
    assert.equal(other.connections,0);
  } finally {channel.close();await other.close();}
});
