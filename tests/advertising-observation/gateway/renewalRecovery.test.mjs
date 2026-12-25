import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {claimLink} from '../../advertising-review-hardening/sql/fixture.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {resumeRedirectBudget} from './redirectBudget.mjs';
import {targetHash} from './redirectProvider.mjs';
import {elapse,policyVersion} from './redirectRecoveryFixture.mjs';
import {prepareRenewal} from './renewalFixture.mjs';

const bounded = {timeout:40000};

async function status(db,gateway,connections,charges,held) {
  assert.equal(gateway.connections,connections);
  assert.deepEqual(gateway.received.map(r => [r.method,r.url]),
    Array.from({length:connections},() => ['GET','/offer']));
  const {rows} = await db.query(`
    SELECT reservations AS used,
      (SELECT sum(used)::int FROM advertising_observation_private.account_usage) AS attributed,
      (SELECT count(*)::int FROM advertising_link_safety_private.jobs WHERE destination_sha256=$1) AS direct,
      (SELECT count(*)::int FROM advertising_observation_private.destination_hold WHERE destination_sha256=$1) AS held,
      (SELECT count(*)::int FROM advertising_observation_private.usage_events) AS observations
    FROM advertising_link_safety_private.lookup_budget WHERE singleton
  `,[targetHash]);
  assert.deepEqual(rows,[{used:charges,attributed:charges,direct:0,held:Number(held),observations:connections}]);
}

test('one renewed witness after concurrent requests requires a fresh lookup and independent confirmation',
  bounded,async t => {
    const {db,gateway,renewal,next,command} = await prepareRenewal(t,true);
    const slots = await resumeRedirectBudget(db);
    const lookups = [];
    const provider = {
      async check(request) {
        lookups.push({...request});
        return {...request,policyVersion,result:fixture.clear(Date.now())};
      },
    };
    assert.equal(await slots.recheckRedirect(next,provider),false);
    const attempts = await Promise.all([slots,await resumeRedirectBudget(db)].map(
      issuer => gateway.renewRedirect(renewal,issuer)));
    assert.equal(attempts.filter(Boolean).length,1);
    assert.equal(await slots.recheckRedirect(command,provider),false);
    assert.equal(await slots.confirmRedirect(next),false);
    assert.equal(lookups.length,0);
    await status(db,gateway,2,3,true);

    const [lease] = (await db.query('SELECT reservation_id FROM advertising_observation_private.fixture_renewal')).rows;
    assert.ok(lease?.reservation_id);
    assert.equal(await slots.recheckRedirect(next,provider),true);
    assert.equal(lookups.length,1);
    assert.deepEqual(lookups[0],{checkId:lookups[0].checkId,fromCheckId:next.checkId,destinationUrl:fixture.next});
    assert.ok(![command.checkId,next.checkId,command.redirectId,next.requestId].includes(lookups[0].checkId));
    await status(db,gateway,2,4,true);

    const verifier = await resumeRedirectBudget(db);
    assert.equal(await verifier.confirmRedirect(command),false);
    assert.equal(await verifier.confirmRedirect(next),true);
    assert.equal(await verifier.confirmRedirect(next),false);
    assert.equal(await gateway.renewRedirect(renewal,verifier),false);
    await status(db,gateway,2,4,false);
    // Even when the target is no longer held or rate limited, a source-only
    // grant cannot be converted into a new redirect provider request.
    await db.query('DELETE FROM advertising_observation_private.lookup_window WHERE destination_sha256=$1',[targetHash]);
    assert.equal(await verifier.reserve(lease.reservation_id),null);
    await status(db,gateway,2,4,false);
  });

test('an unconfirmed earlier clean result cannot release a renewed witness',bounded,async t => {
  const {db,gateway,renewal,next,command} = await prepareRenewal(t,false,true);
  const issuer = await resumeRedirectBudget(db);
  assert.equal(await gateway.renewRedirect(renewal,issuer),true);
  assert.equal(await issuer.confirmRedirect(command),false);
  assert.equal(await issuer.confirmRedirect(next),false);
  await status(db,gateway,2,4,true);
  let calls = 0;
  const provider = {async check(request) {
    calls++;
    return {...request,policyVersion,result:fixture.threat(Date.now())};
  }};
  assert.equal(await issuer.recheckRedirect(next,provider),false);
  assert.equal(calls,0);
  const fresh = {...next,requestId:randomUUID()};
  assert.equal(await issuer.recheckRedirect(fresh,provider),false);
  assert.equal(calls,1);
  assert.equal(await issuer.confirmRedirect(fresh),false);
  await status(db,gateway,2,5,true);
  await elapse(db);
  assert.equal(await issuer.confirmRedirect(next),false);
  await status(db,gateway,2,5,true);
});

