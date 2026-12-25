import assert from 'node:assert/strict';
import test from 'node:test';
import {randomUUID} from 'node:crypto';
import {ids} from '../../advertising-review-hardening/sql/fixture.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {resumeRedirectBudget} from './redirectBudget.mjs';
import {targetHash} from './redirectProvider.mjs';
import {observe,elapse,verify} from './redirectRecoveryFixture.mjs';

const bounded = {timeout:30000};
const inputs = ['user','identity','reviewId','reviewVersion','draftRevision','checkId','redirectId'];
const signature = 'public.observation_redirect_status(uuid,uuid,uuid,uuid,uuid,uuid,uuid)';

async function setup(t,late=false) {
  const held = await observe(t,late);
  await elapse(held.db);
  const slots = await resumeRedirectBudget(held.db);
  const context = Object.fromEntries(inputs.map(key => [key,held.command[key]]));
  return {...held,slots,context};
}

function minimal(value,next,gate=null) {
  assert.deepEqual(Object.keys(value).sort(),
    ['asOf','blocked','canNavigate','gate','next','publishable','reason','retryAt']);
  assert.equal(value.blocked,true);
  assert.equal(value.canNavigate,false);
  assert.equal(value.publishable,false);
  assert.equal(value.next,next);
  assert.equal(value.gate,gate);
  assert.doesNotMatch(JSON.stringify(value),/https?:|example\.com|\/offer|\/final|[a-f0-9]{8}-[a-f0-9]{4}-|[a-f0-9]{64}/iu);
}

// Call the SQL bridge directly to distinguish role, JWT, transaction and
// configuration failures from rejection by the JavaScript input validator.
async function raw(db,context,{role='service_role',jwt='service_role',enabled='on',
  transaction='READ COMMITTED READ ONLY'}={}) {
  assert.ok(['anon','authenticated','service_role','postgres'].includes(role));
  assert.ok(['READ COMMITTED READ ONLY','REPEATABLE READ READ ONLY','READ COMMITTED READ WRITE'].includes(transaction));
  await db.query('BEGIN ISOLATION LEVEL '+transaction);
  try {
    await db.query('SET LOCAL ROLE '+role);
    await db.query("SELECT set_config('request.jwt.claim.role',$1,true),set_config('fixture.lookup_enabled',$2,true)",
      [jwt,enabled]);
    const {rows} = await db.query(
      'SELECT public.observation_redirect_status($1,$2,$3,$4,$5,$6,$7) AS result',
      inputs.map(key => context[key]));
    return rows[0].result;
  } catch (error) {
    if (error.code==='42501') return null;
    throw error;
  } finally {await db.query('ROLLBACK');}
}

test('redirect status is a private read-only service operation with a minimal response',bounded,async t => {
  const {db,gateway,command,slots,context} = await setup(t);
  const {rows} = await db.query(`
    SELECT p.provolatile,p.prosecdef,
      has_function_privilege('service_role',p.oid,'execute') AS service,
      has_function_privilege('anon',p.oid,'execute') AS anon,
      has_function_privilege('authenticated',p.oid,'execute') AS authenticated
    FROM pg_proc p WHERE oid=$1::regprocedure
  `,[signature]);
  assert.deepEqual(rows,[{provolatile:'s',prosecdef:true,service:true,anon:false,authenticated:false}]);
  minimal(await raw(db,context),'recheck');
  for (const options of [{role:'anon'},{role:'authenticated'},{role:'postgres'},
    {jwt:'authenticated'},{jwt:''},{enabled:'off'},{transaction:'REPEATABLE READ READ ONLY'},
    {transaction:'READ COMMITTED READ WRITE'}]) {
    assert.equal(await raw(db,context,options),null,JSON.stringify(options));
  }
  for (const extra of [{user:ids.user,identity:ids.identity},{user:ids.user},{identity:ids.identity},
    {reviewId:randomUUID()},{reviewVersion:randomUUID()},{draftRevision:randomUUID()},
    {checkId:randomUUID()},{redirectId:randomUUID()}]) {
    const changed = {...context,...extra};
    assert.equal(await raw(db,changed),null);
    assert.equal(await slots.redirectStatus(changed),null);
  }
  for (const input of [null,{},command,{...context,checkId:undefined},
    {...context,destinationUrl:fixture.next},{...context,verdict:'no_known_threats'}]) {
    assert.equal(await slots.redirectStatus(input),null);
  }
  minimal(await slots.redirectStatus(context),'recheck');
  await verify(db,gateway,command,2,true);
});

