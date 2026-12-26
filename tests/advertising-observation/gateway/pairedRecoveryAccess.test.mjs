import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {admin,ids,queueV2} from '../../advertising-review-hardening/sql/fixture.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {policyVersion} from './redirectRecoveryFixture.mjs';
import {resumeRedirectBudget} from './redirectBudget.mjs';
import {pairedFixture} from './pairedFixture.mjs';

const bounded = {timeout:30000};
const signal = () => new AbortController().signal;

async function setup(t) {
  const {db,first,second} = await pairedFixture(t);
  const slots = await resumeRedirectBudget(db);
  const calls = [];
  const provider = {async check(request) {
    calls.push(request);
    return {...request,policyVersion,result:fixture.clear(Date.now())};
  }};
  let session = admin;
  const discover = () => slots.recoveryCases(() => session,provider);
  const cases = await discover();
  assert.equal(cases.length,2);
  const a = cases.find(item => item.reference===first.reference);
  const b = cases.find(item => item.reference===second.reference);
  assert.match(a.caseKey,/^[a-f0-9]{64}$/);
  assert.match(b.caseKey,/^[a-f0-9]{64}$/);
  assert.notEqual(a.caseKey,b.caseKey);
  return {db,slots,first,second,a,b,calls,provider,discover,login:actor => {session=actor;}};
}

async function actionFor(panel,kind) {
  const reply = await panel.read(signal());
  assert.equal(reply.caseKey,panel.caseKey);
  assert.equal(reply.value.record.reference,panel.reference);
  assert.equal(reply.value.record.status.blocked,true);
  assert.equal(reply.value.action.kind,kind);
  return reply.value.action;
}

async function run(panel,action,value,operationId) {
  const reply = await panel.run(action,signal(),operationId);
  const expected = {caseKey:panel.caseKey,value};
  if (operationId) expected.operationId = operationId;
  assert.deepEqual(reply,expected);
}

async function proof(panel,operationId,known) {
  const reply = await panel.check({operationId},signal());
  assert.equal(reply.caseKey,panel.caseKey);
  assert.equal(reply.operationId,operationId);
  if (!known) return assert.equal(reply.value,null);
  assert.equal(reply.value.operationId,operationId);
  assert.equal(reply.value.outcome,'removed');
}

// Include the tuple version so a rewrite of the other hold is visible even
// if it still appears blocked in the UI.
async function held(db) {
  return (await db.query(`
    SELECT destination_sha256 AS target,xmin::text AS written
    FROM advertising_observation_private.destination_hold ORDER BY destination_sha256
  `)).rows;
}

async function usage(db,lookups,receipts) {
  const {rows} = await db.query(`
    SELECT reservations AS used,
      (SELECT sum(used)::int FROM advertising_observation_private.account_usage) AS attributed,
      (SELECT count(*)::int FROM advertising_observation_private.confirmation_receipt) AS receipts
    FROM advertising_link_safety_private.lookup_budget WHERE singleton
  `);
  assert.deepEqual(rows,[{used:lookups,attributed:lookups,receipts}]);
}

