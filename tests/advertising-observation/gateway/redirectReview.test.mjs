import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {targetHash} from './redirectProvider.mjs';
import helpers from '../../helpers/jobs-public-loader.cjs';
import runtime from '../../publication-followup-v1/client-render-runtime.cjs';
import {admin} from '../../advertising-review-hardening/sql/fixture.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {resumeRedirectBudget} from './redirectBudget.mjs';
import {observe,elapse,verify,policyVersion} from './redirectRecoveryFixture.mjs';

const load = helpers.loader();
const root = 'src/features/advertising-observation/';
const {React,renderToStaticMarkup} = runtime;
const {RedirectReviewView} = load(root+'components/RedirectCaseReview.tsx');
const {createReviewStore} = load(root+'model/reviewStore.ts');
const bounded = {timeout:30000};

function view(store) {
  const state = store.snapshot();
  const html = renderToStaticMarkup(React.createElement(RedirectReviewView,
    {state,onCheck:store.checkResult,onFind:store.refresh,onAsk:store.ask,onCancel:store.cancel,onSubmit:store.submit}));
  assert.doesNotMatch(html,/https?:|href=|[a-f0-9]{64}|[a-f0-9]{8}-[a-f0-9]{4}-|\/final|\/offer/i);
  return html;
}

// Simulate only loss of the acknowledgement, after SQL has really committed.
function loseReply(db,match) {
  let lost = 0;
  return {...db,lost:() => lost,async connect() {
    const client = await db.connect();
    let writing = false;
    return {
      end:() => client.end(),
      async query(sql,...values) {
        const response = await client.query(sql,...values);
        if (sql.includes(match)) writing = true;
        if (writing && sql==='COMMIT' && response.command==='COMMIT') {
          lost++;
          throw Error('acknowledgement_lost');
        }
        return response;
      },
    };
  }};
}

async function setup(t,mode='clear',lose=null) {
  const held = await observe(t,false);
  const {db} = held;
  await elapse(db);
  const connection = lose ? loseReply(db,lose) : db;
  const slots = await resumeRedirectBudget(connection);
  const operations = [];
  const calls = [];
  const provider = {async check(request) {
    calls.push(request);
    if (mode==='failure') throw Error('provider_unavailable');
    const result = mode==='threat' ? fixture.threat(Date.now()) : fixture.clear(Date.now());
    return {...request,policyVersion,result};
  }};
  const store = createReviewStore(async () => {
    operations.push('read');
    return slots.reviewRedirectCase(admin);
  },(action,signal,operationId) => {
    operations.push(action.kind);
    return action.kind==='recheck' ? slots.recheckCase(admin,action,provider,signal)
      : slots.confirmCase(admin,action,signal,operationId);
  },selector => {
    operations.push('receipt');
    return slots.confirmationResult(admin,selector);
  });
  t.after(store.mount());
  assert.deepEqual(operations,[]);
  await store.refresh();
  assert.match(view(store),/Alusta järelkontrolli/);
  assert.doesNotMatch(view(store),/Kinnita tulemus/);
  store.ask();
  assert.match(view(store),/Kas alustada sõltumatut järelkontrolli/);
  await verify(db,held.gateway,held.command,2,true);
  return {...held,slots,store,operations,calls,connection};
}

test('the recovered panel rereads the persisted result and requires a separate confirmation',bounded,async t => {
  const {db,command,gateway,store,operations,calls,slots} = await setup(t);
  const reference = store.snapshot().snapshot.reference;
  const prompt = store.snapshot();
  await Promise.all([store.submit(prompt),store.submit(prompt)]);
  assert.deepEqual(operations,['read','recheck','read']);
  assert.equal(calls.length,1);
  assert.equal(calls[0].destinationUrl,fixture.next);
  assert.equal(calls[0].fromCheckId,command.checkId);
  assert.notEqual(calls[0].checkId,command.redirectId);
  assert.equal(store.snapshot().snapshot.reference,reference);
  assert.match(view(store),/Kinnita tulemus/);
  assert.doesNotMatch(view(store),/Alusta järelkontrolli/);
  store.ask();
  assert.match(view(store),/Kinnita ja eemalda blokeering/);
  const cancelled = store.snapshot();
  store.cancel();
  await store.submit(cancelled);
  await verify(db,gateway,command,3,true);
  assert.equal((await slots.reviewRedirectCase(admin)).record.status.blocked,true);
  store.ask();
  await Promise.all([store.submit(),store.submit()]);
  assert.deepEqual(operations,['read','recheck','read','confirm']);
  assert.equal(calls.length,1);
  assert.match(view(store),/blokeering eemaldati/);
  await verify(db,gateway,command,3,false);
  assert.equal(await slots.reviewRedirectCase(admin),null);
});

