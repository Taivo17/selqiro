import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {openFixtureGateway} from './gateway.mjs';

const {lease,id} = fixture;
const binding = {reviewId:id(1), reviewVersion:id(2), draftRevision:id(3), checkId:id(4)};
const outcome = (reason,redirectCount=0) => ({reason,redirectCount,publishable:false,canNavigate:false});
const expectedRequest = {
  method:'GET', url:'/offer', sni:'shop.example.com',
  headers:{host:'shop.example.com',accept:'text/html','accept-encoding':'identity',
    'user-agent':'Selqiro-Advertisement-Review/1.0',connection:'close'},
};

let gateway;
before(async () => {gateway = await openFixtureGateway();});
after(async () => gateway?.close());

function run(name, {plan = lease(), read, signal, identity = binding} = {}) {
  gateway.serve(name);
  const offset = gateway.received.length;
  const connections = gateway.connections;
  const calls = [];
  const task = gateway.observe(identity, {
    async take() {
      calls.push('take');
      return plan;
    },
    async read(key) {
      calls.push('read');
      if (key !== plan.reservationId) return null;
      return read ? read(calls.length - 1, plan) : plan;
    },
  }, signal);
  return async (reason, requests, reads, redirectCount=0) => {
    const reply = await task;
    assert.deepEqual(reply, outcome(reason,redirectCount));
    assert.deepEqual(calls, ['take', ...Array(reads).fill('read')]);
    assert.deepEqual(gateway.received.slice(offset), requests ? [expectedRequest] : []);
    assert.equal(gateway.connections - connections, requests);
  };
}

for (const [name, reason] of Object.entries({
  plain:'manual_review_required', active:'active_content', meta:'html_redirect',
  exact:'manual_review_required', framedExact:'manual_review_required',
})) {
  test('a single HTTPS response reaches the isolated analyzer: '+name, {timeout:15000}, async () => {
    await run(name)(reason,1,4);
  });
}

for (const [name, reason] of Object.entries({
  sameOrigin:'redirect_checks_required', crossOrigin:'origin_changed', loop:'redirect_loop',
  large:'response_rejected', chunkedLarge:'response_rejected', tooManyBytes:'response_rejected',
  framedOver:'response_rejected', ambiguous:'response_rejected', bigHeader:'response_rejected',
  cut:'response_rejected', stall:'response_rejected',
})) {
  test('no second hop, retry or HTML dispatch: '+name, {timeout:15000}, async () => {
    await run(name)(reason,1,3,name === 'sameOrigin' ? 1 : 0);
  });
}

test('the broker never forwards a different endpoint, a redirect plan or an invalid lease', async () => {
  for (const change of [
    plan => {plan.saved.destinationUrl = plan.checkedDestinationUrl = fixture.next;},
    plan => {plan.expiresAt = Date.now() - 1;},
    plan => {plan.saved.reviewVersion = id(7);},
    plan => {plan.lookup.check.result = fixture.threat(plan.issuedAt-1);},
    plan => {plan.redirects = lease([fixture.next]).redirects;},
  ]) {
    const plan = lease();
    change(plan);
    await run('plain',{plan})('reservation_required',0,0);
  }
  await run('plain',{identity:{...binding,checkId:id(99)}})('reservation_required',0,0);
});

test('authorization is rechecked before resolution, before TLS, before HTML and after analysis', async () => {
  for (let stop = 1; stop <= 4; stop++) {
    await run('plain',{read:(n,plan) => n === stop ? null : plan})('authority_changed',stop > 2 ? 1 : 0,stop);
  }
});

test('a caller cannot supply a URL or attach a second operation', async () => {
  const before = gateway.connections;
  const extra = {...binding,target:fixture.next};
  let claims = 0;
  const result = await gateway.observe(extra,{take:async () => {claims++;return lease();}});
  assert.deepEqual(result, outcome('reservation_required'));
  assert.equal(claims,0);
  assert.equal(gateway.connections,before);
});

test('cancellation while waiting for an HTTP body does not retry', {timeout:10000}, async () => {
  const prior = gateway.received.length;
  const controller = new AbortController();
  const finish = run('stall',{signal:controller.signal});
  const deadline = performance.now() + 5000;
  while (gateway.received.length === prior && performance.now()<deadline) await delay(15);
  controller.abort();
  await finish('interrupted',1,2);
});
