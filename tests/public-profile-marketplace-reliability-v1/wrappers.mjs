import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { root,read,setupFixture,result,signature,slotAssetSignature,slotAssetDefinition } from './fixture.mjs';
import { setupRetirementMetadata,retirementFences,fenceSql } from './retirement-fixture.mjs';
const { PGlite } = await import(process.env.SELQIRO_PGLITE_MODULE || '@electric-sql/pglite');
const release='supabase/releases/public-profile-marketplace-reliability-v1';
const native='tests/public-profile-marketplace-reliability-v1';
const sha256=value=>createHash('sha256').update(value).digest('hex');
function sources(relative) {
 const all=[];
 for(const item of fs.readdirSync(path.join(root,relative),{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))) {
  if(item.name==='__pycache__')continue;
  const file=relative+'/'+item.name;
  if(item.isDirectory())all.push(...sources(file));
  else if(item.isFile())all.push({path:file,sha256:sha256(fs.readFileSync(path.join(root,file)))});
 }
 return all;
}
const sourceMap=[...sources(release),...sources(native)];
const template=Object.fromEntries(['preflight','apply','verify'].map(stage=>[stage,read(release+'/'+stage+'.sql')]));
const contract=JSON.parse(read(release+'/contract.json'));
const cases=[],receipts=[],rejections=[];
let applied=false, rowsUnchanged=false;
const nonce='a'.repeat(32);

// PGlite initializes its first backend in template1. Reopen the untouched seed
// through the documented database option, so the exact postgres context guard
// is exercised without rewriting SQL or overriding system functions.
const seed=new PGlite();const pristine=await seed.dumpDataDir();await seed.close();
const db=new PGlite({database:'postgres',loadDataDir:pristine});
await setupFixture(db,{candidate:false});await setupRetirementMetadata(db);
async function functionHash() {
 return (await db.query("SELECT encode(sha256(convert_to(pg_get_functiondef($1::regprocedure),'UTF8')),'hex') hash",[signature])).rows[0].hash;
}
async function dataSnapshot() {
 const names=(await db.query("SELECT quote_ident(n.nspname)||'.'||quote_ident(c.relname) name FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE c.relkind='r' AND n.nspname NOT LIKE 'pg_%' AND n.nspname<>'information_schema' ORDER BY 1")).rows.map(v=>v.name);
 const result=[];
 for(const name of names)result.push({name,...(await db.query(`SELECT count(*)::text count,encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(r) ORDER BY to_jsonb(r)::text)::text,''),'UTF8')),'hex') hash FROM ${name} r`)).rows[0]});
 return result;
}
async function run(stage,{bound=null,runNonce=nonce,role=null}={}) {
 let sql=template[stage].replace('__SELQIRO_QUERY_NONCE__',runNonce);
 if(stage==='apply') {
  assert.ok(bound,'apply requires a captured fixture preflight');
  sql=sql.replace('__SELQIRO_AUTHORITY_FINGERPRINT__',bound.authority_fingerprint)
   .replace('__SELQIRO_TARGET_FINGERPRINT__',bound.target_fingerprint);
 }
 if(role)await db.exec('SET ROLE '+role);
 try {
  const output=await db.exec(sql),rows=output.flatMap(v=>v.rows||[]);
  assert.equal(rows.length,1);assert.deepEqual(Object.keys(rows[0]),['result']);
  return rows[0].result;
 }catch(error){await db.exec('ROLLBACK');throw error;}
 finally{if(role)await db.exec('RESET ROLE');}
}
async function rejected(stage,options,pattern) {
 const original=await functionHash();
 await assert.rejects(run(stage,options),error=>{
  assert.match(error.message,pattern);rejections.push({stage,code:error.code,message:error.message});return true;
 });
 assert.equal(await functionHash(),original,'rejected wrapper must not replace the target function');
 assert.equal(await db.isInTransaction(),false);
}
async function change(sql,undo,body) {
 await db.exec(sql);
 try{return await body();}
 finally{await db.exec('ROLLBACK');await db.exec(undo);}
}
function check(name,body) {
 test(name,async()=>{try{await body();cases.push({name,passed:true});}catch(error){cases.push({name,passed:false,error:error.message});throw error;}});
}
function validate(receipt,stage,state) {
 assert.equal(receipt.stage,stage);assert.equal(receipt.state,state);
 assert.equal(receipt.format,'selqiro-public-profile-marketplace-reliability-v1');
 assert.equal(Object.keys(receipt).length,14);
 for(const key of ['recognized','read_only','context_verified','authority_verified'])assert.equal(receipt[key],true);
 assert.equal(receipt.account_rows_read,false);assert.equal(receipt.account_rows_exported,false);
 assert.equal(receipt.apply_committed,stage==='apply');assert.equal(receipt.run_nonce,nonce);
 for(const key of ['base_fingerprint','target_fingerprint','authority_fingerprint'])assert.match(receipt[key],/^[0-9a-f]{64}$/);
}
const beforeRows=await dataSnapshot();
const before=await run('preflight');validate(before,'preflight','before');receipts.push(before);

