import assert from 'node:assert/strict';
import test from 'node:test';
import {createNativeDatabase,setup,readyDraft,submit,decision,read,source,pgHash,submitV2,claim} from './fixture.mjs';
import {capture,catalog,assertAdditive} from './capture.mjs';
const script=(stage,nonce)=>read(stage+'.sql').replace('__RUN_NONCE__',nonce);
const receipt=results=>results.flatMap(r=>r.rows??[]).find(r=>r.result?.format==='selqiro-profile-news-release-v1')?.result;
const rows=async db=>(await db.query('SELECT to_jsonb(r) row FROM advertising_review_private.reviews r ORDER BY id')).rows;

test('native capture proves additive namespace, eight service-only RPCs and unchanged historical catalog',async()=>{
 const proof=await capture();assert.equal(proof.old_rpc_definitions_unchanged,true);assert.equal(proof.new_service_rpcs,8);assert.equal(proof.external_calls,0);
});

test('guarded additive installation preserves existing reviews and requires independent exact readback',async()=>{
 const db=await createNativeDatabase();try{await setup(db,{upgrade:false});const d=await readyDraft(db),r=(await submit(db,d)).review;
 await decision(db,r,{reason:null});const oldRows=await rows(db),before=await catalog(db);
 assert.equal(receipt(await db.exec(script('preflight','ai-before'))).state,'before');
 const bootstrap=await db.connect('bootstrap');await bootstrap.query('ALTER ROLE postgres NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS');
 const applied=receipt(await db.exec(script('apply','ai-apply')));assert.equal(applied.state,'after');assert.equal(applied.read_only,false);
 const independent=await db.connect();const verified=receipt(await independent.query(script('verify','ai-independent')));
 assert.equal(verified.state,'after');assert.equal(verified.read_only,true);assert.notEqual(verified.run_nonce,applied.run_nonce);
 assertAdditive(before,await catalog(db));assert.deepEqual(await rows(db),oldRows);
 assert.equal(await pgHash(db,await catalog(db)),JSON.parse(read('expected-contract.json')).installed_sha256);
 assert.equal((await db.query('SELECT count(*)::int n FROM advertising_review_ai_private.jobs')).rows[0].n,0);
 assert.equal((await db.query('SELECT count(*)::int n FROM advertising_review_ai_private.review_metadata')).rows[0].n,0);
 await assert.rejects(db.exec(script('apply','ai-repeat')),/ADVERTISING_REVIEW_AI_BASELINE_CHANGED/);await db.exec('ROLLBACK');
 }finally{await db.close();}
});

test('unexpected objects, grants and invalid execution authority block or invalidate installation',async t=>{
 await t.test('unknown pre-existing AI object blocks before any mutation',async()=>{
  const db=await createNativeDatabase();try{await setup(db,{upgrade:false});await db.exec('CREATE SCHEMA advertising_review_ai_private; CREATE TABLE advertising_review_ai_private.unexpected(value text)');
  assert.equal(receipt(await db.exec(script('preflight','ai-drift'))).state,'unknown');
  await assert.rejects(db.exec(script('apply','ai-drift-apply')),/ADVERTISING_REVIEW_AI_BASELINE_CHANGED/);await db.exec('ROLLBACK');
  assert.equal((await db.query("SELECT to_regprocedure('public.get_my_advertising_review_v2(uuid,uuid)') AS f")).rows[0].f,null);
  }finally{await db.close();}
 });
 await t.test('public execute drift is seen independently after installation',async()=>{
  const db=await createNativeDatabase();try{await setup(db);assert.equal(receipt(await db.exec(script('verify','ai-good'))).state,'after');
  await db.exec('GRANT EXECUTE ON FUNCTION public.claim_advertising_review_ai_v1(uuid,uuid,text,uuid,uuid,uuid,text,text,text,jsonb) TO authenticated');
  const c=await db.connect();assert.equal(receipt(await c.query(script('verify','ai-grant-drift'))).state,'unknown');
  }finally{await db.close();}
 });
 await t.test('schema owner authority is mandatory and old CLI/receipt envelope remains pinned',async()=>{
  const db=await createNativeDatabase();try{await setup(db,{upgrade:false});const bootstrap=await db.connect('bootstrap');
  await assert.rejects(bootstrap.query(script('apply','ai-wrong-owner')),/ADVERTISING_REVIEW_AI_EXECUTION_AUTHORITY_REQUIRED/);await bootstrap.query('ROLLBACK');
  const c=JSON.parse(read('expected-contract.json'));assert.equal(c.ai_can_decide,false);assert.equal(c.ai_can_publish,false);
  assert.equal(c.storage_change,false);assert.equal(c.data_backfill,false);assert.equal(c.public_advertising,'closed');assert.equal(c.paid_activation,'closed');
  assert.equal(read('cli-pin.json'),source('supabase/releases/owner-content-removal-v1/cli-pin.json'));
  for(const stage of ['preflight','apply','verify'])assert.equal((read(stage+'.sql').match(/__RUN_NONCE__/g)||[]).length,1);
  }finally{await db.close();}
 });
});
