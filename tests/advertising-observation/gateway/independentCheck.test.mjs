import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {admin,ids,invoke,claimLink,finishLink,readLink,noMatch,match}
  from '../../advertising-review-hardening/sql/fixture.mjs';
import {approvedObservation,observationDatabase} from '../sql/fixture.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {redirectBudget} from './redirectBudget.mjs';
import {targetHash} from './redirectProvider.mjs';

const business = {user:ids.businessUser,identity:ids.businessIdentity};
const limited = {outcome:'limited',job:null};

function masked(job) {
  assert.equal(job.state,'stale');
  assert.equal(job.error,'stale');
  assert.equal(job.result,null);
}

async function charges(db,count) {
  const {rows} = await db.query(`
    SELECT reservations AS used,
      (SELECT sum(used)::int FROM advertising_observation_private.account_usage) AS attributed
    FROM advertising_link_safety_private.lookup_budget WHERE singleton
  `);
  assert.deepEqual(rows,[{used:count,attributed:count}]);
}

async function setup(t) {
  const db = await observationDatabase();
  t.after(() => db.close());
  const slots = await redirectBudget(db);
  const target = await approvedObservation(db,fixture.next,business);
  const review = {id:target[2],version:target[3]};
  const read = async () => (await readLink(db,review,business)).check;
  const prior = await read();
  assert.equal(prior.result.verdict,'no_known_threats');
  const copy = (await claimLink(db,review,business)).job;
  assert.equal(copy.source,'cache');
  // Keep the host quota for the target available so a missing observation
  // before confirmation cannot be explained by that separate rate limit.
  const root = await approvedObservation(db,'https://second.example.com/offer');
  const parent = (await invoke(db,'observation_take',root)).reservationId;
  const update = async sql => assert.equal((await db.query(sql,[targetHash])).rowCount,1);
  await update('UPDATE advertising_observation_private.lookup_window SET retry_at=1 WHERE destination_sha256=$1');
  const check = await slots.reserve(parent);
  assert.ok(check);
  assert.equal(await slots.begin(parent,check),true);

  // Crash after dispatch. No finish, no compensating write, no actual provider.
  await db.query('DELETE FROM advertising_observation_private.reservations WHERE reservation_id=$1',[parent]);
  const args = (actor,key) => [actor.user,actor.identity,review.id,review.version,key];
  const recheck = (actor=admin,key=randomUUID(),client=db) =>
    invoke(db,'observation_recheck',args(actor,key),{client});
  const confirm = (key,actor=admin) => invoke(db,'observation_confirm',args(actor,key));
  assert.deepEqual(await recheck(),limited);
  await charges(db,3);

  // Advance only the disposable admission records. Also simulate the ordinary
  // window cleanup so an expiring rate limit cannot stand in for the hold.
  await update(`UPDATE advertising_observation_private.lookup_window SET retry_at=1,started_at=NULL
    WHERE destination_sha256=$1`);
  await update('UPDATE advertising_observation_private.destination_hold SET recover_after=1 WHERE destination_sha256=$1');
  await db.query(`UPDATE advertising_link_safety_private.jobs SET created_at=created_at-61000
    WHERE destination_sha256=$1`,[targetHash]);
  await update('DELETE FROM advertising_observation_private.lookup_window WHERE destination_sha256=$1 AND retry_at=1');
  masked(await read());
  assert.deepEqual(await claimLink(db,review,business),limited);
  return {db,review,read,recheck,confirm,prior,copy,target};
}

async function denied(operation,expected) {
  try {assert.deepEqual(await operation(),expected);}
  catch (error) {if (error.code!=='42501') throw error;}
}

