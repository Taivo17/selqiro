import test from 'node:test';
import assert from 'node:assert/strict';
import {claimLink,noMatch,readLink} from '../../advertising-review-hardening/sql/fixture.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {observe,elapse,policyVersion,verify} from './redirectRecoveryFixture.mjs';
import {prepareRenewal} from './renewalFixture.mjs';
import {resumeRedirectBudget} from './redirectBudget.mjs';
import {targetHash} from './redirectProvider.mjs';

const bounded = {timeout:30000};
function context(command) {
  const input = {...command};
  delete input.requestId;
  return input;
}

function check(status,reason,next,gate=null,retryAt=null) {
  assert.ok(status && Number.isSafeInteger(status.asOf));
  if (next==='wait') assert.ok(retryAt>status.asOf);
  assert.deepEqual(status,{reason,next,gate,retryAt,asOf:status.asOf,
    blocked:true,canNavigate:false,publishable:false});
}

// Shorten the disposable history's timestamps together. The original source
// retains its real review, spent admission and matching witnessed redirect.
async function ageSource(db,command,ms) {
  const {reviewId,reviewVersion,user,identity,checkId,redirectId} = command;
  const lookup = await readLink(db,{id:reviewId,version:reviewVersion},{mode:'admin'});
  assert.equal(lookup.check.id,checkId);
  const saved = {reviewId,reviewVersion,draftRevision:command.draftRevision,destinationUrl:fixture.first};
  const payload = {policy:'ad-destination-v1',redirects:[],saved,checkedDestinationUrl:fixture.first,
    lookup:{...lookup,configured:true}};
  const result = noMatch(lookup.check.result.checkedAt-ms);
  const updated = await db.query(`
    WITH aged AS (
      UPDATE advertising_link_safety_private.jobs j
      SET created_at=created_at-$1::bigint,finished_at=finished_at-$1::bigint,result=$2,
        finish_sha256=encode(sha256(convert_to(jsonb_build_object(
          'result',$2::jsonb,'error',NULL,'retryAfterMs',60000)::text,'UTF8')),'hex')
      WHERE id=$3 RETURNING advertising_link_safety_private.job_projection(j) AS job
    )
    UPDATE advertising_observation_private.destination_hold h
    SET observed_at=observed_at-$1::bigint,recover_after=recover_after-$1::bigint,
      witness=advertising_observation_private.route_seal(
        advertising_observation_private.binding($4,$5,jsonb_set($6,'{lookup,check}',aged.job)),
        $7,observed_at-$1::bigint,response_status,destination_sha256)
    FROM aged WHERE h.destination_sha256=$8
  `,[ms,result,checkId,user,identity,payload,redirectId,targetHash]);
  assert.equal(updated.rowCount,1);
  await db.query(`
    UPDATE advertising_observation_private.lookup_window
    SET retry_at=retry_at-$1::bigint,started_at=started_at-$1::bigint
  `,[ms]);
  await db.query(`
    WITH moved AS (
      UPDATE advertising_observation_private.usage_events
      SET issued_at=issued_at-$1::bigint*interval '1 millisecond' RETURNING issued_at
    )
    UPDATE advertising_observation_private.clock_state SET last_issued_at=moved.issued_at FROM moved
  `,[ms]);
  return result.expiresAt;
}

test('expired witness waits for the spent source result to expire before advising a new source check',
  bounded,async t => {
    const {db,gateway,command} = await observe(t,false);
    const issuer = await resumeRedirectBudget(db);
    const read = () => issuer.redirectStatus(context(command));
    const elapsed = fixture.MAX_TRACE_AGE_MS+1000;
    const until = await ageSource(db,command,elapsed);
    check(await read(),'expired','wait','source',until);
    await verify(db,gateway,command,2,true);

    const expired = await ageSource(db,command,fixture.AD_LINK_SAFETY_NO_MATCH_TTL_MS-elapsed+1000);
    assert.ok(expired<Date.now());
    check(await read(),'expired','check_source');
    await verify(db,gateway,command,2,true);

    // Suspension of the advertiser also hides a previously visible status
    // from an otherwise valid, active administrator.
    const changed = await db.query(`
      UPDATE account_lifecycle_private.account_states s SET state='suspended'
      FROM advertising_review_private.reviews r
      WHERE r.id=$1 AND r.user_id=s.account_user_id AND r.user_id<>$2
    `,[command.reviewId,command.user]);
    assert.equal(changed.rowCount,1);
    assert.equal(await read(),null);
  });