test('each status read requires a current admin, profile, review and intact witnessed hold',bounded,async t => {
  const {db,gateway,command,slots,context} = await setup(t,true);
  const read = () => slots.redirectStatus(context);
  const change = async (sql,args=[]) => assert.equal((await db.query(sql,args)).rowCount,1);
  minimal(await read(),'recheck');
  await change('UPDATE public.admin_users SET is_active=false WHERE user_id=$1',[context.user]);
  assert.equal(await read(),null);
  await change('UPDATE public.admin_users SET is_active=true WHERE user_id=$1',[context.user]);
  minimal(await read(),'recheck');
  const profile = 'UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2';
  await change(profile,[ids.identity,context.user]);
  assert.equal(await read(),null);
  await change(profile,[context.identity,context.user]);
  minimal(await read(),'recheck');
  const version = 'UPDATE advertising_review_private.reviews SET version=$1 WHERE id=$2';
  await change(version,[randomUUID(),context.reviewId]);
  assert.equal(await read(),null);
  await change(version,[context.reviewVersion,context.reviewId]);
  minimal(await read(),'recheck');

  const hold = 'UPDATE advertising_observation_private.destination_hold SET ';
  await change(hold+"witness=sha256(uuid_send(gen_random_uuid())) WHERE destination_sha256=$1",[targetHash]);
  assert.equal(await read(),null);
  await change(hold+'witness=NULL,observed_at=NULL,response_status=NULL WHERE destination_sha256=$1',[targetHash]);
  assert.equal(await read(),null);
  await verify(db,gateway,command,2,true);
  await change('DELETE FROM advertising_observation_private.destination_hold WHERE destination_sha256=$1',[targetHash]);
  assert.equal(await read(),null);
  await verify(db,gateway,command,2,false);
});

test('status reflects both daily caps and provider pause without spending or repairing counters',bounded,async t => {
  const {db,gateway,command,slots,context} = await setup(t);
  const read = () => slots.redirectStatus(context);
  minimal(await read(),'recheck');
  await db.exec(`
    UPDATE advertising_observation_private.account_usage SET used=20;
    UPDATE advertising_link_safety_private.lookup_budget SET reservations=20;
  `);
  minimal(await read(),'wait','daily');
  await verify(db,gateway,command,20,true);

  // The actual actor still has 18 slots. Other accounts fill the global cap.
  await db.exec(`
    UPDATE advertising_observation_private.account_usage SET used=2;
    INSERT INTO advertising_observation_private.account_usage(bucket,used)
      SELECT advertising_observation_private.usage_key(salt,'other-accounts',n::text),
        CASE WHEN n=25 THEN 18 ELSE 20 END
      FROM advertising_observation_private.account_day CROSS JOIN generate_series(1,25) n;
    UPDATE advertising_link_safety_private.lookup_budget SET reservations=500;
  `);
  minimal(await read(),'wait','daily');
  await verify(db,gateway,command,500,true);
  await db.exec(`
    DELETE FROM advertising_observation_private.account_usage WHERE used IN (18,20);
    UPDATE advertising_link_safety_private.lookup_budget SET reservations=2;
    SELECT advertising_link_safety_private.backoff(
      floor(extract(epoch FROM clock_timestamp())*1000)::bigint,60000);
  `);
  minimal(await read(),'wait','provider');
  await verify(db,gateway,command,2,true);
  await db.exec('UPDATE advertising_link_safety_private.provider_state SET blocked_until=0');
  minimal(await read(),'recheck');
  await db.exec('UPDATE advertising_link_safety_private.lookup_budget SET reservations=3');
  assert.equal(await read(),null);
  const {rows} = await db.query(`
    SELECT reservations AS used,
      (SELECT sum(used)::int FROM advertising_observation_private.account_usage) AS attributed,
      (SELECT count(*)::int FROM advertising_observation_private.fixture_recheck) AS checks,
      (SELECT count(*)::int FROM advertising_observation_private.lookup_window WHERE destination_sha256=$1) AS windows
    FROM advertising_link_safety_private.lookup_budget WHERE singleton
  `,[targetHash]);
  assert.deepEqual(rows,[{used:3,attributed:2,checks:0,windows:0}]);
});