test('crossed actions and receipt selectors cannot move a decision between two live cases',bounded,async t => {
  const {db,slots,a,b,calls,provider,first,second} = await setup(t);
  const before = await held(db);
  const [startA,startB] = await Promise.all([actionFor(a,'recheck'),actionFor(b,'recheck')]);
  await Promise.all([run(a,startB,false),run(b,startA,false)]);
  assert.equal(await slots.recheckCase(admin,startB,provider),false);
  assert.equal(await slots.recheckRedirect(second.command,provider),false);
  assert.equal(calls.length,0);
  assert.deepEqual(await held(db),before);
  await usage(db,2,0);

  await run(a,startA,true);
  await run(b,startB,true);
  assert.deepEqual(calls.map(c => [c.fromCheckId,c.destinationUrl]),
    [first,second].map(c => [c.command.checkId,c.redirectUrl]));
  const [confirmA,confirmB] = await Promise.all([actionFor(a,'confirm'),actionFor(b,'confirm')]);
  const ready = await held(db);
  const opA = randomUUID(), opB = randomUUID();
  await Promise.all([run(a,confirmB,false,opA),run(b,confirmA,false,opB)]);
  assert.equal(await slots.confirmCase(admin,confirmB,signal(),opA),false);
  assert.deepEqual(await held(db),ready);
  await usage(db,4,0);

  await run(a,confirmA,true,opA);
  const remaining = ready.filter(row => row.target===second.targetHash);
  assert.equal(remaining.length,1);
  assert.deepEqual(await held(db),remaining);
  assert.equal(await slots.reviewRedirectCase(admin),null);
  assert.equal((await slots.confirmationResult(admin,{operationId:opA})).outcome,'removed');
  await Promise.all([proof(a,opA,true),proof(b,opA,false)]);

  // The same UUID cannot commit twice, even if both action proofs were valid.
  // A conflict during receipt insertion must roll the entire deletion back.
  await run(b,confirmB,false,opA);
  assert.deepEqual(await held(db),remaining);
  await usage(db,4,1);
  await proof(b,opA,false);
  await run(b,confirmB,true,opB);
  assert.deepEqual(await held(db),[]);
  assert.equal(await slots.confirmationResult(admin,{operationId:opB}),null);
  await Promise.all([proof(b,opB,true),proof(a,opB,false),proof(b,opA,false),proof(a,opA,true)]);
  assert.equal(calls.length,2);
  await usage(db,4,2);
});

test('open panels reauthorize the session, role, profile and individual advertiser on each call',
  bounded,async t => {
    const {db,a,b,calls,discover,login} = await setup(t);
    const change = async (sql,id,value) => assert.equal((await db.query(sql,[id,value])).rowCount,1);
    const other = {user:ids.businessUser,identity:ids.businessIdentity};
    await db.query('INSERT INTO public.admin_users VALUES($1,true)',[other.user]);
    assert.ok(Array.isArray((await queueV2(db,other)).items));
    const switched = {user:admin.user,identity:randomUUID()};
    await db.query("INSERT INTO public.identities VALUES($1,'private',$2,NULL,'Second profile','active')",
      [switched.identity,admin.user]);
    const startA = await actionFor(a,'recheck');
    const startB = await actionFor(b,'recheck');
    const before = await held(db);
    const hidden = async panel => assert.deepEqual(await panel.read(signal()),{caseKey:panel.caseKey,value:null});
    for (const actor of [null,{user:ids.user,identity:ids.identity},other]) {
      login(actor);
      assert.deepEqual(await discover(),[]);
      await Promise.all([hidden(a),hidden(b),run(a,startA,false),run(b,startB,false)]);
    }
    login(admin);
    assert.deepEqual(await held(db),before);
    assert.equal(calls.length,0);
    const firstId = randomUUID();
    await run(a,startA,true);
    await run(a,await actionFor(a,'confirm'),true,firstId);
    await run(b,startB,true);
    const confirmB = await actionFor(b,'confirm');
    const remaining = await held(db);
    const deny = async () => {
      assert.deepEqual(await discover(),[]);
      await Promise.all([proof(a,firstId,false),hidden(b),run(b,confirmB,false,randomUUID())]);
      assert.deepEqual(await held(db),remaining);
    };
    login(other);
    await deny();
    login(admin);
    const active = 'UPDATE public.admin_users SET is_active=$2 WHERE user_id=$1';
    await change(active,admin.user,false);
    await deny();
    await change(active,admin.user,true);
    const profile = 'UPDATE public.profiles SET active_identity_id=$2 WHERE id=$1';
    await change(profile,admin.user,switched.identity);
    await deny();
    login(switched);
    assert.ok(Array.isArray((await queueV2(db,switched)).items));
    await deny();
    await change(profile,admin.user,admin.identity);
    login(admin);

    const state = 'UPDATE account_lifecycle_private.account_states SET state=$2 WHERE account_user_id=$1';
    await change(state,ids.user,'suspended');
    await proof(a,firstId,false);
    await actionFor(b,'confirm');
    await change(state,ids.user,'active');
    await change(state,ids.businessUser,'suspended');
    await proof(a,firstId,true);
    await hidden(b);
    await run(b,confirmB,false,randomUUID());
    await change(state,ids.businessUser,'active');
    await actionFor(b,'confirm');
    assert.deepEqual(await held(db),remaining);
    assert.equal(calls.length,2);
    await usage(db,4,1);
  });

