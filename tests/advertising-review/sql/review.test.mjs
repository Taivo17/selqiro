import assert from 'node:assert/strict';
import test from 'node:test';
import crypto from 'node:crypto';
import {createNativeDatabase,setup,readyDraft,submit,owner,queue,detail,photo,decision,save,invoke,ids,U,fields,draft,admin} from './fixture.mjs';
const rejected=(promise,message)=>assert.rejects(promise,error=>error.message===message);

test('submission is owner-bound, complete, private and idempotent',async t=>{
 const db=await createNativeDatabase();let d,r;
 try{
  await setup(db);
  await t.test('browser roles, forged service claims and another owner cannot submit or read',async()=>{
   for(const role of ['anon','authenticated'])await assert.rejects(owner(db,{role}),e=>e.code==='42501');
   await rejected(owner(db,{jwtRole:'authenticated'}),'AD_DRAFT_SERVICE_REQUIRED');
   await assert.rejects(owner(db,{identity:ids.otherIdentity}),e=>e.code==='42501');
   assert.deepEqual(await owner(db),{review:null,currentRevision:null});
   const client=await db.connect();await client.query('SET ROLE service_role');
   await assert.rejects(client.query('SELECT * FROM advertising_review_private.reviews'),e=>e.code==='42501');
   await assert.rejects(client.query('UPDATE advertising_review_private.reviews SET status=\'approved\''),e=>e.code==='42501');
  });
  await t.test('a draft can remain incomplete but review requires all fields and a ready owned image',async()=>{
   const revision=crypto.randomUUID(),value=draft();await save(db,null,revision,value);
   await rejected(submit(db,{user:ids.user,identity:ids.identity,revision,draft:value}),'AD_REVIEW_INCOMPLETE');
   d=await readyDraft(db,{prior:revision,creative:fields({headline:'',destinationUrl:'https://example.com'})});
   await rejected(submit(db,d),'AD_REVIEW_INCOMPLETE');
   const next=crypto.randomUUID();d.draft={...d.draft,contentRevision:crypto.randomUUID(),fields:fields({destinationUrl:'https://example.com/menu'})};
   await save(db,d.revision,next,d.draft);d.revision=next;
   r=await submit(db,d,U(701));assert.equal(r.outcome,'applied');
   assert.equal(r.review.status,'pending');assert.equal(r.review.id,U(701));assert.equal(r.review.version,U(701));
   assert.equal(r.review.linkCheck,'not_configured');assert.equal(r.review.publishable,false);
   assert.deepEqual(await owner(db),{review:r.review,currentRevision:d.revision});
  });
  await t.test('exact replay creates no second row, while stale revisions and reused ids conflict',async()=>{
   assert.equal((await submit(db,d,U(701))).outcome,'replayed');
   const same=await submit(db,d,U(702));assert.equal(same.outcome,'existing');assert.equal(same.review.id,r.review.id);
   await rejected(submit(db,{...d,revision:crypto.randomUUID()},U(701)),'AD_REVIEW_CONFLICT');
   await rejected(submit(db,{...d,revision:crypto.randomUUID()}),'AD_REVIEW_CONFLICT');
   assert.equal((await db.query('SELECT count(*)::int n FROM advertising_review_private.reviews')).rows[0].n,1);
  });
  await t.test('account unavailability and active-profile changes immediately revoke owner access',async()=>{
   await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[ids.otherIdentity,ids.user]);
   await rejected(owner(db),'PROFILE_EDITOR_ACTOR_CHANGED');
   await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[ids.identity,ids.user]);
   await db.query("UPDATE account_lifecycle_private.account_states SET state='closed' WHERE account_user_id=$1",[ids.user]);
   await rejected(owner(db),'PROFILE_EDITOR_FORBIDDEN');
   assert.deepEqual((await queue(db)).items,[]);
  });
 }finally{await db.close();}
});

