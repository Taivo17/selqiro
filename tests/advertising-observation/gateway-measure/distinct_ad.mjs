// Owner-only evidence for B. Same host as A, a different path, no second grant.
import assert from 'node:assert/strict';
import {independent} from './private_log.mjs';
import {prepareSecond} from './second_ad.mjs';
import {ids, admin, readLink, noMatch}
  from './tests/advertising-review-hardening/sql/fixture.mjs';

export async function prepareDistinct(db) {
  await prepareSecond(db,independent,true);
  // Capture B before creating A. Even a rewrite to identical contents must fail.
  await db.exec(`CREATE TABLE advertising_observation_private.distinct_witness AS
    SELECT pg_backend_pid() AS setup_pid, pg_postmaster_start_time() AS boot,
           s.xmin::text AS saved_xid, r.xmin::text AS review_xid,
           d.xmin::text AS draft_xid, j.xmin::text AS job_xid
    FROM advertising_observation_private.second_ad s
    JOIN advertising_review_private.reviews r ON r.id=s.review_id
    JOIN advertising_drafts_private.drafts d ON d.draft_id=r.draft_id AND d.revision=s.revision
    JOIN advertising_link_safety_private.jobs j ON j.id=s.check_id;
    REVOKE ALL ON advertising_observation_private.distinct_witness FROM PUBLIC,anon,authenticated,service_role`);
}

async function witness(db,a,one) {
  await db.exec('BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY');
  try {
    const b = await one(db,`SELECT s.*, d.draft_id,
        advertising_link_safety_private.job_projection(j) AS job,
        pg_backend_pid()<>w.setup_pid AS fresh
      FROM advertising_observation_private.distinct_witness w
      JOIN advertising_observation_private.second_ad s ON s.xmin::text=w.saved_xid
      JOIN advertising_review_private.reviews r ON r.id=s.review_id AND r.version=s.approved_version
        AND r.draft_revision=s.revision AND r.user_id=$1 AND r.identity_id=$2
        AND r.decided_by=$3 AND r.status='approved' AND r.xmin::text=w.review_xid
      JOIN advertising_drafts_private.drafts d ON d.user_id=r.user_id AND d.identity_id=r.identity_id
        AND d.draft_id=r.draft_id AND d.photo_id=r.photo_id AND d.revision=s.revision
        AND d.xmin::text=w.draft_xid AND d.fields::jsonb->'fields'->>'destinationUrl'=$5
      JOIN advertising_link_safety_private.jobs j ON j.id=s.check_id AND j.review_id=r.id
        AND j.claim_review_version=r.version AND j.draft_revision=s.revision AND j.xmin::text=w.job_xid
        AND j.actor_user_id=$3 AND j.actor_identity_id=$4 AND j.actor_mode='admin'
        AND j.snapshot_sha256=r.snapshot_sha256 AND j.destination_sha256=advertising_link_safety_private.destination(r)
        AND j.policy_version='web-risk-lookup-v1' AND j.source='lookup' AND j.state='completed' AND j.error IS NULL
      JOIN advertising_link_safety_private.jobs first_job ON first_job.id=$6
        AND first_job.destination_sha256<>j.destination_sha256
      WHERE current_setting('transaction_read_only')='on' AND pg_postmaster_start_time()=w.boot
        AND advertising_review_private.is_current(r)
        AND advertising_review_private.projection(r)->>'status'='approved'
        AND NOT EXISTS (SELECT 1 FROM advertising_observation_private.destination_hold h
          WHERE h.destination_sha256=j.destination_sha256)`,
      [ids.businessUser,ids.businessIdentity,admin.user,admin.identity,independent,a.check_id]);
    if (a.held) assert.equal(b.fresh,true);
    for (const id of ['review_id','approved_version','revision','draft_id','check_id']) {
      assert.notEqual(a[id],b[id]);
    }
    assert.deepEqual(b.job.result,noMatch(b.job.result.checkedAt));
    assert.ok(b.job.result.expiresAt>Date.now());
    await db.exec('COMMIT');
    return b;
  } catch (error) {
    await db.exec('ROLLBACK');
    throw error;
  }
}

export async function verifyDistinct(db,a,one) {
  const b = await witness(db,a,one);
  // The actual admin read locks its review. Keep that transaction separate
  // and verify both the returned projection and the underlying rows again.
  const read = await readLink(db,{id:b.review_id,version:b.approved_version},{mode:'admin'});
  assert.deepEqual(read,{reviewId:b.review_id,reviewVersion:b.approved_version,
    draftRevision:b.revision,check:b.job,scope:'submitted_url_only',publishable:false});
  assert.deepEqual(await witness(db,a,one),b);
}
