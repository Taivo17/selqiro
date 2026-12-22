import assert from 'node:assert/strict';
import test from 'node:test';
import crypto from 'node:crypto';
import {createNativeDatabase,setup,readyDraft,readyPhoto,attachPhone,invoke,save,fields,
  submit,submitV2,detailV2,ownerV2,queueV2,photo,decision,decideV2,claim,finish,readAi,analysis,
  claimLink,finishLink,readLink,noMatch} from './fixture.mjs';
const uuid=()=>crypto.randomUUID();
const terminal=message=>error=>error.code==='PT409'&&error.message===message;
const reviewConflict=terminal('AD_REVIEW_CONFLICT'),draftConflict=terminal('AD_DRAFT_CONFLICT');
const audit=async db=>({
  reviews:(await db.query('SELECT to_jsonb(r) row FROM advertising_review_private.reviews r ORDER BY id')).rows,
  commands:(await db.query('SELECT to_jsonb(c) row FROM advertising_review_private.commands c ORDER BY request_id')).rows,
});

for(const status of ['pending','approved'])for(const change of ['edit fields','replace main','remove main','replace phone','remove phone','delete draft']){
  test(status+' review becomes terminal stale after '+change+' without resubmission, decision or old media',async()=>{
    const db=await createNativeDatabase();try{
      await setup(db);const main=await readyDraft(db),phoneId=await readyPhoto(db,main),draft=await attachPhone(db,main,phoneId);
      const submitted=(await submitV2(db,draft)).review,aiJob=await claim(db,submitted);
      const review=status==='approved'?(await decideV2(db,submitted)).review:submitted;
      const linkJob=await claimLink(db,review),priorAudit=await audit(db);
      for(const id of [main.photoId,phoneId])assert.equal((await photo(db,review,id)).photo.id,id);
      let value={...draft.draft,contentRevision:uuid()};
      if(change==='edit fields')value.fields=fields({headline:'Updated saved headline',destinationUrl:'https://example.com/menu'});
      if(change==='replace main')value.photoId=await readyPhoto(db,draft);
      if(change==='remove main'){value.photoId=null;value.mobilePhotoId=null;}
      if(change==='replace phone')value.mobilePhotoId=await readyPhoto(db,draft);
      if(change==='remove phone')value.mobilePhotoId=null;
      if(change==='delete draft')value=null;
      const revision=uuid(),saved=await save(db,draft.revision,revision,value);
      assert.equal(saved.outcome,'applied');
      const detail=await detailV2(db,review.id);
      assert.equal(detail.review.status,'stale');assert.equal(detail.record,null);
      assert.equal(detail.review.publishable,false);
      const ownerReview=(await ownerV2(db)).review;
      if(change==='delete draft')assert.equal(ownerReview,null);else assert.equal(ownerReview.status,'stale');
      assert.deepEqual((await queueV2(db)).items,[]);
      for(const id of [main.photoId,phoneId])await assert.rejects(photo(db,review,id),reviewConflict);
      await assert.rejects(decideV2(db,review),reviewConflict);
      await assert.rejects(decision(db,review),reviewConflict);
      await assert.rejects(submitV2(db,draft),reviewConflict);
      await assert.rejects(submit(db,draft),reviewConflict);
      await assert.rejects(readAi(db,review),reviewConflict);
      await assert.rejects(claim(db,review),reviewConflict);
      await assert.rejects(readLink(db,review),reviewConflict);
      await assert.rejects(claimLink(db,review),reviewConflict);
      const lateAi=await finish(db,submitted,aiJob.job),lateLink=await finishLink(db,review,linkJob.job,{result:noMatch()});
      assert.equal(lateAi.state,'stale');assert.equal(lateAi.result,null);
      assert.equal(lateLink.state,'stale');assert.equal(lateLink.result,null);assert.equal(lateLink.retryAt,null);
      assert.deepEqual(await audit(db),priorAudit,'stale reads and rejected commands never create a new review or decision');
      assert.equal((await db.query('SELECT count(*)::int n FROM advertising_review_ai_private.jobs')).rows[0].n,1);
      assert.equal((await db.query('SELECT count(*)::int n FROM advertising_link_safety_private.jobs')).rows[0].n,1);
      if(change==='delete draft'){
        assert.equal(saved.record.draft,null);
        const oldTab=await save(db,draft.revision,uuid(),draft.draft);
        assert.equal(oldTab.outcome,'conflict');assert.equal(oldTab.record.draft,null);
        const attached=(await db.query('SELECT id FROM advertising_drafts_private.assets WHERE id=ANY($1::uuid[]) AND detached_at IS NULL',[[main.photoId,phoneId]])).rows;
        assert.deepEqual(attached,[]);
      }
    }finally{await db.close();}
  });
}

