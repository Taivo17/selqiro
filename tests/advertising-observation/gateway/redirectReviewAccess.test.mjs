import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {admin,ids,queueV2} from '../../advertising-review-hardening/sql/fixture.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {resumeRedirectBudget} from './redirectBudget.mjs';
import {observe,elapse,verify,policyVersion} from './redirectRecoveryFixture.mjs';

const bounded = {timeout:30000};

async function setup(t) {
  const held = await observe(t,false);
  const slots = await resumeRedirectBudget(held.db);
  const waiting = await slots.reviewRedirectCase(admin);
  assert.equal(waiting.record.status.next,'wait');
  assert.equal(waiting.action,null);
  await elapse(held.db);
  const calls = [];
  const provider = {async check(request) {
    calls.push(request);
    return {...request,policyVersion,result:fixture.clear(Date.now())};
  }};
  return {...held,slots,calls,provider};
}

async function actionFor(slots,kind) {
  const response = await slots.reviewRedirectCase(admin);
  assert.deepEqual(Object.keys(response).sort(),['action','record']);
  const {record,action} = response;
  assert.ok(Object.isFrozen(response) && Object.isFrozen(record) && Object.isFrozen(action));
  assert.equal(record.status.blocked,true);
  assert.equal(record.status.next,kind);
  assert.deepEqual(Object.keys(action).sort(),['issuedAt','kind','proof']);
  assert.equal(action.kind,kind);
  assert.equal(action.issuedAt,record.status.asOf);
  assert.match(action.proof,/^[0-9a-f]{64}$/);
  assert.doesNotMatch(JSON.stringify(response),/https?:|\/offer|\/final|[a-f0-9]{8}-[a-f0-9]{4}-/iu);
  return action;
}

function invalidActions(action,command) {
  const {proof,issuedAt} = action;
  const changed = (proof[0]==='0'?'1':'0')+proof.slice(1);
  return [null,{},[],command,{...action,proof:changed},{...action,issuedAt:issuedAt-1},
    {...action,issuedAt:issuedAt-60001},{...action,issuedAt:issuedAt+60001},
    {...action,kind:action.kind==='confirm'?'recheck':'confirm'},
    {...action,checkId:command.checkId},{...action,redirectId:command.redirectId},
    {...action,requestId:command.requestId},{...action,destinationUrl:fixture.next}];
}

// Construct a matching version for a past timestamp in the isolated fixture.
// Check the lifetime separately from modifying a current action's issuedAt.
async function expiredAction(db,action) {
  const issuedAt = action.issuedAt-60001;
  const {rows} = await db.query(`
    SELECT advertising_observation_private.case_proof($1,$2,h,$3,$4) AS proof
    FROM advertising_observation_private.destination_hold h WHERE h.witness IS NOT NULL
  `,[admin.user,admin.identity,action.kind,issuedAt]);
  assert.equal(rows.length,1);
  assert.match(rows[0].proof,/^[0-9a-f]{64}$/);
  return {...action,issuedAt,proof:rows[0].proof};
}

test('recovered actions are bound to their purpose and never accept client-selected targets or jobs',
  bounded,async t => {
    const {db,gateway,command,slots,calls,provider} = await setup(t);
    const start = await actionFor(slots,'recheck');
    assert.equal(await slots.recheckCase(admin,await expiredAction(db,start),provider),false);
    for (const invalid of invalidActions(start,command)) {
      assert.equal(await slots.recheckCase(admin,invalid,provider),false);
    }
    assert.equal(await slots.confirmCase(admin,start),false);
    assert.equal(await slots.recheckCase(command,start,provider),false);
    assert.equal(await slots.recheckCase(admin,start,provider,AbortSignal.abort()),false);
    assert.equal(calls.length,0);
    await verify(db,gateway,command,2,true);

    assert.equal(await slots.recheckCase(admin,start,provider),true);
    const confirm = await actionFor(slots,'confirm');
    assert.equal(await slots.confirmCase(admin,await expiredAction(db,confirm)),false);
    assert.equal(await slots.recheckCase(admin,confirm,provider),false);
    assert.equal(await slots.confirmCase(admin,start),false);
    for (const invalid of invalidActions(confirm,command)) {
      assert.equal(await slots.confirmCase(admin,invalid),false);
    }
    assert.equal(calls.length,1);
    await verify(db,gateway,command,3,true);
  });