test('a newer cache hit cannot authorize source renewal or serve as its original lookup',bounded,async t => {
  const {db,gateway,renewal} = await prepareRenewal(t);
  const claim = await claimLink(db,{id:renewal.reviewId,version:renewal.reviewVersion},{mode:'admin'});
  assert.equal(claim.job.source,'cache');
  const issuer = await resumeRedirectBudget(db);
  for (const edit of [{},{checkId:claim.job.id},{sourceId:claim.job.id}])
    assert.equal(await gateway.renewRedirect({...renewal,...edit},issuer),false);
  await status(db,gateway,1,3,true);
});

test('a suppressed witness replacement leaves the old hold intact and the new observation spent',
  bounded,async t => {
    const {db,gateway,renewal,next} = await prepareRenewal(t);
    const previous = await db.query('SELECT * FROM advertising_observation_private.destination_hold');
    await db.exec(`
      CREATE SEQUENCE advertising_observation_private.replacement_attempt;
      CREATE FUNCTION advertising_observation_private.suppress_replacement() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        PERFORM nextval('advertising_observation_private.replacement_attempt');
        RETURN NULL;
      END $$;
      CREATE TRIGGER suppress_replacement BEFORE UPDATE ON advertising_observation_private.destination_hold
      FOR EACH ROW EXECUTE FUNCTION advertising_observation_private.suppress_replacement();
    `);
    const issuer = await resumeRedirectBudget(db);
    assert.equal(await gateway.renewRedirect(renewal,issuer),false);
    const attempted = await db.query('SELECT is_called,last_value::int FROM advertising_observation_private.replacement_attempt');
    assert.deepEqual(attempted.rows,[{is_called:true,last_value:1}]);
    assert.deepEqual((await db.query('SELECT * FROM advertising_observation_private.destination_hold')).rows,previous.rows);
    assert.equal(await issuer.confirmRedirect(next),false);
    await status(db,gateway,2,3,true);
  });

for (const change of ['hold','admin']) {
  test('a change to the '+change+' after the GET prevents replacement',bounded,async t => {
    const {db,gateway,renewal,next} = await prepareRenewal(t);
    const held = async () => (await db.query('SELECT * FROM advertising_observation_private.destination_hold')).rows;
    const [before] = await held();
    let changed = false;
    const issuer = await resumeRedirectBudget({...db,async connect() {
      if (!changed && gateway.received.length===2) {
        changed = true;
        const result = change==='hold'
          ? await db.query(`UPDATE advertising_observation_private.destination_hold
              SET recover_after=recover_after+1 WHERE destination_sha256=$1`,[targetHash])
          : await db.query('UPDATE public.admin_users SET is_active=false WHERE user_id=$1',[renewal.user]);
        assert.equal(result.rowCount,1);
      }
      return db.connect();
    }});
    assert.equal(await gateway.renewRedirect(renewal,issuer),false);
    assert.equal(changed,true);
    if (change==='hold') before.recover_after=String(Number(before.recover_after)+1);
    assert.deepEqual(await held(),[before]);
    assert.equal(await issuer.confirmRedirect(next),false);
    await status(db,gateway,2,3,true);
  });
}

test('the original host quota and an intact receipt are mandatory for renewal',bounded,async t => {
  const {db,gateway,renewal} = await prepareRenewal(t);
  const issuer = await resumeRedirectBudget(db);
  // A recent observation for the same host is still counted after the
  // original permit was removed. Advance both timestamps consistently.
  await db.exec(`
    UPDATE advertising_observation_private.usage_events SET issued_at=clock_timestamp()-interval '2 minutes';
    UPDATE advertising_observation_private.clock_state
      SET last_issued_at=(SELECT max(issued_at) FROM advertising_observation_private.usage_events);
  `);
  assert.equal(await gateway.renewRedirect(renewal,issuer),false);
  await status(db,gateway,1,3,true);
  await db.exec(`
    UPDATE advertising_observation_private.usage_events SET issued_at=issued_at-interval '4 minutes';
    UPDATE advertising_observation_private.clock_state
      SET last_issued_at=(SELECT max(issued_at) FROM advertising_observation_private.usage_events);
    CREATE FUNCTION advertising_observation_private.skip_marker() RETURNS trigger LANGUAGE plpgsql
      AS $$ BEGIN RETURN NULL; END $$;
    CREATE TRIGGER skip_marker BEFORE INSERT ON advertising_observation_private.fixture_renewal
      FOR EACH ROW EXECUTE FUNCTION advertising_observation_private.skip_marker();
  `);
  assert.equal(await gateway.renewRedirect(renewal,issuer),false);
  await status(db,gateway,1,3,true);
  await db.exec('DROP TRIGGER skip_marker ON advertising_observation_private.fixture_renewal');
  assert.equal(await gateway.renewRedirect(renewal,issuer),true);
  await status(db,gateway,2,3,true);
});
