import test from 'node:test';
import assert from 'node:assert/strict';
import helpers from '../../helpers/jobs-public-loader.cjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';

const dir = 'src/server/advertising-destination/';
const {redirectObservationAuthority,redirectTarget,readRedirectResult} = helpers.loader()(dir+'redirectAuthority.ts');
const {id,lease,clear,threat,next} = fixture;
const result = (reason,redirectCount=0) => ({reason,redirectCount,publishable:false,canNavigate:false});

function sample() {
  const parent = lease();
  const observedAt = parent.issuedAt + 500;
  const witness = {parent,observedAt,status:302,location:'/final'};
  const proof = {...lease([next]).redirects[0],result:clear(observedAt+1)};
  const plan = {...structuredClone(parent),reservationId:id(13),issuedAt:observedAt+2,redirects:[proof]};
  const grant = {parentReservationId:parent.reservationId,observedAt,status:302,plan};
  return {witness,grant,plan,proof};
}

test('invalid or stale first responses never ask the issuer for a second connection',async () => {
  let calls = 0;
  for (const change of [
    w => {w.parent.expiresAt = Date.now();},
    w => {w.parent.expiresAt = w.parent.issuedAt+60001;},
    w => {w.observedAt = w.parent.issuedAt-1;},
    w => {w.parent.lookup.check.source = 'cache';},
    w => {w.parent = lease([next]);},
    w => {w.status = 200;},
    w => {w.location = 'https://other.example.com/final';},
    w => {w.location = '/offer#again';},
    w => {w.location = '/final?token=synthetic';},
  ]) {
    const {witness} = sample();
    change(witness);
    const authority = redirectObservationAuthority(witness,{take() {calls++;}});
    assert.equal(await authority.take(new AbortController().signal),null,String(change));
  }
  assert.equal(calls,0);
});

test('the independent result must cover the exact new URL after the witnessed redirect',() => {
  const {witness,proof} = sample();
  const now = Date.now();
  const step = redirectTarget(witness,now);
  assert.deepEqual(readRedirectResult(step,proof,now),proof);
  const flagged = {...proof,result:threat(witness.observedAt+1)};
  assert.deepEqual(readRedirectResult(step,flagged,now),flagged);
  for (const patch of [
    {result:clear(witness.observedAt-1)}, {result:clear(now+1)},
    {result:{...proof.result,threatTypes:['MALWARE']}}, {result:witness.parent.lookup.check.result},
    {checkId:proof.fromCheckId}, {checkId:witness.parent.reservationId}, {fromCheckId:id(88)},
    {policyVersion:'unknown'}, {destinationUrl:next+'?'}, {destinationUrl:next+'#again'},
  ]) assert.equal(readRedirectResult(step,{...proof,...patch},now),null,JSON.stringify(patch));
  assert.equal(readRedirectResult(step,proof,witness.parent.expiresAt),null);
});

test('a grant cannot replace its parent, extend expiry, reuse IDs or supply a different proof',async () => {
  for (const change of [
    ({grant}) => {grant.parentReservationId = id(44);},
    ({grant}) => {grant.observedAt--;},
    ({grant}) => {grant.status = 307;},
    ({plan}) => {plan.saved.reviewVersion = plan.lookup.reviewVersion = id(25);},
    ({plan}) => {plan.lookup.check.createdAt--;},
    ({plan}) => {plan.expiresAt++;},
    ({plan}) => {plan.expiresAt = Date.now();},
    ({plan,proof}) => {plan.issuedAt = proof.result.checkedAt-1;},
    ({plan,grant}) => {plan.reservationId = grant.parentReservationId;},
    ({plan,proof}) => {plan.reservationId = proof.checkId;},
    ({plan,proof}) => {plan.reservationId = proof.fromCheckId;},
    ({plan}) => {plan.redirects = [];},
    ({proof}) => {proof.destinationUrl = next+'?other';},
    ({proof}) => {proof.result = threat(proof.result.checkedAt);},
    ({plan,proof}) => {plan.redirects.push({...proof,checkId:id(7),fromCheckId:proof.checkId,destinationUrl:next+'/more'});},
  ]) {
    const data = sample();
    change(data);
    const auth = redirectObservationAuthority(data.witness,{take:async () => data.grant});
    assert.equal(await auth.take(new AbortController().signal),null,String(change));
  }
});