test('manual decisions bind to current creative bytes and never authorize delivery',async t=>{
 const db=await createNativeDatabase();let d,r;
 try{
  await setup(db);d=await readyDraft(db);r=(await submit(db,d)).review;
  await t.test('only an active real administrator can inspect review records or private media',async()=>{
   for(const work of [()=>queue(db,null,{user:ids.user,identity:ids.identity}),()=>detail(db,r.id,{user:ids.user,identity:ids.identity}),
    ()=>photo(db,r,d.photoId,{user:ids.user,identity:ids.identity}),()=>decision(db,r,{user:ids.user,identity:ids.identity})])await rejected(work(),'AD_REVIEW_FORBIDDEN');
   await db.query('UPDATE public.admin_users SET is_active=false WHERE user_id=$1',[admin.user]);
   await rejected(queue(db),'AD_REVIEW_FORBIDDEN');await rejected(decision(db,r),'AD_REVIEW_FORBIDDEN');
   await db.query('UPDATE public.admin_users SET is_active=true WHERE user_id=$1',[admin.user]);
   const item=(await queue(db)).items[0];assert.equal(item.review.id,r.id);assert.equal(item.advertiserName,'Local cafe');
   const view=await detail(db,r.id);assert.equal(view.record.revision,d.revision);assert.equal(view.record.draft.fields,d.draft.fields);
   const image=await photo(db,r,d.photoId);assert.equal(image.reviewId,r.id);assert.equal(image.photo.id,d.photoId);
   assert.equal(image.objectPath,'advertising-drafts-v1/'+ids.identity+'/'+d.photoId+'.webp');
   await rejected(photo(db,r,crypto.randomUUID()),'AD_REVIEW_CONFLICT');
  });
  await t.test('decision requires a reason and the exact outstanding version; Unicode length agrees with the client',async()=>{
   for(const reason of ['', 'short', ' leading space', '\u00a0leading space', 'trailing space\u00a0', 'bad\u0001reason text'])
    await rejected(decision(db,r,{reason}),'AD_REVIEW_INVALID');
   await rejected(decision(db,{...r,version:crypto.randomUUID()}),'AD_REVIEW_CONFLICT');
   const requestId=crypto.randomUUID(),reason='😀😀😀😀😀';
   const result=await decision(db,r,{reason,requestId,status:'needs_changes'});
   assert.equal(result.outcome,'applied');assert.equal(result.review.version,requestId);assert.equal(result.review.reason,reason);
   assert.equal(result.review.status,'needs_changes');assert.equal(result.review.publishable,false);
   assert.equal((await decision(db,r,{reason,requestId,status:'needs_changes'})).outcome,'replayed');
   await rejected(decision(db,r,{reason:'Different reason.',requestId,status:'needs_changes'}),'AD_REVIEW_CONFLICT');
   await rejected(decision(db,r),'AD_REVIEW_CONFLICT');
   r=result.review;assert.deepEqual((await owner(db)).review,r);assert.deepEqual((await queue(db)).items,[]);
  });
  await t.test('editing an approved or returned revision makes its review stale and hides its old image/detail',async()=>{
   const previous=r,previousDraftRevision=d.revision,next=crypto.randomUUID();
   d.draft={...d.draft,contentRevision:crypto.randomUUID(),fields:fields({destinationUrl:'https://another.example.com/menu'})};
   await save(db,d.revision,next,d.draft);d.revision=next;
   const old=await detail(db,r.id);assert.equal(old.review.status,'stale');assert.equal(old.record,null);
   assert.equal((await owner(db)).review.status,'stale');await rejected(photo(db,r,d.photoId),'AD_REVIEW_CONFLICT');
   await rejected(decision(db,r),'AD_REVIEW_CONFLICT');
   r=(await submit(db,d)).review;assert.equal(r.status,'pending');assert.notEqual(r.id,previous.id);
   await db.query('UPDATE advertising_review_private.reviews SET submitted_at=$1 WHERE id=ANY($2::uuid[])',[previous.submittedAt, [r.id,previous.id]]);
   assert.equal((await owner(db)).review.draftRevision,next,'current revision wins over any timestamp/id tie');
   assert.notEqual((await owner(db)).review.draftRevision,previousDraftRevision);
   r=(await decision(db,r)).review;assert.equal(r.status,'approved');assert.equal(r.publishable,false);assert.equal(r.linkCheck,'not_configured');
   const fit={mode:'contain',focus_x:500,focus_y:500,zoom:1000};
   const creative={...JSON.parse(d.draft.fields),version:3,presentation:{format:'banner',desktop:fit,mobile:{...fit,mode:'cover',zoom:1500}}};
   const newer=crypto.randomUUID();d.draft={...d.draft,contentRevision:crypto.randomUUID(),fields:JSON.stringify(creative)};
   await save(db,d.revision,newer,d.draft);d.revision=newer;
   assert.equal((await owner(db)).review.status,'stale');assert.equal((await detail(db,r.id)).record,null);
  });
  await t.test('delete/late-submit and changed image bytes cannot resurrect reviewed content',async()=>{
   r=(await submit(db,d)).review;
   await db.query("UPDATE advertising_drafts_private.assets SET sha256=$1 WHERE id=$2",['3'.repeat(64),d.photoId]);
   assert.equal((await owner(db)).review.status,'stale');await rejected(decision(db,r),'AD_REVIEW_CONFLICT');
   await db.query("UPDATE advertising_drafts_private.assets SET sha256=$1 WHERE id=$2",['2'.repeat(64),d.photoId]);
   const tombstone=crypto.randomUUID();await save(db,d.revision,tombstone,null);
   assert.deepEqual(await owner(db),{review:null,currentRevision:tombstone});
   await rejected(submit(db,d),'AD_REVIEW_CONFLICT');await rejected(photo(db,r,d.photoId),'AD_REVIEW_CONFLICT');
   await db.query("UPDATE advertising_drafts_private.assets SET detached_at=now()-interval '2 days',write_started_at=now()-interval '2 days',write_deadline=now()-interval '2 days'+interval '2 minutes' WHERE id=$1",[d.photoId]);
   const reclaimed=await invoke(db,'claim_advertising_draft_cleanup_v1',[crypto.randomUUID()]);
   assert.equal(reclaimed.length,1);assert.equal(reclaimed[0].photoId,d.photoId,'stale review does not retain private media forever');
  });
 }finally{await db.close();}
});

