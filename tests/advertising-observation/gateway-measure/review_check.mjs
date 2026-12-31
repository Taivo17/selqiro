// Private client of the existing direct recheck and confirmation functions.
// Each step is a separate owner process in the disposable, socket-only fixture.
import assert from 'node:assert/strict';
import {randomUUID as uuid} from 'node:crypto';
import {rejectTakeover, rejectOldResult, rejectCrossConfirmation, secondReceiptChecks} from './shared_url.mjs';
import {blockedDetail} from './admin_access.mjs';
import {writeSync} from 'node:fs';
import {admin, ids, invoke, noMatch, match, readLink, claimLink}
  from './tests/advertising-review-hardening/sql/fixture.mjs';

const outsider = [ids.businessUser, ids.businessIdentity];
const limited = {outcome:'limited', job:null};
const service = "SET LOCAL ROLE service_role; SELECT set_config('request.jwt.claim.role','service_role',true)";
const scope = b => [admin.user,admin.identity,b.review_id,b.approved_version];
const request = b => [...scope(b),b.fresh];
const review = b => ({id:b.review_id,version:b.approved_version});

async function one(db,sql,args=[]) {
  const result = await db.query(sql,args);
  assert.equal(result.rowCount,1);
  return result.rows[0];
}

async function current(db) {
  return one(db,`SELECT p.*, c.fresh, c.operation,
      h.destination_sha256 IS NOT NULL AS held, h.ticket IS NOT NULL AS pending,
      h.recovery=sha256(uuid_send(c.fresh)) AS assigned,
      h.recover_after>floor(extract(epoch FROM clock_timestamp())*1000) AS waiting,
      j.state AS prior_state, j.result IS NULL AS retired,
      a.expires_at>clock_timestamp() AS original_live
    FROM advertising_observation_private.prior_decision p
    CROSS JOIN advertising_observation_private.direct_plan c
    JOIN advertising_review_private.reviews r ON r.id=p.review_id
    JOIN advertising_link_safety_private.jobs j ON j.review_id=r.id
    JOIN advertising_observation_private.reservations a ON a.check_id=j.id
    LEFT JOIN advertising_observation_private.destination_hold h ON h.destination_sha256=j.destination_sha256
    WHERE r.version=p.approved_version AND r.draft_revision=p.revision
      AND r.status='approved' AND advertising_review_private.is_current(r)
      AND r.decided_by=$1 AND j.id=p.check_id AND j.claim_review_version=r.version
      AND j.snapshot_sha256=r.snapshot_sha256 AND a.reservation_id=p.reservation_id
      AND j.destination_sha256=advertising_link_safety_private.destination(r)`,[admin.user]);
}

async function totals(db,expected,receipts=0) {
  const r = await one(db,`SELECT
      (SELECT count(*)::int FROM advertising_link_safety_private.jobs) jobs,
      (SELECT count(*)::int FROM advertising_observation_private.reservations) slots,
      (SELECT count(*)::int FROM advertising_observation_private.usage_events) uses,
      (SELECT count(*)::int FROM advertising_observation_private.fixture_redirect) hops,
      (SELECT count(*)::int FROM advertising_review_private.commands WHERE kind='decide') decisions,
      (SELECT count(*)::int FROM advertising_observation_private.direct_receipt) receipts,
      (SELECT count(*)::int FROM advertising_link_safety_private.jobs
        WHERE source='lookup' AND created_at>=((utc_day-DATE '1970-01-01')::bigint*86400000)) charged,
      (SELECT sum(used)::int FROM advertising_observation_private.account_usage) attributed,
      reservations AS global FROM advertising_link_safety_private.lookup_budget WHERE singleton`);
  assert.deepEqual([r.jobs,r.slots,r.uses,r.hops,r.decisions,r.receipts],[expected+1,1,1,0,2,receipts]);
  assert.ok(r.charged>0 && r.charged<=expected+1);
  assert.deepEqual([r.global,r.attributed],[r.charged,r.charged]);
}

