import assert from 'node:assert/strict';
import test from 'node:test';
import crypto from 'node:crypto';
import {createNativeDatabase,setup,readyDraft,readyPhoto,attachPhone,ownerMedia,invoke,save,ids,U,
 submitV2,detailV2,ownerV2,queueV2,photo,decideV2,claim,finish,readAi,analysis} from './fixture.mjs';
const uuid=()=>crypto.randomUUID();
const current=(db,d)=>invoke(db,'get_my_advertising_draft_v1',[d.user,d.identity]);
const saveValue=(db,d,value,next=uuid())=>save(db,d.revision,next,value,{user:d.user,identity:d.identity});

test('one optional phone asset shares both owner and administrator version-bound access without public activation',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const main=await readyDraft(db),m=await readyPhoto(db,main),d=await attachPhone(db,main,m);
 const saved=(await current(db,d)).record;assert.equal(saved.draft.photo.id,main.photoId);assert.equal(saved.draft.mobilePhoto.id,m);
 for(const id of [main.photoId,m])assert.equal((await ownerMedia(db,d,id)).photoId,id);
 const r=(await submitV2(db,d)).review,detail=await detailV2(db,r.id);
 assert.equal(detail.record.draft.mobilePhoto.id,m);assert.equal(detail.review.status,'pending');
 for(const id of [main.photoId,m])assert.equal((await photo(db,r,id)).photo.id,id);
 await assert.rejects(ownerMedia(db,d,m,{revision:main.revision}),/AD_DRAFT_FORBIDDEN/);
 await assert.rejects(photo(db,{...r,version:uuid()},m),/AD_REVIEW_CONFLICT/);
 await assert.rejects(photo(db,r,uuid()),/AD_REVIEW_CONFLICT/);
 await assert.rejects(photo(db,r,m,{user:d.user,identity:d.identity}),/AD_REVIEW_FORBIDDEN/);
 const approved=(await decideV2(db,r)).review;assert.equal(approved.status,'approved');assert.equal(approved.publishable,false);
 assert.equal((await ownerV2(db)).review.status,'approved');
 }finally{await db.close();}
});

test('phone attachment rejects cross-owner, wrong-draft, unready, duplicate and main-less references',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const d=await readyDraft(db),m=await readyPhoto(db,d);
 const foreign=await readyDraft(db,{user:ids.otherUser,identity:ids.otherIdentity});
 const wrongDraft=await readyPhoto(db,d,{draftId:uuid()}),reserved=uuid();
 await invoke(db,'begin_my_advertising_draft_photo_v1',[d.user,d.identity,d.draft.draftId,reserved,d.revision,'pending.webp',0,'1'.repeat(64),100,'image/jpeg']);
 for(const mobilePhotoId of [foreign.photoId,wrongDraft,reserved,uuid()]){
  await assert.rejects(saveValue(db,d,{...d.draft,mobilePhotoId}),/AD_DRAFT_IMAGE_NOT_READY/);
 }
 for(const update of [{mobilePhotoId:d.photoId},{photoId:null,mobilePhotoId:m},{mobilePhotoId:42},{mobilePhotoId:'not-a-uuid'},
  {mobilePhotoId:m,thirdPhotoId:uuid()}])await assert.rejects(saveValue(db,d,{...d.draft,...update}),/AD_DRAFT_INPUT_INVALID/);
 await assert.rejects(ownerMedia(db,d,m),/AD_DRAFT_FORBIDDEN/,'ready but unattached is not viewable as current draft');
 await assert.rejects(ownerMedia(db,d,d.photoId,{user:ids.otherUser,identity:ids.otherIdentity}),/AD_DRAFT_FORBIDDEN/);
 assert.equal((await current(db,d)).record.revision,d.revision);
 for(const role of ['anon','authenticated'])await assert.rejects(save(db,d.revision,uuid(),{...d.draft,mobilePhotoId:m},{role}),/permission denied/);
 }finally{await db.close();}
});

