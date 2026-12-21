import assert from 'node:assert/strict';
import test from 'node:test';
import crypto from 'node:crypto';
import {createNativeDatabase,setup,readyDraft,submit,owner,detail,photo,decision,save,ids,admin,fields} from './fixture.mjs';
const rejected=(promise,message)=>assert.rejects(promise,error=>error.message===message);
const fresh=async db=>{const d=await readyDraft(db);return {d,r:(await submit(db,d)).review};};

test('approval without a reason is recorded, visible and exactly replayable',async t=>{
 const db=await createNativeDatabase();
 try{
  await setup(db);const {d,r}=await fresh(db),requestId=crypto.randomUUID();let approved;
  await t.test('missing negative reasons and malformed optional notes fail before writing',async()=>{
   for(const reason of [null,'','short',' leading explanation','trailing explanation\u00a0','bad\u0001reason text','x'.repeat(1001)])
    await rejected(decision(db,r,{status:'needs_changes',reason}),'AD_REVIEW_INVALID');
   for(const reason of ['','short',' leading explanation','bad\u0001reason text','x'.repeat(1001)])
    await rejected(decision(db,r,{reason}),'AD_REVIEW_INVALID');
   assert.equal((await owner(db)).review.status,'pending');
   assert.equal((await db.query("SELECT count(*)::int n FROM advertising_review_private.commands WHERE kind='decide'")).rows[0].n,0);
  });
  await t.test('NULL approval preserves a decision timestamp and never enables publication',async()=>{
   const result=await decision(db,r,{reason:null,requestId});approved=result.review;
   assert.equal(result.outcome,'applied');assert.equal(approved.status,'approved');assert.equal(approved.reason,null);
   assert.equal(approved.version,requestId);assert(approved.decidedAt>=approved.submittedAt);
   assert.equal(approved.linkCheck,'not_configured');assert.equal(approved.publishable,false);
   assert.deepEqual((await owner(db)).review,approved);assert.deepEqual((await detail(db,r.id)).review,approved);
   assert.equal((await photo(db,approved,d.photoId)).reviewId,r.id);
   const stored=(await db.query('SELECT reason,decided_by,decided_at FROM advertising_review_private.reviews WHERE id=$1',[r.id])).rows[0];
   assert.equal(stored.reason,null);assert.equal(stored.decided_by,admin.user);assert.notEqual(stored.decided_at,null);
  });
  await t.test('NULL replays exactly; same request with a note or decision change conflicts',async()=>{
   const replay=await decision(db,r,{reason:null,requestId});assert.equal(replay.outcome,'replayed');assert.deepEqual(replay.review,approved);
   await rejected(decision(db,r,{reason:'Different positive note.',requestId}),'AD_REVIEW_CONFLICT');
   await rejected(decision(db,r,{status:'needs_changes',reason:'The message needs correction.',requestId}),'AD_REVIEW_CONFLICT');
   await rejected(decision(db,r,{reason:null}),'AD_REVIEW_CONFLICT');
   assert.equal((await db.query("SELECT count(*)::int n FROM advertising_review_private.commands WHERE kind='decide'")).rows[0].n,1);
  });
  await t.test('editing the reviewed creative makes a NULL-reason approval stale',async()=>{
   const next=crypto.randomUUID(),updated={...d.draft,contentRevision:crypto.randomUUID(),fields:fields({headline:'Updated message',destinationUrl:'https://example.com/new'})};
   await save(db,d.revision,next,updated);
   const stale=(await owner(db)).review;assert.equal(stale.status,'stale');assert.equal(stale.reason,null);assert.equal(stale.decidedAt,approved.decidedAt);
   assert.equal((await detail(db,r.id)).record,null);await rejected(photo(db,approved,d.photoId),'AD_REVIEW_CONFLICT');
  });
 }finally{await db.close();}
});

