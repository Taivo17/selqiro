import assert from 'node:assert/strict';
import test from 'node:test';
import crypto from 'node:crypto';
import {createNativeDatabase,setup,readyDraft,read,source,pgHash,owner,submit,decision,ids} from './fixture.mjs';
import {capture,catalog,baseline,assertOnlyDecisionChanged} from './capture.mjs';
const script=(stage,nonce)=>read(stage+'.sql').replace('__RUN_NONCE__',nonce);
const receipt=results=>results.flatMap(r=>r.rows??[]).find(r=>r.result?.format==='selqiro-profile-news-release-v1')?.result;
const rows=async db=>(await db.query('SELECT to_jsonb(r) row FROM advertising_review_private.reviews r ORDER BY id')).rows;
const commands=async db=>(await db.query('SELECT to_jsonb(c) row FROM advertising_review_private.commands c ORDER BY request_id')).rows;

test('native capture proves that only the reason CHECK and decision RPC definition change',async()=>{
 const result=await capture();assert.equal(result.baseline_sha256,baseline);
 assert.equal(result.changed_functions.length,1);assert.equal(result.changed_constraints.length,1);
 assert.equal(result.unchanged_draft_catalog,true);assert.equal(result.unchanged_permissions,true);
});

test('guarded upgrade preserves old decisions and pending rows with an independent read-only confirmation',async()=>{
 const db=await createNativeDatabase();
 try{
  await setup(db,{upgrade:false});
  const first=await readyDraft(db),a=(await submit(db,first)).review;
  await decision(db,a,{status:'needs_changes',reason:'Please clarify the advertised offer.'});
  const second=await readyDraft(db,{user:ids.otherUser,identity:ids.otherIdentity}),b=(await submit(db,second)).review;
  await decision(db,b,{reason:'Reviewed before the optional reason change.'});
  const pendingDraft=await readyDraft(db,{user:ids.businessUser,identity:ids.businessIdentity}),pending=(await submit(db,pendingDraft)).review;
  const oldRows=await rows(db),oldCommands=await commands(db),before=await catalog(db);
  const preflight=receipt(await db.exec(script('preflight','decision-preflight')));
  assert.equal(preflight.state,'before');assert.equal(preflight.read_only,true);
  const bootstrap=await db.connect('bootstrap');
  await bootstrap.query('ALTER ROLE postgres NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS');
  const applied=receipt(await db.exec(script('apply','decision-apply')));
  assert.equal(applied.state,'after');assert.equal(applied.read_only,false);assert.equal(applied.run_nonce,'decision-apply');
  const independent=await db.connect();
  const verified=receipt(await independent.query(script('verify','decision-independent-verify')));
  assert.equal(verified.state,'after');assert.equal(verified.read_only,true);
  assert.equal(verified.authority_verified,true);assert.equal(verified.news_verified,true);
  assert.notEqual(verified.run_nonce,applied.run_nonce);
  const after=await catalog(db);assertOnlyDecisionChanged(before,after);
  assert.equal(await pgHash(db,after),JSON.parse(read('expected-contract.json')).installed_sha256);
  assert.deepEqual(await rows(db),oldRows,'no existing decision, pending record or timestamp is rewritten');
  assert.deepEqual(await commands(db),oldCommands,'existing operation hashes are preserved');
  await bootstrap.query('ALTER ROLE postgres SUPERUSER');
  const approved=(await decision(db,pending,{reason:null})).review;
  assert.equal(approved.status,'approved');assert.equal(approved.reason,null);
  assert.deepEqual((await owner(db,{user:pendingDraft.user,identity:pendingDraft.identity})).review,approved);
  await assert.rejects(db.exec(script('apply','decision-repeat')),/ADVERTISING_REVIEW_DECISION_BASELINE_CHANGED/);await db.exec('ROLLBACK');
  assert.equal(receipt(await db.exec(script('preflight','decision-after'))).state,'after');
 }finally{await db.close();}
});

test('catalog drift and unexpected review objects prevent writes, while invalid target-state readback fails closed',async t=>{
 await t.test('permission drift is rejected before the new reason contract is installed',async()=>{
  const db=await createNativeDatabase();
  try{
   await setup(db,{upgrade:false});const d=await readyDraft(db),r=(await submit(db,d)).review;
   await db.exec('GRANT USAGE ON SCHEMA advertising_review_private TO authenticated');
   assert.equal(receipt(await db.exec(script('preflight','drift-before'))).state,'unknown');
   await assert.rejects(db.exec(script('apply','drift-apply')),/ADVERTISING_REVIEW_DECISION_BASELINE_CHANGED/);await db.exec('ROLLBACK');
   await assert.rejects(decision(db,r,{reason:null}),/AD_REVIEW_INVALID/);
   assert.equal((await owner(db)).review.status,'pending');
  }finally{await db.close();}
 });
 await t.test('unexpected objects in the retained namespace fail the exact baseline',async()=>{
  const db=await createNativeDatabase();
  try{
   await setup(db,{upgrade:false});await db.exec('CREATE TABLE advertising_review_private.unexpected(value text)');
   assert.equal(receipt(await db.exec(script('preflight','unexpected-before'))).state,'unknown');
   await assert.rejects(db.exec(script('apply','unexpected-apply')),/ADVERTISING_REVIEW_DECISION_BASELINE_CHANGED/);await db.exec('ROLLBACK');
   assert((await db.query("SELECT to_regclass('advertising_review_private.unexpected') relation")).rows[0].relation);
  }finally{await db.close();}
 });
 await t.test('fresh verifier detects a public RPC grant without inventing administrator access',async()=>{
  const db=await createNativeDatabase();
  try{
   await setup(db);assert.equal(receipt(await db.exec(script('verify','verified-before-drift'))).state,'after');
   await db.exec('GRANT EXECUTE ON FUNCTION public.decide_advertising_review_v1(uuid,uuid,uuid,uuid,text,text,uuid) TO authenticated');
   const independent=await db.connect();
   assert.equal(receipt(await independent.query(script('verify','verified-after-drift'))).state,'unknown');
   assert.equal((await db.query('SELECT count(*)::int n FROM public.admin_users')).rows[0].n,1);
   const contract=JSON.parse(read('expected-contract.json'));
   assert.equal(contract.storage_change,false);assert.equal(contract.data_backfill,false);
   assert.equal(contract.public_advertising,'closed');assert.equal(contract.paid_activation,'closed');
   assert.equal(contract.external_link_safety,'not_configured');
   assert.equal(read('cli-pin.json'),source('supabase/releases/owner-content-removal-v1/cli-pin.json'));
   for(const stage of ['preflight','apply','verify'])assert.equal((read(stage+'.sql').match(/__RUN_NONCE__/g)||[]).length,1);
  }finally{await db.close();}
 });
});
