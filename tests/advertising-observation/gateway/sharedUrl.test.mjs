import test from 'node:test';
import assert from 'node:assert/strict';
import {ids,U,fields,readyDraft,submitV2,invoke,claimLink,finishLink,noMatch,match}
  from '../../advertising-review-hardening/sql/fixture.mjs';
import {approvedObservation,observationDatabase} from '../sql/fixture.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {redirectBudget} from './redirectBudget.mjs';

const business = {user:ids.businessUser,identity:ids.businessIdentity};
const member = {user:ids.memberUser,identity:U(104)};
const limited = {outcome:'limited',job:null};

async function reviewAt(db,owner,destinationUrl) {
  const draft = await readyDraft(db,{...owner,creative:fields({destinationUrl})});
  const {review} = await submitV2(db,draft);
  assert.equal(review.status,'pending');
  return review;
}

async function setup(t) {
  const db = await observationDatabase();
  t.after(() => db.close());
  // The redirect belongs to the admin's completed lookup. The competing
  // direct check uses the business owner's account and a separate review.
  const args = await approvedObservation(db,fixture.first);
  const root = await invoke(db,'observation_take',args);
  assert.ok(root?.reservationId);
  const review = await reviewAt(db,business,fixture.next);
  return {db,parent:root.reservationId,direct:() => claimLink(db,review,business),review};
}

async function verify(db,used,redirects) {
  const {rows} = await db.query(`
    SELECT reservations AS used,
      (SELECT sum(used)::int FROM advertising_observation_private.account_usage) AS attributed,
      (SELECT count(*)::int FROM advertising_observation_private.fixture_redirect) AS redirects
    FROM advertising_link_safety_private.lookup_budget WHERE singleton
  `);
  assert.deepEqual(rows,[{used,attributed:used,redirects}]);
}

for (const timing of ['before','after']) {
  test('direct lookup '+timing+' setup blocks a redirect to the same URL even after job deletion',async t => {
    const {db,parent,direct,review} = await setup(t);
    let slots;
    if (timing==='after') slots = await redirectBudget(db);
    const claim = await direct();
    assert.equal(claim.outcome,'claimed');
    await finishLink(db,review,claim.job,{...business,result:noMatch()});
    if (timing==='before') slots = await redirectBudget(db);
    assert.equal(await slots.reserve(parent),null);
    await verify(db,2,0);
    const removed = await db.query('DELETE FROM advertising_link_safety_private.jobs WHERE id=$1',[claim.job.id]);
    assert.equal(removed.rowCount,1);
    assert.equal(await slots.reserve(parent),null);
    assert.deepEqual(await direct(),limited);
    await verify(db,2,0);
  });
}

test('removing the redirect and its parent keeps the exact URL blocked, another path stays available',async t => {
  const {db,parent,direct} = await setup(t);
  const slots = await redirectBudget(db);
  assert.ok(await slots.reserve(parent));
  assert.deepEqual(await direct(),limited);
  await verify(db,2,1);
  await db.query('DELETE FROM advertising_observation_private.reservations WHERE reservation_id=$1',[parent]);
  await verify(db,2,0);
  assert.deepEqual(await direct(),limited);
  const other = await reviewAt(db,member,fixture.next+'-other');
  const claim = await claimLink(db,other,member);
  assert.equal(claim.outcome,'claimed');
  assert.equal(claim.job.source,'lookup');
  await verify(db,3,0);
});

async function twoParents(t) {
  const first = await setup(t);
  const {db} = first;
  const args = await approvedObservation(db,'https://second.example.com/offer',member);
  const second = await invoke(db,'observation_take',args);
  assert.ok(second?.reservationId);
  const slots = await redirectBudget(db);
  await verify(db,2,0);
  return {...first,second:second.reservationId,slots};
}

test('a different parent cannot check the same redirect target even after the first parent is deleted',async t => {
  const {db,parent,second,slots} = await twoParents(t);
  assert.ok(await slots.reserve(parent));
  assert.equal(await slots.reserve(second),null);
  await verify(db,3,1);
  await db.query('DELETE FROM advertising_observation_private.reservations WHERE reservation_id=$1',[parent]);
  assert.equal(await slots.reserve(second),null);
  await verify(db,3,0);
});

