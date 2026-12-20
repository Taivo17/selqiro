import assert from 'node:assert/strict';
import test from 'node:test';
import {createNativeDatabase,setup,readyDraft,read,invoke,source,pgHash,owner,submit} from './fixture.mjs';
import {capture,catalog,retainedDraftCatalog} from './capture.mjs';
const script=(stage,nonce='review-fixture-nonce')=>read(stage+'.sql').replace('__RUN_NONCE__',nonce);
const receipt=results=>results.flatMap(r=>r.rows??[]).find(r=>r.result?.format==='selqiro-profile-news-release-v1')?.result;

test('native catalog keeps all retained draft/media objects and adds only private manual-review authority',async()=>{
 const result=await capture();assert.equal(result.retained_installed_drafts_sha256,retainedDraftCatalog);
 assert.equal(result.private_tables,2);assert.equal(result.service_rpc_count,6);assert(result.unchanged_draft_catalog);
});

test('guarded additive release preserves private drafts, requires exact baseline and refuses a second apply',async()=>{
 const db=await createNativeDatabase();
 try{
  await setup(db,{install:false});const d=await readyDraft(db),before=await catalog(db);
  const saved=(await invoke(db,'get_my_advertising_draft_v1',[d.user,d.identity])).record;
  const preflight=receipt(await db.exec(script('preflight')));assert.equal(preflight.state,'before');assert.equal(preflight.read_only,true);
  // The actual postgres role owns this installation; superuser and delegated
  // Storage authority are unnecessary for the additive schema/functions.
  const bootstrap=await db.connect('bootstrap');
  await bootstrap.query('ALTER ROLE postgres NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS');
  const applied=receipt(await db.exec(script('apply')));assert.equal(applied.state,'after');assert.equal(applied.read_only,false);
  const verified=receipt(await db.exec(script('verify')));assert.equal(verified.state,'after');assert.equal(verified.news_verified,true);
  const after=await catalog(db);assert.deepEqual(after.drafts,before.drafts);assert.deepEqual(after.administrator,before.administrator);
  assert.equal(await pgHash(db,after),JSON.parse(read('expected-contract.json')).installed_sha256);
  // Restore fixture-only impersonation ability for the existing RPC helper;
  // deployment and its independent catalog readback above used no superuser.
  await bootstrap.query('ALTER ROLE postgres SUPERUSER');
  assert.deepEqual((await invoke(db,'get_my_advertising_draft_v1',[d.user,d.identity])).record,saved);
  assert.equal((await owner(db)).review,null);assert.equal((await submit(db,d)).review.status,'pending');
  await assert.rejects(db.exec(script('apply')),/ADVERTISING_REVIEW_BASELINE_CHANGED/);await db.exec('ROLLBACK');
  assert.equal(receipt(await db.exec(script('preflight'))).state,'after');
 }finally{await db.close();}
});

test('unexpected existing review objects or altered draft permissions stop before any release write',async()=>{
 const db=await createNativeDatabase();
 try{
  await setup(db,{install:false});await db.exec('CREATE SCHEMA advertising_review_private; CREATE TABLE advertising_review_private.unexpected(value text);');
  assert.equal(receipt(await db.exec(script('preflight'))).state,'unknown');
  await assert.rejects(db.exec(script('apply')),/ADVERTISING_REVIEW_BASELINE_CHANGED/);await db.exec('ROLLBACK');
  assert.equal((await db.query("SELECT to_regclass('advertising_review_private.reviews') AS relation")).rows[0].relation,null);
  assert((await db.query("SELECT to_regclass('advertising_review_private.unexpected') AS relation")).rows[0].relation);
 }finally{await db.close();}
 const drift=await createNativeDatabase();
 try{
  await setup(drift,{install:false});await drift.exec('GRANT USAGE ON SCHEMA advertising_drafts_private TO authenticated');
  assert.equal(receipt(await drift.exec(script('preflight'))).state,'unknown');
  await assert.rejects(drift.exec(script('apply')),/ADVERTISING_REVIEW_BASELINE_CHANGED/);await drift.exec('ROLLBACK');
  assert.equal((await drift.query("SELECT to_regnamespace('advertising_review_private') AS namespace")).rows[0].namespace,null);
 }finally{await drift.close();}
});

test('after-state readback detects accidental public execute grants and ownership is not invented',async()=>{
 const db=await createNativeDatabase();
 try{
  await setup(db);assert.equal(receipt(await db.exec(script('verify'))).state,'after');
  await db.exec('GRANT EXECUTE ON FUNCTION public.get_advertising_review_detail_v1(uuid,uuid,uuid) TO authenticated');
  assert.equal(receipt(await db.exec(script('verify'))).state,'unknown');
  const members=(await db.query('SELECT count(*)::int n FROM public.admin_users')).rows[0].n;assert.equal(members,1);
  const contract=JSON.parse(read('expected-contract.json'));
  assert.equal(contract.storage_change,false);assert.equal(contract.paid_activation,'closed');assert.equal(contract.external_link_safety,'not_configured');
  assert.equal(read('cli-pin.json'),source('supabase/releases/advertising-banner-v1/cli-pin.json'));
 }finally{await db.close();}
});