check('exact generated preflight recognizes the current before function in a read-only transaction',async()=>{
 assert.equal(await functionHash(),contract.before_definition_sha256);
 assert.equal(await db.isInTransaction(),false);
 assert.deepEqual(await dataSnapshot(),beforeRows);
});
check('regression: the exact previous guard rejects the accepted current helper; only its obsolete expected pin changes',async()=>{
 const currentHash='1854ad13b647f7ee040bff34bbdcda5f8ed5d7780a570c12229a541d1a17b29a';
 const obsoleteHash='5f3b6712dbabd3ae761e532b7942f4ee66e3a6b6606127bcb59fda0246cf1bb8';
 assert.equal(contract.unchanged_media_helpers.find(h=>h.signature===slotAssetSignature).definition_sha256,currentHash);
 const start=template.preflight.indexOf('DO $guard$'),end=template.preflight.indexOf('END $guard$;',start)+'END $guard$;'.length;
 const correctedGuard=template.preflight.slice(start,end);
 assert.equal(correctedGuard.split(currentHash).length,2);
 const historicalGuard=correctedGuard.replace(currentHash,obsoleteHash);
 assert.equal(sha256(historicalGuard),'1ec170f1fdbc42f7d89cdce53ab8c6c9fabd8ef7c685fe3fd5c8c6e9e5cb13de',
  'Every historical guard byte except the one obsolete definition pin must be preserved');
 try {
  await assert.rejects(db.exec('BEGIN READ ONLY;'+historicalGuard+'ROLLBACK;'),error=>{
   assert.equal(error.code,'P0001');
   assert.equal(error.message,'public_profile_reliability_media_helper_drift: '+slotAssetSignature);
   rejections.push({stage:'historical_guard',code:error.code,message:error.message});return true;
  });
 }finally{await db.exec('ROLLBACK');}
 await change(slotAssetDefinition({obsolete:true}),slotAssetDefinition(),async()=>{
  await db.exec('BEGIN READ ONLY;'+historicalGuard+'ROLLBACK;');
  await rejected('preflight',{},/public_profile_reliability_media_helper_drift/);
  await rejected('apply',{bound:before},/public_profile_reliability_media_helper_drift/);
 });
 const current=await run('preflight');validate(current,'preflight','before');
 assert.equal(current.authority_fingerprint,before.authority_fingerprint);
 assert.equal(current.target_fingerprint,before.target_fingerprint);
});
check('the corrected helper contract rejects an unknown body while leaving the target unchanged',async()=>{
 const changed=slotAssetDefinition().replace('DECLARE v_state','-- unreviewed body drift\nDECLARE v_state');
 assert.notEqual(changed,slotAssetDefinition());
 await change(changed,slotAssetDefinition(),async()=>{
  await rejected('preflight',{},/public_profile_reliability_media_helper_drift/);
  await rejected('apply',{bound:before},/public_profile_reliability_media_helper_drift/);
 });
});
check('verify refuses the before state without writing',async()=>{
 await rejected('verify',{},/public_profile_reliability_after_missing/);
});
check('each generated stage rejects a missing, invalid or unbound run nonce',async()=>{
 for(const stage of ['preflight','apply','verify'])for(const runNonce of ['bad','__SELQIRO_QUERY_NONCE__'])
  await rejected(stage,{bound:before,runNonce},/public_profile_reliability_unbound_nonce/);
});
check('wrong authority or target fingerprint rejects apply before replacement',async()=>{
 for(const field of ['authority_fingerprint','target_fingerprint'])
  await rejected('apply',{bound:{...before,[field]:'0'.repeat(64)}},/public_profile_reliability_catalog_changed_before_apply/);
});
check('a catalog change after preflight cannot be applied with stale receipt bindings',async()=>{
 await change("CREATE FUNCTION public.fixture_unrelated_added() RETURNS boolean LANGUAGE sql AS 'SELECT true'",
  'DROP FUNCTION public.fixture_unrelated_added()',async()=>{
   await rejected('apply',{bound:before},/public_profile_reliability_catalog_changed_before_apply/);
  });
});
check('all nine V1 retirement fences are required before preflight or apply',async()=>{
 for(const fence of retirementFences)await change(`DROP POLICY ${fence.name} ON ${fence.relation}`,fenceSql(fence),async()=>{
  await rejected('preflight',{},/public_profile_reliability_retirement_fence_drift/);
  await rejected('apply',{bound:before},/public_profile_reliability_retirement_fence_drift/);
 });
});
check('retired relations must retain RLS and exact restrictive policy expressions',async()=>{
 await change('ALTER TABLE public.messages DISABLE ROW LEVEL SECURITY','ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY',async()=>{
  await rejected('apply',{bound:before},/public_profile_reliability_retired_relation_drift/);
 });
 const fence=retirementFences[0];
 await change('ALTER POLICY legacy_browser_retired_v1 ON public.messages USING(true)',
  'ALTER POLICY legacy_browser_retired_v1 ON public.messages USING(false)',async()=>{
   await rejected('apply',{bound:before},/public_profile_reliability_retirement_fence_drift/);
  });
 await change(`DROP POLICY ${fence.name} ON ${fence.relation};${fenceSql(fence).replace('AS RESTRICTIVE','AS PERMISSIVE')}`,
  `DROP POLICY ${fence.name} ON ${fence.relation};${fenceSql(fence)}`,async()=>{
   await rejected('apply',{bound:before},/public_profile_reliability_retirement_fence_drift/);
  });
});
check('target body/config drift and an overloaded signature are rejected',async()=>{
 await change(`ALTER FUNCTION ${signature} SET search_path=public`,
  `ALTER FUNCTION ${signature} SET search_path=pg_catalog,public,auth,pg_temp`,async()=>{
   await rejected('preflight',{},/public_profile_reliability_function_drift/);
   await rejected('apply',{bound:before},/public_profile_reliability_function_drift/);
  });
 await change("CREATE FUNCTION public.get_public_profile_marketplace_v2(text) RETURNS jsonb LANGUAGE sql AS 'SELECT null::jsonb'",
  'DROP FUNCTION public.get_public_profile_marketplace_v2(text)',async()=>{
   await rejected('apply',{bound:before},/public_profile_reliability_function_shape/);
  });
});
check('each newly referenced existing media helper is pinned to its exact definition',async()=>{
 for(const helper of contract.unchanged_media_helpers)await change(`ALTER FUNCTION ${helper.signature} SET search_path=public`,
  `ALTER FUNCTION ${helper.signature} SET search_path=pg_catalog`,async()=>{
   await rejected('preflight',{},/public_profile_reliability_media_helper_drift/);
   await rejected('apply',{bound:before},/public_profile_reliability_media_helper_drift/);
  });
});
check('target function ACL cannot lose a browser grant, grant PUBLIC access or grant delegation',async()=>{
 for(const [sql,undo] of [
  [`REVOKE EXECUTE ON FUNCTION ${signature} FROM anon`,`GRANT EXECUTE ON FUNCTION ${signature} TO anon`],
  [`GRANT EXECUTE ON FUNCTION ${signature} TO PUBLIC`,`REVOKE EXECUTE ON FUNCTION ${signature} FROM PUBLIC`],
  [`GRANT EXECUTE ON FUNCTION ${signature} TO authenticated WITH GRANT OPTION`,`REVOKE GRANT OPTION FOR EXECUTE ON FUNCTION ${signature} FROM authenticated`],
 ])await change(sql,undo,()=>rejected('apply',{bound:before},/public_profile_reliability_public_contract_grants/));
});
check('private helper grants and legacy RPC/table/column exposure are rejected',async()=>{
 for(const [sql,undo,pattern] of [
  ['GRANT EXECUTE ON FUNCTION profile_media_private.slot_url(uuid,text) TO anon','REVOKE EXECUTE ON FUNCTION profile_media_private.slot_url(uuid,text) FROM anon',/public_profile_reliability_media_helper_drift/],
  ['GRANT EXECUTE ON FUNCTION public.archive_conversation_if_all_deleted(bigint) TO authenticated','REVOKE EXECUTE ON FUNCTION public.archive_conversation_if_all_deleted(bigint) FROM authenticated',/public_profile_reliability_legacy_rpc_exposure/],
  ['GRANT SELECT ON public.messages TO authenticated','REVOKE SELECT ON public.messages FROM authenticated',/public_profile_reliability_legacy_table_exposure/],
  ['GRANT SELECT(id) ON public.conversations TO anon','REVOKE SELECT(id) ON public.conversations FROM anon',/public_profile_reliability_legacy_table_exposure/],
 ])await change(sql,undo,()=>rejected('apply',{bound:before},pattern));
});
check('unsafe role shapes and privilege membership cannot satisfy the guard',async()=>{
 for(const [sql,undo,pattern] of [
  ['ALTER ROLE selqiro_listing_contact_writer_v1 LOGIN','ALTER ROLE selqiro_listing_contact_writer_v1 NOLOGIN',/public_profile_reliability_role_shape/],
  ['ALTER ROLE service_role NOBYPASSRLS','ALTER ROLE service_role BYPASSRLS',/public_profile_reliability_role_shape/],
  ['GRANT service_role TO anon','REVOKE service_role FROM anon',/public_profile_reliability_browser_authority/],
  ['GRANT selqiro_listing_contact_writer_v1 TO authenticated','REVOKE selqiro_listing_contact_writer_v1 FROM authenticated',/public_profile_reliability_browser_authority/],
  ['GRANT anon TO selqiro_listing_contact_writer_v1','REVOKE anon FROM selqiro_listing_contact_writer_v1',/public_profile_reliability_browser_authority/],
 ])await change(sql,undo,()=>rejected('apply',{bound:before},pattern));
});
check('anonymous, authenticated, service and writer roles cannot run the administrative wrapper',async()=>{
 for(const role of ['anon','authenticated','service_role','selqiro_listing_contact_writer_v1']) {
  await rejected('preflight',{role},/public_profile_reliability_execution_context/);
  await rejected('apply',{bound:before,role},/public_profile_reliability_execution_context/);
 }
});
check('native apply commits exactly the reviewed target, preserves all other catalog authority and changes no fixture data',async()=>{
 // A new fresh preflight is required even in the fixture after rejection tests.
 const fresh=await run('preflight');validate(fresh,'preflight','before');receipts.push(fresh);
 assert.equal(fresh.target_fingerprint,before.target_fingerprint);
 assert.equal(fresh.authority_fingerprint,before.authority_fingerprint);
 const appliedReceipt=await run('apply',{bound:fresh});validate(appliedReceipt,'apply','after');receipts.push(appliedReceipt);
 assert.equal(await db.isInTransaction(),false,'receipt has arrived after commit');
 assert.equal(await functionHash(),contract.after_definition_sha256);
 assert.notEqual(appliedReceipt.target_fingerprint,fresh.target_fingerprint);
 assert.equal(appliedReceipt.authority_fingerprint,fresh.authority_fingerprint);
 assert.deepEqual(await dataSnapshot(),beforeRows);rowsUnchanged=true;applied=true;
 const page=await result(db,{limit:60});assert.equal(page.total_count,'53');assert.equal(page.items.length,53);
});
check('independent verify and subsequent preflight recognize the committed after state',async()=>{
 assert.equal(applied,true);
 const verified=await run('verify');validate(verified,'verify','after');receipts.push(verified);
 const after=await run('preflight');validate(after,'preflight','after');receipts.push(after);
 const appliedReceipt=receipts.find(r=>r.stage==='apply');
 for(const item of [verified,after]) {
  assert.equal(item.target_fingerprint,appliedReceipt.target_fingerprint);
  assert.equal(item.authority_fingerprint,before.authority_fingerprint);
 }
});
check('a repeated apply refuses to rerun and keeps the committed state intact',async()=>{
 assert.equal(applied,true);
 await rejected('apply',{bound:before},/public_profile_reliability_apply_requires_before/);
 assert.equal(await functionHash(),contract.after_definition_sha256);
 const verified=await run('verify');validate(verified,'verify','after');
});
check('the same retirement fences are still required by independent verify after repair',async()=>{
 assert.equal(applied,true);
 const fence=retirementFences.at(-1);
 await change(`DROP POLICY ${fence.name} ON ${fence.relation}`,fenceSql(fence),()=>
  rejected('verify',{},/public_profile_reliability_retirement_fence_drift/));
});