test('same-host gate expires but a renewal spent on an origin change still requires review',
  bounded,async t => {
    const {db,gateway,command,renewal,next} = await prepareRenewal(t);
    const issuer = await resumeRedirectBudget(db);
    const read = () => issuer.redirectStatus(context(command));
    // Another advertiser used the same host two minutes ago. Only the
    // five-minute host gate should still be blocking this renewal.
    const {rows} = await db.query(`
      WITH recent AS (
        INSERT INTO advertising_observation_private.usage_events(check_key,owner_key,host_key,issued_at)
        SELECT sha256(uuid_send(gen_random_uuid())),sha256(uuid_send(gen_random_uuid())),host_key,
          date_trunc('milliseconds',clock_timestamp())-interval '2 minutes'
        FROM advertising_observation_private.usage_events RETURNING issued_at
      )
      UPDATE advertising_observation_private.clock_state
      SET last_issued_at=recent.issued_at,event_count=event_count+1 FROM recent
      RETURNING floor(extract(epoch FROM recent.issued_at)*1000)::bigint AS issued
    `);
    assert.equal(rows.length,1);
    check(await read(),'expired','wait','observation',Number(rows[0].issued)+300000);
    await verify(db,gateway,next,3,true);
    const moved = await db.query(`
      WITH elapsed AS (
        UPDATE advertising_observation_private.usage_events SET issued_at=issued_at-interval '4 minutes'
        WHERE issued_at=(SELECT last_issued_at FROM advertising_observation_private.clock_state)
        RETURNING issued_at
      )
      UPDATE advertising_observation_private.clock_state SET last_issued_at=elapsed.issued_at FROM elapsed
    `);
    assert.equal(moved.rowCount,1);
    check(await read(),'expired','renew');
    gateway.serve('crossOrigin');
    assert.equal(await gateway.renewRedirect(renewal,issuer),false);
    check(await read(),'spent','review');
    assert.equal(gateway.connections,2);
    assert.deepEqual(gateway.received.map(r => [r.method,r.url]),[['GET','/offer'],['GET','/offer']]);
  });

test('a concurrent status read observes the active recheck without issuing another lookup',
  bounded,async t => {
    const {db,gateway,command} = await observe(t,true);
    await elapse(db);
    const issuer = await resumeRedirectBudget(db);
    const reader = await resumeRedirectBudget(db);
    const input = context(command);
    let calls = 0,pending,deadline;
    const saved = await issuer.recheckRedirect(command,{
      async check(request) {
        calls++;
        const {rows} = await db.query(`
          SELECT w.retry_at FROM advertising_observation_private.lookup_window w
          JOIN advertising_observation_private.fixture_recheck a USING (destination_sha256)
          WHERE a.check_id=$1 AND a.state='running' AND w.started_at=a.started_at
            AND w.pending=advertising_observation_private.recheck_key(a.check_id)
        `,[request.checkId]);
        deadline = Number(rows[0].retry_at);
        pending = await reader.redirectStatus(input);
        return {...request,policyVersion,result:fixture.clear(Date.now())};
      },
    });
    assert.equal(saved,true);
    check(pending,'checking','wait','window',deadline);
    check(await reader.redirectStatus(input),'clear_recorded','confirm');
    assert.equal(calls,1);
    await verify(db,gateway,command,3,true);
  });

test('a direct lookup stops appearing in progress after its own deadline',bounded,async t => {
  const {db,command} = await observe(t,false);
  const issuer = await resumeRedirectBudget(db);
  await ageSource(db,command,fixture.AD_LINK_SAFETY_NO_MATCH_TTL_MS+60000);
  const claim = await claimLink(db,{id:command.reviewId,version:command.reviewVersion},{mode:'admin'});
  assert.equal(claim.outcome,'claimed');
  const read = () => issuer.redirectStatus(context(command));
  check(await read(),'checking','wait','window',claim.job.createdAt+60000);
  await db.query('UPDATE advertising_link_safety_private.jobs SET created_at=created_at-61000 WHERE id=$1',[claim.job.id]);
  check(await read(),'interrupted','review');
});
