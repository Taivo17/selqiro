import assert from 'node:assert/strict';
import {after,test} from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {root,read,readTest,contract,setupFixture,rowsSnapshot,directGrants,removed} from './fixture.mjs';
const {PGlite}=await import(process.env.SELQIRO_PGLITE_MODULE || '@electric-sql/pglite');
const sha = value => createHash('sha256').update(value).digest('hex');
const inputs = ['contract.json','test-fixture.json','guards.sql','repair.sql','catalog-query.sql',
 'fingerprints-query.sql','build_release.py','sql_contract.py.in','sql_contract.py','preflight.sql',
 'apply.sql','verify.sql','fingerprints.json','fixture.mjs','wrappers.mjs'];
const testInputs = new Set(['test-fixture.json','fixture.mjs','wrappers.mjs']);
const sourceMap = () => inputs.map(name=>({path:name,sha256:sha(testInputs.has(name)?readTest(name):read(name))}));
const initialSources=sourceMap();
const template = Object.fromEntries(['preflight','apply','verify'].map(stage=>[stage,read(stage+'.sql')]));
const nonce='a'.repeat(32), cases=[],rejections=[],receipts=[];
const seed=new PGlite(), pristine=await seed.dumpDataDir(); await seed.close();
const db=new PGlite({database:'postgres',loadDataDir:pristine});
await setupFixture(db);
const initialRows=await rowsSnapshot(db), initialGrants=await directGrants(db);
let applied=false, rowsUnchanged=false;

async function run(stage,{bound=null,runNonce=nonce,role=null,inject=null}={}) {
 let sql=template[stage].replace('__SELQIRO_QUERY_NONCE__',runNonce);
 if(stage==='apply') {
  assert.ok(bound,'Apply needs a fresh preflight');
  sql=sql.replace('__SELQIRO_AUTHORITY_FINGERPRINT__',bound.authority_fingerprint)
    .replace('__SELQIRO_TARGET_FINGERPRINT__',bound.target_fingerprint);
 }
 if(inject)sql=inject(sql);
 if(role)await db.exec('SET ROLE '+role);
 try {
  const rows=(await db.exec(sql)).flatMap(v=>v.rows||[]);
  assert.equal(rows.length,1); assert.deepEqual(Object.keys(rows[0]),['result']);
  assert.equal(await db.isInTransaction(),false);
  return rows[0].result;
 }catch(error){await db.exec('ROLLBACK');throw error;}
 finally {if(role)await db.exec('RESET ROLE');}
}
function validate(receipt,stage,state) {
 assert.equal(receipt.format,'selqiro-table-privilege-repair-v1');
 assert.equal(Object.keys(receipt).length,15);
 assert.equal(receipt.stage,stage);assert.equal(receipt.state,state);
 assert.equal(receipt.provider_managed_defaults,'unchanged');
 for(const field of ['recognized','context_verified','authority_verified'])assert.equal(receipt[field],true);
 assert.equal(receipt.read_only,stage!=='apply');
 for(const field of ['account_rows_read','account_rows_exported'])assert.equal(receipt[field],false);
 assert.equal(receipt.apply_committed,stage==='apply');assert.equal(receipt.run_nonce,nonce);
 for(const field of ['base_fingerprint','target_fingerprint','authority_fingerprint'])assert.match(receipt[field],/^[a-f0-9]{64}$/);
}
async function rejected(stage,options,pattern,code='P0001') {
 const beforeGrants=await directGrants(db), beforeRows=await rowsSnapshot(db);
 await assert.rejects(run(stage,options),error=>{
  assert.match(error.message,pattern);assert.equal(error.code,code);
  rejections.push({stage,code:error.code,message:error.message});return true;
 });
 assert.deepEqual(await directGrants(db),beforeGrants,'failure must leave table grants unchanged');
 assert.deepEqual(await rowsSnapshot(db),beforeRows,'failure must leave synthetic rows unchanged');
 assert.equal(await db.isInTransaction(),false);
}
async function change(sql,undo,body) {
 await db.exec(sql);
 try {await body();} finally {await db.exec('ROLLBACK');await db.exec(undo);}
}
function check(name,body) {
 test(name,async()=>{
  try {await body();cases.push({name,passed:true});}
  catch(error){cases.push({name,passed:false,error:error.message});throw error;}
 });
}
const before=await run('preflight');validate(before,'preflight','before');receipts.push(before);