test('correction reasons, optional legacy approval notes and decision constraints stay enforced',async t=>{
 const db=await createNativeDatabase();
 try{
  await setup(db);const {d,r}=await fresh(db);let corrected;
  await t.test('Unicode correction reason is mandatory and visible to the advertiser',async()=>{
   const reason='😀😀😀😀😀',requestId=crypto.randomUUID();
   const result=await decision(db,r,{status:'needs_changes',reason,requestId});corrected=result.review;
   assert.equal(corrected.reason,reason);assert.equal(corrected.status,'needs_changes');
   assert.deepEqual((await owner(db)).review,corrected);
   assert.equal((await decision(db,r,{status:'needs_changes',reason,requestId})).outcome,'replayed');
   await rejected(decision(db,r,{status:'needs_changes',reason:'Different required reason.',requestId}),'AD_REVIEW_CONFLICT');
  });
  await t.test('direct table writes cannot remove a negative explanation or decision actor/time',async()=>{
   await assert.rejects(db.query('UPDATE advertising_review_private.reviews SET reason=NULL WHERE id=$1',[r.id]),e=>e.code==='23514'&&e.constraint==='reviews_check1');
   await assert.rejects(db.query("UPDATE advertising_review_private.reviews SET status='approved',decided_by=NULL WHERE id=$1",[r.id]),e=>e.code==='23514'&&e.constraint==='reviews_check1');
   await assert.rejects(db.query("UPDATE advertising_review_private.reviews SET status='approved',decided_at=submitted_at-1 WHERE id=$1",[r.id]),e=>e.code==='23514'&&e.constraint==='reviews_check');
   assert.deepEqual((await owner(db)).review,corrected);
  });
  await t.test('valid old-client approval notes remain accepted, but empty strings do not replace NULL',async()=>{
   const next=await readyDraft(db,{prior:d.revision});const pending=(await submit(db,next)).review;
   await rejected(decision(db,pending,{reason:''}),'AD_REVIEW_INVALID');
   const reason='Reviewed creative content manually.',requestId=crypto.randomUUID();
   const approved=(await decision(db,pending,{reason,requestId})).review;
   assert.equal(approved.reason,reason);assert.equal(approved.status,'approved');
   await rejected(decision(db,pending,{reason:null,requestId}),'AD_REVIEW_CONFLICT');
   await assert.rejects(db.query('UPDATE advertising_review_private.reviews SET reason=$1 WHERE id=$2',['short',pending.id]),e=>e.code==='23514'&&e.constraint==='reviews_reason_check');
  });
 }finally{await db.close();}
});

test('NULL approval preserves active-admin, owner and exact-version authorization',async t=>{
 const db=await createNativeDatabase();
 try{
  await setup(db);const {d,r}=await fresh(db);
  await t.test('browser roles, forged service claims and non-admins cannot decide',async()=>{
   for(const role of ['anon','authenticated'])await assert.rejects(decision(db,r,{reason:null,role}),e=>e.code==='42501');
   await rejected(decision(db,r,{reason:null,jwtRole:'authenticated'}),'AD_DRAFT_SERVICE_REQUIRED');
   await rejected(decision(db,r,{reason:null,user:ids.user,identity:ids.identity}),'AD_REVIEW_FORBIDDEN');
   await db.query('UPDATE public.admin_users SET is_active=false WHERE user_id=$1',[admin.user]);
   await rejected(decision(db,r,{reason:null}),'AD_REVIEW_FORBIDDEN');
   await db.query('UPDATE public.admin_users SET is_active=true WHERE user_id=$1',[admin.user]);
  });
  await t.test('wrong version or changed image bytes cannot obtain approval',async()=>{
   await rejected(decision(db,{...r,version:crypto.randomUUID()},{reason:null}),'AD_REVIEW_CONFLICT');
   await db.query('UPDATE advertising_drafts_private.assets SET sha256=$1 WHERE id=$2',['3'.repeat(64),d.photoId]);
   await rejected(decision(db,r,{reason:null}),'AD_REVIEW_CONFLICT');
   await db.query('UPDATE advertising_drafts_private.assets SET sha256=$1 WHERE id=$2',['2'.repeat(64),d.photoId]);
   assert.equal((await owner(db)).review.status,'pending');
  });
  await t.test('competing approval and correction serialize to one decision',async()=>{
   const a=await db.connect(),b=await db.connect();
   const results=await Promise.allSettled([
    decision(db,r,{reason:null,client:a}),decision(db,r,{status:'needs_changes',reason:'The advertised offer needs clarification.',client:b})
   ]);
   assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
   assert.equal(results.find(x=>x.status==='rejected').reason.message,'AD_REVIEW_CONFLICT');
   assert.equal((await db.query("SELECT count(*)::int n FROM advertising_review_private.commands WHERE kind='decide'")).rows[0].n,1);
  });
 }finally{await db.close();}
});