for (const mode of ['failure','threat','write failure','quota']) {
  test('case stays held with no confirmation after '+mode,bounded,async t => {
    const {db,command,gateway,store,slots,operations,calls} = await setup(t,mode);
    if (mode==='quota') await db.exec(`
      UPDATE advertising_observation_private.account_usage SET used=20;
      UPDATE advertising_link_safety_private.lookup_budget SET reservations=20;
    `);
    if (mode==='write failure') await db.exec(`
      CREATE FUNCTION advertising_observation_private.skip_clean() RETURNS trigger LANGUAGE plpgsql AS
        $$ BEGIN RETURN NULL; END $$;
      CREATE TRIGGER skip_clean BEFORE UPDATE ON advertising_observation_private.fixture_recheck
        FOR EACH ROW WHEN (NEW.state='clear')
        EXECUTE FUNCTION advertising_observation_private.skip_clean();
    `);
    await store.submit();
    assert.deepEqual(operations,['read','recheck','read']);
    const read = await slots.reviewRedirectCase(admin);
    assert.equal(read.record.status.blocked,true);
    assert.equal(read.action,null);
    assert.doesNotMatch(view(store),/Kinnita tulemus|blokeering eemaldati/);
    store.ask();
    await store.submit();
    assert.equal(calls.length,mode==='quota' ? 0 : 1);
    assert.deepEqual(operations,['read','recheck','read']);
    const jobs = await db.query('SELECT state FROM advertising_observation_private.fixture_recheck');
    const states = {failure:'failed',threat:'threat','write failure':'running'};
    assert.deepEqual(jobs.rows,mode==='quota' ? [] : [{state:states[mode]}]);
    await verify(db,gateway,command,mode==='quota' ? 20 : 3,true);
  });
}

test('lost settlement acknowledgement permits only a new read and explicit confirmation',bounded,async t => {
  const {db,command,gateway,store,operations,calls,connection} =
    await setup(t,'clear','SET state=$2,expires_at=$3');
  await store.submit();
  assert.equal(connection.lost(),1);
  assert.deepEqual(operations,['read','recheck','read']);
  assert.equal(store.snapshot().action,'confirm');
  await store.refresh();
  assert.equal(calls.length,1);
  await verify(db,gateway,command,3,true);
});

test('a lost confirmation reply stays uncertain even if the case is no longer visible',bounded,async t => {
  const {db,command,gateway,store,operations,calls,connection} =
    await setup(t,'clear','DELETE FROM advertising_observation_private.destination_hold h');
  await store.submit();
  await verify(db,gateway,command,3,true);
  store.ask();
  await store.submit();
  assert.equal(connection.lost(),1);
  assert.equal(store.snapshot().kind,'uncertain');
  await store.refresh();
  assert.equal(store.snapshot().kind,'unavailable');
  assert.doesNotMatch(view(store),/blokeering eemaldati/);
  assert.deepEqual(operations,['read','recheck','read','confirm','read']);
  assert.match(view(store),/Kontrolli kinnituse tulemust/);
  const old = store.snapshot();
  await Promise.all([store.checkResult(old),store.checkResult(old)]);
  assert.equal(store.snapshot().kind,'receipt');
  assert.equal(store.snapshot().outcome,'removed');
  assert.match(view(store),/Kinnitus jõustus/);
  await store.submit();
  assert.deepEqual(operations,['read','recheck','read','confirm','read','receipt']);
  assert.equal(connection.lost(),1);
  assert.equal(calls.length,1);
  await verify(db,gateway,command,3,false);
});

test('only the trusted service can read an action and cannot execute the private version helper',bounded,async t => {
  const {db,command,gateway} = await setup(t);
  const {rows} = await db.query(`
    SELECT p.proname,has_function_privilege('service_role',p.oid,'execute') AS service,
      has_function_privilege('anon',p.oid,'execute') AS anon,
      has_function_privilege('authenticated',p.oid,'execute') AS authenticated
    FROM pg_proc p WHERE p.proname IN ('case_proof','observation_review_redirect_case') ORDER BY 1
  `);
  assert.deepEqual(rows,[
    {proname:'case_proof',service:false,anon:false,authenticated:false},
    {proname:'observation_review_redirect_case',service:true,anon:false,authenticated:false},
  ]);
  await verify(db,gateway,command,2,true);
});

