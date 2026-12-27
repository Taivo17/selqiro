import test from 'node:test';
import assert from 'node:assert/strict';
import {admin as reviewer,ids,U,invoke,claimLink,finishLink,noMatch,readLink} from '../../advertising-review-hardening/sql/fixture.mjs';
import {approvedObservation,observationDatabase} from '../sql/fixture.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {redirectBudget} from './redirectBudget.mjs';
import {targetHash} from './redirectProvider.mjs';

const admin = {mode:'admin'};
const business = {user:ids.businessUser,identity:ids.businessIdentity};

async function setup(t) {
  const db = await observationDatabase();
  t.after(() => db.close());
  const slots = await redirectBudget(db);
  const old = await approvedObservation(db,fixture.next,business);
  const review = {id:old[2],version:old[3]};
  const read = async () => (await readLink(db,review,business)).check;
  const prior = await read();
  assert.equal(prior.result.verdict,'no_known_threats');
  const copy = await claimLink(db,review,business);
  assert.equal(copy.job.source,'cache');
  const root = await approvedObservation(db,fixture.first);
  const parent = (await invoke(db,'observation_take',root)).reservationId;
  // Simulate elapsed admission time, without expiring the clean result.
  await db.query('UPDATE advertising_link_safety_private.jobs SET created_at=created_at-61000 WHERE id=$1',[prior.id]);
  const elapse = async () => {
    const changed = await db.query(`
      UPDATE advertising_observation_private.lookup_window SET retry_at=1
      WHERE destination_sha256=$1 AND pending IS NULL AND started_at IS NULL
    `,[targetHash]);
    assert.equal(changed.rowCount,1);
  };
  await elapse();
  const check = await slots.reserve(parent);
  assert.ok(check);
  assert.equal(await slots.begin(parent,check),true);
  const warnUntil = Date.now()+180000;
  const settle = () => slots.finish(parent,check,'threat',60000,warnUntil);
  const usage = async () => (await db.query(`
    SELECT reservations AS used,(SELECT sum(used)::int FROM advertising_observation_private.account_usage) AS attributed
    FROM advertising_link_safety_private.lookup_budget WHERE singleton
  `)).rows[0];
  const window = async () => (await db.query(`
    SELECT retry_at::text AS until,pending IS NOT NULL AS pending,started_at IS NOT NULL AS started
    FROM advertising_observation_private.lookup_window WHERE destination_sha256=$1
  `,[targetHash])).rows[0];
  const reread = () => invoke(db,'observation_read',[...root,parent]);
  return {db,slots,read,review,prior,copy:copy.job,parent,check,warnUntil,settle,elapse,usage,window,reread};
}

function stale(job) {
  assert.equal(job.state,'stale');
  assert.equal(job.error,'stale');
  assert.equal(job.result,null);
}

test('a saved warning blocks ordinary claims after expiry and old receipts stay stale after recovery',async t => {
  const {db,slots,read,review,prior,copy,parent,check,warnUntil,settle,elapse,usage,window,reread} = await setup(t);
  const limited = {outcome:'limited',job:null};
  const replay = async (held=true) => {
    for (const actor of [{...admin,requestId:prior.id},{...business,requestId:copy.id}]) {
      const result = await claimLink(db,review,actor);
      if (held) assert.deepEqual(result,limited);
      else stale(result.job);
    }
    stale(await finishLink(db,review,prior,{...admin,result:prior.result}));
  };
  assert.equal(await settle(),true);
  assert.equal(await settle(),false);
  assert.equal(await slots.finish(parent,check,'clear'),false);
  assert.deepEqual(await window(),{until:String(warnUntil),pending:false,started:false});
  assert.equal((await reread()).reservationId,parent);
  stale(await read());
  await replay();
  assert.deepEqual(await claimLink(db,review,business),{outcome:'limited',job:null});
  assert.deepEqual(await usage(),{used:3,attributed:3});
  await elapse();
  stale(await read());
  await replay();
  // This low-level reservation has no route witness. Only the direct
  // review's independent recovery can discharge it after the warning.
  const elapsed = await db.query(`
    UPDATE advertising_observation_private.destination_hold SET recover_after=1,warning_until=1
    WHERE destination_sha256=$1 AND warning_until=$2 AND recover_after>=$2
  `,[targetHash,warnUntil]);
  assert.equal(elapsed.rowCount,1);
  assert.deepEqual(await claimLink(db,review,business),limited);
  const scope = [reviewer.user,reviewer.identity,review.id,review.version];
  const fresh = await invoke(db,'observation_recheck',[...scope,U(999)]);
  assert.equal(fresh.outcome,'claimed');
  assert.equal(fresh.job.source,'lookup');
  assert.equal(fresh.job.state,'running');
  stale(await finishLink(db,review,fresh.job,{...admin,result:noMatch()}));
  stale(await read());
  assert.deepEqual(await claimLink(db,review,business),limited);
  assert.equal(await invoke(db,'observation_confirm',[...scope,fresh.job.id]),true);
  await replay(false);
  assert.equal((await read()).id,fresh.job.id);
  assert.equal((await read()).result.verdict,'no_known_threats');
  assert.deepEqual(await usage(),{used:4,attributed:4});
});