// Exercise the actual SQL projections, without the broker or the browser
// decoding a response or filtering an unauthorized result.
async function raw(db,sql,args,{role='service_role',jwt='service_role',enabled='on',
  transaction='READ COMMITTED READ ONLY'}={}) {
  assert.ok(['anon','authenticated','service_role','postgres'].includes(role));
  assert.ok(['READ COMMITTED READ ONLY','REPEATABLE READ READ ONLY','READ COMMITTED READ WRITE'].includes(transaction));
  await db.query('BEGIN ISOLATION LEVEL '+transaction);
  try {
    await db.query('SET LOCAL ROLE '+role);
    await db.query("SELECT set_config('request.jwt.claim.role',$1,true),set_config('fixture.lookup_enabled',$2,true)",
      [jwt,enabled]);
    const {rows} = await db.query(sql,[admin.user,admin.identity,...args]);
    return rows[0].result;
  } catch (error) {
    if (error.code==='42501') return null;
    throw error;
  } finally {await db.query('ROLLBACK');}
}

test('discovery, scoped review and scoped receipt require a current read-only service statement',
  bounded,async t => {
    const {db,a,b,calls} = await setup(t);
    const signatures = ['public.observation_recovery_cases(uuid,uuid)',
      'public.observation_scoped_review(uuid,uuid,text)','public.observation_scoped_result(uuid,uuid,uuid,text)'];
    const boundary = await db.query(`
      SELECT p.provolatile,p.prosecdef,
        has_function_privilege('service_role',p.oid,'execute') AS service,
        has_function_privilege('anon',p.oid,'execute') AS anon,
        has_function_privilege('authenticated',p.oid,'execute') AS authenticated
      FROM pg_proc p WHERE oid IN ($1::regprocedure,$2::regprocedure,$3::regprocedure)
    `,signatures);
    assert.deepEqual(boundary.rows,signatures.map(() =>
      ({provolatile:'s',prosecdef:true,service:true,anon:false,authenticated:false})));
    const exposed = await db.query(`
      SELECT p.proname,role_name FROM pg_proc p
      CROSS JOIN unnest(ARRAY['anon','authenticated','service_role']) role_name
      WHERE p.pronamespace='advertising_observation_private'::regnamespace
        AND has_function_privilege(role_name,p.oid,'execute')
    `);
    assert.deepEqual(exposed.rows,[]);

    // Keep a live hold and a completed receipt in the same snapshot.
    const id = randomUUID();
    await run(a,await actionFor(a,'recheck'),true);
    await run(a,await actionFor(a,'confirm'),true,id);
    const before = await held(db);
    const directory = 'SELECT public.observation_recovery_cases($1,$2) AS result';
    const review = 'SELECT public.observation_scoped_review($1,$2,$3) AS result';
    const result = 'SELECT public.observation_scoped_result($1,$2,$3,$4) AS result';
    const entries = await raw(db,directory,[]);
    assert.deepEqual(entries,[a,b].map(({caseKey,reference}) => ({caseKey,reference}))
      .sort((left,right) => left.caseKey.localeCompare(right.caseKey)));
    assert.equal((await raw(db,review,[b.caseKey])).record.reference,b.reference);
    assert.equal(await raw(db,review,[a.caseKey]),null);
    assert.equal((await raw(db,result,[id,a.caseKey])).outcome,'removed');
    assert.equal(await raw(db,result,[id,b.caseKey]),null);
    assert.equal(await raw(db,result,[id,null]),null);
    for (const options of [{role:'anon'},{role:'authenticated'},{role:'postgres'},
      {jwt:'authenticated'},{jwt:''},{enabled:'off'},{transaction:'REPEATABLE READ READ ONLY'},
      {transaction:'READ COMMITTED READ WRITE'}]) {
      assert.deepEqual((await raw(db,directory,[],options)) ?? [],[],JSON.stringify(options));
      assert.equal(await raw(db,review,[b.caseKey],options),null,JSON.stringify(options));
      assert.equal(await raw(db,result,[id,a.caseKey],options),null,JSON.stringify(options));
    }
    assert.deepEqual(await held(db),before);
    assert.equal(calls.length,1);
    await usage(db,3,1);
  });