test('both steps revalidate the original reviewer, active profile, live role and approved version',
  bounded,async t => {
    const {db,gateway,command,slots,calls,provider} = await setup(t);
    const other = {user:ids.businessUser,identity:ids.businessIdentity};
    await db.query('INSERT INTO public.admin_users VALUES($1,true)',[other.user]);
    assert.ok(Array.isArray((await queueV2(db,other)).items));
    const switched = {user:admin.user,identity:randomUUID()};
    await db.query("INSERT INTO public.identities VALUES($1,'private',$2,NULL,'Second profile','active')",
      [switched.identity,admin.user]);
    const change = async (sql,id,value) => assert.equal((await db.query(sql,[id,value])).rowCount,1);
    for (const kind of ['recheck','confirm']) {
      const action = await actionFor(slots,kind);
      const denied = async actor => {
        assert.equal(await slots.reviewRedirectCase(actor),null);
        const ok = kind==='recheck'
          ? await slots.recheckCase(actor,action,provider) : await slots.confirmCase(actor,action);
        assert.equal(ok,false);
      };
      await denied(other);
      await denied({user:admin.user,identity:other.identity});
      for (const [sql,id,revoked,restored] of [
        ['UPDATE public.profiles SET active_identity_id=$2 WHERE id=$1',admin.user,switched.identity,admin.identity],
        ['UPDATE public.admin_users SET is_active=$2 WHERE user_id=$1',admin.user,false,true],
        ['UPDATE account_lifecycle_private.account_states SET state=$2 WHERE account_user_id=$1',ids.user,'suspended','active'],
        ['UPDATE advertising_review_private.reviews SET version=$2 WHERE id=$1',command.reviewId,randomUUID(),command.reviewVersion],
      ]) {
        await change(sql,id,revoked);
        await denied(admin);
        if (revoked===switched.identity) {
          assert.ok(Array.isArray((await queueV2(db,switched)).items));
          await denied(switched);
        }
        await change(sql,id,restored);
      }
      assert.equal(calls.length,kind==='recheck'?0:1);
      await verify(db,gateway,command,kind==='recheck'?2:3,true);
      if (kind==='recheck') assert.equal(await slots.recheckCase(admin,await actionFor(slots,kind),provider),true);
    }
  });

test('a changed hold invalidates the previously displayed action even with the same case label',
  bounded,async t => {
    const {db,gateway,command,slots,calls,provider} = await setup(t);
    const previous = await slots.reviewRedirectCase(admin);
    assert.equal(previous.action.kind,'recheck');
    const changed = await db.query(`
      UPDATE advertising_observation_private.destination_hold
      SET ticket=sha256(uuid_send(gen_random_uuid())) WHERE ticket IS NOT NULL
    `);
    assert.equal(changed.rowCount,1);
    const current = await slots.reviewRedirectCase(admin);
    assert.equal(current.record.reference,previous.record.reference);
    assert.equal(current.action.kind,'recheck');
    assert.equal(await slots.recheckCase(admin,previous.action,provider),false);
    assert.equal(calls.length,0);
    await verify(db,gateway,command,2,true);
    assert.equal(await slots.recheckCase(admin,current.action,provider),true);
    assert.equal(calls.length,1);
    await verify(db,gateway,command,3,true);
  });

test('two reviewers of the same session race once and neither action can be replayed after cooldown',
  bounded,async t => {
    const {db,gateway,command,slots,calls,provider} = await setup(t);
    const issuers = [slots,await resumeRedirectBudget(db)];
    const first = await actionFor(issuers[0],'recheck');
    await delay(5);
    const second = await actionFor(issuers[1],'recheck');
    assert.notEqual(first.proof,second.proof);
    const actions = [first,second];
    const results = await Promise.all(issuers.map((issuer,i) => {
      const stop = new AbortController();
      return issuer.recheckCase(admin,actions[i],{async check(request) {
        calls.push(request);
        stop.abort();
        return {...request,policyVersion,result:fixture.clear(Date.now())};
      }},stop.signal);
    }));
    assert.deepEqual(results,[false,false]);
    assert.equal(calls.length,1);
    await verify(db,gateway,command,3,true);

    // Advance only the disposable cooldown, leaving both original timestamps
    // fresh so the old actions cannot be rejected merely due to elapsed time.
    await elapse(db);
    const fresh = await actionFor(slots,'recheck');
    for (const old of actions) assert.equal(await slots.recheckCase(admin,old,provider),false);
    assert.equal(calls.length,1);
    await verify(db,gateway,command,3,true);
    assert.equal(await slots.recheckCase(admin,fresh,provider),true);
    assert.equal(calls.length,2);
    await verify(db,gateway,command,4,true);
  });
