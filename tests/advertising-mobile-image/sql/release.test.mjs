import assert from 'node:assert/strict';
import test from 'node:test';
import {createNativeDatabase,setup,readyDraft,submitV2,decideV2,ownerV2,detailV2,read,source,pgHash,invoke} from './fixture.mjs';
import {capture,catalog,assertBounded} from './capture.mjs';
const script=(stage,nonce)=>read(stage+'.sql').replace('__RUN_NONCE__',nonce);
const receipt=results=>results.flatMap(r=>r.rows??[]).find(r=>r.result?.format==='selqiro-profile-news-release-v1')?.result;
const reviews=async db=>(await db.query('SELECT to_jsonb(r) row FROM advertising_review_private.reviews r ORDER BY id')).rows;

test('native catalog capture proves the exact eleven-function, one-column allowlist and unchanged access surface',async()=>{
 const proof=await capture();assert.equal(proof.changed_functions,11);assert.equal(proof.new_service_rpcs,0);
 assert.equal(proof.new_private_tables,0);assert.equal(proof.external_calls,0);
});

test('guarded install retains approved single-image JSON, snapshot, operation receipts and review rows',async()=>{
 const db=await createNativeDatabase();try{await setup(db,{upgrade:false});const d=await readyDraft(db),r=(await submitV2(db,d)).review;
 await decideV2(db,r);const oldRows=await reviews(db),before=await catalog(db);
 const ownerBefore=await ownerV2(db),draftBefore=await invoke(db,'get_my_advertising_draft_v1',[d.user,d.identity]);
 const snapshotBefore=(await db.query('SELECT advertising_review_private.snapshot(d) value FROM advertising_drafts_private.drafts d')).rows[0].value;
 const operationsBefore=(await db.query('SELECT to_jsonb(o) row FROM advertising_drafts_private.operations o ORDER BY revision')).rows;
 assert.equal(receipt(await db.exec(script('preflight','phone-before'))).state,'before');
 const bootstrap=await db.connect('bootstrap');await bootstrap.query('ALTER ROLE postgres NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS');
 const applied=receipt(await db.exec(script('apply','phone-apply')));assert.equal(applied.state,'after');assert.equal(applied.read_only,false);
 const independent=await db.connect(),verified=receipt(await independent.query(script('verify','phone-independent')));
 assert.equal(verified.state,'after');assert.equal(verified.read_only,true);assert.notEqual(verified.run_nonce,applied.run_nonce);
 assertBounded(before,await catalog(db));assert.deepEqual(await reviews(db),oldRows);
 // The downgraded installer need not be allowed to SET ROLE service_role.
 // Exercise app RPCs through the separate fixture authority after install.
 assert.deepEqual(await ownerV2(db,{client:bootstrap}),ownerBefore);
 assert.deepEqual(await invoke(db,'get_my_advertising_draft_v1',[d.user,d.identity],{client:bootstrap}),draftBefore);
 assert.equal((await detailV2(db,r.id,{client:bootstrap})).review.status,'approved');
 assert.equal((await db.query('SELECT advertising_review_private.snapshot(d) value FROM advertising_drafts_private.drafts d')).rows[0].value,snapshotBefore);
 assert.deepEqual((await db.query('SELECT to_jsonb(o) row FROM advertising_drafts_private.operations o ORDER BY revision')).rows,operationsBefore);
 assert.equal(await pgHash(db,await catalog(db)),JSON.parse(read('expected-contract.json')).installed_sha256);
 await assert.rejects(db.exec(script('apply','phone-repeat')),/ADVERTISING_MOBILE_IMAGE_BASELINE_CHANGED/);await db.exec('ROLLBACK');
 }finally{await db.close();}
});

test('unknown catalog or altered permissions is never mistaken for a supported installation',async t=>{
 await t.test('unknown pre-existing object blocks before adding the optional column',async()=>{
  const db=await createNativeDatabase();try{await setup(db,{upgrade:false});await db.exec('CREATE TABLE advertising_drafts_private.unexpected(value text)');
  assert.equal(receipt(await db.exec(script('preflight','phone-drift'))).state,'unknown');
  await assert.rejects(db.exec(script('apply','phone-drift-apply')),/ADVERTISING_MOBILE_IMAGE_BASELINE_CHANGED/);await db.exec('ROLLBACK');
  assert.equal((await db.query("SELECT count(*)::int n FROM pg_attribute WHERE attrelid='advertising_drafts_private.drafts'::regclass AND attname='mobile_photo_id'")).rows[0].n,0);
  }finally{await db.close();}
 });
 await t.test('unexpected browser EXECUTE grant is visible during independent verification',async()=>{
  const db=await createNativeDatabase();try{await setup(db);assert.equal(receipt(await db.exec(script('verify','phone-good'))).state,'after');
  await db.exec('GRANT EXECUTE ON FUNCTION public.get_my_advertising_draft_media_v1(uuid,uuid,uuid,uuid) TO authenticated');
  const c=await db.connect();assert.equal(receipt(await c.query(script('verify','phone-grant-drift'))).state,'unknown');
  }finally{await db.close();}
 });
 await t.test('schema owner authority is mandatory and retained CLI/receipt envelope stays pinned',async()=>{
  const db=await createNativeDatabase();try{await setup(db,{upgrade:false});const bootstrap=await db.connect('bootstrap');
  await assert.rejects(bootstrap.query(script('apply','phone-wrong-owner')),/ADVERTISING_MOBILE_IMAGE_EXECUTION_AUTHORITY_REQUIRED/);await bootstrap.query('ROLLBACK');
  const c=JSON.parse(read('expected-contract.json'));assert.equal(c.ai_can_decide,false);assert.equal(c.ai_can_publish,false);
  assert.equal(c.storage_change,false);assert.equal(c.data_backfill,false);assert.equal(c.public_advertising,'closed');assert.equal(c.paid_activation,'closed');
  assert.equal(c.source_base_commit,'170733a13a095105e0bdb7d586971a7bfe875b70');assert.equal(c.legacy_single_image_snapshot_unchanged,true);
  assert.equal(read('cli-pin.json'),source('supabase/releases/owner-content-removal-v1/cli-pin.json'));
  for(const stage of ['preflight','apply','verify'])assert.equal((read(stage+'.sql').match(/__RUN_NONCE__/g)||[]).length,1);
  }finally{await db.close();}
 });
});
