import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {invoke} from '../../advertising-review-hardening/sql/fixture.mjs';
import {approvedObservation,observationDatabase} from '../sql/fixture.mjs';
import {redirectBudget} from './redirectBudget.mjs';

async function fixture(t) {
  const db = await observationDatabase();
  t.after(() => db.close());
  const args = await approvedObservation(db,'https://shop.example.com/offer');
  const root = await invoke(db,'observation_take',args);
  const slots = await redirectBudget(db);
  async function verify(slots,checks,grants) {
    const {rows} = await db.query(`
      SELECT reservations AS slots, (SELECT count(*)::int FROM advertising_link_safety_private.jobs) AS jobs,
        (SELECT count(*)::int FROM advertising_observation_private.fixture_redirect) AS checks,
        (SELECT count(grant_id)::int FROM advertising_observation_private.fixture_redirect) AS grants
      FROM advertising_link_safety_private.lookup_budget WHERE singleton
    `);
    assert.deepEqual(rows,[{slots,jobs:1,checks,grants}]);
  }
  await verify(1,0,0);
  return {db,verify,...slots,parent:root.reservationId,original:root.lookup.check.id};
}

async function race(operation) {
  const answers = await Promise.all(Array.from({length:6},operation));
  assert.equal(answers.filter(x => x === null).length,5);
  const winner = answers.find(Boolean);
  assert.match(winner,/^[0-9a-f-]{36}$/);
  return winner;
}

test('independent sessions spend the last daily slot once and issue one distinct grant',async t => {
  const {db,verify,reserve,claim,begin,finish,parent,original} = await fixture(t);
  // 498 other charges plus the original direct job leave one global slot.
  await db.exec(`
    INSERT INTO advertising_observation_private.account_usage(bucket,used)
    SELECT advertising_observation_private.usage_key(salt,'other-accounts',n::text),
      CASE WHEN n=25 THEN 18 ELSE 20 END
    FROM advertising_observation_private.account_day CROSS JOIN generate_series(1,25) n;
    UPDATE advertising_link_safety_private.lookup_budget SET reservations=499;
  `);
  const check = await race(() => reserve(parent));
  assert.equal(await claim(parent,original),null);
  assert.equal(await claim(parent,randomUUID()),null);
  assert.equal(await claim(randomUUID(),check),null);
  await verify(500,1,0);
  assert.equal(await claim(parent,check),null);
  assert.equal(await begin(parent,check),true);
  assert.equal(await claim(parent,check),null);
  assert.equal(await finish(parent,check,'clear'),true);
  const grant = await race(() => claim(parent,check));
  assert.equal(new Set([parent,original,check,grant]).size,4);
  await verify(500,1,1);
});

test('full UTC budget and missing charging trigger both deny without saving a check',async t => {
  const {db,verify,reserve,parent} = await fixture(t);
  await db.exec('UPDATE advertising_link_safety_private.lookup_budget SET reservations=500');
  assert.equal(await reserve(parent),null);
  await verify(500,0,0);
  await db.exec(`
    UPDATE advertising_link_safety_private.lookup_budget SET reservations=1;
    ALTER TABLE advertising_observation_private.fixture_redirect DISABLE TRIGGER fixture_redirect_charge
  `);
  assert.equal(await reserve(parent),null);
  await verify(1,0,0);
});

test('discarded replies never refund a lookup or produce a replacement grant',async t => {
  const {verify,reserve,claim,begin,finish,parent} = await fixture(t);
  const check = await reserve(parent);
  await verify(2,1,0);
  assert.equal(await reserve(parent),null);
  assert.ok(await begin(parent,check));
  assert.ok(await finish(parent,check,'clear'));
  await claim(parent,check);
  await verify(2,1,1);
  assert.equal(await claim(parent,check),null);
  assert.equal(await reserve(parent),null);
  await verify(2,1,1);
});

const expire = db => db.exec(`UPDATE advertising_observation_private.reservations
  SET issued_at=clock_timestamp()-interval '10 seconds', expires_at=clock_timestamp()-interval '1 second'`);

test('a reservation already expired at first use does not spend a lookup',async t => {
  const {db,verify,reserve,parent} = await fixture(t);
  await expire(db);
  assert.equal(await reserve(parent),null);
  await verify(1,0,0);
});

for (const state of ['expired','deleted']) {
  test(state+' direct reservation cannot authorize a redirect and does not restore a slot',async t => {
    const {db,verify,reserve,claim,begin,finish,parent} = await fixture(t);
    assert.equal(await reserve(randomUUID()),null);
    const check = await reserve(parent);
    await verify(2,1,0);
    assert.ok(await begin(parent,check));
    assert.ok(await finish(parent,check,'clear'));
    if (state === 'expired') await expire(db);
    else await db.exec('DELETE FROM advertising_observation_private.reservations');
    assert.equal(await claim(parent,check),null);
    assert.equal(await reserve(parent),null);
    await verify(2,state === 'expired' ? 1 : 0,0);
  });
}
