import test from 'node:test';
import assert from 'node:assert/strict';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {resumeRedirectBudget} from './redirectBudget.mjs';
import {targetHash} from './redirectProvider.mjs';
import {observe,elapse,policyVersion,verify} from './redirectRecoveryFixture.mjs';
import {prepareRenewal} from './renewalFixture.mjs';

const bounded = {timeout:30000};
function context(command) {
  const copy = {...command};
  delete copy.requestId;
  return Object.freeze(copy);
}

// Compare every persisted row across repeated reads. Include xmin so even
// a no-op UPDATE is visible. The test only returns digests of the rows.
const tables = [
  ...['lookup_budget','jobs','provider_state'].map(t => 'advertising_link_safety_private.'+t),
  ...['clock_state','usage_events','reservations','account_day','account_usage','lookup_window',
    'fixture_redirect','fixture_renewal','fixture_recheck','destination_hold']
    .map(t => 'advertising_observation_private.'+t),
];
const snapshotSql = tables.map(table => `
  SELECT '${table}' AS relation,sha256(convert_to(jsonb_build_array(t.xmin::text,to_jsonb(t))::text,'UTF8')) AS digest
  FROM ${table} t
`).join(' UNION ALL ')+' ORDER BY relation,digest';

async function snapshot(db,gateway) {
  return {
    data:(await db.query(snapshotSql)).rows,
    connections:gateway.connections,
    requests:gateway.received.map(r => [r.method,r.url]),
  };
}

async function status(held,command,expected) {
  const {db,gateway} = held;
  const input = context(command);
  const before = await snapshot(db,gateway);
  let retryAt = null;
  if (expected?.next==='wait') {
    const {rows} = await db.query(`
      SELECT greatest(h.recover_after,w.retry_at,p.blocked_until) AS deadline
      FROM advertising_observation_private.destination_hold h
      JOIN advertising_observation_private.lookup_window w USING (destination_sha256)
      CROSS JOIN advertising_link_safety_private.provider_state p
      WHERE h.destination_sha256=$1 AND p.singleton
    `,[targetHash]);
    retryAt = Number(rows[0].deadline);
    assert.ok(Number.isSafeInteger(retryAt));
  }

  const issuer = await resumeRedirectBudget(db);
  for (const reader of [issuer,issuer,await resumeRedirectBudget(db)]) {
    const start = Date.now();
    const result = await reader.redirectStatus(input);
    if (expected===null) {
      assert.equal(result,null);
      continue;
    }
    assert.ok(result && Object.isFrozen(result));
    const {asOf} = result;
    assert.ok(Number.isSafeInteger(asOf) && asOf>=start && asOf<=Date.now());
    if (retryAt!==null) assert.ok(retryAt>asOf);
    const wanted = {blocked:true,gate:null,retryAt,asOf,canNavigate:false,publishable:false,...expected};
    assert.deepEqual(Reflect.ownKeys(result).sort(),Object.keys(wanted).sort());
    assert.deepEqual(result,wanted);
  }
  assert.deepEqual(await snapshot(db,gateway),before);
}

test('repeated status reads never initiate a recheck, confirm a clear result or revive a released hold',
  bounded,async t => {
    const held = await observe(t,false);
    const {db,gateway,command} = held;
    const slots = await resumeRedirectBudget(db);
    const calls = [];
    const provider = {async check(request) {
      calls.push(request);
      return {...request,policyVersion,result:fixture.clear(Date.now())};
    }};
    await status(held,command,{reason:'unverified',next:'wait',gate:'window'});
    await elapse(db);
    await status(held,command,{reason:'unverified',next:'recheck'});
    assert.equal(calls.length,0);
    await verify(db,gateway,command,2,true);

    assert.equal(await slots.recheckRedirect(command,provider),true);
    await status(held,command,{reason:'clear_recorded',next:'confirm'});
    await verify(db,gateway,command,3,true);
    assert.equal(await slots.confirmRedirect(command),true);
    await status(held,command,null);
    assert.equal(calls.length,1);
    assert.equal(calls[0].destinationUrl,fixture.next);
    await verify(db,gateway,command,3,false);
  });

for (const reason of ['threat','failed']) {
  test('read-only redirect status retains the '+reason+' wait without another lookup',bounded,async t => {
    const held = await observe(t,true);
    const {db,gateway,command} = held;
    await elapse(db);
    const slots = await resumeRedirectBudget(db);
    let calls = 0;
    assert.equal(await slots.recheckRedirect(command,{
      async check(request) {
        calls++;
        if (reason==='failed') throw Object.assign(Error('provider_pause'),{retryAfterMs:180000});
        return {...request,policyVersion,result:fixture.threat(Date.now())};
      },
    }),false);
    await status(held,command,{reason,next:'wait',gate:reason==='threat' ? 'window' : 'provider'});
    assert.equal(calls,1);
    await verify(db,gateway,command,3,true);
  });
}

test('status changes from renewal to recheck only after an explicit source observation',bounded,async t => {
  const held = await prepareRenewal(t);
  const {db,gateway,renewal,next,command} = held;
  await status(held,command,{reason:'expired',next:'renew'});
  await verify(db,gateway,next,3,true);
  const issuer = await resumeRedirectBudget(db);
  assert.equal(await gateway.renewRedirect(renewal,issuer),true);
  await status(held,next,{reason:'renewed',next:'recheck'});
  await status(held,command,null);
  assert.equal(gateway.connections,2);
  assert.deepEqual(gateway.received.map(r => [r.method,r.url]),[['GET','/offer'],['GET','/offer']]);
  const {rows} = await db.query(`
    SELECT reservations AS used,
      (SELECT sum(used)::int FROM advertising_observation_private.account_usage) AS attributed,
      (SELECT count(*)::int FROM advertising_observation_private.usage_events) AS observations,
      (SELECT count(*)::int FROM advertising_observation_private.fixture_recheck) AS rechecks,
      (SELECT count(*)::int FROM advertising_observation_private.destination_hold WHERE destination_sha256=$1) AS held
    FROM advertising_link_safety_private.lookup_budget WHERE singleton
  `,[targetHash]);
  assert.deepEqual(rows,[{used:3,attributed:3,observations:2,rechecks:0,held:1}]);
});
