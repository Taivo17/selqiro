import test from 'node:test';
import assert from 'node:assert/strict';
import {ids,fields,readyDraft,submitV2,invoke,claimLink,finishLink,noMatch}
  from '../../advertising-review-hardening/sql/fixture.mjs';
import {approvedObservation,observationDatabase} from '../sql/fixture.mjs';
import {redirectBudget} from './redirectBudget.mjs';

async function initial(t) {
  const db = await observationDatabase();
  t.after(() => db.close());
  const args = await approvedObservation(db,'https://shop.example.com/offer');
  const root = await invoke(db,'observation_take',args);
  const draft = await readyDraft(db,{user:ids.businessUser,identity:ids.businessIdentity,
    creative:fields({destinationUrl:'https://other.example.com/other'})});
  const {review} = await submitV2(db,draft);
  return {db,root,review,claim:() => claimLink(db,review,{mode:'admin'})};
}

async function totals(db,expected,extra=0) {
  const {rows} = await db.query(`
    SELECT reservations AS global, (SELECT coalesce(sum(used),0)::int
      FROM advertising_observation_private.account_usage) AS attributed,
      (SELECT count(*)::int FROM advertising_observation_private.fixture_redirect) AS redirects
    FROM advertising_link_safety_private.lookup_budget
  `);
  assert.deepEqual(rows,[{global:expected,attributed:expected,redirects:extra}]);
}

test('seed counts real provider jobs, never cached projections, and rolls both charges back together',async t => {
  const {db,root,review,claim} = await initial(t);
  const direct = await claim();
  await finishLink(db,review,direct.job,{mode:'admin',result:noMatch()});
  assert.equal((await claim()).job.source,'cache');
  const budget = await redirectBudget(db);
  await totals(db,2);
  // Failure between INSERT and COMMIT leaves neither an attributed slot nor a new grant.
  await db.query('BEGIN');
  try {
    await db.query(`INSERT INTO advertising_observation_private.fixture_redirect(parent_id,created_at)
      VALUES($1,floor(extract(epoch FROM statement_timestamp())*1000)::bigint)`,[root.reservationId]);
    await totals(db,3,1);
  } finally {await db.query('ROLLBACK');}
  await totals(db,2);
  assert.ok(await budget.reserve(root.reservationId));
  await totals(db,3,1);
});

test('missing history blocks initialization and rolls back only the attempted upgrade',async t => {
  const {db,root,claim} = await initial(t);
  await db.query('DELETE FROM advertising_link_safety_private.jobs WHERE id=$1',[root.lookup.check.id]);
  await assert.rejects(redirectBudget(db),{code:'55000',message:'ACCOUNT_SEED_UNCERTAIN'});
  const {rows} = await db.query(`
    SELECT reservations, to_regclass('advertising_observation_private.fixture_redirect') AS fixture,
      to_regclass('advertising_observation_private.account_day') AS daily
    FROM advertising_link_safety_private.lookup_budget
  `);
  assert.deepEqual(rows,[{reservations:1,fixture:null,daily:null}]);
  assert.equal((await claim()).outcome,'claimed');
});

test('first UTC charge replaces old buckets and rotates keys even with a non-UTC session',async t => {
  const {db,root,claim} = await initial(t);
  const budget = await redirectBudget(db);
  const prior = (await db.query('SELECT bucket FROM advertising_observation_private.account_usage')).rows[0].bucket;
  // Simulate the previously committed day, without adjusting the machine clock.
  await db.exec(`
    SET TIME ZONE 'Pacific/Kiritimati';
    UPDATE advertising_link_safety_private.jobs SET created_at=created_at-86400000;
    UPDATE advertising_link_safety_private.lookup_budget SET utc_day=utc_day-1,reservations=20;
    UPDATE advertising_observation_private.account_day SET utc_day=utc_day-1;
    UPDATE advertising_observation_private.account_usage SET used=20;
  `);
  assert.equal((await claim()).outcome,'claimed');
  await totals(db,1);
  const {rows} = await db.query(`
    SELECT bucket, utc_day=(clock_timestamp() AT TIME ZONE 'UTC')::date AS today
    FROM advertising_observation_private.account_usage CROSS JOIN advertising_observation_private.account_day
  `);
  assert.equal(rows.length,1);
  assert.equal(rows[0].today,true);
  assert.notDeepEqual(rows[0].bucket,prior);
  assert.ok(await budget.reserve(root.reservationId));
  await totals(db,2,1);
});

for (const state of ['missing','future','inconsistent','disabled']) {
  test('no dispatch or partial global charge with account guard '+state,async t => {
    const {db,root,claim} = await initial(t);
    const budget = await redirectBudget(db);
    await db.exec({
      missing:'DELETE FROM advertising_observation_private.account_day',
      future:'UPDATE advertising_observation_private.account_day SET utc_day=utc_day+1',
      inconsistent:'UPDATE advertising_observation_private.account_usage SET used=2',
      disabled:`ALTER TABLE advertising_link_safety_private.jobs DISABLE TRIGGER z_account_charge;
        ALTER TABLE advertising_observation_private.fixture_redirect DISABLE TRIGGER z_account_charge`,
    }[state]);
    assert.equal(await budget.reserve(root.reservationId),null);
    await assert.rejects(claim(),{code:'55000',message:'AD_LINK_SAFETY_UNAVAILABLE'});
    const {rows} = await db.query(`
      SELECT reservations,(SELECT count(*)::int FROM advertising_link_safety_private.jobs) AS jobs,
        (SELECT count(*)::int FROM advertising_observation_private.fixture_redirect) AS redirects
      FROM advertising_link_safety_private.lookup_budget
    `);
    assert.deepEqual(rows,[{reservations:1,jobs:1,redirects:0}]);
  });
}

test('only the authorized service entry remains callable and bucket tables expose no account columns',async t => {
  const {db} = await initial(t);
  await redirectBudget(db);
  const {rows} = await db.query(`
    SELECT roles.name,has_function_privilege(roles.name,
        'public.claim_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid,uuid,text)','execute') AS allowed,
      has_function_privilege(roles.name,
        'advertising_link_safety_private.claim_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid,uuid,text)','execute')
      OR has_function_privilege(roles.name,'advertising_observation_private.account_receipt(text,uuid)','execute')
      OR has_function_privilege(roles.name,'advertising_observation_private.charge_account()','execute')
      OR has_table_privilege(roles.name,'advertising_observation_private.account_usage','select,update,insert,delete')
      OR has_table_privilege(roles.name,'advertising_observation_private.account_day','select,update,insert,delete')
      AS private_access
    FROM (VALUES ('anon'::name),('authenticated'::name),('service_role'::name)) roles(name)
  `);
  assert.equal(rows.length,3);
  for (const row of rows) {
    assert.equal(row.allowed,row.name==='service_role');
    assert.equal(row.private_access,false);
  }
  const columns = await db.query(`
    SELECT column_name FROM information_schema.columns
    WHERE table_schema='advertising_observation_private' AND table_name IN ('account_day','account_usage')
    ORDER BY column_name
  `);
  assert.deepEqual(columns.rows.map(x => x.column_name),['bucket','receipt','salt','singleton','used','utc_day']);
});
