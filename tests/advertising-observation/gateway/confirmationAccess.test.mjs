import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {admin,ids,queueV2} from '../../advertising-review-hardening/sql/fixture.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {resumeRedirectBudget} from './redirectBudget.mjs';
import {observe,elapse,verify,policyVersion} from './redirectRecoveryFixture.mjs';

const bounded = {timeout:30000};
const rpc = 'public.observation_confirmation_result(uuid,uuid,uuid)';
const receipt = 'advertising_observation_private.confirmation_receipt';

// Check the actual RPC projection too. Client validation must not be the
// only thing keeping a receipt private or keeping an old snapshot out.
async function raw(db,actor,operationId,{role='service_role',jwt='service_role',
  transaction='READ COMMITTED READ ONLY'}={}) {
  assert.ok(['anon','authenticated','service_role','postgres'].includes(role));
  assert.ok(['READ COMMITTED READ ONLY','REPEATABLE READ READ ONLY','READ COMMITTED READ WRITE'].includes(transaction));
  await db.query('BEGIN ISOLATION LEVEL '+transaction);
  try {
    await db.query('SET LOCAL ROLE '+role);
    await db.query("SELECT set_config('request.jwt.claim.role',$1,true)",[jwt]);
    const {rows} = await db.query('SELECT public.observation_confirmation_result($1,$2,$3) AS result',
      [actor.user,actor.identity,operationId]);
    return rows[0].result;
  } catch (error) {
    if (error.code==='42501') return null;
    throw error;
  } finally {await db.query('ROLLBACK');}
}

function exact(result,operationId,confirmedAt) {
  assert.ok(result);
  assert.deepEqual(Reflect.ownKeys(result).sort(),['asOf','confirmedAt','operationId','outcome']);
  assert.equal(result.operationId,operationId);
  assert.equal(result.outcome,'removed');
  assert.equal(result.confirmedAt,confirmedAt);
  assert.ok(Number.isSafeInteger(result.asOf) && result.asOf>=confirmedAt && result.asOf-confirmedAt<86400000);
}

async function setup(t) {
  const {db,gateway,command} = await observe(t,false);
  await elapse(db);
  const slots = await resumeRedirectBudget(db);
  const selector = Object.freeze({operationId:randomUUID()});
  const read = () => slots.confirmationResult(admin,selector);
  let calls = 0;
  const start = await slots.reviewRedirectCase(admin);
  assert.equal(await slots.recheckCase(admin,start.action,{async check(request) {
    calls++;
    return {...request,policyVersion,result:fixture.clear(Date.now())};
  }}),true);
  const {action} = await slots.reviewRedirectCase(admin);
  assert.equal(action.kind,'confirm');
  assert.equal(await read(),null);
  await verify(db,gateway,command,3,true);
  assert.equal(await slots.confirmCase(admin,action,undefined,selector.operationId),true);

  const state = async () => (await db.query(`
    SELECT xmin::text AS written,confirmed_at FROM advertising_observation_private.confirmation_receipt
  `)).rows;
  const before = await state();
  assert.equal(before.length,1);
  const confirmedAt = Number(before[0].confirmed_at);
  assert.ok(Number.isSafeInteger(confirmedAt) && confirmedAt>0);
  const unchanged = async () => {
    assert.equal(calls,1);
    assert.deepEqual(await state(),before);
    await verify(db,gateway,command,3,false);
  };
  return {db,command,slots,selector,read,confirmedAt,unchanged};
}