test('direct and two independent redirects competing for the same URL spend exactly one slot',async t => {
  const {db,parent,direct,second,slots} = await twoParents(t);
  // reserve opens a new connection per call. Either path may win.
  const [a,b,lookup] = await Promise.all([slots.reserve(parent),slots.reserve(second),direct()]);
  const redirects = [a,b].filter(Boolean).length;
  assert.equal(redirects + Number(lookup.outcome==='claimed'),1);
  if (redirects) assert.deepEqual(lookup,limited);
  else assert.equal(lookup.job.source,'lookup');
  assert.equal(await slots.reserve(parent),null);
  assert.equal(await slots.reserve(second),null);
  await verify(db,3,redirects);
});

// Age only the synthetic window. No change to system time, budget day,
// provider configuration, or the real lifetime of a reservation.
const elapse = db => db.exec(`UPDATE advertising_observation_private.lookup_window
  SET retry_at=floor(extract(epoch FROM clock_timestamp())*1000)::bigint-1
  WHERE started_at IS NULL`);

test('a settled redirect blocks a new lookup for 60 seconds, not the next explicit claim after expiry',async t => {
  const {db,parent,direct} = await setup(t);
  const slots = await redirectBudget(db);
  const key = await slots.reserve(parent);
  assert.ok(await slots.begin(parent,key));
  const result = await db.query(`SELECT (retry_at-started_at)::int AS ms
    FROM advertising_observation_private.lookup_window WHERE started_at IS NOT NULL`);
  assert.deepEqual(result.rows,[{ms:60000}]);
  assert.ok(await slots.finish(parent,key,'clear'));
  assert.deepEqual(await direct(),limited);
  await elapse(db);
  await verify(db,2,1);
  assert.equal((await direct()).outcome,'claimed');
  await verify(db,3,1);
  assert.equal((await db.query('SELECT 1 FROM advertising_observation_private.lookup_window')).rowCount,1);
});

test('one minute elapsing does not override a current direct warning or a running job',async t => {
  const {db,parent,direct,review} = await setup(t);
  const slots = await redirectBudget(db);
  const claim = await direct();
  await elapse(db);
  assert.equal(await slots.reserve(parent),null);
  await finishLink(db,review,claim.job,{...business,result:match()});
  assert.equal(await slots.reserve(parent),null);
  await verify(db,2,0);
});

test('a redirect warning holds the target past one minute without pausing unrelated work',async t => {
  const {db,parent,direct} = await setup(t);
  const slots = await redirectBudget(db);
  const key = await slots.reserve(parent);
  assert.ok(await slots.begin(parent,key));
  const until = Date.now()+180000;
  assert.ok(await slots.finish(parent,key,'threat',60000,until));
  assert.equal(await slots.claim(parent,key),null);
  assert.deepEqual(await direct(),limited);
  const held = await db.query(`SELECT count(*)::int AS held FROM advertising_observation_private.lookup_window
    WHERE retry_at=$1 AND pending IS NULL AND started_at IS NULL`,[until]);
  assert.deepEqual(held.rows,[{held:1}]);
  const other = await reviewAt(db,member,fixture.next+'-unrelated');
  assert.equal((await claimLink(db,other,member)).outcome,'claimed');
  await verify(db,3,1);
});

test('the private minute window and its helpers are not available to API roles',async t => {
  const {db} = await setup(t);
  await redirectBudget(db);
  const result = await db.query(`
    SELECT roles.name FROM (VALUES ('anon'::name),('authenticated'::name),('service_role'::name)) roles(name)
    WHERE has_table_privilege(roles.name,'advertising_observation_private.lookup_window','select,update,insert,delete')
      OR has_function_privilege(roles.name,'advertising_observation_private.take_window(text,bytea)','execute')
      OR has_function_privilege(roles.name,'advertising_observation_private.pending_key(uuid,uuid)','execute')
  `);
  assert.deepEqual(result.rows,[]);
  const columns = await db.query(`SELECT column_name FROM information_schema.columns
    WHERE table_schema='advertising_observation_private' AND table_name='lookup_window' ORDER BY column_name`);
  assert.deepEqual(columns.rows.map(x => x.column_name),['clear_key','destination_sha256','pending','retry_at','started_at']);
});