async function priorBlocked(db,b) {
  const original = [...scope(b),b.check_id];
  assert.equal(await invoke(db,'observation_confirm',original),false);
  assert.equal(await invoke(db,'observation_read',
    [...scope(b),b.revision,b.check_id,b.reservation_id]),null);
  const read = await readLink(db,review(b),{mode:'admin'});
  assert.equal(read.publishable,false);
  assert.equal(read.check.id,b.check_id);
  assert.equal(read.check.state,'stale');
  assert.equal(read.check.result,null);
  assert.deepEqual(await claimLink(db,review(b),{mode:'admin'}),limited);
  await totals(db,1);
}

async function assertForbidden(promise) {
  await assert.rejects(promise,error=>error.code==='42501');
}

async function start(db,b) {
  assert.deepEqual([b.held,b.pending,b.waiting,b.original_live,b.prior_state],
                   [true,true,false,false,'completed']);
  await priorBlocked(db,b);
  await assertForbidden(invoke(db,'observation_recheck',[...outsider,...request(b).slice(2)]));
  const oldResult = await rejectTakeover(db,b,one);
  await totals(db,1);
  const result = await invoke(db,'observation_recheck',request(b));
  assert.equal(result.outcome,'claimed');
  assert.equal(result.job.id,b.fresh);
  assert.notEqual(result.job.id,b.check_id);
  assert.equal(result.job.state,'running');
  assert.equal(result.job.source,'lookup');
  await rejectOldResult(db,b,one,oldResult);
  assert.equal(await invoke(db,'observation_confirm',request(b)),false);
  assert.deepEqual(await invoke(db,'observation_recheck',request(b)),limited);
  const after = await current(db);
  assert.deepEqual([after.held,after.assigned,after.retired,after.prior_state],[true,true,true,'stale']);
  await totals(db,2);
}

async function finish(db,b,action) {
  assert.ok(b.held && b.assigned && b.retired);
  const answer = action==='finish_clean' ? noMatch() : action==='finish_threat' ? match() : null;
  await db.exec('BEGIN ISOLATION LEVEL READ COMMITTED; '+service);
  const {job} = await one(db,`SELECT public.finish_advertising_link_safety_v1(
    $1,$2,'admin',$3,$4,$5,$6,$7,60000) job`,
    [...request(b),answer && JSON.stringify(answer),answer ? null : 'provider_failed']);
  assert.equal(job.id,b.fresh);
  if (action==='finish_clean') {
    assert.equal(job.state,'stale');
    assert.equal(job.result,null);
  }
  const {ok} = await one(db,'SELECT public.observation_confirm($1,$2,$3,$4,$5) ok', request(b));
  assert.equal(ok,false);
  await db.exec('COMMIT');
  await totals(db,2);
}

// The expected outcome is derived from the committed job and the public
// projection. A clean provider result alone must still be masked.
async function inspect(db,b) {
  assert.ok(b.held && b.assigned && b.retired);
  const j = await one(db,`SELECT j.state,j.error,j.result->>'verdict' AS verdict,
       h.written_in IS NOT NULL AS recorded
    FROM advertising_link_safety_private.jobs j
    JOIN advertising_observation_private.destination_hold h USING(destination_sha256)
    JOIN advertising_link_safety_private.jobs original ON j.destination_sha256=original.destination_sha256
    WHERE j.id=$1 AND original.id=$2 AND j.review_id=$3 AND j.claim_review_version=$4
      AND j.draft_revision=$5 AND j.actor_user_id=$6 AND j.actor_identity_id=$7
      AND j.source='lookup' AND j.actor_mode='admin' AND j.created_at>=original.created_at+60000
      AND j.snapshot_sha256=original.snapshot_sha256 AND j.finished_at IS NOT NULL`,
    [b.fresh,b.check_id,b.review_id,b.approved_version,b.revision,admin.user,admin.identity]);
  const read = await readLink(db,review(b),{mode:'admin'});
  assert.equal(read.check.id,b.fresh);
  assert.equal(read.publishable,false);
  await assertForbidden(invoke(db,'observation_confirm',[...outsider,...request(b).slice(2)]));
  for (const id of [b.check_id,uuid()]) {
    assert.equal(await invoke(db,'observation_confirm',[...scope(b),id]),false);
  }
  assert.equal(await invoke(db,'observation_take',[...scope(b),b.revision,b.fresh]),null);
  assert.equal(await invoke(db,'fixture_confirm',[...request(b),b.approved_version]),false);
  assert.equal(await invoke(db,'fixture_confirm',[...outsider,...request(b).slice(2),uuid()]),false);
  assert.equal(await invoke(db,'fixture_confirm',[admin.user,admin.identity,b.review_id,
    b.pending_version,b.fresh,uuid()]),false);
  let result;
  if (j.verdict==='no_known_threats') {
    assert.ok(j.recorded && j.state==='completed' && !j.error);
    assert.deepEqual([read.check.state,read.check.result],['stale',null]);
    // Synthetic controller records its separate new confirmation selector
    // only after it has read back the independent, committed result.
    await one(db,`UPDATE advertising_observation_private.direct_plan
      SET operation=gen_random_uuid() WHERE operation IS NULL RETURNING true`);
    await blockedDetail(db,b);
    result='AWAITING_PRIVATE';
  } else {
    assert.equal(await invoke(db,'observation_confirm',request(b)),false);
    assert.equal(j.recorded,false);
    if (j.verdict==='threat_detected') {
      assert.equal(read.check.result.verdict,'threat_detected');
      result='THREAT';
    } else {
      assert.deepEqual([j.state,j.error,j.verdict],['unknown','provider_failed',null]);
      result='FAILED';
    }
  }
  await rejectCrossConfirmation(db,await current(db),one);
  assert.equal((await current(db)).held,true);
  await totals(db,2);
  return result;
}