test('current review remains readable, but an older decision version, another asset and a non-admin cannot bypass exact binding',async()=>{
  const db=await createNativeDatabase();try{
    await setup(db);const d=await readyDraft(db),r=(await submitV2(db,d)).review,approved=(await decideV2(db,r)).review;
    assert.equal((await detailV2(db,r.id)).review.status,'approved');
    assert.equal((await photo(db,approved,d.photoId)).photo.id,d.photoId);
    await assert.rejects(photo(db,r,d.photoId),reviewConflict);
    await assert.rejects(photo(db,approved,uuid()),reviewConflict);
    await assert.rejects(photo(db,approved,d.photoId,{user:d.user,identity:d.identity}),error=>error.code==='42501');
    for(const role of ['anon','authenticated'])await assert.rejects(photo(db,approved,d.photoId,{role}),error=>error.code==='42501');
    assert.equal((await ownerV2(db)).review.status,'approved');
    assert.equal((await ownerV2(db)).review.publishable,false);
  }finally{await db.close();}
});

test('draft command reuse and stale upload admission return terminal conflicts without restoring a deleted draft',async()=>{
  const db=await createNativeDatabase();try{
    await setup(db);const d=await readyDraft(db),photoId=uuid();
    const begin=id=>invoke(db,'begin_my_advertising_draft_photo_v1',[d.user,d.identity,d.draft.draftId,id,d.revision,'reserved.webp',0,'3'.repeat(64),100,'image/jpeg']);
    await begin(photoId);
    const revision=uuid();await save(db,d.revision,revision,null);
    await assert.rejects(save(db,d.revision,revision,d.draft),draftConflict);
    await assert.rejects(begin(uuid()),draftConflict);
    await assert.rejects(invoke(db,'prepare_advertising_draft_photo_v1',[d.user,d.identity,d.draft.draftId,photoId,'3'.repeat(64),100,'4'.repeat(64),80,40,20,uuid()]),draftConflict);
    assert.equal((await invoke(db,'get_my_advertising_draft_v1',[d.user,d.identity])).record.draft,null);
    assert.equal((await db.query('SELECT status FROM advertising_drafts_private.assets WHERE id=$1',[photoId])).rows[0].status,'reserved');
    assert.equal((await db.query('SELECT count(*)::int n FROM advertising_review_private.reviews')).rows[0].n,0);
  }finally{await db.close();}
});

test('changed AI and link finish replays are terminal conflicts and retain the original completed evidence',async()=>{
  const db=await createNativeDatabase();try{
    await setup(db);const d=await readyDraft(db),r=(await submitV2(db,d)).review,aiJob=await claim(db,r),linkJob=await claimLink(db,r);
    const ai=await finish(db,r,aiJob.job),result=noMatch(),link=await finishLink(db,r,linkJob.job,{result});
    assert.equal(ai.state,'completed');assert.equal(link.state,'completed');
    assert.deepEqual(await finish(db,r,aiJob.job),ai);assert.deepEqual(await finishLink(db,r,linkJob.job,{result}),link);
    await assert.rejects(finish(db,r,aiJob.job,{result:{...analysis,summaryEt:'Different completion payload.'}}),reviewConflict);
    await assert.rejects(finishLink(db,r,linkJob.job,{result,retryAfterMs:30000}),reviewConflict);
    assert.deepEqual((await readAi(db,r)).analysis,ai);
    assert.deepEqual((await readLink(db,r)).check,link);
    assert.equal((await ownerV2(db)).review.status,'pending');
  }finally{await db.close();}
});
