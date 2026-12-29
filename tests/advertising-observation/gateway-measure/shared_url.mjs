// Two valid reviews, the same authorized admin and the same destination.
// Use the real public entry points. Owner reads only witness the effects.
import assert from 'node:assert/strict';
import {randomUUID as uuid} from 'node:crypto';
import {admin, invoke, decideV2, readLink, finishLink}
  from './tests/advertising-review-hardening/sql/fixture.mjs';

const scope = r => [admin.user,admin.identity,r.review_id,r.approved_version];
const review = r => ({id:r.review_id,version:r.approved_version});

async function pair(db,a,one) {
  const b = await one(db,`SELECT s.*, j.result, j.state, j.xmin::text AS job_xid,
         h.xmin::text AS hold_xid, h.ticket IS NOT NULL AS pending,
         advertising_observation_private.direct_hold_base(h,r.id,r.version) AS prior_rule,
         advertising_observation_private.direct_hold(jsonb_populate_record(h,
           jsonb_build_object('origin_key',sha256(uuid_send(j.id)||uuid_send($6::uuid)))),
           original.review_id,original.claim_review_version) AS substituted_origin,
         advertising_observation_private.direct_hold(h,r.id,r.version) AS other_ok,
         advertising_observation_private.direct_hold(h,original.review_id,original.claim_review_version) AS owner_ok
    FROM advertising_observation_private.second_ad s
    JOIN advertising_review_private.reviews r ON r.id=s.review_id AND r.version=s.approved_version
      AND r.draft_revision=s.revision AND r.status='approved' AND advertising_review_private.is_current(r)
    JOIN advertising_link_safety_private.jobs j ON j.id=s.check_id AND j.review_id=r.id
      AND j.claim_review_version=r.version AND j.draft_revision=r.draft_revision
      AND j.snapshot_sha256=r.snapshot_sha256 AND j.source='lookup' AND j.actor_mode='admin'
    JOIN advertising_link_safety_private.jobs original ON original.destination_sha256=j.destination_sha256
      AND original.id=$1 AND original.review_id=$2 AND original.claim_review_version=$3
      AND original.actor_user_id=j.actor_user_id AND original.actor_identity_id=j.actor_identity_id
      AND original.created_at>=j.created_at+60000
    JOIN advertising_review_private.reviews first_ad ON first_ad.id=original.review_id
      AND first_ad.user_id<>r.user_id AND first_ad.identity_id<>r.identity_id AND first_ad.draft_id<>r.draft_id
    JOIN advertising_observation_private.destination_hold h ON h.destination_sha256=j.destination_sha256
    WHERE j.destination_sha256=advertising_link_safety_private.destination(r)
      AND j.actor_user_id=$4 AND r.decided_by=$4 AND j.actor_identity_id=$5`,
    [a.check_id,a.review_id,a.approved_version,admin.user,admin.identity,a.reservation_id]);
  for (const id of ['review_id','approved_version','revision','check_id']) assert.notEqual(a[id],b[id]);
  assert.deepEqual([b.owner_ok,b.other_ok,b.substituted_origin,b.prior_rule,b.pending],
                   [true,false,false,a.pending,a.pending]);
  if (a.pending) {
    assert.equal(b.state,'completed');
    assert.equal(b.result.verdict,'no_known_threats');
    assert.ok(b.result.expiresAt>Date.now());
  } else assert.deepEqual([b.state,b.result],['stale',null]);
  return b;
}

function mismatches(a,b) {
  return [[...scope(b),b.check_id], [...scope(a),b.check_id],
          [...scope(b),a.fresh], [admin.user,admin.identity,a.review_id,b.approved_version,a.fresh]];
}

export async function rejectTakeover(db,a,one) {
  assert.ok(a.pending && !a.waiting && !a.original_live);
  const b = await pair(db,a,one);
  // A fresh request from B must be refused after, not just during, the cooldown.
  assert.deepEqual(await invoke(db,'observation_recheck',[...scope(b),uuid()]),
                   {outcome:'limited',job:null});
  const replay = await decideV2(db,{id:b.review_id,version:b.pending_version},
                                 {requestId:b.approved_version});
  assert.equal(replay.outcome,'replayed');
  assert.deepEqual([replay.review.id,replay.review.version,replay.review.status,replay.review.publishable],
                   [b.review_id,b.approved_version,'approved',false]);
  const options = {mode:'admin',result:b.result};
  const job = await finishLink(db,review(b),{id:b.check_id},options);
  assert.deepEqual([job.id,job.state,job.result],[b.check_id,'stale',null]);
  await assert.rejects(finishLink(db,review(a),{id:b.check_id},options),e=>e.code==='42501');
  const read = await readLink(db,review(b),{mode:'admin'});
  assert.deepEqual([read.check.id,read.check.state,read.check.result,read.publishable],
                   [b.check_id,'stale',null,false]);
  assert.equal(await invoke(db,'observation_take',[...scope(b),b.revision,b.check_id]),null);
  for (const args of mismatches(a,b)) assert.equal(await invoke(db,'observation_confirm',args),false);
  assert.deepEqual(await pair(db,a,one),b);
  return b.result;
}

// Pass the original, unchanged response under A's *correct* new identifiers.
// It predates A's job. The freshness check must reject it without consuming A.
export async function rejectOldResult(db,a,one,result) {
  async function running() {
    return one(db,`SELECT j.xmin::text AS job_xid, h.xmin::text AS hold_xid
      FROM advertising_link_safety_private.jobs j
      JOIN advertising_observation_private.destination_hold h USING(destination_sha256)
      WHERE j.id=$1 AND j.review_id=$2 AND j.claim_review_version=$3
        AND j.state='running' AND j.result IS NULL AND j.finished_at IS NULL
        AND j.created_at>$4::bigint+30000 AND j.created_at<$5::bigint
        AND h.recovery=sha256(uuid_send(j.id)) AND h.written_in IS NULL`,
      [a.fresh,a.review_id,a.approved_version,result.checkedAt,result.expiresAt]);
  }
  const before = await running();
  await assert.rejects(finishLink(db,review(a),{id:a.fresh},{mode:'admin',result}),e=>e.code==='22023');
  assert.deepEqual(await running(),before);
}

export async function rejectCrossConfirmation(db,a,one) {
  assert.ok(!a.pending && a.assigned);
  const b = await pair(db,a,one);
  const operation = a.operation ?? uuid();
  for (const args of mismatches(a,b)) {
    assert.equal(await invoke(db,'observation_confirm',args),false);
    assert.equal(await invoke(db,'fixture_confirm',[...args,operation]),false);
  }
  for (const id of [b.approved_version,b.check_id]) {
    assert.equal(await invoke(db,'fixture_confirm',[...scope(a),a.fresh,id]),false);
  }
  assert.deepEqual(await pair(db,a,one),b);
}

export async function secondReceiptChecks(db,a,one) {
  const b = await one(db,`SELECT s.* FROM advertising_observation_private.second_ad s
    JOIN advertising_link_safety_private.jobs j ON j.id=s.check_id AND j.review_id=s.review_id
    WHERE j.state='stale' AND j.result IS NULL AND j.error='stale'
      AND NOT EXISTS (SELECT 1 FROM advertising_link_safety_private.jobs x
                      WHERE x.review_id=s.review_id AND x.id<>s.check_id)`);
  return mismatches(a,b).map(args=>[...args,a.operation]);
}
