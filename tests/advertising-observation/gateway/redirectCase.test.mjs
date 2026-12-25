import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import helpers from '../../helpers/jobs-public-loader.cjs';
import runtime from '../../publication-followup-v1/client-render-runtime.cjs';
import {admin,invoke} from '../../advertising-review-hardening/sql/fixture.mjs';
import {approvedObservation,observationDatabase} from '../sql/fixture.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {openFixtureGateway} from './gateway.mjs';
import {redirectBudget,resumeRedirectBudget} from './redirectBudget.mjs';
import {observe,elapse,policyVersion,verify} from './redirectRecoveryFixture.mjs';
import {prepareRenewal} from './renewalFixture.mjs';

const bounded = {timeout:30000};
const find = async db => (await resumeRedirectBudget(db)).findRedirectCase(admin);
const hold = async db => (await db.query('SELECT * FROM advertising_observation_private.destination_hold')).rows;

test('explicit rediscovery in the panel cannot approve a link or resurrect a confirmed case',bounded,async t => {
  const {db,gateway,command} = await observe(t,true);
  const load = helpers.loader();
  const root = 'src/features/advertising-observation/';
  const {createCaseStore} = load(root+'model/statusStore.ts');
  const {RedirectCaseView} = load(root+'components/RedirectCaseFinder.tsx');
  const {React,renderToStaticMarkup} = runtime;
  let reads = 0, calls = 0;
  const store = createCaseStore(async () => {reads++;return find(db);});
  const render = () => renderToStaticMarkup(React.createElement(RedirectCaseView,
    {state:store.snapshot(),onFind:store.refresh}));
  t.after(store.mount());
  assert.match(render(),/Leia blokeeritud juhtum/);
  assert.equal(reads,0);
  await store.refresh();
  const {reference} = store.snapshot().snapshot;
  assert.ok(render().includes(reference));
  assert.match(render(),/Blokeeritud</);
  assert.match(render(),/Ooteaja lõpp/);
  for (const id of Object.values(command)) assert.ok(!render().includes(id));
  await elapse(db);
  await store.refresh();
  assert.match(render(),/sõltumatu järelkontroll/);
  await verify(db,gateway,command,2,true);

  const issuer = await resumeRedirectBudget(db);
  assert.equal(await issuer.recheckRedirect(command,{async check(request) {
    calls++;
    return {...request,policyVersion,result:fixture.clear(Date.now())};
  }}),true);
  await store.refresh();
  assert.ok(render().includes(reference));
  assert.match(render(),/Salvestatud tulemus ootab kinnitamist/);
  await verify(db,gateway,command,3,true);
  assert.equal(await issuer.confirmRedirect(command),true);
  await store.refresh();
  assert.equal(store.snapshot().kind,'unavailable');
  assert.ok(!render().includes(reference));
  assert.equal(reads,4);
  assert.equal(calls,1);
  await verify(db,gateway,command,3,false);
});

test('the same case survives witness renewal and deletion of both observation leases',bounded,async t => {
  const {db,gateway,renewal,next} = await prepareRenewal(t);
  const earlier = await find(db);
  assert.equal(earlier.status.next,'renew');
  const issuer = await resumeRedirectBudget(db);
  assert.equal(await gateway.renewRedirect(renewal,issuer),true);
  const renewed = await find(db);
  assert.equal(renewed.reference,earlier.reference);
  assert.equal(renewed.status.reason,'renewed');
  const deleted = await db.query('DELETE FROM advertising_observation_private.reservations WHERE check_id=$1',
    [next.checkId]);
  assert.equal(deleted.rowCount,1);
  const after = await find(db);
  assert.equal(after.reference,earlier.reference);
  assert.equal(after.status.next,'recheck');
  assert.equal(after.status.blocked,true);
  assert.equal((await hold(db))[0].case_source,next.checkId);
  assert.deepEqual(gateway.received.map(r => r.url),['/offer','/offer']);
});

