import assert from 'node:assert/strict';
import {claimLink,finishLink,noMatch,readLink} from '../../advertising-review-hardening/sql/fixture.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {targetHash} from './redirectProvider.mjs';
import {resumeRedirectBudget} from './redirectBudget.mjs';
import {observe,verify,elapse,policyVersion} from './redirectRecoveryFixture.mjs';

// Advance the disposable history past the direct lookup's lifetime. Keep
// both debits and the original spent observation, even after losing its
// reservation. Never request another permit while setting up these tests.
async function ageHistory({db,command,sourceBinding},review) {
  const {user,identity,checkId,redirectId} = command;
  const lookup = await readLink(db,review,{mode:'admin'});
  assert.equal(lookup.check.id,checkId);
  const saved = {reviewId:lookup.reviewId,reviewVersion:lookup.reviewVersion,
    draftRevision:lookup.draftRevision,destinationUrl:fixture.first};
  const payload = {policy:'ad-destination-v1',redirects:[],saved,checkedDestinationUrl:fixture.first,
    lookup:{...lookup,configured:true}};
  const elapsed = fixture.AD_LINK_SAFETY_NO_MATCH_TTL_MS + 60000;
  await db.exec('BEGIN');
  try {
    // First establish that the real socket observation and the original
    // approved context match. Only then shift their clocks together.
    const original = await db.query(`
      SELECT 1 FROM advertising_observation_private.destination_hold
      WHERE destination_sha256=$1 AND response_status=302
        AND advertising_observation_private.binding($2,$3,$4)=$5
        AND witness=advertising_observation_private.route_seal(
          $5,$6,observed_at,response_status,destination_sha256)
    `,[targetHash,user,identity,payload,sourceBinding,redirectId]);
    assert.equal(original.rowCount,1);
    const aged = await db.query(`
      UPDATE advertising_link_safety_private.jobs
      SET created_at=created_at-$2,finished_at=finished_at-$2,result=$3,
        finish_sha256=encode(sha256(convert_to(jsonb_build_object(
          'result',$3::jsonb,'error',NULL,'retryAfterMs',60000)::text,'UTF8')),'hex')
      WHERE id=$1 AND source='lookup' AND state='completed'
    `,[checkId,elapsed,noMatch(lookup.check.result.checkedAt-elapsed)]);
    assert.equal(aged.rowCount,1);
    const held = await db.query(`
      WITH aged AS (
        SELECT advertising_observation_private.binding($2,$3,
          jsonb_set($4,'{lookup,check}',advertising_link_safety_private.job_projection(j))) AS binding
        FROM advertising_link_safety_private.jobs j WHERE j.id=$6
      )
      UPDATE advertising_observation_private.destination_hold h
      SET observed_at=h.observed_at-$7,recover_after=h.recover_after-$7,
        witness=advertising_observation_private.route_seal(
          aged.binding,$5,h.observed_at-$7,h.response_status,h.destination_sha256)
      FROM aged WHERE h.destination_sha256=$1 RETURNING aged.binding
    `,[targetHash,user,identity,payload,redirectId,checkId,elapsed]);
    assert.equal(held.rowCount,1);
    const windows = await db.query(`
      UPDATE advertising_observation_private.lookup_window
      SET retry_at=retry_at-$1,started_at=started_at-$1
    `,[elapsed]);
    assert.equal(windows.rowCount,2);
    const events = await db.query(`
      UPDATE advertising_observation_private.usage_events
      SET issued_at=issued_at-$1::bigint*interval '1 millisecond'
    `,[elapsed]);
    assert.equal(events.rowCount,1);
    const clock = await db.query(`
      UPDATE advertising_observation_private.clock_state
      SET last_issued_at=last_issued_at-$1::bigint*interval '1 millisecond'
      WHERE singleton AND event_count=1
    `,[elapsed]);
    assert.equal(clock.rowCount,1);
    await db.exec('COMMIT');
    return held.rows[0].binding;
  } catch (error) {
    await db.exec('ROLLBACK');
    throw error;
  }
}

export async function prepareRenewal(t,late=false,unconfirmed=false) {
  const held = await observe(t,late);
  const {db,gateway,command} = held;
  if (unconfirmed) {
    // A real unconfirmed clean receipt must never transfer to a new witness.
    await elapse(db);
    const issuer = await resumeRedirectBudget(db);
    const ok = await issuer.recheckRedirect(command,{
      async check(request) {return {...request,policyVersion,result:fixture.clear(Date.now())};},
    });
    assert.equal(ok,true);
  }
  const review = {id:command.reviewId,version:command.reviewVersion};
  const agedBinding = await ageHistory(held,review);
  const claim = await claimLink(db,review,{mode:'admin'});
  assert.equal(claim.outcome,'claimed');
  assert.equal(claim.job.source,'lookup');
  const job = await finishLink(db,review,claim.job,{mode:'admin',result:noMatch()});
  assert.equal(job.state,'completed');
  assert.notEqual(job.id,command.checkId);
  const next = {...command,checkId:job.id};
  const renewal = {...next,sourceId:command.checkId};
  delete renewal.requestId;
  await verify(db,gateway,next,unconfirmed ? 4 : 3,true);
  return {...held,renewal,next,agedBinding};
}