test('expired, missing or changed rereads cannot be revived by replaying the old response',async () => {
  for (const change of [g => {g.plan.expiresAt--;},g => {g.plan.expiresAt = Date.now();},() => null]) {
    const {witness,grant,plan} = sample();
    const copy = structuredClone(grant);
    const altered = change(copy) === null ? null : copy;
    let reads = 0;
    const auth = redirectObservationAuthority(witness,{
      take:async () => grant,
      read:async () => ++reads === 1 ? altered : grant,
    });
    const signal = new AbortController().signal;
    assert.deepEqual(await auth.take(signal),plan);
    assert.equal(await auth.read(witness.parent.reservationId,signal),null);
    assert.equal(reads,0);
    assert.equal(await auth.read(plan.reservationId,signal),null);
    assert.equal(await auth.read(plan.reservationId,signal),null);
    assert.equal(await auth.take(signal),null);
    assert.equal(reads,1);
  }
});

test('cancelling the original owner interrupts an outstanding read with an independent signal', {timeout:2000},async () => {
  const {witness,grant,plan} = sample();
  const pending = Promise.withResolvers();
  let reads = 0;
  const auth = redirectObservationAuthority(witness,{take:async () => grant,read:() => {reads++;return pending.promise;}});
  const owner = new AbortController();
  const reader = new AbortController().signal;
  assert.deepEqual(await auth.take(owner.signal),plan);
  const waiting = auth.read(plan.reservationId,reader);
  assert.equal(await auth.read(plan.reservationId,reader),null);
  owner.abort();
  assert.equal(await waiting,null);
  pending.resolve(grant);
  assert.equal(await auth.read(plan.reservationId,reader),null);
  assert.equal(reads,1);
});

const before = ['take','read','resolve:shop.example.com','read','GET '+next];
function scenario({location,lose=false,revoke,assessment='manual_review_required'}={}) {
  const {witness,grant,plan} = sample();
  const events = [];
  let reads = 0;
  const load = helpers.loader({
    [dir+'network.ts']:{resolvePublicAddress:async host => {events.push('resolve:'+host);return {};}},
    [dir+'exchange.ts']:{
      exchangePinnedPage() {events.push('inline');throw Error('inline forbidden');},
      async exchangeForAnalyzer(target,pin,signal,dispatch) {
        events.push('GET '+target);
        if (location) return {kind:'redirect',status:302,location};
        const reason = await dispatch(Buffer.from('<html></html>'),signal);
        return reason ? {kind:'page',assessment:reason} : {kind:'rejected'};
      },
    },
  });
  const run = load(dir+'observe.ts').createRedirectGateway(witness,{
    async take() {events.push('take');if (lose) throw Error('reply_lost');return grant;},
    async read(key) {
      events.push(key === plan.reservationId ? 'read' : 'wrong key');
      return ++reads === revoke ? null : grant;
    },
  },assessment === false ? undefined : async () => {events.push('analyze');return assessment;});
  return {run,events};
}

test('one continuation under concurrent callers, no replay of the original request',async () => {
  const {run,events} = scenario();
  const denied = result('reservation_required');
  assert.deepEqual(await Promise.all([run(),run()]),[result('manual_review_required',1),denied]);
  assert.deepEqual(await run(),denied);
  assert.deepEqual(events,[...before,'read','analyze','read']);
});

test('revocation stops the next phase and invalidates a late analyzer result',async () => {
  const expected = [...before,'read','analyze','read'];
  for (const [revoke,end] of [[1,2],[2,4],[3,6],[4,8]]) {
    const {run,events} = scenario({revoke});
    assert.deepEqual(await run(),result('authority_changed',1));
    assert.deepEqual(events,expected.slice(0,end));
  }
});

test('another redirect requires another check, preserving the original URL in loop detection',async () => {
  for (const [location,reason,count] of [
    ['/third','redirect_checks_required',2],['/offer#again','redirect_loop',1],['/final','redirect_loop',1],
  ]) {
    const {run,events} = scenario({location});
    assert.deepEqual(await run(),result(reason,count));
    assert.deepEqual(events,[...before,'read']);
  }
});

test('lost grant or analyzer failure never permits retry or inline processing',async () => {
  const denied = result('reservation_required');
  for (const [options,reply,expected] of [
    [{lose:true},denied,['take']], [{assessment:false},denied,[]],
    [{assessment:null},result('response_rejected',1),[...before,'read','analyze','read']],
  ]) {
    const {run,events} = scenario(options);
    assert.deepEqual(await run(),reply);
    assert.deepEqual(await run(),denied);
    assert.deepEqual(events,expected);
  }
});
