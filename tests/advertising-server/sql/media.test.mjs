import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {createNativeDatabase,setup,ids,U,draft,invoke,save,get} from './fixture.mjs';
const rejected=(promise,message)=>assert.rejects(promise,error=>error.message===message);
const sourceHash='1'.repeat(64),webHash='2'.repeat(64),photo=U(501),orphan=U(502),pending=U(503),foreign=U(504);
const pathFor=id=>'advertising-drafts-v1/'+ids.identity+'/'+id+'.webp';
const begin=(db,id,base=null,options={})=>invoke(db,'begin_my_advertising_draft_photo_v1',
 [options.user??ids.user,options.identity??ids.identity,U(401),id,base,'cafe.webp',1234,sourceHash,100,'image/jpeg'],options);
const prepare=(db,id,options={})=>invoke(db,'prepare_advertising_draft_photo_v1',
 [options.user??ids.user,options.identity??ids.identity,U(401),id,sourceHash,100,options.hash??webHash,80,40,30,options.token??crypto.randomUUID()],options);
const finish=(db,id,options={})=>invoke(db,'finish_advertising_draft_photo_v1',
 [options.user??ids.user,options.identity??ids.identity,U(401),id,options.hash??webHash,80,40,30],options);
const asset=(db,id,options={})=>invoke(db,'get_my_advertising_draft_photo_v1',
 [options.user??ids.user,options.identity??ids.identity,U(401),id],options);
const media=(db,revision,id,options={})=>invoke(db,'get_my_advertising_draft_media_v1',
 [options.user??ids.user,options.identity??ids.identity,revision,id],options);
const claim=(db,id)=>invoke(db,'claim_advertising_draft_cleanup_v1',[id]);
const done=(db,id,claimId)=>invoke(db,'finish_advertising_draft_cleanup_v1',[id,claimId]);
const tickCleanup=async db=>db.query("UPDATE advertising_drafts_private.cleanup_batches SET created_at=now()-interval '6 minutes'");