check('exact generated read-only preflight recognizes all observed ACL, column and policy pins',async()=>{
 assert.deepEqual(await directGrants(db),initialGrants);assert.deepEqual(await rowsSnapshot(db),initialRows);
 assert.equal(contract.relations.reduce((n,r)=>n+r.columns.length,0),76);
 assert.equal(contract.relations.reduce((n,r)=>n+r.policies.length,0),20);
});
check('independent verification refuses the unrepaired state',async()=>{
 await rejected('verify',{},/table_privilege_repair_after_missing/);
});
check('all three wrappers reject invalid or unbound run nonces',async()=>{
 for(const stage of ['preflight','apply','verify'])for(const runNonce of ['bad','__SELQIRO_QUERY_NONCE__'])
  await rejected(stage,{bound:before,runNonce},/table_privilege_repair_unbound_nonce/);
});
check('wrong authority or target fingerprint refuses application without a write',async()=>{
 for(const field of ['authority_fingerprint','target_fingerprint'])
  await rejected('apply',{bound:{...before,[field]:'0'.repeat(64)}},/table_privilege_repair_catalog_changed_before_apply/);
});
check('stale full catalog binding rejects a changed unrelated function',async()=>{
 await change("CREATE FUNCTION public.unreviewed_fixture_function() RETURNS boolean LANGUAGE sql AS 'SELECT true'",
  'DROP FUNCTION public.unreviewed_fixture_function()',async()=>{
   await rejected('apply',{bound:before},/table_privilege_repair_catalog_changed_before_apply/);
  });
});
check('unknown direct DML, PUBLIC or delegation grants cannot satisfy the table contract',async()=>{
 for(const [sql,undo] of [
  ['GRANT INSERT ON public.listings TO anon','REVOKE INSERT ON public.listings FROM anon'],
  ['GRANT SELECT ON public.user_blocks TO PUBLIC','REVOKE SELECT ON public.user_blocks FROM PUBLIC'],
  ['GRANT SELECT ON public.listing_images TO authenticated WITH GRANT OPTION','REVOKE GRANT OPTION FOR SELECT ON public.listing_images FROM authenticated'],
 ])await change(sql,undo,async()=>{
  await rejected('preflight',{},/table_privilege_repair_table_acl_unrecognized/);
  await rejected('apply',{bound:before},/table_privilege_repair_table_acl_unrecognized/);
 });
});
check('any unreviewed inherited role including pg_maintain is refused before mutation',async()=>{
 for(const role of ['pg_maintain','service_role','selqiro_listing_contact_writer_v1'])
  await change(`GRANT ${role} TO authenticated`,`REVOKE ${role} FROM authenticated`,async()=>{
   await rejected('preflight',{},/table_privilege_repair_browser_membership_unrecognized/);
   await rejected('apply',{bound:before},/table_privilege_repair_browser_membership_unrecognized/);
  });
});
check('unsafe browser or service role flags cannot satisfy the context guard',async()=>{
 for(const [sql,undo] of [
  ['ALTER ROLE anon BYPASSRLS','ALTER ROLE anon NOBYPASSRLS'],
  ['ALTER ROLE authenticated CREATEROLE','ALTER ROLE authenticated NOCREATEROLE'],
  ['ALTER ROLE authenticated LOGIN','ALTER ROLE authenticated NOLOGIN'],
  ['ALTER ROLE anon REPLICATION','ALTER ROLE anon NOREPLICATION'],
  ['ALTER ROLE service_role NOBYPASSRLS','ALTER ROLE service_role BYPASSRLS'],
 ])await change(sql,undo,()=>rejected('preflight',{},/table_privilege_repair_(browser_authority_unrecognized|required_role_missing)/));
});
check('lost or extra column grants are rejected including block INSERT and price writer UPDATE',async()=>{
 for(const [sql,undo] of [
  ['REVOKE INSERT(blocker_id) ON public.user_blocks FROM authenticated','GRANT INSERT(blocker_id) ON public.user_blocks TO authenticated'],
  ['REVOKE UPDATE(price_amount) ON public.listings FROM selqiro_listing_price_writer_v1','GRANT UPDATE(price_amount) ON public.listings TO selqiro_listing_price_writer_v1'],
  ['GRANT REFERENCES(user_id) ON public.listing_images TO anon','REVOKE REFERENCES(user_id) ON public.listing_images FROM anon'],
 ])await change(sql,undo,()=>rejected('apply',{bound:before},/table_privilege_repair_column_acl_changed/));
});
check('RLS disable and changed policy expressions are rejected',async()=>{
 await change('ALTER TABLE public.listings DISABLE ROW LEVEL SECURITY','ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY',()=>
  rejected('apply',{bound:before},/table_privilege_repair_table_authority_changed/));
 await change('ALTER POLICY "Users can create own blocks" ON public.user_blocks WITH CHECK (true)',
  'ALTER POLICY "Users can create own blocks" ON public.user_blocks WITH CHECK (blocker_id=auth.uid())',()=>
  rejected('apply',{bound:before},/table_privilege_repair_policy_changed/));
});
check('privileged writer and service grants must be preserved exactly',async()=>{
 for(const [sql,undo] of [
  ['REVOKE UPDATE ON public.user_blocks FROM selqiro_listing_contact_writer_v1','GRANT UPDATE ON public.user_blocks TO selqiro_listing_contact_writer_v1'],
  ['REVOKE SELECT ON public.listing_images FROM service_role','GRANT SELECT ON public.listing_images TO service_role'],
 ])await change(sql,undo,()=>rejected('apply',{bound:before},/table_privilege_repair_table_acl_unrecognized/));
});
check('any newly present global creator table default is refused',async()=>{
 for(const owner of ['postgres','supabase_admin'])await change(
  `ALTER DEFAULT PRIVILEGES FOR ROLE ${owner} GRANT TRIGGER ON TABLES TO anon`,
  `ALTER DEFAULT PRIVILEGES FOR ROLE ${owner} REVOKE TRIGGER ON TABLES FROM anon`,()=>
   rejected('apply',{bound:before},/table_privilege_repair_global_table_defaults_changed/));
});
check('provider managed defaults and postgres DML defaults cannot drift',async()=>{
 for(const [owner,privilege,pattern] of [
  ['supabase_admin','TRIGGER',/table_privilege_repair_provider_defaults_changed/],
  ['postgres','INSERT',/table_privilege_repair_postgres_defaults_unrecognized/],
 ])await change(`ALTER DEFAULT PRIVILEGES FOR ROLE ${owner} IN SCHEMA public REVOKE ${privilege} ON TABLES FROM anon`,
  `ALTER DEFAULT PRIVILEGES FOR ROLE ${owner} IN SCHEMA public GRANT ${privilege} ON TABLES TO anon`,()=>
   rejected('apply',{bound:before},pattern));
});
check('mixed repaired and unrepaired table/default states are refused',async()=>{
 await change('REVOKE TRIGGER,TRUNCATE,REFERENCES,MAINTAIN ON public.listings FROM anon,authenticated',
  'GRANT TRIGGER,TRUNCATE,REFERENCES,MAINTAIN ON public.listings TO anon,authenticated',()=>
   rejected('preflight',{},/table_privilege_repair_mixed_state/));
});
check('anonymous authenticated service and writer roles cannot run the administrator wrapper',async()=>{
 for(const role of ['anon','authenticated','service_role','selqiro_listing_contact_writer_v1']) {
  await rejected('preflight',{role},/table_privilege_repair_context_unrecognized/);
  await rejected('apply',{role,bound:before},/table_privilege_repair_context_unrecognized/);
 }
});
check('a forced failure after both revoke statements rolls the entire transaction back',async()=>{
 const fresh=await run('preflight');
 await rejected('apply',{bound:fresh,inject:sql=>{
  const marker='-- supabase_admin defaults are provider-managed and deliberately unchanged.';
  assert.equal(sql.split(marker).length,2);
  return sql.replace(marker,"DO $fault$ BEGIN RAISE EXCEPTION 'fixture_failure_after_revoke'; END $fault$;\n"+marker);
 }},/fixture_failure_after_revoke/);
 const after=await run('preflight');
 assert.equal(after.state,'before');assert.equal(after.target_fingerprint,fresh.target_fingerprint);
 assert.equal(after.authority_fingerprint,fresh.authority_fingerprint);
});
check('exact generated apply commits only 20 table and 8 postgres default removals and no data changes',async()=>{
 const fresh=await run('preflight');validate(fresh,'preflight','before');receipts.push(fresh);
 const result=await run('apply',{bound:fresh});validate(result,'apply','after');receipts.push(result);
 const grants=await directGrants(db);
 assert.deepEqual(grants,initialGrants.filter(g=>!removed(g)));
 assert.equal(initialGrants.length-grants.length,20);
 assert.notEqual(result.target_fingerprint,fresh.target_fingerprint);
 assert.equal(result.authority_fingerprint,fresh.authority_fingerprint);
 assert.deepEqual(await rowsSnapshot(db),initialRows);rowsUnchanged=true;applied=true;
});
check('independent verify and new preflight match committed catalog and unchanged authority',async()=>{
 assert.equal(applied,true);
 const verified=await run('verify');validate(verified,'verify','after');receipts.push(verified);
 const after=await run('preflight');validate(after,'preflight','after');receipts.push(after);
 const appliedReceipt=receipts.find(r=>r.stage==='apply');
 for(const result of [after,verified]) {
  assert.equal(result.target_fingerprint,appliedReceipt.target_fingerprint);
  assert.equal(result.authority_fingerprint,appliedReceipt.authority_fingerprint);
 }
});
check('effective administrative privileges are absent while table and column DML rights remain',async()=>{
 assert.equal(applied,true);
 for(const table of contract.relations)for(const e of table.effective_before) {
  for(const p of ['select','insert','update','delete','truncate','trigger','references','maintain']) {
   const wanted=['anon','authenticated'].includes(e.role)&&['truncate','trigger','references','maintain'].includes(p)?false:e[p];
   assert.equal((await db.query('SELECT has_table_privilege($1,$2,$3) allowed',[e.role,table.name,p])).rows[0].allowed,wanted);
  }
  for(const p of ['select','insert','update'])assert.equal((await db.query(
   'SELECT has_any_column_privilege($1,$2,$3) allowed',[e.role,table.name,p])).rows[0].allowed,e['any_column_'+p]);
 }
});
check('authenticated block INSERT and definer writer locking still execute under their existing roles',async()=>{
 assert.equal(applied,true);
 try {
  await db.exec(`BEGIN;SET LOCAL ROLE authenticated;
   SET LOCAL fixture.actor='00000000-0000-4000-8000-000000000001';
   INSERT INTO public.user_blocks(blocker_id,blocked_id)
    VALUES ('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000003');ROLLBACK;`);
  await db.exec(`BEGIN;SET LOCAL ROLE selqiro_listing_price_writer_v1;
   UPDATE public.listings SET price_amount=11 WHERE id=1;ROLLBACK;`);
  await db.exec(`BEGIN;SET LOCAL ROLE selqiro_listing_contact_writer_v1;
   LOCK TABLE public.user_blocks IN ROW EXCLUSIVE MODE;ROLLBACK;`);
 }finally{await db.exec('ROLLBACK');}
 assert.deepEqual(await rowsSnapshot(db),initialRows);
});
check('new postgres-owned public table keeps browser DML but receives none of four administrative defaults',async()=>{
 assert.equal(applied,true);
 try {
  await db.exec('BEGIN;CREATE TABLE public.future_fixture_table(id integer)');
  for(const role of ['anon','authenticated','service_role'])for(const p of ['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','TRIGGER','REFERENCES','MAINTAIN']) {
   const wanted=role==='service_role'||['SELECT','INSERT','UPDATE','DELETE'].includes(p);
   assert.equal((await db.query('SELECT has_table_privilege($1,$2,$3) allowed',[role,'public.future_fixture_table',p])).rows[0].allowed,wanted);
  }
 }finally{await db.exec('ROLLBACK');}
});
check('repeat apply refuses to rerun and does not change the already verified repair',async()=>{
 assert.equal(applied,true);
 await rejected('apply',{bound:before},/table_privilege_repair_apply_requires_before/);
 validate(await run('verify'),'verify','after');
});
check('independent verification rejects drift introduced after application',async()=>{
 assert.equal(applied,true);
 await change('GRANT TRIGGER ON public.listings TO authenticated','REVOKE TRIGGER ON public.listings FROM authenticated',()=>
  rejected('verify',{},/table_privilege_repair_table_acl_unrecognized/));
 await change('GRANT pg_maintain TO anon','REVOKE pg_maintain FROM anon',()=>
  rejected('verify',{},/table_privilege_repair_browser_membership_unrecognized/));
});

