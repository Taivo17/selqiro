import assert from 'node:assert/strict';
import test from 'node:test';
import {createNativeDatabase,setup,readyDraft,submitV2,decideV2,ownerV2,read,source,pgHash,invoke} from './fixture.mjs';
import {capture,catalog,assertAdditive} from './capture.mjs';
const script=(stage,nonce)=>read(stage+'.sql').replace('__RUN_NONCE__',nonce);
const receipt=results=>results.flatMap(r=>r.rows??[]).find(r=>r.result?.format==='selqiro-profile-news-release-v1')?.result;
const reviews=async db=>(await db.query('SELECT to_jsonb(r) row FROM advertising_review_private.reviews r ORDER BY id')).rows;

test('native catalog proves the exact additive namespace and no changes to any accepted advertising definition',async()=>{
 const proof=await capture();assert.equal(proof.new_service_rpcs,3);assert.equal(proof.new_private_tables,2);
 assert.equal(proof.old_definitions_unchanged,true);assert.equal(proof.external_calls,0);
});

test('guarded install works under retained schema ownership and independently verifies without changing existing drafts or decisions',async()=>{
 const db=await createNativeDatabase();try{await setup(db,{upgrade:false});const d=await readyDraft(db),r=(await submitV2(db,d)).review;
 await decideV2(db,r);const oldRows=await reviews(db),before=await catalog(db),ownerBefore=await ownerV2(db);
 const draftBefore=await invoke(db,'get_my_advertising_draft_v1',[d.user,d.identity]);
 const operationsBefore=(await db.query('SELECT to_jsonb(o) row FROM advertising_drafts_private.operations o ORDER BY revision')).rows;
 const p=receipt(await db.exec(script('preflight','link-before')));assert.equal(p.state,'before');assert.equal(p.read_only,true);
 const bootstrap=await db.connect('bootstrap');await bootstrap.query('ALTER ROLE postgres NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS');
 const applied=receipt(await db.exec(script('apply','link-apply')));assert.equal(applied.state,'after');assert.equal(applied.read_only,false);
 const independent=await db.connect(),verified=receipt(await independent.query(script('verify','link-independent')));
 assert.equal(verified.state,'after');assert.equal(verified.read_only,true);assert.notEqual(verified.run_nonce,applied.run_nonce);
 assertAdditive(before,await catalog(db));assert.deepEqual(await reviews(db),oldRows);
 assert.deepEqual(await ownerV2(db,{client:bootstrap}),ownerBefore);
 assert.deepEqual(await invoke(db,'get_my_advertising_draft_v1',[d.user,d.identity],{client:bootstrap}),draftBefore);
 assert.deepEqual((await db.query('SELECT to_jsonb(o) row FROM advertising_drafts_private.operations o ORDER BY revision')).rows,operationsBefore);
 assert.equal((await db.query('SELECT count(*)::int n FROM advertising_link_safety_private.jobs')).rows[0].n,0);
 assert.equal(await pgHash(db,await catalog(db)),JSON.parse(read('expected-contract.json')).installed_sha256);
 await assert.rejects(db.exec(script('apply','link-repeat')),/ADVERTISING_LINK_SAFETY_BASELINE_CHANGED/);await db.exec('ROLLBACK');
 }finally{await db.close();}
});

test('unexpected pre-existing link object prevents installation atomically',async()=>{
 const db=await createNativeDatabase();try{await setup(db,{upgrade:false});
 await db.exec('CREATE SCHEMA advertising_link_safety_private AUTHORIZATION postgres');
 assert.equal(receipt(await db.exec(script('preflight','link-drift'))).state,'unknown');
 await assert.rejects(db.exec(script('apply','link-drift-apply')),/ADVERTISING_LINK_SAFETY_BASELINE_CHANGED/);await db.exec('ROLLBACK');
 assert.equal((await db.query("SELECT to_regclass('advertising_link_safety_private.jobs') value")).rows[0].value,null);
 }finally{await db.close();}
});

test('independent catalog verification detects unexpected browser execute permissions or private data grants',async()=>{
 const db=await createNativeDatabase();try{await setup(db);
 assert.equal(receipt(await db.exec(script('verify','link-good'))).state,'after');
 await db.exec('GRANT EXECUTE ON FUNCTION public.read_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid) TO authenticated');
 const c=await db.connect();assert.equal(receipt(await c.query(script('verify','link-rpc-drift'))).state,'unknown');
 await db.exec('REVOKE EXECUTE ON FUNCTION public.read_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid) FROM authenticated');
 assert.equal(receipt(await c.query(script('verify','link-repaired'))).state,'after');
 await db.exec('GRANT SELECT ON advertising_link_safety_private.jobs TO service_role');
 assert.equal(receipt(await c.query(script('verify','link-table-drift'))).state,'unknown');
 }finally{await db.close();}
});

test('execution authority and retained CLI envelope are mandatory; lookup adds no publish or payment authority',async()=>{
 const db=await createNativeDatabase();try{await setup(db,{upgrade:false});const bootstrap=await db.connect('bootstrap');
 await assert.rejects(bootstrap.query(script('apply','link-wrong-owner')),/ADVERTISING_LINK_SAFETY_EXECUTION_AUTHORITY_REQUIRED/);await bootstrap.query('ROLLBACK');
 const c=JSON.parse(read('expected-contract.json'));
 for(const field of ['ai_can_decide','ai_can_publish','link_check_can_publish','storage_change','data_backfill'])assert.equal(c[field],false);
 assert.equal(c.public_advertising,'closed');assert.equal(c.paid_activation,'closed');assert.equal(c.old_definitions_unchanged,true);
 assert.equal(c.source_base_commit,'9ae50564df32eb14239a2e6f09f3aedf5c70ee01');
 assert.equal(c.retained_catalog_sha256,JSON.parse(source('supabase/releases/advertising-mobile-image-v1/expected-contract.json')).installed_sha256);
 assert.equal(read('cli-pin.json'),source('supabase/releases/owner-content-removal-v1/cli-pin.json'));
 for(const stage of ['preflight','apply','verify'])assert.equal((read(stage+'.sql').match(/__RUN_NONCE__/g)||[]).length,1);
 }finally{await db.close();}
});
