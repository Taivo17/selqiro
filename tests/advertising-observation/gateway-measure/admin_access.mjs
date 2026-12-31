// C5. The same pending case and valid input must reach every permission
// check. A missing case, expired draft or generic database error cannot pass.
import assert from 'node:assert/strict';
import {admin, ids, queueV2, detailV2, photo, readAi, readLink, ownerV2, decideV2}
  from './tests/advertising-review-hardening/sql/fixture.mjs';

const owner = {user:ids.user, identity:ids.identity};
const other = {user:ids.businessUser, identity:ids.businessIdentity};
const forbidden = {code:'42501',message:'AD_REVIEW_FORBIDDEN'};

async function snapshot(db,b) {
  for (const actor of [owner,other,admin]) {
    const result = await db.query(`SELECT EXISTS (
        SELECT 1 FROM public.admin_users WHERE user_id=p.id AND is_active
      ) AS privileged FROM public.profiles p
      WHERE p.id=$1 AND p.active_identity_id=$2
        AND advertising_review_private.owner_available(p.id,p.active_identity_id)`,
      [actor.user,actor.identity]);
    assert.deepEqual(result.rows,[{privileged:actor===admin}]);
  }
  // Preserve the actual row versions, not just the visible 'pending' label.
  const result = await db.query(`SELECT r.xmin::text AS review_xid, d.xmin::text AS draft_xid,
      a.xmin::text AS photo_xid, c.xmin::text AS command_xid,
      m.xmin::text AS metadata_xid, k.xmin::text AS binding_xid,
      r.content_revision, r.submitted_at, d.fields, a.object_path, m.communication_language
    FROM advertising_review_private.reviews r
    JOIN advertising_drafts_private.drafts d ON d.draft_id=r.draft_id AND d.revision=r.draft_revision
      AND d.user_id=r.user_id AND d.identity_id=r.identity_id AND d.photo_id=r.photo_id
    JOIN advertising_drafts_private.assets a ON a.id=r.photo_id AND a.draft_id=r.draft_id
      AND a.user_id=r.user_id AND a.identity_id=r.identity_id AND a.status='ready'
    JOIN advertising_review_private.commands c ON c.review_id=r.id AND c.request_id=r.version
      AND c.kind='submit' AND c.actor_user_id=r.user_id AND c.identity_id=r.identity_id
    JOIN advertising_review_ai_private.review_metadata m ON m.review_id=r.id AND m.reason_bundle IS NULL
    JOIN advertising_review_ai_private.command_bindings k ON k.request_id=c.request_id
    WHERE r.id=$1 AND r.version=$2 AND r.draft_revision=$3 AND r.photo_id=$4 AND r.draft_id=$5
      AND r.user_id=$6 AND r.identity_id=$7 AND r.status='pending'
      AND r.decided_at IS NULL AND r.decided_by IS NULL AND r.reason IS NULL
      AND advertising_review_private.is_current(r)
      AND NOT EXISTS (SELECT 1 FROM advertising_review_private.commands
        WHERE kind='decide' OR request_id=$8)
      AND NOT EXISTS (SELECT 1 FROM advertising_review_ai_private.jobs)
      AND NOT EXISTS (SELECT 1 FROM advertising_link_safety_private.jobs)
      AND NOT EXISTS (SELECT 1 FROM advertising_observation_private.reservations)
      AND NOT EXISTS (SELECT 1 FROM advertising_observation_private.usage_events)`,
    [b.review_id,b.pending_version,b.revision,b.photo_id,b.draft_id,owner.user,owner.identity,b.operation]);
  assert.equal(result.rowCount,1);
  return result.rows[0];
}

