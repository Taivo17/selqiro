import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {ids} from '../../advertising-review-hardening/sql/fixture.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {resumeRedirectBudget} from './redirectBudget.mjs';
import {targetHash} from './redirectProvider.mjs';
import {prepareRenewal} from './renewalFixture.mjs';

const bounded = {timeout:30000};

async function held(db) {
  const {rows} = await db.query(
    'SELECT * FROM advertising_observation_private.destination_hold WHERE destination_sha256=$1',[targetHash]);
  assert.equal(rows.length,1);
  return rows[0];
}

// Count both sockets and requests. An unused second socket would also be
// a breach of the restriction to one connection to the approved source.
async function sourceOnly(db,gateway,count) {
  assert.equal(gateway.connections,count);
  assert.deepEqual(gateway.received.map(r => [r.method,r.url]),Array.from({length:count},() => ['GET','/offer']));
  const {rows} = await db.query(`
    SELECT reservations AS used,
      (SELECT sum(used)::int FROM advertising_observation_private.account_usage) AS attributed,
      (SELECT count(*)::int FROM advertising_observation_private.usage_events) AS observations,
      (SELECT count(*)::int FROM advertising_link_safety_private.jobs WHERE destination_sha256=$1) AS direct,
      (SELECT count(*)::int FROM advertising_observation_private.fixture_recheck) AS rechecks
    FROM advertising_link_safety_private.lookup_budget WHERE singleton
  `,[targetHash]);
  assert.deepEqual(rows,[{used:3,attributed:3,observations:count,direct:0,rechecks:0}]);
}

for (const response of ['otherPath','query','crossOrigin','ambiguous','plain']) {
  test('renewal rejects '+response+' and replay cannot reopen the source',bounded,async t => {
    const {db,gateway,renewal,next} = await prepareRenewal(t);
    const before = await held(db);
    gateway.serve(response);
    assert.equal(await gateway.renewRedirect(renewal,await resumeRedirectBudget(db)),false);
    await sourceOnly(db,gateway,2);
    assert.deepEqual(await held(db),before);

    // Reverting the origin to the correct response cannot recover a spent
    // observation grant, even when a different issuer receives the replay.
    gateway.serve('sameOrigin');
    const verifier = await resumeRedirectBudget(db);
    assert.equal(await gateway.renewRedirect(renewal,verifier),false);
    let calls = 0;
    assert.equal(await verifier.recheckRedirect(next,{async check() {calls++;}}),false);
    assert.equal(await verifier.confirmRedirect(next),false);
    assert.equal(calls,0);
    await sourceOnly(db,gateway,2);
    assert.deepEqual(await held(db),before);
  });
}

test('invalid renewal requests and invalid or unexpired witnesses consume no observation',{timeout:75000},async t => {
  const {db,gateway,renewal,agedBinding} = await prepareRenewal(t,true);
  const slots = await resumeRedirectBudget(db);
  const before = await held(db);
  const abort = new AbortController();
  abort.abort();
  assert.equal(await gateway.renewRedirect(renewal,slots,abort.signal),false);
  for (const edit of [
    {user:ids.user},{identity:ids.identity},{reviewId:randomUUID()},{reviewVersion:randomUUID()},
    {draftRevision:randomUUID()},{sourceId:randomUUID()},{checkId:randomUUID()},{redirectId:randomUUID()},
    {checkId:renewal.sourceId},{sourceId:renewal.checkId},{destinationUrl:fixture.next},{location:'/final'},
  ]) {
    assert.equal(await gateway.renewRedirect({...renewal,...edit},slots),false,JSON.stringify(edit));
  }
  assert.deepEqual(await held(db),before);
  await sourceOnly(db,gateway,1);

  async function replace(time,proof) {
    const result = await db.query(`
      UPDATE advertising_observation_private.destination_hold
      SET observed_at=$2,response_status=$3,witness=$4 WHERE destination_sha256=$1
    `,[targetHash,time,time===null ? null : 302,proof]);
    assert.equal(result.rowCount,1);
  }
  async function denied() {
    const snapshot = await held(db);
    assert.equal(await gateway.renewRedirect(renewal,slots),false);
    assert.deepEqual(await held(db),snapshot);
    await sourceOnly(db,gateway,1);
  }

  await replace(null,null);
  await denied();
  const changed = Buffer.from(before.witness);
  changed[0] ^= 1;
  await replace(before.observed_at,changed);
  await denied();

  // Give the fresh observation a matching digest, so this is not just
  // a repeat of the corrupt witness case above.
  const now = Date.now();
  const {rows} = await db.query(`
    SELECT advertising_observation_private.route_seal($1,$2,$3,302,$4) AS proof
  `,[agedBinding,renewal.redirectId,now,targetHash]);
  assert.equal(rows[0].proof.length,32);
  await replace(now,rows[0].proof);
  await denied();

  // Restoring the original expired observation permits just one source read.
  await replace(before.observed_at,before.witness);
  assert.equal(await gateway.renewRedirect(renewal,slots),true);
  assert.notDeepEqual((await held(db)).witness,before.witness);
  await sourceOnly(db,gateway,2);
});
