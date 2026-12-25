import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {ids,U,fields,readyDraft,submitV2,invoke,claimLink,finishLink,noMatch}
  from '../../advertising-review-hardening/sql/fixture.mjs';
import {approvedObservation,observationDatabase} from '../sql/fixture.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {redirectBudget} from './redirectBudget.mjs';

const limited = {outcome:'limited',job:null};

async function direct(db,actor,destinationUrl) {
  const draft = await readyDraft(db,{...actor,creative:fields({destinationUrl})});
  const {review} = await submitV2(db,draft);
  const claim = () => claimLink(db,review,actor);
  const start = async () => {
    const {outcome,job} = await claim();
    assert.equal(outcome,'claimed');
    assert.equal(job.source,'lookup');
    return options => finishLink(db,review,job,{...actor,...options});
  };
  return {claim,start};
}

async function setup(t) {
  const db = await observationDatabase();
  t.after(() => db.close());
  const slots = await redirectBudget(db);
  const args = await approvedObservation(db,fixture.first);
  const {reservationId:parent} = await invoke(db,'observation_take',args);
  assert.ok(parent);
  // Two unrelated targets and actors distinguish an outage from the URL window.
  const a = await direct(db,{user:ids.businessUser,identity:ids.businessIdentity},'https://a.example.com/a');
  const b = await direct(db,{user:ids.memberUser,identity:U(104)},'https://b.example.com/b');
  async function cachedReads() {
    const review = {id:args[2],version:args[3]};
    const replay = await claimLink(db,review,{mode:'admin',requestId:args[5]});
    assert.equal(replay.outcome,'existing');
    assert.equal(replay.job.id,args[5]);
    const cached = await claimLink(db,review,{mode:'admin'});
    assert.equal(cached.outcome,'existing');
    assert.equal(cached.job.source,'cache');
  }
  return {db,slots,parent,a,b,cachedReads};
}

async function verify(db,used,failures,delay) {
  const {rows} = await db.query(`
    SELECT reservations AS used, failures,
      (SELECT coalesce(sum(used),0)::int FROM advertising_observation_private.account_usage) AS attributed,
      CASE WHEN blocked_until=0 THEN 0 ELSE (blocked_until-last_failure_at)::int END AS delay,
      blocked_until > floor(extract(epoch FROM clock_timestamp())*1000) AS paused
    FROM advertising_link_safety_private.lookup_budget
    CROSS JOIN advertising_link_safety_private.provider_state
  `);
  assert.deepEqual(rows,[{used,attributed:used,failures,delay,paused:delay>0}]);
}

// Model elapsed time only in this isolated service record. Preserve the failure
// count so the next failure still uses the shared exponential schedule.
const elapse = db => db.exec(`UPDATE advertising_link_safety_private.provider_state
  SET blocked_until=0,last_failure_at=last_failure_at-3600001`);

test('a direct outage blocks new work on both paths while cached reads remain free',async t => {
  const {db,slots,parent,a,b,cachedReads} = await setup(t);
  const finish = await a.start();
  await finish({error:'provider_failed',retryAfterMs:180000});
  assert.equal(await slots.reserve(parent),null);
  assert.deepEqual(await b.claim(),limited);
  await cachedReads();
  await verify(db,2,1,180000);
  await elapse(db);
  const key = await slots.reserve(parent);
  assert.equal(await slots.begin(parent,key),true);
  assert.equal(await slots.finish(parent,key,'clear'),true);
  await verify(db,3,0,0);
});

test('direct failure between reservation and dispatch stops the check without refunding it',async t => {
  const {db,slots,parent,a} = await setup(t);
  const finish = await a.start();
  const key = await slots.reserve(parent);
  assert.ok(key);
  await finish({error:'timeout'});
  assert.equal(await slots.begin(parent,key),false);
  assert.equal(await slots.finish(parent,key,'clear'),false);
  assert.equal(await slots.claim(parent,key),null);
  await verify(db,3,1,60000);
});

test('redirect failure pauses direct work once and a late direct success cannot reset it',async t => {
  const {db,slots,parent,a,b,cachedReads} = await setup(t);
  const finish = await a.start();
  const key = await slots.reserve(parent);
  assert.equal(await slots.finish(parent,key,'failed'),false);
  const compete = async run => {
    const results = await Promise.all([run(),run(),run()]);
    assert.deepEqual(results.sort(),[false,false,true]);
  };
  await compete(() => slots.begin(parent,key));
  assert.equal(await slots.finish(randomUUID(),key,'failed'),false);
  assert.equal(await slots.finish(parent,randomUUID(),'failed'),false);
  await compete(() => slots.finish(parent,key,'failed',300000));
  assert.equal(await slots.finish(parent,key,'clear'),false);
  assert.equal(await slots.claim(parent,key),null);
  await finish({result:noMatch()});
  assert.deepEqual(await b.claim(),limited);
  await cachedReads();
  await verify(db,3,1,300000);
  await elapse(db);
  const recovered = await b.start();
  await recovered({result:noMatch()});
  await verify(db,4,0,0);
});

test('a late successful redirect does not clear a newer direct outage',async t => {
  const {db,slots,parent,a,b} = await setup(t);
  const finish = await a.start();
  const key = await slots.reserve(parent);
  assert.equal(await slots.begin(parent,key),true);
  await finish({error:'provider_failed'});
  assert.equal(await slots.finish(parent,key,'clear'),true);
  assert.deepEqual(await b.claim(),limited);
  await verify(db,3,1,60000);
});

test('direct and redirect failures share one exponential schedule',async t => {
  const {db,slots,parent,a,b} = await setup(t);
  const finish = await a.start();
  await finish({error:'provider_failed'});
  await verify(db,2,1,60000);
  await elapse(db);
  const key = await slots.reserve(parent);
  assert.equal(await slots.begin(parent,key),true);
  assert.equal(await slots.finish(parent,key,'failed'),true);
  assert.deepEqual(await b.claim(),limited);
  await verify(db,3,2,120000);
});

test('caller interruption stops the redirect without manufacturing a provider outage',async t => {
  const {db,slots,parent,a} = await setup(t);
  const key = await slots.reserve(parent);
  assert.equal(await slots.begin(parent,key),true);
  assert.equal(await slots.finish(parent,key,'interrupted'),true);
  assert.equal(await slots.finish(parent,key,'failed'),false);
  assert.equal(await slots.claim(parent,key),null);
  assert.equal((await a.claim()).outcome,'claimed');
  await verify(db,3,0,0);
});

test('deleting a parent during a lookup does not hide an outage or let it be counted twice',async t => {
  const {db,slots,parent,a} = await setup(t);
  const key = await slots.reserve(parent);
  assert.equal(await slots.begin(parent,key),true);
  assert.equal(await slots.ready(parent,key),true);
  await db.query('DELETE FROM advertising_observation_private.reservations WHERE reservation_id=$1',[parent]);
  assert.equal(await slots.ready(parent,key),false);
  assert.equal(await slots.finish(parent,key,'failed'),true);
  assert.equal(await slots.finish(parent,key,'failed'),false);
  assert.deepEqual(await a.claim(),limited);
  await verify(db,2,1,60000);
});

test('missing provider state cannot authorize or spend a redirect lookup',async t => {
  const {db,slots,parent} = await setup(t);
  await db.exec('DELETE FROM advertising_link_safety_private.provider_state');
  assert.equal(await slots.reserve(parent),null);
  const {rows} = await db.query('SELECT reservations FROM advertising_link_safety_private.lookup_budget');
  assert.deepEqual(rows,[{reservations:1}]);
});