test('legacy omission retains attached phone, explicit null removes it, and ambiguous retries preserve exact operation binding',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const a=await readyDraft(db),m=await readyPhoto(db,a),d=await attachPhone(db,a,m);
 const next=uuid(),legacy={...a.draft,contentRevision:uuid()};
 const applied=await saveValue(db,d,legacy,next);assert.equal(applied.record.draft.mobilePhoto.id,m);
 const replay=await save(db,d.revision,next,legacy);assert.equal(replay.outcome,'replayed');assert.deepEqual(replay.record,applied.record);
 await assert.rejects(save(db,d.revision,next,{...legacy,mobilePhotoId:null}),/AD_DRAFT_CONFLICT/);
 const latest={...d,revision:next,draft:legacy};
 await assert.rejects(saveValue(db,latest,{...legacy,photoId:null}),/AD_DRAFT_INPUT_INVALID/);
 const removed=await saveValue(db,latest,{...legacy,contentRevision:uuid(),mobilePhotoId:null});
 assert.equal(Object.hasOwn(removed.record.draft,'mobilePhoto'),false);assert.equal(removed.record.draft.photo.id,a.photoId);
 const conflict=await saveValue(db,latest,{...legacy,mobilePhotoId:m});assert.equal(conflict.outcome,'conflict');
 assert.equal(Object.hasOwn(conflict.record.draft,'mobilePhoto'),false);
 }finally{await db.close();}
});

test('replacement of either role invalidates old review and pending AI, while unchanged other role remains attached',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const a=await readyDraft(db),m=await readyPhoto(db,a),d=await attachPhone(db,a,m);
 const r=(await submitV2(db,d)).review,j=await claim(db,r),replacement=await readyPhoto(db,d);
 const next=uuid(),value={...d.draft,contentRevision:uuid(),photoId:replacement};
 const saved=await saveValue(db,d,value,next);assert.equal(saved.record.draft.mobilePhoto.id,m);
 assert.equal((await ownerV2(db)).review.status,'stale');assert.equal((await detailV2(db,r.id)).record,null);
 assert.equal((await queueV2(db)).items.length,0);
 await assert.rejects(photo(db,r,m),/AD_REVIEW_CONFLICT/);await assert.rejects(decideV2(db,r),/AD_REVIEW_CONFLICT/);
 const late=await finish(db,r,j.job);assert.equal(late.state,'stale');assert.equal(late.result,null);
 const currentDraft={...d,revision:next,draft:value,photoId:replacement},r2=(await submitV2(db,currentDraft)).review;
 assert.equal((await photo(db,r2,m)).photo.id,m);
 const replacementPhone=await readyPhoto(db,currentDraft),changed=await attachPhone(db,currentDraft,replacementPhone);
 assert.equal((await ownerV2(db)).review.status,'stale');assert.equal(changed.result.record.draft.photo.id,replacement);
 const rows=(await db.query('SELECT id,detached_at FROM advertising_drafts_private.assets WHERE id=ANY($1::uuid[])',[[a.photoId,m,replacement,replacementPhone]])).rows;
 assert(rows.find(v=>v.id===a.photoId).detached_at);assert(rows.find(v=>v.id===m).detached_at);
 assert.equal(rows.find(v=>v.id===replacement).detached_at,null);assert.equal(rows.find(v=>v.id===replacementPhone).detached_at,null);
 }finally{await db.close();}
});

