'use strict';
// In-memory issuer only. No DNS, HTTP, database, or external credentials.
const test = require('node:test');
const assert = require('node:assert/strict');
const {getEventListeners} = require('node:events');
const {loader, deferred} = require('../helpers/jobs-public-loader.cjs');
const {lease, id, first, next, threat, clear, AD_LINK_SAFETY_NO_MATCH_TTL_MS} = require('./lease-fixture.cjs');
const {directObservationAuthority} = loader()('src/server/advertising-destination/directAuthority.ts');
const binding = () => ({reviewId:id(1), reviewVersion:id(2), draftRevision:id(3), checkId:id(4)});
const controller = () => new AbortController();
const rid = id(12);

function fixture({expected=binding(), plan=lease(), take, read}={}) {
  const events = [];
  const authority = directObservationAuthority(expected, {
    async take(signal) {
      events.push(['take',signal]);
      return take ? take(signal) : plan;
    },
    async read(key,signal) {
      events.push(['read',key,signal]);
      return read ? read(key,signal) : structuredClone(plan);
    },
  });
  return {events, authority, plan};
}

test('copy the exact binding and require a fresh read of the same reservation every time', async () => {
  const expected = binding();
  const {authority:a, events, plan} = fixture({expected});
  expected.checkId = id(90);
  const {signal} = controller();
  assert.equal(await a.read(rid,signal), null);
  const accepted = await a.take(signal);
  assert.deepEqual(accepted, plan);
  assert.ok(Object.isFrozen(a) && Object.isFrozen(accepted.saved));
  assert.equal(await a.read(id(90),signal), null);
  assert.equal(await a.take(signal), null);
  for (let n=0; n<2; n++) {
    const current = await a.read(rid,signal);
    assert.deepEqual(current,accepted);
    assert.notEqual(current,accepted);
  }
  assert.deepEqual(events,[['take',signal],['read',rid,signal],['read',rid,signal]]);
  assert.equal(getEventListeners(signal,'abort').length,0);
});

test('reject malformed or extra binding fields locally and unrelated UUIDs on take', async () => {
  const {signal} = controller();
  for (const expected of [null, {}, {...binding(),destinationUrl:first}, {...binding(),actor:'admin'},
    ...Object.keys(binding()).map(key => ({...binding(),[key]:'bad id'}))]) {
    const {events,authority:a} = fixture({expected});
    assert.equal(await a.take(signal),null);
    assert.deepEqual(events,[]);
  }
  for (const key of Object.keys(binding())) {
    const {events,authority:a} = fixture({expected:{...binding(),[key]:id(95)}});
    assert.equal(await a.take(signal),null);
    assert.equal(await a.read(rid,signal),null);
    assert.deepEqual(events,[['take',signal]]);
  }
});

test('accept only fresh direct lookup evidence without redirects, cache, or changed targets', async () => {
  const {signal} = controller();
  for (const mutate of [s=>s.lookup.check.source='cache', s=>s.redirects=lease([next]).redirects,
    s=>s.lookup.check.result=threat(s.lookup.check.createdAt),
    s=>s.lookup.check.result=clear(Date.now()-AD_LINK_SAFETY_NO_MATCH_TTL_MS),
    s=>s.expiresAt=Date.now(), s=>s.checkedDestinationUrl=next, s=>s.lookup.configured=false,
    s=>s.lookup.check=null, s=>s.saved.destinationUrl=s.checkedDestinationUrl=first+'?token=private']) {
    const plan = lease();
    mutate(plan);
    const {events,authority:a} = fixture({plan});
    assert.equal(await a.take(signal),null);
    assert.equal(await a.take(signal),null);
    assert.equal(await a.read(rid,signal),null);
    assert.deepEqual(events,[['take',signal]]);
  }
});

test('direct leases must end within one minute and within the original Lookup lifetime', async () => {
  const {signal} = controller();
  const valid = lease();
  valid.expiresAt = valid.issuedAt + 60000;
  assert.ok(await fixture({plan: valid}).authority.take(signal));
  assert.equal(await fixture({plan:{...valid,expiresAt:valid.expiresAt+1}}).authority.take(signal),null);
  const old = lease(), check = old.lookup.check;
  check.createdAt = check.finishedAt = old.expiresAt - 1000 - AD_LINK_SAFETY_NO_MATCH_TTL_MS;
  check.result = clear(check.createdAt);
  assert.equal(await fixture({plan: old}).authority.take(signal),null);
});

test('only one take may start and read cannot race ahead of the grant', async () => {
  const {signal} = controller(), paused = deferred();
  const {events,authority:a,plan} = fixture({take:()=>paused.promise});
  const firstTake = a.take(signal);
  assert.equal(await a.take(signal),null);
  assert.equal(await a.read(rid,signal),null);
  paused.resolve(plan);
  assert.deepEqual(await firstTake,plan);
  assert.deepEqual(events,[['take',signal]]);
});

test('rejected, lost or malformed claims are terminal with no fallback or exception detail', async () => {
  const {signal} = controller();
  for (const take of [()=>null, ()=>({}), ()=>{throw Error('lost '+first);}, ()=>Promise.reject(Error('failed'))]) {
    const {events,authority:a} = fixture({take});
    assert.equal(await a.take(signal),null);
    assert.equal(await a.take(signal),null);
    assert.equal(await a.read(rid,signal),null);
    assert.deepEqual(events,[['take',signal]]);
  }
});

test('a replaced or missing confirmation invalidates all further reads', async () => {
  const {signal} = controller();
  for (const mutate of [s=>s.reservationId=id(20), s=>s.expiresAt+=1, s=>s.lookup.check.id=id(50),
    s=>s.saved.destinationUrl=s.checkedDestinationUrl=next, s=>s.lookup.check.source='cache',
    s=>s.redirects=lease([next]).redirects, s=>s.lookup.check=null, ()=>{throw Error('lost');}]) {
    const plan = lease();
    const {events,authority:a} = fixture({plan,read:()=>{mutate(plan);return plan;}});
    assert.ok(await a.take(signal));
    assert.equal(await a.read(rid,signal),null);
    assert.equal(await a.read(rid,signal),null);
    assert.equal(await a.take(signal),null);
    assert.deepEqual(events,[['take',signal],['read',rid,signal]]);
  }
});

test('prior cancellation prevents dispatch and prevents replay with another signal', async () => {
  const {signal} = controller();
  const before = fixture();
  assert.equal(await before.authority.take(AbortSignal.abort()),null);
  assert.equal(await before.authority.take(signal),null);
  assert.deepEqual(before.events,[]);
  const taken = fixture(), owner = controller();
  assert.ok(await taken.authority.take(owner.signal));
  owner.abort();
  assert.equal(await taken.authority.read(rid,signal),null);
  assert.equal(taken.events.length,1);
});

test('cancel stalled take and read, release listeners, discard late grants', {timeout:3000}, async () => {
  for (const action of ['take','read']) {
    const ctl = controller(), paused = deferred();
    const {events,authority:a,plan} = fixture({[action]:()=>paused.promise});
    if (action==='read') assert.ok(await a.take(controller().signal));
    const pending = action==='take' ? a.take(ctl.signal) : a.read(rid,ctl.signal);
    ctl.abort();
    assert.equal(await pending,null);
    assert.equal(getEventListeners(ctl.signal,'abort').length,0);
    paused.resolve(plan);
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(await a.take(controller().signal),null);
    assert.equal(await a.read(rid,controller().signal),null);
    assert.equal(events.length,action==='take'?1:2);
  }
});