test('a later warning revokes a specific grant once without spending or cancelling an unrelated pause',async t => {
  const {db,slots,read,parent,check,warnUntil,window,usage} = await setup(t);
  assert.equal(await slots.finish(parent,check,'clear'),true);
  const grant = await slots.claim(parent,check);
  const active = () => slots.active(parent,check,grant);
  assert.equal(await active(),true);
  await db.exec(`SELECT advertising_link_safety_private.backoff(
    floor(extract(epoch FROM clock_timestamp())*1000)::bigint,180000)`);
  const pause = async () => (await db.query('SELECT * FROM advertising_link_safety_private.provider_state')).rows;
  const paused = await pause();
  assert.equal(await slots.warn(parent,check,Date.now()-1),false);
  assert.equal(await slots.warn(fixture.id(100),check,warnUntil),false);
  assert.equal(await slots.warn(parent,fixture.id(101),warnUntil),false);
  assert.equal(await active(),true);
  assert.equal((await read()).result.verdict,'no_known_threats');
  assert.equal(await slots.beginRead(parent,check),true);
  assert.equal(await active(),false);
  assert.equal(await slots.warn(parent,check,warnUntil),true);
  assert.equal(await active(),false);
  assert.equal(await slots.warn(parent,check,warnUntil+1),false);
  assert.deepEqual(await window(),{until:String(warnUntil),pending:false,started:false});
  stale(await read());
  assert.deepEqual(await pause(),paused);
  assert.deepEqual(await usage(),{used:3,attributed:3});
});

test('a bound warning after parent deletion still retires old evidence, never a foreign reply',async t => {
  const {db,slots,read,parent,warnUntil,settle,window,usage} = await setup(t);
  const before = await window();
  await db.query('DELETE FROM advertising_observation_private.reservations WHERE reservation_id=$1',[parent]);
  assert.equal(await slots.finish(parent,fixture.id(201),'threat',60000,warnUntil),false);
  assert.deepEqual(await window(),before);
  stale(await read());
  assert.equal(await settle(),true);
  stale(await read());
  assert.deepEqual(await window(),{until:String(warnUntil),pending:false,started:false});
  assert.deepEqual(await usage(),{used:3,attributed:3});
});

test('a skipped hold update rolls the warning back with the original block still in force',async t => {
  const {db,slots,parent,check,settle,read,review,window,usage} = await setup(t);
  const hold = async () => (await db.query(
    'SELECT * FROM advertising_observation_private.destination_hold WHERE destination_sha256=$1',[targetHash])).rows;
  const before = await hold();
  assert.equal(before.length,1);
  const previous = await window();
  await db.exec(`
    CREATE FUNCTION advertising_observation_private.skip_hold() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN RETURN NULL; END $$;
    CREATE TRIGGER skip_hold BEFORE UPDATE ON advertising_observation_private.destination_hold
      FOR EACH ROW EXECUTE FUNCTION advertising_observation_private.skip_hold();
  `);
  assert.equal(await settle(),false);
  assert.deepEqual(await hold(),before);
  assert.deepEqual(await window(),previous);
  assert.equal(await slots.finish(parent,check,'clear'),false);
  stale(await read());
  assert.deepEqual(await claimLink(db,review,business),{outcome:'limited',job:null});
  assert.deepEqual(await usage(),{used:3,attributed:3});
});