test('review digest covers exact phone descriptor and revised AI validator accepts labeled phone-original findings',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const a=await readyDraft(db),m=await readyPhoto(db,a),d=await attachPhone(db,a,m);
 const r=(await submitV2(db,d)).review,j=await claim(db,r);
 const result={...analysis,verdict:'attention',findings:[{code:'unreadable_text',view:'mobile_original',evidence:'Small print',explanationEt:'Telefonipildi tekst on väike.',suggestionEt:'Suurenda kirja.'}]};
 assert.equal((await finish(db,r,j.job,{result})).state,'completed');
 assert.equal((await readAi(db,r)).analysis.result.findings[0].view,'mobile_original');
 const before=(await db.query('SELECT advertising_review_private.snapshot(d) value FROM advertising_drafts_private.drafts d')).rows[0].value;
 await db.query('UPDATE advertising_drafts_private.assets SET sha256=$1 WHERE id=$2',['5'.repeat(64),m]);
 const after=(await db.query('SELECT advertising_review_private.snapshot(d) value FROM advertising_drafts_private.drafts d')).rows[0].value;
 assert.notEqual(before,after);assert.equal((await ownerV2(db)).review.status,'stale');
 await assert.rejects(photo(db,r,m),/AD_REVIEW_CONFLICT/);
 }finally{await db.close();}
});

test('cleanup protects both attached roles, then respects detach grace and retires only removed phone',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const a=await readyDraft(db),m=await readyPhoto(db,a),d=await attachPhone(db,a,m);
 await db.query("UPDATE advertising_drafts_private.assets SET created_at=clock_timestamp()-interval '3 days',write_deadline=clock_timestamp()-interval '2 days' WHERE id=ANY($1::uuid[])",[[a.photoId,m]]);
 assert.deepEqual(await invoke(db,'claim_advertising_draft_cleanup_v1',[uuid()]),[]);
 const removed=await attachPhone(db,d,null);
 await db.exec("UPDATE advertising_drafts_private.cleanup_batches SET created_at=clock_timestamp()-interval '6 seconds'");
 assert.deepEqual(await invoke(db,'claim_advertising_draft_cleanup_v1',[uuid()]),[],'freshly detached phone keeps the existing 24-hour grace');
 await db.query("UPDATE advertising_drafts_private.assets SET detached_at=clock_timestamp()-interval '25 hours' WHERE id=$1",[m]);
 await db.exec("UPDATE advertising_drafts_private.cleanup_batches SET created_at=clock_timestamp()-interval '6 seconds'");
 const claimId=uuid(),claimed=await invoke(db,'claim_advertising_draft_cleanup_v1',[claimId]);
 assert.deepEqual(claimed.map(v=>v.photoId),[m]);assert.equal((await ownerMedia(db,removed,a.photoId)).photoId,a.photoId);
 await assert.rejects(ownerMedia(db,removed,m),/AD_DRAFT_FORBIDDEN/);
 await assert.rejects(saveValue(db,removed,{...removed.draft,mobilePhotoId:m}),/AD_DRAFT_IMAGE_NOT_READY/);
 assert.equal((await invoke(db,'finish_advertising_draft_cleanup_v1',[m,claimId])).status,'deleted');
 }finally{await db.close();}
});

test('draft tombstone detaches both roles and neither counts against the attached upload exemption',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const a=await readyDraft(db),m=await readyPhoto(db,a),d=await attachPhone(db,a,m);
 for(let i=0;i<8;i++)await invoke(db,'begin_my_advertising_draft_photo_v1',[d.user,d.identity,d.draft.draftId,U(900+i),d.revision,'spare.webp',0,'1'.repeat(64),100,'image/jpeg']);
 await assert.rejects(invoke(db,'begin_my_advertising_draft_photo_v1',[d.user,d.identity,d.draft.draftId,U(910),d.revision,'spare.webp',0,'1'.repeat(64),100,'image/jpeg']),/AD_DRAFT_LIMIT/);
 const deleted=await saveValue(db,d,null);assert.equal(deleted.record.draft,null);
 const attached=(await db.query('SELECT id FROM advertising_drafts_private.assets WHERE id=ANY($1::uuid[]) AND detached_at IS NULL',[[a.photoId,m]])).rows;
 assert.deepEqual(attached,[]);
 for(const id of [a.photoId,m])await assert.rejects(ownerMedia(db,{...d,revision:deleted.record.revision},id),/AD_DRAFT_FORBIDDEN/);
 }finally{await db.close();}
});