test('only an independent administrator lookup followed by its own confirmation releases the target',async t => {
  const {db,review,read,recheck,confirm,prior,copy,target} = await setup(t);
  await denied(() => recheck(business),limited);
  assert.equal(await confirm(prior.id),false);
  assert.equal(await confirm(copy.id),false);
  await charges(db,3);

  // Each invocation owns a distinct PostgreSQL transaction and request ID.
  const answers = await Promise.all(Array.from({length:4},async () => {
    const client = await db.connect();
    try {return await recheck(admin,randomUUID(),client);}
    finally {await client.end();}
  }));
  const winners = answers.filter(x => x.outcome==='claimed');
  assert.equal(winners.length,1);
  for (const other of answers.filter(x => x!==winners[0])) assert.deepEqual(other,limited);
  const {job} = winners[0];
  assert.equal(job.source,'lookup');
  assert.equal(job.state,'running');
  assert.notEqual(job.id,prior.id);
  assert.equal(await confirm(job.id),false);
  await charges(db,4);

  const result = noMatch();
  masked(await finishLink(db,review,job,{mode:'admin',result}));
  await denied(() => confirm(job.id,business),false);
  assert.equal(await confirm(randomUUID()),false);
  assert.equal(await confirm(prior.id),false);
  masked(await read());
  const fresh = [...target.slice(0,5),job.id];
  assert.equal(await invoke(db,'observation_take',fresh),null);
  assert.equal(await confirm(job.id),true);
  const current = await read();
  assert.equal(current.id,job.id);
  assert.equal(current.state,'completed');
  assert.deepEqual(current.result,result);
  assert.ok((await invoke(db,'observation_take',fresh))?.reservationId);

  // Old lookup and cache receipts cannot become clean when the hold is lifted.
  masked((await claimLink(db,review,{mode:'admin',requestId:prior.id})).job);
  masked((await claimLink(db,review,{...business,requestId:copy.id})).job);
  masked(await finishLink(db,review,prior,{mode:'admin',result:prior.result}));
  assert.equal((await read()).id,job.id);
  await charges(db,4);
});

for (const outcome of ['threat','failed']) {
  test('an independent '+outcome+' result cannot release a held target',async t => {
    const {db,review,read,recheck,confirm} = await setup(t);
    const {job} = await recheck();
    assert.equal(job.source,'lookup');
    const options = outcome==='threat' ? {result:match()} : {error:'provider_failed'};
    await finishLink(db,review,job,{mode:'admin',...options});
    assert.equal(await confirm(job.id),false);
    assert.notEqual((await read())?.result?.verdict,'no_known_threats');
    const hold = await db.query(`SELECT 1 FROM advertising_observation_private.destination_hold
      WHERE destination_sha256=$1`,[targetHash]);
    assert.equal(hold.rowCount,1);
    await charges(db,4);
  });
}

for (const limit of ['global','account']) {
  test('an independent check cannot bypass a full '+limit+' budget',async t => {
    const {db,read,recheck} = await setup(t);
    // Both initial direct lookups and the redirect were charged to the admin.
    // Keep global and attributed totals consistent while filling the limit.
    if (limit==='global') await db.exec(`
      INSERT INTO advertising_observation_private.account_usage(bucket,used)
      SELECT advertising_observation_private.usage_key(salt,'other-accounts',n::text),
        CASE WHEN n=25 THEN 17 ELSE 20 END
      FROM advertising_observation_private.account_day CROSS JOIN generate_series(1,25) n;
      UPDATE advertising_link_safety_private.lookup_budget SET reservations=500;
    `);
    else await db.exec(`
      UPDATE advertising_observation_private.account_usage SET used=20;
      UPDATE advertising_link_safety_private.lookup_budget SET reservations=20;
    `);
    assert.deepEqual(await recheck(),limited);
    masked(await read());
    await charges(db,limit==='global' ? 500 : 20);
  });
}