after(async()=>{
 const inputsUnchanged=JSON.stringify(sourceMap())===JSON.stringify(initialSources);
 try {
  assert.equal(inputsUnchanged,true);
  if(process.env.SELQIRO_PRIVILEGE_PROOF)fs.writeFileSync(process.env.SELQIRO_PRIVILEGE_PROOF,JSON.stringify({
   format:'selqiro-table-privilege-postgres-wrapper-proof-v1',
   scope:'Local PostgreSQL 17 engine via PGlite; exact generated wrappers against synthetic data and observed ACL/column/policy metadata. No production calls.',
   limitations:['Minimal schema and synthetic helper behavior; not a full production database snapshot.',
    'No live hosted-role authority, multi-session lock contention, API or production rollout proof.',
    'Only the explicitly labeled rollback test injects a deliberate error after the unchanged revoke statements.',
    'Application rows are read only by this synthetic test for unchanged-data assertions; release wrappers inspect metadata only.'],
   passed:cases.length===23&&cases.every(c=>c.passed)&&inputsUnchanged&&applied&&rowsUnchanged,
   case_count:cases.length,cases,rejection_count:rejections.length,rejections,receipts,
   synthetic_rows_unchanged:rowsUnchanged,sources:initialSources,source_map_unchanged:inputsUnchanged,
   removed_table_grants:20,removed_postgres_default_grants:8,provider_managed_defaults:'unchanged',
  },null,2)+'\n');
 }finally{await db.close();}
});