test('native private media reserves once, binds reads and cleans only safe unreferenced objects',async t=>{
 const db=await createNativeDatabase();let revision=null,claimId;
 try{
  await setup(db,{install:true});
  await t.test('restrictive Storage policy blocks this prefix even with an existing permissive policy',async()=>{
   await db.query('INSERT INTO storage.objects(bucket_id,name) VALUES($1,$2),($1,$3)',
    ['listing-publication-private',pathFor(photo),'ordinary-existing/object.webp']);
   for(const role of ['anon','authenticated']){
    const c=await db.connect();await c.query('SET ROLE '+role);
    assert.deepEqual((await c.query('SELECT name FROM storage.objects ORDER BY name')).rows,[{name:'ordinary-existing/object.webp'}]);
    await assert.rejects(c.query('INSERT INTO storage.objects(bucket_id,name) VALUES($1,$2)',
     ['listing-publication-private',pathFor(U(599))]),e=>e.code==='42501');
    await assert.rejects(c.query('UPDATE storage.objects SET name=$1 WHERE name=$2',[pathFor(U(598)),'ordinary-existing/object.webp']),e=>e.code==='42501');
    assert.equal((await c.query('DELETE FROM storage.objects WHERE name=$1',[pathFor(photo)])).rowCount,0);
   }
   assert.equal((await db.query('SELECT count(*)::int n FROM storage.objects')).rows[0].n,2);
  });
  await t.test('one immutable reservation and one write authority survive exact retries',async()=>{
   const first=await begin(db,photo);assert.equal(first.status,'reserved');assert.equal(first.objectPath,pathFor(photo));
   assert.deepEqual(await begin(db,photo),first);
   await rejected(begin(db,photo,crypto.randomUUID()),'AD_DRAFT_FORBIDDEN');
   await rejected(invoke(db,'begin_my_advertising_draft_photo_v1',[ids.user,ids.identity,U(401),U(597),null,'x',0,sourceHash,2097153,'image/jpeg']),'AD_DRAFT_INPUT_INVALID');
   const token=crypto.randomUUID();assert.equal((await prepare(db,photo,{token})).writeAllowed,true);
   assert.equal((await prepare(db,photo,{token})).writeAllowed,false);
   assert.equal((await prepare(db,photo)).writeAllowed,false);
   await rejected(prepare(db,photo,{hash:'3'.repeat(64)}),'AD_DRAFT_CONFLICT');
   await rejected(finish(db,photo,{hash:'3'.repeat(64)}),'AD_DRAFT_FORBIDDEN');
   const ready=await finish(db,photo);assert.equal(ready.status,'ready');assert.deepEqual(await finish(db,photo),ready);
  });
  await t.test('only the current attached photo and exact current revision can be read',async()=>{
   await rejected(media(db,crypto.randomUUID(),photo),'AD_DRAFT_FORBIDDEN');
   revision=crypto.randomUUID();const saved=await save(db,null,revision,draft({photoId:photo}));assert.equal(saved.outcome,'applied');
   assert.deepEqual(saved.record.draft.photo,{id:photo,name:'cafe.webp',type:'image/webp',lastModified:1234,
    byteLength:80,width:40,height:30,sha256:webHash});
   assert.equal((await media(db,revision,photo)).photoId,photo);
   await rejected(media(db,crypto.randomUUID(),photo),'AD_DRAFT_FORBIDDEN');
   await rejected(asset(db,photo,{user:ids.otherUser,identity:ids.otherIdentity}),'AD_DRAFT_FORBIDDEN');
   const options={user:ids.otherUser,identity:ids.otherIdentity};await begin(db,foreign,null,options);await prepare(db,foreign,options);await finish(db,foreign,options);
   await rejected(save(db,revision,crypto.randomUUID(),draft({photoId:foreign})),'AD_DRAFT_IMAGE_NOT_READY');
   assert.equal((await get(db)).record.revision,revision);
  });
  await t.test('reservation is CAS-bound and a reserved image cannot be attached',async()=>{
   await rejected(begin(db,U(596),null),'AD_DRAFT_CONFLICT');
   await begin(db,orphan,revision);
   await rejected(save(db,revision,crypto.randomUUID(),draft({photoId:orphan})),'AD_DRAFT_IMAGE_NOT_READY');
   await prepare(db,orphan);await finish(db,orphan);await begin(db,pending,revision);await prepare(db,pending);
  });
  await t.test('cleanup excludes the attached photo and an in-flight writer; it retires an old orphan before returning its key',async()=>{
   await db.query("UPDATE advertising_drafts_private.assets SET created_at=now()-interval '2 days' WHERE id=ANY($1::uuid[])",[[photo,orphan,pending]]);
   await db.query("UPDATE advertising_drafts_private.assets SET write_started_at=now()-interval '2 days',write_deadline=now()-interval '2 days'+interval '2 minutes' WHERE id=ANY($1::uuid[])",[[photo,orphan]]);
   claimId=crypto.randomUUID();const claimed=await claim(db,claimId);
   assert.deepEqual(claimed,[{photoId:orphan,identityId:ids.identity,objectPath:pathFor(orphan),claimId}]);
   assert.equal((await asset(db,photo)).status,'ready');assert.equal((await asset(db,pending)).status,'writing');
   await rejected(asset(db,orphan),'AD_DRAFT_FORBIDDEN');await rejected(prepare(db,orphan),'AD_DRAFT_FORBIDDEN');
   await rejected(finish(db,orphan),'AD_DRAFT_FORBIDDEN');
   await rejected(save(db,revision,crypto.randomUUID(),draft({photoId:orphan})),'AD_DRAFT_IMAGE_NOT_READY');
  });
  await t.test('lost cleanup acknowledgement retries the same immutable key; expired claims cannot acknowledge a new claim',async()=>{
   const first=await claim(db,claimId);assert.equal(first.length,1);assert.equal(first[0].photoId,orphan);
   assert.deepEqual(await claim(db,crypto.randomUUID()),[]);
   await rejected(done(db,orphan,crypto.randomUUID()),'AD_DRAFT_FORBIDDEN');
   await tickCleanup(db);await db.query("UPDATE advertising_drafts_private.assets SET cleanup_claimed_at=now()-interval '6 minutes' WHERE id=$1",[orphan]);
   const next=crypto.randomUUID();assert.equal((await claim(db,next))[0].photoId,orphan);
   await rejected(done(db,orphan,claimId),'AD_DRAFT_FORBIDDEN');
   assert.deepEqual(await done(db,orphan,next),{photoId:orphan,claimId:next,status:'deleted'});
   assert.deepEqual(await done(db,orphan,next),{photoId:orphan,claimId:next,status:'deleted'});
   assert.deepEqual(await claim(db,next),[]);await rejected(begin(db,orphan,revision),'AD_DRAFT_FORBIDDEN');
  });
  await t.test('detachment starts a fresh grace period; after expiry retired media cannot be reattached or finished',async()=>{
   const oldRevision=revision;revision=crypto.randomUUID();await save(db,oldRevision,revision,draft());
   await rejected(media(db,oldRevision,photo),'AD_DRAFT_FORBIDDEN');await rejected(media(db,revision,photo),'AD_DRAFT_FORBIDDEN');
   await tickCleanup(db);assert.deepEqual(await claim(db,crypto.randomUUID()),[]);
   await db.query("UPDATE advertising_drafts_private.assets SET detached_at=now()-interval '2 days' WHERE id=$1",[photo]);
   await db.query("UPDATE advertising_drafts_private.assets SET write_started_at=now()-interval '2 days',write_deadline=now()-interval '2 days'+interval '2 minutes' WHERE id=$1",[pending]);
   await tickCleanup(db);const next=crypto.randomUUID(),claimed=await claim(db,next);
   assert.deepEqual(claimed.map(a=>a.photoId).sort(),[photo,pending].sort());
   await rejected(save(db,revision,crypto.randomUUID(),draft({photoId:photo})),'AD_DRAFT_IMAGE_NOT_READY');
   await rejected(finish(db,pending),'AD_DRAFT_FORBIDDEN');
   for(const item of claimed)await done(db,item.photoId,next);
  });
  await t.test('account deletion retains the immutable orphan ledger for service cleanup',async()=>{
   await db.query('DELETE FROM auth.users WHERE id=$1',[ids.otherUser]);
   assert.equal((await db.query('SELECT count(*)::int n FROM advertising_drafts_private.assets WHERE id=$1',[foreign])).rows[0].n,1);
   await rejected(asset(db,foreign,{user:ids.otherUser,identity:ids.otherIdentity}),'PROFILE_EDITOR_FORBIDDEN');
   await db.query("UPDATE advertising_drafts_private.assets SET created_at=now()-interval '2 days',write_started_at=now()-interval '2 days',write_deadline=now()-interval '2 days'+interval '2 minutes' WHERE id=$1",[foreign]);
   await tickCleanup(db);const next=crypto.randomUUID(),claimed=await claim(db,next);
   assert.equal(claimed.length,1);assert.equal(claimed[0].photoId,foreign);
   await done(db,foreign,next);
  });
 }finally{await db.close();}
});