test('confirmation requires a later transaction than the first clean finish, including a savepoint',async t => {
  const {db,review,read,recheck,confirm} = await setup(t);
  const {job} = await recheck();
  const client = await db.connect();
  const result = noMatch();
  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL ROLE service_role');
    await client.query("SELECT set_config('request.jwt.claim.role','service_role',true)");
    await client.query('SAVEPOINT finish');
    const args = [admin.user,admin.identity,review.id,review.version,job.id];
    const finish = await client.query(`
      SELECT public.finish_advertising_link_safety_v1($1,$2,'admin',$3,$4,$5,$6,NULL,60000) result
    `,[...args,JSON.stringify(result)]);
    masked(finish.rows[0].result);
    await client.query('RELEASE SAVEPOINT finish');
    const tooSoon = await client.query('SELECT public.observation_confirm($1,$2,$3,$4,$5) ok',args);
    assert.equal(tooSoon.rows[0].ok,false);
    await client.query('COMMIT');
  } finally {await client.end();}
  masked(await read());
  assert.equal(await confirm(job.id),true);
  assert.equal(await confirm(job.id),false);
  assert.deepEqual((await read()).result,result);
});

test('API roles cannot remove holds or read unmasked evidence',async t => {
  const {db} = await setup(t);
  const grants = await db.query(`
    SELECT 1 FROM (VALUES ('anon'::name),('authenticated'::name),('service_role'::name)) roles(name)
    WHERE has_table_privilege(roles.name,'advertising_observation_private.destination_hold','select,update,insert,delete')
    OR has_function_privilege(roles.name,'advertising_link_safety_private.read_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid)','execute')
    OR has_function_privilege(roles.name,'advertising_link_safety_private.finish_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid,uuid,jsonb,text,integer)','execute')
    OR has_function_privilege(roles.name,'advertising_observation_private.retire_clear(text)','execute')
    OR (roles.name<>'service_role' AND (
      has_function_privilege(roles.name,'public.observation_recheck(uuid,uuid,uuid,uuid,uuid)','execute')
      OR has_function_privilege(roles.name,'public.observation_confirm(uuid,uuid,uuid,uuid,uuid)','execute')))
  `);
  assert.equal(grants.rowCount,0);
});

test('old transaction snapshots cannot bypass a newly committed hold on any direct operation',async t => {
  const db = await observationDatabase();
  t.after(() => db.close());
  const slots = await redirectBudget(db);
  const target = await approvedObservation(db,fixture.next,business);
  const review = {id:target[2],version:target[3]};
  const prior = (await readLink(db,review,business)).check;
  const root = await approvedObservation(db,fixture.first);
  const parent = (await invoke(db,'observation_take',root)).reservationId;
  await db.query('UPDATE advertising_observation_private.lookup_window SET retry_at=1 WHERE destination_sha256=$1',[targetHash]);
  const check = await slots.reserve(parent);
  const client = await db.connect();
  try {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ');
    const seen = await client.query('SELECT 1 FROM advertising_observation_private.destination_hold');
    assert.equal(seen.rowCount,0);
    assert.equal(await slots.begin(parent,check),true);
    await client.query('SET LOCAL ROLE service_role');
    await client.query("SELECT set_config('request.jwt.claim.role','service_role',true)");
    const base = [admin.user,admin.identity,review.id,review.version];
    for (const [fn,args] of [
      ['read',[...base]],
      ['claim',[...base,randomUUID(),'web-risk-lookup-v1']],
      ['finish',[...base,prior.id,JSON.stringify(prior.result),null,60000]],
    ]) {
      await client.query('SAVEPOINT test');
      const params = args.map((_,i) => '$'+(i+1));
      params.splice(2,0,"'admin'");
      await assert.rejects(client.query('SELECT public.'+fn+'_advertising_link_safety_v1('+params.join(',')+')',args),
        {code:'55000'});
      await client.query('ROLLBACK TO SAVEPOINT test');
    }
    await client.query('ROLLBACK');
  } finally {await client.end();}
  masked((await readLink(db,review,business)).check);
  await charges(db,3);
});
