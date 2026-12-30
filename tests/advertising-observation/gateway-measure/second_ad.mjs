// Disposable cluster only. The business owns B, the same administrator reviews A and B.
import assert from 'node:assert/strict';
import {randomUUID as uuid} from 'node:crypto';
import {creative, independent} from './private_log.mjs';
import {ids, admin, fields, readyDraft, submitV2, decideV2, claimLink, finishLink,
  noMatch, readLink} from './tests/advertising-review-hardening/sql/fixture.mjs';

export async function prepareSecond(db, original, distinct=false) {
  assert.equal(process.getuid(), 1000);
  assert.equal(original, distinct ? independent : 'https://shop.example.com/offer');
  const draft = await readyDraft(db, {user:ids.businessUser, identity:ids.businessIdentity,
    creative:fields({...creative,destinationUrl:original})});
  const pending = (await submitV2(db,draft)).review;
  assert.equal(pending.status, 'pending');
  const requestId = uuid();
  const decision = await decideV2(db,pending,{requestId});
  assert.equal(decision.outcome, 'applied');
  const review = decision.review;
  assert.equal(review.id, pending.id);
  assert.equal(review.status, 'approved');
  assert.equal(review.version, requestId);
  assert.equal(review.publishable, false);

  // Use the real claim and finish functions with a synthetic provider result.
  const claim = await claimLink(db,review,{mode:'admin'});
  assert.equal(claim.outcome, 'claimed');
  assert.equal(claim.job.source, 'lookup');
  assert.equal(claim.job.state, 'running');
  const result = noMatch();
  await finishLink(db,review,claim.job,{mode:'admin',result});
  const read = await readLink(db,review,{mode:'admin'});
  assert.equal(read.reviewId, review.id);
  assert.equal(read.reviewVersion, requestId);
  assert.equal(read.draftRevision, draft.revision);
  assert.equal(read.check.id, claim.job.id);
  assert.equal(read.check.state, 'completed');
  assert.deepEqual(read.check.result, result);
  assert.equal(read.publishable, false);

  // Persist only the identifiers needed by the restart assertions.
  await db.exec(`CREATE TABLE advertising_observation_private.second_ad (
      review_id uuid PRIMARY KEY, approved_version uuid NOT NULL, revision uuid NOT NULL,
      check_id uuid NOT NULL, pending_version uuid NOT NULL);
    REVOKE ALL ON advertising_observation_private.second_ad FROM PUBLIC,anon,authenticated,service_role`);
  const saved = await db.query(`INSERT INTO advertising_observation_private.second_ad
      (review_id,approved_version,revision,check_id,pending_version)
    SELECT r.id,r.version,r.draft_revision,j.id,$5::uuid
    FROM advertising_review_private.reviews r
    JOIN advertising_link_safety_private.jobs j ON j.review_id=r.id AND j.claim_review_version=r.version
      AND j.draft_revision=r.draft_revision AND j.snapshot_sha256=r.snapshot_sha256
    WHERE r.id=$1 AND r.version=$2 AND r.draft_revision=$3 AND j.id=$4
      AND r.user_id=$6 AND r.identity_id=$7 AND r.decided_by=$8
      AND r.status='approved' AND advertising_review_private.is_current(r)
      AND j.actor_user_id=$8 AND j.actor_identity_id=$9 AND j.actor_mode='admin'
      AND j.destination_sha256=encode(sha256(convert_to($10::text,'UTF8')),'hex')
      AND j.source='lookup' AND j.state='completed' AND j.result->>'verdict'='no_known_threats'
    RETURNING review_id`, [review.id,requestId,draft.revision,claim.job.id,pending.version,
      ids.businessUser,ids.businessIdentity,admin.user,admin.identity,original]);
  assert.equal(saved.rowCount, 1);
}