after(async()=>{
 let sourceMapUnchanged=false;
 try {
  const now=[...sources(release),...sources(native)];
  sourceMapUnchanged=JSON.stringify(now)===JSON.stringify(sourceMap);
  assert.equal(sourceMapUnchanged,true,'release/test inputs changed during this proof; rerun the wrapper suite');
 }finally{
  if(process.env.SELQIRO_PROFILE_WRAPPER_PROOF)fs.writeFileSync(process.env.SELQIRO_PROFILE_WRAPPER_PROOF,JSON.stringify({
   format:'selqiro-profile-marketplace-native-wrapper-proof-v1',
   scope:'Local native PostgreSQL/PGlite execution of unmodified generated SQL wrappers. No production requests or writes.',
   limitations:['Minimal synthetic retirement metadata and role fixtures; not a full production schema snapshot.',
    'Account/horse eligibility adapters are synthetic. Database assertions and generated wrappers execute natively.',
    'Synthetic application rows are read by the test only to verify unchanged data; release wrappers inspect catalog metadata only.',
    'No production performance claim or live rollout confirmation.'],
   passed:cases.length===19&&cases.every(c=>c.passed)&&sourceMapUnchanged&&applied&&rowsUnchanged,
   case_count:cases.length,rejection_count:rejections.length,cases,rejections,
   source_map_unchanged:sourceMapUnchanged,sources:sourceMap,receipts,
   target_definition_before:contract.before_definition_sha256,target_definition_after:await functionHash(),
   synthetic_rows_unchanged:rowsUnchanged,non_target_authority_unchanged:receipts.filter(r=>r.state==='after').every(r=>r.authority_fingerprint===before.authority_fingerprint),
  },null,2)+'\n');
  await db.close();
 }
});