test('cancellation before confirmation commit rolls the removal back',bounded,async t => {
  const {db,command,gateway,store,slots,calls} = await setup(t);
  await store.submit();
  const {action} = await slots.reviewRedirectCase(admin);
  const stop = new AbortController();
  const interrupted = await resumeRedirectBudget({...db,async connect() {
    const client = await db.connect();
    return {
      end:() => client.end(),
      async query(sql,...values) {
        const response = await client.query(sql,...values);
        if (sql.includes('DELETE FROM advertising_observation_private.destination_hold h')
            && response.rowCount===1) stop.abort();
        return response;
      },
    };
  }});
  assert.equal(await interrupted.confirmCase(admin,action,stop.signal),false);
  assert.equal(stop.signal.aborted,true);
  assert.equal(calls.length,1);
  assert.equal((await slots.reviewRedirectCase(admin)).action.kind,'confirm');
  await verify(db,gateway,command,3,true);
});

test('a later block survives inspection of the earlier committed removal',bounded,async t => {
  const {db,command,gateway,store,operations,calls,connection} =
    await setup(t,'clear','DELETE FROM advertising_observation_private.destination_hold h');
  await store.submit();
  store.ask();
  await store.submit();
  assert.equal(connection.lost(),1);
  assert.equal(store.snapshot().kind,'uncertain');
  await verify(db,gateway,command,3,false);
  // A new warning with no releasable evidence must never inherit a decision.
  const row = await db.query(`
    INSERT INTO advertising_observation_private.destination_hold(destination_sha256,ticket,recover_after)
    VALUES($1,sha256(uuid_send(gen_random_uuid())),1) RETURNING xmin::text AS written,ticket
  `,[targetHash]);
  await store.checkResult();
  assert.equal(store.snapshot().kind,'receipt');
  assert.equal(store.snapshot().outcome,'reblocked');
  assert.match(view(store),/uus blokeering/);
  assert.doesNotMatch(view(store),/Kinnita ja eemalda|Kinnita tulemus|Alusta järelkontrolli/);
  store.ask();
  await store.submit();
  assert.equal(connection.lost(),1);
  assert.deepEqual(operations,['read','recheck','read','confirm','receipt']);
  const after = await db.query('SELECT xmin::text AS written,ticket FROM advertising_observation_private.destination_hold');
  assert.deepEqual(after.rows,row.rows);
  assert.equal(calls.length,1);
  await verify(db,gateway,command,3,true);
});

test('missing receipt rolls removal back and manual result reads never retry it',bounded,async t => {
  const {db,command,gateway,store,operations,calls} = await setup(t);
  await store.submit();
  await db.exec(`
    CREATE SEQUENCE advertising_observation_private.removal_attempts;
    CREATE FUNCTION advertising_observation_private.drop_receipt() RETURNS trigger LANGUAGE plpgsql AS
      $$ BEGIN
        PERFORM nextval('advertising_observation_private.removal_attempts');
        RETURN NULL;
      END $$;
    CREATE TRIGGER drop_receipt BEFORE INSERT ON advertising_observation_private.confirmation_receipt
      FOR EACH ROW EXECUTE FUNCTION advertising_observation_private.drop_receipt();
  `);
  store.ask();
  await store.submit();
  assert.equal(store.snapshot().kind,'uncertain');
  for (let n=0;n<2;n++) {
    await store.checkResult();
    assert.equal(store.snapshot().kind,'unknown');
    assert.doesNotMatch(view(store),/Kinnitus jõustus|blokeering eemaldati/);
  }
  assert.deepEqual(operations,['read','recheck','read','confirm','receipt','receipt']);
  const after = await db.query(`
    SELECT last_value::int AS attempts,is_called,
      (SELECT count(*)::int FROM advertising_observation_private.confirmation_receipt) AS receipts
    FROM advertising_observation_private.removal_attempts
  `);
  assert.deepEqual(after.rows,[{attempts:1,is_called:true,receipts:0}]);
  assert.equal(calls.length,1);
  await verify(db,gateway,command,3,true);
});

test('only the winning confirmation can be verified when two attempts overlap',bounded,async t => {
  const {db,command,gateway,store,slots,calls} = await setup(t);
  await store.submit();
  const {action} = await slots.reviewRedirectCase(admin);
  for (const bad of [false,null,{},'bad',admin.user,command.checkId]) {
    assert.equal(await slots.confirmCase(admin,action,undefined,bad),false);
  }
  const ids = [randomUUID(),randomUUID()];
  const confirmed = await Promise.all(ids.map(id => slots.confirmCase(admin,action,undefined,id)));
  assert.equal(confirmed.filter(Boolean).length,1);
  for (const [i,operationId] of ids.entries()) {
    const receipt = await slots.confirmationResult(admin,{operationId});
    if (confirmed[i]) assert.equal(receipt?.outcome,'removed');
    else assert.equal(receipt,null);
  }
  assert.equal(calls.length,1);
  await verify(db,gateway,command,3,false);
});