async function confirmOnce(db,b,commit) {
  assert.ok(b.assigned && b.operation);
  await db.exec('BEGIN ISOLATION LEVEL READ COMMITTED; '+service);
  const {ok} = await one(db,'SELECT public.fixture_confirm($1,$2,$3,$4,$5,$6) ok',
                         [...request(b),b.operation]);
  assert.equal(ok,true);
  // Same caller-visible loss on either side of COMMIT. No result or id is printed.
  writeSync(1,'CONFIRMATION_REQUESTED\n');
  if (commit) await db.exec('COMMIT');
  process.kill(process.pid,'SIGKILL');
  throw new Error('injection failed');
}

async function readOnly(db) {
  await db.exec('BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY');
  const b = await current(db);
  assert.ok(b.operation);
  const other = await secondReceiptChecks(db,b,one);
  await db.exec(service);
  const receipt = async args => (await one(db,
    'SELECT public.fixture_result($1,$2,$3,$4,$5,$6) ok',args)).ok;
  assert.equal(await receipt([...request(b),uuid()]),false);
  assert.equal(await receipt([...outsider,...request(b).slice(2),b.operation]),false);
  assert.equal(await receipt([...scope(b),b.check_id,b.operation]),false);
  for (const args of other) assert.equal(await receipt(args),false);
  const confirmed = await receipt([...request(b),b.operation]);
  await db.exec('SET LOCAL ROLE postgres');
  assert.equal(b.held,!confirmed);
  assert.ok(b.retired && b.prior_state==='stale');
  await totals(db,2,Number(confirmed));
  const {visible} = await one(db,`SELECT advertising_observation_private.mask_held(
     advertising_link_safety_private.job_projection(j))->>'state' AS visible
     FROM advertising_link_safety_private.jobs j WHERE j.id=$1 AND j.state='completed'
       AND j.result->>'verdict'='no_known_threats'
       AND (j.result->>'expiresAt')::bigint>floor(extract(epoch FROM clock_timestamp())*1000)`,[b.fresh]);
  assert.equal(visible,confirmed?'completed':'stale');
  await db.exec('ROLLBACK');
  return confirmed?'CONFIRMED':'UNPROVEN';
}

export async function runReview(db,action) {
  if (action==='read_receipt') return readOnly(db);
  const b = await current(db);
  switch(action) {
    case 'early':
      assert.ok(b.held && b.pending && b.waiting && b.original_live);
      await priorBlocked(db,b);
      assert.deepEqual(await invoke(db,'observation_recheck',request(b)),limited);
      await totals(db,1);
      return 'EARLY';
    case 'start_check':
      await start(db,b);
      return 'PAIRED_RUNNING';
    case 'finish_clean': case 'finish_threat': case 'finish_failure':
      await finish(db,b,action);
      return 'FINISHED';
    case 'inspect_check': return inspect(db,b);
    case 'abort_confirmation': case 'commit_confirmation':
      return confirmOnce(db,b,action==='commit_confirmation');
    default: throw new Error('unrecognized review action');
  }
}
