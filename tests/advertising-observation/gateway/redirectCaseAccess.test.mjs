import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {admin,ids,queueV2} from '../../advertising-review-hardening/sql/fixture.mjs';
import {resumeRedirectBudget} from './redirectBudget.mjs';
import {observe,elapse,verify} from './redirectRecoveryFixture.mjs';

const bounded = {timeout:30000};
const signature = 'public.observation_find_redirect_case(uuid,uuid)';

async function setup(t) {
  const held = await observe(t,false);
  await elapse(held.db);
  const slots = await resumeRedirectBudget(held.db);
  return {...held,find:input => slots.findRedirectCase(input)};
}

// Exercise the service boundary without giving the JavaScript adapter a
// chance to discard an overbroad database result.
async function raw(db,actor,{role='service_role',jwt='service_role',enabled='on',
  transaction='READ COMMITTED READ ONLY'}={}) {
  assert.ok(['anon','authenticated','service_role','postgres'].includes(role));
  assert.ok(['READ COMMITTED READ ONLY','REPEATABLE READ READ ONLY','READ COMMITTED READ WRITE'].includes(transaction));
  await db.query('BEGIN ISOLATION LEVEL '+transaction);
  try {
    await db.query('SET LOCAL ROLE '+role);
    await db.query("SELECT set_config('request.jwt.claim.role',$1,true),set_config('fixture.lookup_enabled',$2,true)",
      [jwt,enabled]);
    const {rows} = await db.query('SELECT public.observation_find_redirect_case($1,$2) AS result',
      [actor.user,actor.identity]);
    return rows[0].result;
  } catch (error) {
    if (error.code==='42501') return null;
    throw error;
  } finally {await db.query('ROLLBACK');}
}

function minimal(value) {
  assert.ok(value);
  assert.deepEqual(Reflect.ownKeys(value).sort(),['reference','status']);
  assert.equal(typeof value.reference,'string');
  assert.match(value.reference,/^[0-9A-F]{12}$/);
  assert.ok(Number.isSafeInteger(value.status.asOf));
  assert.deepEqual(value.status,{blocked:true,reason:'unverified',next:'recheck',gate:null,
    retryAt:null,asOf:value.status.asOf,canNavigate:false,publishable:false});
  assert.doesNotMatch(JSON.stringify(value),/https?:|\/offer|\/final|[a-f0-9]{8}-[a-f0-9]{4}-|[a-f0-9]{64}/iu);
  return value.reference;
}

test('case discovery requires both service credentials and a read-only current snapshot',bounded,async t => {
  const {db,gateway,command,find} = await setup(t);
  const {rows} = await db.query(`
    SELECT p.provolatile,p.prosecdef,
      has_function_privilege('service_role',p.oid,'execute') AS service,
      has_function_privilege('anon',p.oid,'execute') AS anon,
      has_function_privilege('authenticated',p.oid,'execute') AS authenticated
    FROM pg_proc p WHERE oid=$1::regprocedure
  `,[signature]);
  assert.deepEqual(rows,[{provolatile:'s',prosecdef:true,service:true,anon:false,authenticated:false}]);
  const reference = minimal(await raw(db,admin));
  for (const options of [{role:'anon'},{role:'authenticated'},{role:'postgres'},
    {jwt:'authenticated'},{jwt:''},{enabled:'off'},{transaction:'REPEATABLE READ READ ONLY'},
    {transaction:'READ COMMITTED READ WRITE'}]) {
    assert.equal(await raw(db,admin,options),null,JSON.stringify(options));
  }
  const found = await find(admin);
  assert.equal(minimal(found),reference);
  assert.ok(Object.isFrozen(found) && Object.isFrozen(found.status));
  await verify(db,gateway,command,2,true);
});

test('another active admin and a valid second profile of the same admin cannot find the case',bounded,async t => {
  const {db,gateway,command,find} = await setup(t);
  const reference = minimal(await find(admin));
  const other = {user:ids.businessUser,identity:ids.businessIdentity};
  const switched = {user:admin.user,identity:randomUUID()};
  const hidden = async actor => {
    assert.equal(await raw(db,actor),null);
    assert.equal(await find(actor),null);
  };
  await hidden({user:ids.user,identity:ids.identity});
  await db.query('INSERT INTO public.admin_users VALUES($1,true)',[other.user]);
  // Both unrelated contexts can actually use the normal reviewer queue.
  assert.ok(Array.isArray((await queueV2(db,other)).items));
  await hidden(other);
  await hidden({user:other.user,identity:admin.identity});
  await db.query("INSERT INTO public.identities VALUES($1,'private',$2,NULL,'Second profile','active')",
    [switched.identity,admin.user]);
  const activate = async actor => {
    const changed = await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',
      [actor.identity,actor.user]);
    assert.equal(changed.rowCount,1);
  };
  await activate(switched);
  assert.ok(Array.isArray((await queueV2(db,switched)).items));
  await hidden(admin);
  await hidden(switched);
  await activate(admin);
  assert.equal(minimal(await find(admin)),reference);
  await verify(db,gateway,command,2,true);
});

test('case discovery rejects caller-supplied selectors and rechecks access and review version',bounded,async t => {
  const {db,gateway,command,find} = await setup(t);
  const reference = minimal(await find(admin));
  for (const input of [null,{},[],command,{user:admin.user},{...admin,user:null},{...admin,user:admin.identity},
    {...admin,identity:randomUUID()},{...admin,reference},{...admin,checkId:command.checkId},
    {...admin,redirectId:command.redirectId},{...admin,reviewId:command.reviewId},
    {...admin,requestId:command.requestId},{...admin,destinationUrl:'https://example.test/offer'}]) {
    assert.equal(await find(input),null);
  }
  const change = async (sql,args) => assert.equal((await db.query(sql,args)).rowCount,1);
  for (const [sql,id,denied,restored] of [
    ['UPDATE public.admin_users SET is_active=$2 WHERE user_id=$1',admin.user,false,true],
    ['UPDATE account_lifecycle_private.account_states SET state=$2 WHERE account_user_id=$1',admin.user,'suspended','active'],
    ['UPDATE account_lifecycle_private.account_states SET state=$2 WHERE account_user_id=$1',ids.user,'suspended','active'],
    ['UPDATE advertising_review_private.reviews SET version=$2 WHERE id=$1',command.reviewId,randomUUID(),command.reviewVersion],
  ]) {
    await change(sql,[id,denied]);
    assert.equal(await raw(db,admin),null);
    assert.equal(await find(admin),null);
    await change(sql,[id,restored]);
    assert.equal(minimal(await find(admin)),reference);
  }
  await verify(db,gateway,command,2,true);
});