test('a skipped cache update cannot be reported as a successful settlement',async t => {
  const {db,slots,parent,check,settle,read,review,prior,copy,window,usage} = await setup(t);
  const before = await window();
  await db.exec(`
    CREATE FUNCTION advertising_observation_private.skip_copy() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN IF OLD.source='cache' THEN RETURN NULL; END IF; RETURN NEW; END $$;
    CREATE TRIGGER skip_copy BEFORE UPDATE ON advertising_link_safety_private.jobs
      FOR EACH ROW EXECUTE FUNCTION advertising_observation_private.skip_copy();
  `);
  assert.equal(await settle(),false);
  assert.deepEqual(await window(),before);
  const retained = await db.query(`
    SELECT 1 FROM advertising_link_safety_private.jobs WHERE destination_sha256=$1
      AND state='completed' AND result->>'verdict'='no_known_threats'
  `,[targetHash]);
  assert.equal(retained.rowCount,2);
  stale(await read());
  assert.equal(await slots.finish(parent,check,'clear'),false);
  assert.equal(await slots.ready(parent,check),false);
  stale(await finishLink(db,review,prior,{...admin,result:prior.result}));
  for (const actor of [business,{...admin,requestId:prior.id},{...business,requestId:copy.id}]) {
    assert.deepEqual(await claimLink(db,review,actor),{outcome:'limited',job:null});
  }
  assert.equal((await db.query('SELECT count(*)::int AS n FROM advertising_link_safety_private.jobs WHERE destination_sha256=$1',[targetHash])).rows[0].n,2);
  assert.deepEqual(await usage(),{used:3,attributed:3});
});

test('one target warning covers different owners and both caches while another path remains current',async t => {
  const db = await observationDatabase();
  t.after(() => db.close());
  const slots = await redirectBudget(db);
  const owners = [business,{user:ids.memberUser,identity:U(104)}];
  const reviews = [];
  for (const owner of owners) {
    const direct = await approvedObservation(db,fixture.next,owner);
    const review = {id:direct[2],version:direct[3]};
    assert.equal((await claimLink(db,review,owner)).job.source,'cache');
    reviews.push({review,owner});
    await db.query('UPDATE advertising_link_safety_private.jobs SET created_at=created_at-61000 WHERE id=$1',[direct[5]]);
    await db.query('UPDATE advertising_observation_private.lookup_window SET retry_at=1 WHERE destination_sha256=$1',[targetHash]);
  }
  const args = await approvedObservation(db,fixture.first);
  const root = await invoke(db,'observation_take',args);
  const parent = root.reservationId;
  const check = await slots.reserve(parent);
  assert.equal(await slots.begin(parent,check),true);
  assert.equal(await slots.finish(parent,check,'threat',60000,Date.now()+180000),true);
  for (const {review,owner} of reviews) {
    stale((await readLink(db,review,owner)).check);
    assert.deepEqual(await claimLink(db,review,owner),{outcome:'limited',job:null});
  }
  const revoked = await db.query(`
    SELECT 1 FROM advertising_link_safety_private.jobs WHERE destination_sha256=$1
      AND state='stale' AND result IS NULL AND error='stale'
  `,[targetHash]);
  assert.equal(revoked.rowCount,4);
  assert.deepEqual(await invoke(db,'observation_read',[...args,parent]),root);
});

test('deleting the parent during a reread cannot erase the binding for a verified correction',async t => {
  const {db,slots,read,parent,check,warnUntil,usage} = await setup(t);
  assert.equal(await slots.finish(parent,check,'clear'),true);
  const grant = await slots.claim(parent,check);
  assert.ok(grant);
  assert.equal(await slots.beginRead(parent,check),true);
  await db.query('DELETE FROM advertising_observation_private.reservations WHERE reservation_id=$1',[parent]);
  assert.equal(await slots.warn(parent,fixture.id(202),warnUntil),false);
  assert.equal(await slots.warn(parent,check,warnUntil),true);
  assert.equal(await slots.warn(parent,check,warnUntil+1),false);
  stale(await read());
  assert.equal(await slots.active(parent,check,grant),false);
  assert.deepEqual(await usage(),{used:3,attributed:3});
});

test('a late correction cannot cross into a newer lookup window',async t => {
  const {db,slots,read,review,parent,check,warnUntil,elapse} = await setup(t);
  assert.equal(await slots.finish(parent,check,'clear'),true);
  await elapse();
  assert.equal(await slots.beginRead(parent,check),false);
  assert.equal(await slots.warn(parent,check,warnUntil),false);
  // Remove the previous results so the next request must start a fresh job.
  await db.query('DELETE FROM advertising_link_safety_private.jobs WHERE destination_sha256=$1',[targetHash]);
  const fresh = await claimLink(db,review,business);
  assert.equal(fresh.outcome,'claimed');
  await finishLink(db,review,fresh.job,{...business,result:noMatch()});
  assert.equal(await slots.warn(parent,check,warnUntil),false);
  assert.equal((await read()).result.verdict,'no_known_threats');
});

test('expired correction cannot settle or release an armed check',async t => {
  const {slots,parent,check,read,window} = await setup(t);
  const before = await window();
  assert.equal(await slots.finish(parent,check,'threat',60000,Date.now()-1),false);
  assert.equal(await slots.finish(parent,check,'clear'),false);
  assert.deepEqual(await window(),before);
  stale(await read());
});