test('simultaneous reviewer decisions and owner changes serialize without stale approval',async()=>{
 const db=await createNativeDatabase();
 try{
  await setup(db);const d=await readyDraft(db),r=(await submit(db,d)).review;
  const c1=await db.connect(),c2=await db.connect();
  const results=await Promise.allSettled([decision(db,r,{client:c1}),decision(db,r,{client:c2,status:'needs_changes'})]);
  assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
  assert.equal(results.find(x=>x.status==='rejected').reason.message,'AD_REVIEW_CONFLICT');
  const next=crypto.randomUUID(),updated={...d.draft,contentRevision:crypto.randomUUID(),fields:fields({headline:'New message',destinationUrl:'https://example.com'})};
  await save(db,d.revision,next,updated);
  const fresh=(await submit(db,{...d,revision:next,draft:updated})).review;
  const saver=await db.connect();await saver.query('BEGIN; SET LOCAL ROLE service_role');
  await saver.query("SELECT set_config('request.jwt.claim.role','service_role',true)");
  await saver.query('SELECT public.save_my_advertising_draft_v1($1,$2,$3,$4,$5)',[d.user,d.identity,next,crypto.randomUUID(),JSON.stringify({...updated,contentRevision:crypto.randomUUID()})]);
  const deciding=decision(db,fresh,{client:c1});await saver.query('COMMIT');
  await rejected(deciding,'AD_REVIEW_CONFLICT');assert.equal((await owner(db)).review.status,'stale');
 }finally{await db.close();}
});

test('pending queue uses bounded stable pagination even when all submissions share one millisecond',async()=>{
 const db=await createNativeDatabase();
 try{
  await setup(db);const expected=[];
  for(let n=0;n<25;n++){
   const user=U(1000+n),identity=U(2000+n);
   await db.query('INSERT INTO auth.users(id,created_at) VALUES($1,clock_timestamp())',[user]);
   await db.query("INSERT INTO account_lifecycle_private.account_states VALUES($1,'active',1)",[user]);
   await db.query('INSERT INTO public.profiles VALUES($1,$2)',[user,identity]);
   await db.query("INSERT INTO public.identities VALUES($1,'private',$2,NULL,'Synthetic queue owner','active')",[identity,user]);
   const d=await readyDraft(db,{user,identity}),r=(await submit(db,d)).review;expected.push(r.id);
  }
  await db.query('UPDATE advertising_review_private.reviews SET submitted_at=1700000000000');
  const first=await queue(db);assert.equal(first.items.length,20);assert(first.nextCursor);
  const second=await queue(db,first.nextCursor);assert.equal(second.items.length,5);assert.equal(second.nextCursor,null);
  const actual=[...first.items,...second.items].map(x=>x.review.id);assert.equal(new Set(actual).size,25);assert.deepEqual(actual,expected.sort());
  await rejected(invoke(db,'get_advertising_review_queue_v1',[admin.user,admin.identity,1700000000000,null]),'AD_REVIEW_INVALID');
 }finally{await db.close();}
});

test('two active administrators can review each other without exclusive identity lock cycles',async()=>{
 const db=await createNativeDatabase();
 try{
  await setup(db);await db.query('INSERT INTO public.admin_users VALUES($1,true)',[ids.user]);
  const first=await readyDraft(db),second=await readyDraft(db,{user:ids.otherUser,identity:ids.otherIdentity});
  const a=(await submit(db,first)).review,b=(await submit(db,second)).review;
  const c1=await db.connect(),c2=await db.connect();
  const results=await Promise.all([
   decision(db,a,{client:c1,user:ids.otherUser,identity:ids.otherIdentity}),
   decision(db,b,{client:c2,user:ids.user,identity:ids.identity}),
  ]);
  assert(results.every(r=>r.outcome==='applied'&&r.review.status==='approved'&&!r.review.publishable));
 }finally{await db.close();}
});
