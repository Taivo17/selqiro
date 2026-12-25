import test from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {ids,invoke,claimLink,readLink} from '../../advertising-review-hardening/sql/fixture.mjs';
import {approvedObservation,observationDatabase} from '../sql/fixture.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {redirectBudget} from './redirectBudget.mjs';
import {targetHash} from './redirectProvider.mjs';

const business = {user:ids.businessUser,identity:ids.businessIdentity};

// This tests the budget and SQL authorities, not an actual HTTP transition.
// A separate synthetic host and owner keep both real leases active without
// bypassing the one-per-host and one-per-owner observation limits.
async function setup(t) {
  const db = await observationDatabase();
  t.after(() => db.close());
  const slots = await redirectBudget(db);
  const target = await approvedObservation(db,fixture.next,business);
  const other = await approvedObservation(db,'https://second.example.com/offer');
  const direct = await invoke(db,'observation_take',target);
  const root = await invoke(db,'observation_take',other);
  assert.ok(direct?.reservationId && root?.reservationId);
  const read = () => invoke(db,'observation_read',[...target,direct.reservationId]);
  const readOther = () => invoke(db,'observation_read',[...other,root.reservationId]);
  const review = {id:target[2],version:target[3]};
  // Move only the synthetic URL window, never the system clock or the
  // original lookup, its no-match result, or either observation lease.
  const elapse = async () => {
    const row = await db.query(`
      UPDATE advertising_observation_private.lookup_window
      SET retry_at=floor(extract(epoch FROM clock_timestamp())*1000)::bigint-1
      WHERE destination_sha256=$1 AND pending IS NULL AND started_at IS NULL
    `,[targetHash]);
    assert.equal(row.rowCount,1);
  };
  await elapse();
  const parent = root.reservationId;
  const check = await slots.reserve(parent);
  assert.ok(check);
  assert.equal(await slots.begin(parent,check),true);
  assert.deepEqual(await read(),direct);
  assert.deepEqual(await readOther(),root);
  const settle = () => slots.finish(parent,check,'threat',60000,Date.now()+180000);
  return {db,review,read,readOther,root,settle,elapse,direct};
}

async function accounting(db) {
  const {rows} = await db.query(`
    SELECT reservations AS used,
      (SELECT sum(used)::int FROM advertising_observation_private.account_usage) AS attributed,
      (SELECT count(*)::int FROM advertising_observation_private.usage_events) AS observations
    FROM advertising_link_safety_private.lookup_budget WHERE singleton
  `);
  assert.deepEqual(rows,[{used:3,attributed:3,observations:2}]);
}

test('a live direct lease is withdrawn for the exact target and cannot revive after deletion and expiry',async t => {
  const {db,review,read,readOther,root,settle,elapse,direct} = await setup(t);
  await accounting(db);
  assert.equal(await settle(),true);
  assert.equal(await read(),null);
  assert.deepEqual(await readOther(),root);
  assert.notEqual((await readLink(db,review,business)).check?.result?.verdict,'no_known_threats');
  await accounting(db);
  const deleted = await db.query(
    'DELETE FROM advertising_observation_private.reservations WHERE reservation_id=$1',[root.reservationId]);
  assert.equal(deleted.rowCount,1);
  assert.equal(await read(),null);
  await elapse();
  assert.ok(direct.expiresAt>Date.now(),'the original lease itself must still be within its lifetime');
  assert.equal(await read(),null);
  assert.notEqual((await readLink(db,review,business)).check?.result?.verdict,'no_known_threats');
  await accounting(db);
});

// Block the shared provider row long enough for both sessions to overlap.
// The winning transaction may produce a cache hit before a warning commits.
// Once both finish, neither its copy nor the original can still be clean.
async function waiting(db,count) {
  const deadline = performance.now()+1500;
  do {
    const {rows} = await db.query(`
      SELECT count(*)::int AS waiting FROM pg_stat_activity
      WHERE datname=current_database() AND state='active' AND wait_event_type='Lock'
        AND pid<>pg_backend_pid()
    `);
    if (rows[0].waiting>=count) return;
    await delay(5);
  } while (performance.now()<deadline);
  assert.fail('workers did not overlap');
}

for (const first of ['claim','threat']) {
  test('concurrent cache claim and threat leave no reusable clean job, starting '+first,async t => {
    const {db,review,read,readOther,root,settle} = await setup(t);
    const gate = await db.connect();
    const client = await db.connect();
    const launch = {claim:() => claimLink(db,review,{...business,client}),threat:settle};
    const second = first==='claim' ? 'threat' : 'claim';
    const jobs = {};
    let answers;
    try {
      await gate.query('BEGIN');
      await gate.query('SELECT 1 FROM advertising_link_safety_private.provider_state FOR UPDATE');
      jobs[first] = launch[first]();
      await waiting(db,1);
      jobs[second] = launch[second]();
      await waiting(db,2);
    } finally {
      await gate.query('ROLLBACK');
      answers = await Promise.allSettled([jobs.claim,jobs.threat]);
      await Promise.all([gate.end(),client.end()]);
    }
    for (const answer of answers) if (answer.status==='rejected') throw answer.reason;
    const [claim,threat] = answers.map(answer => answer.value);
    assert.equal(threat,true);
    assert.ok(['existing','limited'].includes(claim.outcome));
    if (claim.outcome==='existing') assert.equal(claim.job.source,'cache');
    const clean = await db.query(`
      SELECT 1 FROM advertising_link_safety_private.jobs WHERE destination_sha256=$1
        AND state='completed' AND result->>'verdict'='no_known_threats'
    `,[targetHash]);
    assert.equal(clean.rowCount,0);
    assert.equal(await read(),null);
    assert.deepEqual(await readOther(),root);
    assert.notEqual((await readLink(db,review,business)).check?.result?.verdict,'no_known_threats');
    assert.notEqual((await claimLink(db,review,business)).job?.result?.verdict,'no_known_threats');
    await accounting(db);
  });
}