test('receipt lookup is restricted to a read-only service statement and reveals only the exact outcome',
  bounded,async t => {
    const {db,selector:{operationId},read,confirmedAt,unchanged} = await setup(t);
    const {rows} = await db.query(`
      SELECT role_name,has_function_privilege(role_name,p.oid,'execute') AS rpc,
        has_table_privilege(role_name,c.oid,'select,insert,update,delete,truncate') AS direct,
        c.relrowsecurity AS rls,p.prosecdef AS definer,p.provolatile AS volatility
      FROM pg_proc p CROSS JOIN pg_class c CROSS JOIN unnest(ARRAY['anon','authenticated','service_role']) role_name
      WHERE p.oid=$1::regprocedure AND c.oid=$2::regclass ORDER BY role_name
    `,[rpc,receipt]);
    assert.deepEqual(rows,['anon','authenticated','service_role'].map(role_name =>
      ({role_name,rpc:role_name==='service_role',direct:false,rls:true,definer:true,volatility:'s'})));
    exact(await raw(db,admin,operationId),operationId,confirmedAt);
    for (const options of [{role:'anon'},{role:'authenticated'},{role:'postgres'},
      {jwt:'authenticated'},{jwt:''},{transaction:'REPEATABLE READ READ ONLY'},
      {transaction:'READ COMMITTED READ WRITE'}]) {
      assert.equal(await raw(db,admin,operationId,options),null,JSON.stringify(options));
    }
    for (const result of await Promise.all([read(),read(),read()])) {
      exact(result,operationId,confirmedAt);
      assert.ok(Object.isFrozen(result));
    }
    await unchanged();
  });

test('an operation ID never grants access after a role, active profile, availability or version change',
  bounded,async t => {
    const {db,command,slots,selector,read,confirmedAt,unchanged} = await setup(t);
    const denied = async actor => {
      assert.equal(await raw(db,actor,selector.operationId),null);
      assert.equal(await slots.confirmationResult(actor,selector),null);
    };
    await denied({user:ids.user,identity:ids.identity});
    const other = {user:ids.businessUser,identity:ids.businessIdentity};
    await db.query('INSERT INTO public.admin_users VALUES($1,true)',[other.user]);
    assert.ok(Array.isArray((await queueV2(db,other)).items));
    await denied(other);
    const switched = {user:admin.user,identity:randomUUID()};
    await db.query("INSERT INTO public.identities VALUES($1,'private',$2,NULL,'Second profile','active')",
      [switched.identity,admin.user]);
    for (const [sql,id,revoked,restored] of [
      ['UPDATE public.profiles SET active_identity_id=$2 WHERE id=$1',admin.user,switched.identity,admin.identity],
      ['UPDATE public.admin_users SET is_active=$2 WHERE user_id=$1',admin.user,false,true],
      ['UPDATE account_lifecycle_private.account_states SET state=$2 WHERE account_user_id=$1',admin.user,'suspended','active'],
      ['UPDATE account_lifecycle_private.account_states SET state=$2 WHERE account_user_id=$1',ids.user,'suspended','active'],
      ['UPDATE advertising_review_private.reviews SET version=$2 WHERE id=$1',command.reviewId,randomUUID(),command.reviewVersion],
    ]) {
      assert.equal((await db.query(sql,[id,revoked])).rowCount,1);
      await denied(admin);
      if (revoked===switched.identity) {
        assert.ok(Array.isArray((await queueV2(db,switched)).items));
        await denied(switched);
      }
      assert.equal((await db.query(sql,[id,restored])).rowCount,1);
      exact(await read(),selector.operationId,confirmedAt);
    }
    await unchanged();
  });

test('missing, malformed, overbroad and expired operation selectors give no confirmation',
  bounded,async t => {
    const {db,command,slots,selector,read,confirmedAt,unchanged} = await setup(t);
    const {operationId} = selector;
    const different = randomUUID();
    assert.equal(await raw(db,admin,different),null);
    for (const input of [null,{},[],operationId,command,{operationId:different},{operationId:command.requestId},
      {operationId:'bad'},{operationId:null},{operationId:[operationId]},{operationId:operationId+' '},
      {...selector,actor:admin.user},{...selector,outcome:'removed'},{...selector,action:'confirm'},
      {...selector,checkId:command.checkId},{...selector,destinationUrl:fixture.next}]) {
      assert.equal(await slots.confirmationResult(admin,input),null);
    }
    for (const actor of [null,{},command,{...admin,operationId},{...admin,identity:randomUUID()}]) {
      assert.equal(await slots.confirmationResult(actor,selector),null);
    }
    exact(await read(),operationId,confirmedAt);
    await unchanged();
    // Age just the receipt. An absent hold must never substitute for it.
    const aged = await db.query(`
      UPDATE advertising_observation_private.confirmation_receipt SET confirmed_at=confirmed_at-86400000
    `);
    assert.equal(aged.rowCount,1);
    assert.equal(await raw(db,admin,operationId),null);
    assert.equal(await read(),null);
  });