test('missing or inconsistent pointers and a missing source never select a replacement or release a hold',
  bounded,async t => {
    const {db,gateway,command} = await observe(t,false);
    const original = await find(db);
    const update = async (source,hop) => {
      const row = await db.query(
        'UPDATE advertising_observation_private.destination_hold SET case_source=$1,case_hop=$2',
        [source,hop]);
      assert.equal(row.rowCount,1);
    };
    for (const args of [[null,null],[command.checkId,randomUUID()],[randomUUID(),command.redirectId]]) {
      await update(...args);
      assert.equal(await find(db),null);
      await verify(db,gateway,command,2,true);
    }
    await update(command.checkId,command.redirectId);
    assert.equal((await find(db)).reference,original.reference);
    const deleted = await db.query('DELETE FROM advertising_link_safety_private.jobs WHERE id=$1',[command.checkId]);
    assert.equal(deleted.rowCount,1);
    assert.equal(await find(db),null);
    assert.equal((await hold(db)).length,1);
    assert.equal(gateway.connections,1);
  });

test('an incomplete initial case write prevents dispatch of the redirect lookup',bounded,async t => {
  const db = await observationDatabase();
  t.after(() => db.close());
  const gateway = await openFixtureGateway();
  t.after(() => gateway.close());
  gateway.serve('sameOrigin');
  const args = await approvedObservation(db,fixture.first);
  const [, ,reviewId,reviewVersion,draftRevision,checkId] = args;
  const budget = await redirectBudget(db);
  await db.exec(`
    CREATE SEQUENCE advertising_observation_private.attempt;
    CREATE FUNCTION advertising_observation_private.omit_case() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      PERFORM nextval('advertising_observation_private.attempt');
      NEW.case_source:=NULL; NEW.case_hop:=NULL;
      RETURN NEW;
    END $$;
    CREATE TRIGGER omit_case BEFORE INSERT ON advertising_observation_private.destination_hold
      FOR EACH ROW EXECUTE FUNCTION advertising_observation_private.omit_case();
  `);
  const client = await db.connect();
  let calls = 0;
  try {
    const blocked = await gateway.observeRedirect({reviewId,reviewVersion,draftRevision,checkId},{
      take:() => invoke(db,'observation_take',args,{client}),
      read:key => invoke(db,'observation_read',[...args,key],{client}),
    },{budget,provider:{check() {calls++;},read() {calls++;}}});
    assert.equal(blocked.canNavigate,false);
    assert.equal(blocked.publishable,false);
  } finally {await client.end();}
  assert.deepEqual((await db.query('SELECT is_called,last_value::int FROM advertising_observation_private.attempt')).rows,
    [{is_called:true,last_value:1}]);
  assert.equal(calls,0);
  assert.equal(gateway.connections,1);
  assert.deepEqual(await hold(db),[]);
  assert.equal(await find(db),null);
});

test('a lost case pointer update rolls back proof renewal and keeps the original case held',bounded,async t => {
  const {db,gateway,renewal} = await prepareRenewal(t);
  const prior = await find(db);
  const before = await hold(db);
  await db.exec(`
    CREATE FUNCTION advertising_observation_private.keep_old_source() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN NEW.case_source:=OLD.case_source; RETURN NEW; END $$;
    CREATE TRIGGER keep_old_source BEFORE UPDATE OF case_source ON advertising_observation_private.destination_hold
      FOR EACH ROW EXECUTE FUNCTION advertising_observation_private.keep_old_source();
  `);
  assert.equal(await gateway.renewRedirect(renewal,await resumeRedirectBudget(db)),false);
  assert.equal(gateway.connections,2);
  assert.deepEqual(await hold(db),before);
  const after = await find(db);
  assert.equal(after.reference,prior.reference);
  assert.equal(after.status.blocked,true);
  assert.equal(after.status.reason,'spent');
});