async function visible(db,b,initial) {
  const item = await detailV2(db,b.review_id);
  const r = item.review;
  assert.deepEqual(r,{id:b.review_id,version:b.pending_version,draftId:b.draft_id,
    draftRevision:b.revision,contentRevision:initial.content_revision,status:'pending',
    submittedAt:Number(initial.submitted_at),decidedAt:null,reason:null,linkCheck:'not_configured',
    publishable:false,communicationLanguage:initial.communication_language,reasonBundle:null});
  assert.equal(item.identityId,owner.identity);
  assert.equal(item.record.revision,b.revision);
  const draft = item.record.draft;
  assert.equal(draft.draftId,b.draft_id);
  assert.equal(draft.contentRevision,r.contentRevision);
  assert.equal(draft.fields,initial.fields);
  assert.equal(draft.photo.id,b.photo_id);
  const queue = await queueV2(db);
  assert.equal(queue.items.length,1);
  assert.equal(queue.nextCursor,null);
  assert.equal(queue.items[0].identityId,owner.identity);
  assert.deepEqual(queue.items[0].review,r);
  assert.ok(initial.object_path);
  assert.deepEqual(await photo(db,r,b.photo_id),{reviewId:r.id,version:r.version,
    identityId:owner.identity,photo:draft.photo,objectPath:initial.object_path});
  assert.deepEqual(await readAi(db,r),{reviewId:r.id,reviewVersion:r.version,analysis:null,composition:null});
  assert.deepEqual(await readLink(db,r,{mode:'admin'}),{reviewId:r.id,reviewVersion:r.version,
    draftRevision:b.revision,check:null,scope:'submitted_url_only',publishable:false});
  // Both active non-admin accounts can read their own limited projection.
  assert.deepEqual(await ownerV2(db,owner),{review:r,currentRevision:b.revision});
  assert.deepEqual(await ownerV2(db,other),{review:null,currentRevision:null});
  return r;
}

export async function challenge(db,b) {
  assert.equal(process.getuid(),1000);
  assert.match(b.operation,/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
  const initial = await snapshot(db,b);
  const r = await visible(db,b,initial);
  for (const actor of [owner,other]) {
    await assert.rejects(queueV2(db,actor),forbidden);
    await assert.rejects(detailV2(db,r.id,actor),forbidden);
    await assert.rejects(photo(db,r,b.photo_id,actor),forbidden);
    await assert.rejects(readAi(db,r,actor),forbidden);
    await assert.rejects(readLink(db,r,{mode:'admin',...actor}),forbidden);
    await assert.rejects(decideV2(db,r,{...actor,requestId:b.operation}),forbidden);
    assert.deepEqual(await snapshot(db,b),initial);
  }
  // A direct browser role must fail at the function ACL itself.
  for (const role of ['anon','authenticated']) {
    await assert.rejects(detailV2(db,r.id,{...owner,role}),
      {code:'42501',message:'permission denied for function get_advertising_review_detail_v2'});
    await assert.rejects(decideV2(db,r,{...owner,role,requestId:b.operation}),
      {code:'42501',message:'permission denied for function decide_advertising_review_v2'});
  }
  assert.deepEqual(await visible(db,b,initial),r);
  assert.deepEqual(await snapshot(db,b),initial);
  return 'AUTH RESTRICTED';
}

// Separate hold-recovery trials. Only the admin detail RPC is used here.
// The two owners share the submitted URL, but neither gets A's admin view.
export async function blockedDetail(db,b) {
  assert.equal(process.getuid(),1000);
  assert.equal(b.held,true);
  const {review,record,identityId} = await detailV2(db,b.review_id);
  assert.equal(identityId,owner.identity);
  assert.equal(review.id,b.review_id);
  assert.equal(review.version,b.approved_version);
  assert.equal(review.draftRevision,b.revision);
  assert.equal(review.status,'approved');
  assert.equal(review.publishable,false);
  assert.equal(record.revision,b.revision);
  assert.ok(record.draft.draftId && record.draft.contentRevision && record.draft.photo.id);
  assert.equal(record.draft.draftId,review.draftId);
  assert.equal(record.draft.contentRevision,review.contentRevision);
  assert.equal(JSON.parse(record.draft.fields).fields.destinationUrl,'https://shop.example.com/offer');
  for (const actor of [owner,other]) {
    await assert.rejects(detailV2(db,b.review_id,actor),forbidden);
  }
}
