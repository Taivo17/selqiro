import test from 'node:test';
import assert from 'node:assert/strict';
import {ids,invoke,claimLink,readLink} from '../../advertising-review-hardening/sql/fixture.mjs';
import {approvedObservation,observationDatabase} from '../sql/fixture.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {redirectBudget,resumeRedirectBudget} from './redirectBudget.mjs';
import {targetHash} from './redirectProvider.mjs';

const business = {user:ids.businessUser,identity:ids.businessIdentity};

// Only the settlement connection is intercepted. Either close a real open
// transaction without sending COMMIT, or commit it and withhold the reply
// from the caller. The fixture's original connection observes durable state.
function interruptCommit(db,when) {
  const lost = new Error('fixture_connection_lost');
  let armed = false;
  let sessions = 0;
  let commits = 0;
  async function connect(...args) {
    const client = await db.connect(...args);
    if (!armed) return client;
    sessions++;
    return {
      end:() => client.end(),
      async query(sql,...values) {
        if (sql!=='COMMIT') return client.query(sql,...values);
        commits++;
        if (when==='after') assert.equal((await client.query(sql)).command,'COMMIT');
        await client.end();
        throw lost;
      },
    };
  }
  return {
    db:{...db,connect},
    async lose(operation) {
      armed = true;
      try {
        await assert.rejects(operation,error => error===lost);
      } finally {
        armed = false;
      }
      assert.equal(sessions,1,'no reconnect or retry during settlement');
      assert.equal(commits,1,'one commit boundary');
    },
  };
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

async function exercise(t,late,when) {
  const db = await observationDatabase();
  t.after(() => db.close());
  const fault = interruptCommit(db,when);
  const slots = await redirectBudget(fault.db);
  const target = await approvedObservation(db,fixture.next,business);
  const other = await approvedObservation(db,'https://second.example.com/offer');
  const direct = await invoke(db,'observation_take',target);
  const root = await invoke(db,'observation_take',other);
  assert.ok(direct?.reservationId && root?.reservationId);
  const read = () => invoke(db,'observation_read',[...target,direct.reservationId]);
  const review = {id:target[2],version:target[3]};
  assert.deepEqual(await read(),direct);
  assert.equal((await readLink(db,review,business)).check.result.verdict,'no_known_threats');

  // Elapse only the direct URL's admission window. Keep both leases live.
  const elapsed = await db.query(`
    UPDATE advertising_observation_private.lookup_window SET retry_at=1
    WHERE destination_sha256=$1 AND pending IS NULL AND started_at IS NULL
  `,[targetHash]);
  assert.equal(elapsed.rowCount,1);
  const parent = root.reservationId;
  const check = await slots.reserve(parent);
  assert.ok(check);
  assert.equal(await slots.begin(parent,check),true);
  let grant;
  if (late) {
    assert.equal(await slots.finish(parent,check,'clear'),true);
    grant = await slots.claim(parent,check);
    assert.ok(grant);
    assert.equal(await slots.active(parent,check,grant),true);
    assert.equal(await slots.beginRead(parent,check),true);
  }

  const stored = async () => (await db.query(`
    SELECT state,error,result FROM advertising_link_safety_private.jobs WHERE id=$1
  `,[target[5]])).rows;
  const before = await stored();
  await accounting(db);
  const expiresAt = Date.now()+180000;
  await fault.lose(() => late
    ? slots.warn(parent,check,expiresAt)
    : slots.finish(parent,check,'threat',60000,expiresAt));
  if (when==='before') assert.deepEqual(await stored(),before);
  else assert.deepEqual(await stored(),[{state:'stale',error:'stale',result:null}]);

  // Even a rolled-back warning must leave the independent hold in force.
  // No replay or compensation is allowed before checking each authority.
  assert.equal(await slots.ready(parent,check),false);
  if (late) assert.equal(await slots.active(parent,check,grant),false);
  assert.equal(await read(),null);
  assert.deepEqual(await invoke(db,'observation_read',[...other,parent]),root);
  assert.ok(direct.expiresAt>Date.now(),'the old lease did not merely time out');
  for (const actor of [business,{mode:'admin'}]) {
    const {check:masked} = await readLink(db,review,actor);
    assert.equal(masked.state,'stale');
    assert.equal(masked.error,'stale');
    assert.equal(masked.result,null);
    assert.deepEqual(await claimLink(db,review,actor),{outcome:'limited',job:null});
  }
  assert.equal(await slots.claim(parent,check),null);
  assert.equal(await slots.finish(parent,check,'clear'),false);
  assert.equal(await slots.endRead(parent,check),false);
  const restarted = await resumeRedirectBudget(db);
  assert.equal(await restarted.ready(parent,check),false);
  assert.equal(await restarted.finish(parent,check,'clear'),false);
  assert.equal(await restarted.endRead(parent,check),false);
  assert.equal(await restarted.beginRead(parent,check),false);
  assert.equal(await restarted.claim(parent,check),null);
  if (late) assert.equal(await restarted.active(parent,check,grant),false);
  if (when==='before') {
    // Drop the minute limit and source independently of the long-lived hold.
    await db.query('DELETE FROM advertising_observation_private.lookup_window WHERE destination_sha256=$1',[targetHash]);
    await db.query('DELETE FROM advertising_observation_private.reservations WHERE reservation_id=$1',[parent]);
    assert.equal(await read(),null);
    assert.deepEqual(await claimLink(db,review,business),{outcome:'limited',job:null});
    assert.equal((await db.query('SELECT 1 FROM advertising_observation_private.destination_hold WHERE destination_sha256=$1',[targetHash])).rowCount,1);
  }
  await accounting(db);
}

for (const stage of ['initial','late']) {
  for (const when of ['before','after']) {
    test(stage+' danger stays closed on connection loss '+when+' COMMIT',
      t => exercise(t,stage==='late',when));
  }
}
