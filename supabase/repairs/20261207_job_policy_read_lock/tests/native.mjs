// Real isolated PostgreSQL concurrency, authorization and guarded-install tests.
// Requires an explicit local pg8/PostgreSQL17.6 runtime; no remote connection.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {root,repo,pins,build,catalogSql,compose,context} from '../generator/build.mjs';

const runtime=process.env.SELQIRO_TEST_RUNTIME;
assert(runtime && path.isAbsolute(runtime),'explicit local test runtime required');
const require=createRequire(path.join(runtime,'package.json'));
const {Client}=require('pg');
assert.equal(require('pg/package.json').version,'8.16.3');
const pgBin=process.env.SELQIRO_PG_BIN||path.join(runtime,'node_modules/@embedded-postgres/linux-x64/native/bin');
const work=fs.mkdtempSync(path.join(process.env.SELQIRO_POLICY_TEST_WORK||os.tmpdir(),'selqiro-policy-read-'));
const data=path.join(work,'data');const port=57607;const clients=[];const tests=[];
const report={format:'selqiro-job-policy-read-native-tests-v1',production_executed:false,production_rows_used:false,tests};
const read=p=>fs.readFileSync(path.join(repo,p),'utf8');
const out=p=>fs.readFileSync(path.join(root,p),'utf8');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const nonce='a'.repeat(32),bind=sql=>sql.replaceAll('__SELQIRO_QUERY_NONCE__',nonce);
function run(bin,args){const r=spawnSync(path.join(pgBin,bin),args,{encoding:'utf8',timeout:30000});
 if(r.status!==0)throw new Error(bin+': '+r.stderr+r.stdout);return r.stdout.trim();}
async function connection(){const c=new Client({host:'127.0.0.1',port,user:'postgres',database:'postgres'});await c.connect();
 await c.query('SET search_path=pg_catalog');clients.push(c);return c;}
async function test(name,fn){const t=Date.now();await fn();tests.push({name,passed:true,duration_ms:Date.now()-t});console.log('PASS '+name);}
async function rejects(fn,code,message){let error;try{await fn();}catch(e){error=e;}assert(error,'expected rejection');
 assert.equal(error.code,code,error.message);if(message)assert.match(error.message,new RegExp(message));return error;}
function result(r){const rows=(Array.isArray(r)?r:[r]).flatMap(v=>v.rows);assert.equal(rows.length,1);assert.deepEqual(Object.keys(rows[0]),['result']);return rows[0].result;}
const actor='10000000-0000-0000-0000-000000000001',owner='10000000-0000-0000-0000-000000000002',other='10000000-0000-0000-0000-000000000003';
const identity='20000000-0000-0000-0000-000000000001',company='20000000-0000-0000-0000-000000000002',otherIdentity='20000000-0000-0000-0000-000000000003';
const business='30000000-0000-0000-0000-000000000001',policy='50000000-0000-0000-0000-000000000001';
const sql='SELECT public.get_my_job_policies_v1($1,$2) result';
let db,blocker,started=false,fixturePins,baseline;
async function asActor(fn,{user=actor,id=identity,c=db,readonly=false,alter}={}){
 await c.query(readonly?'BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY':'BEGIN');
 try{if(alter)await alter(c);await c.query("SELECT set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claim.role','authenticated',true)",[user]);
  await c.query('SET LOCAL ROLE authenticated');const value=await fn(c,user,id);await c.query('ROLLBACK');return value;
 }catch(e){await c.query('ROLLBACK');throw e;}
}
const policies=options=>asActor((c,u,i)=>c.query(sql,[u,i]).then(result),options);
const alter=statement=>c=>c.query(statement);
const expectedDoc={documentId:policy,version:'1',contentHash:'testhash',title:'Fixture policy',body:'Fixture policy body',locale:'et-EE'};
async function catalog(c=db){return (await c.query(catalogSql()+' SELECT b,t,base_fingerprint,target_fingerprint,authority_contract_ready,context_ready,authority_sha256 FROM measured')).rows[0];}
const denialCases=[
 ['expected account mismatch',{},c=>c.query(sql,[other,identity]),'42501','publication_account_changed'],
 ['missing expected identity',{id:null},null,'42501','listing_price_identity_required'],
 ['inactive identity',{alter:alter(`UPDATE public.identities SET status='inactive' WHERE id='${identity}'`)},null,'42501','listing_price_identity_forbidden'],
 ['identity owner mismatch',{alter:alter(`UPDATE public.identities SET user_id='${other}' WHERE id='${identity}'`)},null,'42501','listing_price_identity_forbidden'],
 ['hosted disabled',{alter:alter('UPDATE listing_publication_private.hosted_preview_settings SET enabled=false')},null,'55000','publication_hosted_preview_disabled'],
 ['hosted actor not allowed',{alter:alter(`DELETE FROM listing_publication_private.hosted_preview_actors WHERE actor_user_id='${actor}'`)},null,'42501','publication_hosted_preview_actor_forbidden'],
 ['business inactive',{user:owner,id:company,alter:alter("UPDATE public.business_accounts SET status='inactive'")},null,'42501','job_business_unavailable'],
 ['business membership inactive',{user:owner,id:company,alter:alter("UPDATE public.business_members SET status='inactive'")},null,'42501','listing_price_identity_forbidden'],
 ['no required policy',{alter:alter("UPDATE public.publication_policy_documents SET requires_user_acceptance=false")},null,'55000','job_policy_unavailable'],
 ['country scoped active policy',{alter:alter("UPDATE public.publication_policy_documents SET country_code='EE'")},null,'55000','job_policy_country_scope_unresolved'],
 ['missing general policy',{alter:alter("UPDATE public.publication_policy_documents SET policy_key='different'")},null,'55000','job_policy_unavailable'],
 ['expired policy',{alter:alter("UPDATE public.publication_policy_documents SET effective_until='2021-01-01Z'")},null,'55000','job_policy_unavailable'],
 ['future policy',{alter:alter("UPDATE public.publication_policy_documents SET effective_from='2099-01-01Z'")},null,'55000','job_policy_unavailable'],
 ['wrong locale',{alter:alter("UPDATE public.publication_policy_documents SET locale='en-US'")},null,'55000','job_policy_unavailable'],
];

try{
 build();report.postgres=run('postgres',['--version']);assert.equal(report.postgres,'postgres (PostgreSQL) 17.6');
 run('initdb',['-D',data,'-A','trust','-U','postgres','--no-locale','--encoding=UTF8']);
 run('pg_ctl',['-D',data,'-l',path.join(work,'postgres.log'),'-o',`-p ${port} -c listen_addresses=127.0.0.1 -c unix_socket_directories=''`,'-w','start']);started=true;
 db=await connection();blocker=await connection();
 const fixturePath='supabase/releases/account-job-write-fence-v1/tests/fixture.sql';
 await db.query(read(fixturePath));
 await db.query(read('supabase/releases/account-job-write-fence-v1/account-availability.sql'));
 await db.query(read('supabase/releases/account-job-write-fence-v1/mutate.sql'));
 await db.query(`CREATE SCHEMA storage; CREATE TABLE storage.buckets(id text PRIMARY KEY,public boolean);
 ALTER TABLE public.business_members ENABLE ROW LEVEL SECURITY;
 ALTER TABLE listing_publication_private.hosted_preview_settings ENABLE ROW LEVEL SECURITY;
 ALTER TABLE listing_publication_private.hosted_preview_actors ENABLE ROW LEVEL SECURITY;`);
 await db.query('UPDATE listing_publication_private.hosted_preview_settings SET project_ref=$1,instance_id=$2',[context.project_ref,context.instance_id]);
 await db.query('INSERT INTO auth.users(id,created_at) SELECT x,now() FROM unnest($1::uuid[]) x',[[actor,owner,other]]);
 await db.query('INSERT INTO public.business_accounts(id,owner_user_id,name) VALUES($1,$2,$3)',[business,owner,'Fixture business']);
 await db.query('INSERT INTO public.business_members(business_account_id,user_id) VALUES($1,$2)',[business,owner]);
 await db.query("INSERT INTO public.identities(id,type,user_id,business_account_id) VALUES($1,'private',$2,NULL),($3,'business',NULL,$4),($5,'private',$6,NULL)",[identity,actor,company,business,otherIdentity,other]);
 await db.query('INSERT INTO public.profiles(id,active_identity_id) VALUES($1,$2),($3,$4),($5,$6)',[actor,identity,owner,company,other,otherIdentity]);
 await db.query('INSERT INTO public.identity_profiles(identity_id,slug) VALUES($1,$2),($3,$4)',[identity,'fixture-private',company,'fixture-business']);
 await db.query('INSERT INTO listing_publication_private.hosted_preview_actors(actor_user_id) SELECT x FROM unnest($1::uuid[]) x',[[actor,owner,other]]);
 baseline=await policies();
 await test('old policy envelope matches declared fixture',async()=>assert.deepEqual(baseline,{schema_version:1,actor_user_id:actor,identity_id:identity,documents:[expectedDoc]}));
 for(const [name,options,call,code,message] of denialCases) await test('old refusal: '+name,()=>rejects(()=>call?asActor(call,options):policies(options),code,message));
 await test('old policy RPC reproduces 55P03 behind held profile row',async()=>{
  await blocker.query('BEGIN');await blocker.query('SELECT id FROM public.profiles WHERE id=$1 FOR UPDATE',[actor]);
  try{await rejects(()=>policies(),'55P03','lock timeout');}finally{await blocker.query('ROLLBACK');}
 });
 await test('old policy RPC reproduces 55P03 behind policy update',async()=>{
  await blocker.query('BEGIN');await blocker.query('UPDATE public.publication_policy_documents SET title=title WHERE id=$1',[policy]);
  try{await rejects(()=>policies(),'55P03','lock timeout');}finally{await blocker.query('ROLLBACK');}
 });
 const before=await catalog();assert.deepEqual(before.t,pins.before);assert.equal(before.authority_contract_ready,true);assert.equal(before.context_ready,true);
 fixturePins={...pins,base:before.b};
 await test('PostgreSQL fingerprints match exact target pins',async()=>{
  for(const key of ['base','before','after'])assert.equal((await db.query("SELECT encode(sha256(convert_to($1::jsonb::text,'UTF8')),'hex') h",[pins[key]])).rows[0].h,pins.fingerprints[key]);
 });
 await test('unmodified production preflight rejects synthetic Storage stub',async()=>{
  const r=result(await db.query(bind(out('preflight.sql'))));assert.equal(r.state,'unknown');assert.equal(r.recognized,false);
 });
 await test('fixture preflight is read only and recognizes exact old target',async()=>{
  const r=result(await db.query(bind(compose(fixturePins).preflight)));assert.equal(r.state,'before');assert.equal(r.read_only,true);assert.equal(r.run_nonce,nonce);
 });
 await test('unexpected target ACL stops apply before DDL',async()=>{
  await db.query('GRANT EXECUTE ON FUNCTION public.get_my_job_policies_v1(uuid,uuid) TO anon');
  try{await rejects(()=>db.query(bind(compose(fixturePins).apply)),'55000','BEFORE_STATE_MISMATCH');await db.query('ROLLBACK');}
  finally{await db.query('REVOKE EXECUTE ON FUNCTION public.get_my_job_policies_v1(uuid,uuid) FROM anon');}
  assert.deepEqual((await catalog()).t,pins.before);
 });
 await test('failed apply rolls back schema change',async()=>{
  const changed=compose(fixturePins).apply.replace("NOTIFY pgrst,'reload schema';","DO $injected$ BEGIN RAISE EXCEPTION 'fixture_failure'; END $injected$;");
  await rejects(()=>db.query(bind(changed)),'P0001','fixture_failure');await db.query('ROLLBACK');assert.deepEqual((await catalog()).t,pins.before);
 });
 await test('authority metadata drift during apply is rejected and rolled back',async()=>{
  const changed=compose(fixturePins).apply.replace('CREATE TEMP TABLE job_policy_after',"ALTER TABLE public.profiles ALTER COLUMN store_slug SET DEFAULT 'unexpected';\nCREATE TEMP TABLE job_policy_after");
  await rejects(()=>db.query(bind(changed)),'55000','AFTER_STATE_MISMATCH');await db.query('ROLLBACK');assert.deepEqual((await catalog()).t,pins.before);
 });
 await test('one guarded apply emits one result after COMMIT',async()=>{
  const s=compose(fixturePins).apply;assert(s.indexOf('COMMIT;')<s.indexOf("'stage','apply'"));
  const r=result(await db.query(bind(s)));assert.equal(r.state,'after');assert.equal(r.apply_committed,true);assert.equal(r.read_only,true);
  const after=await catalog();assert.deepEqual(after.t,pins.after);assert.deepEqual(after.b,before.b);assert.equal(after.authority_sha256,before.authority_sha256);
 });
 await test('independent connection verifies committed after state',async()=>{
  const r=result(await blocker.query(bind(compose(fixturePins).verify)));assert.equal(r.state,'after');assert.equal(r.apply_committed,false);
 });
 await test('repeat apply is refused without any change',async()=>{
  await rejects(()=>db.query(bind(compose(fixturePins).apply)),'55000','BEFORE_STATE_MISMATCH');await db.query('ROLLBACK');assert.deepEqual((await catalog()).t,pins.after);
 });
 await test('new private policy read returns exact old envelope',async()=>assert.deepEqual(await policies(),baseline));
 await test('new business policy read returns same policy with its actor binding',async()=>{
  assert.deepEqual(await policies({user:owner,id:company}),{...baseline,actor_user_id:owner,identity_id:company});
 });
 await test('policy read runs in READ COMMITTED READ ONLY transaction',async()=>assert.deepEqual(await policies({readonly:true}),baseline));
 for(const [name,options,call,code,message] of denialCases) await test('new same refusal: '+name,()=>rejects(()=>call?asActor(call,options):policies(options),code,message));
 await test('new policy read does not wait behind held profile row',async()=>{
  await blocker.query('BEGIN');await blocker.query('SELECT id FROM public.profiles WHERE id=$1 FOR UPDATE',[actor]);
  try{const start=Date.now();assert.deepEqual(await policies(),baseline);assert(Date.now()-start<1000);}finally{await blocker.query('ROLLBACK');}
 });
 await test('new policy read does not wait behind policy update and sees committed snapshot',async()=>{
  await blocker.query('BEGIN');await blocker.query("UPDATE public.publication_policy_documents SET body_text='Uncommitted text' WHERE id=$1",[policy]);
  try{const start=Date.now();assert.deepEqual(await policies(),baseline);assert(Date.now()-start<1000);}finally{await blocker.query('ROLLBACK');}
 });
 await test('original job writes still wait behind held profile row',async()=>{
  await blocker.query('BEGIN');await blocker.query('SELECT id FROM public.profiles WHERE id=$1 FOR UPDATE',[actor]);
  try{await rejects(()=>asActor(c=>c.query('SELECT public.save_my_job_v1($1,$2,$3,NULL,NULL,$4,$5)',[actor,identity,crypto.randomUUID(),{},'[]'])),'55P03','lock timeout');}
  finally{await blocker.query('ROLLBACK');}
 });
 await test('policy acceptance still waits behind policy update',async()=>{
  await blocker.query('BEGIN');await blocker.query('UPDATE public.publication_policy_documents SET title=title WHERE id=$1',[policy]);
  try{await db.query("BEGIN; SET LOCAL lock_timeout='150ms';");await rejects(()=>db.query('SELECT jobs_private.accept_policies($1,$2,$3)',[actor,identity,JSON.stringify([{documentId:policy,version:'1',contentHash:'testhash',accepted:true}])]),'55P03','lock timeout');}
  finally{await db.query('ROLLBACK');await blocker.query('ROLLBACK');}
 });
 await test('single snapshot retains prior authority and policy, next statement sees revocation',async()=>{
  const reader=await connection();const gate=615507;
  await blocker.query('SELECT pg_advisory_lock($1)',[gate]);await reader.query('BEGIN');
  await reader.query("SELECT set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claim.role','authenticated',true)",[actor]);await reader.query('SET LOCAL ROLE authenticated');
  const pending=reader.query('WITH barrier AS MATERIALIZED(SELECT pg_advisory_xact_lock($3)) SELECT public.get_my_job_policies_v1($1,$2) result FROM barrier',[actor,identity,gate]);
  let waiting=false;
  for(let i=0;i<100;i++){const r=await db.query("SELECT EXISTS(SELECT 1 FROM pg_stat_activity WHERE pid=$1 AND wait_event='advisory') waiting",[reader.processID]);
   if(r.rows[0].waiting){waiting=true;break;}await new Promise(r=>setTimeout(r,10));}
  assert(waiting,'reader really waits after its statement snapshot');
  await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[otherIdentity,actor]);
  await db.query("UPDATE public.publication_policy_documents SET body_text='New committed policy text' WHERE id=$1",[policy]);
  await blocker.query('SELECT pg_advisory_unlock($1)',[gate]);assert.deepEqual(result(await pending),baseline);await reader.query('ROLLBACK');
  await rejects(()=>policies(),'42501','listing_price_identity_changed');
  await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[identity,actor]);
  assert.equal((await policies()).documents[0].body,'New committed policy text');
  await db.query("UPDATE public.publication_policy_documents SET body_text='Fixture policy body' WHERE id=$1",[policy]);
 });
 await test('policy read creates no jobs, receipts or policy acceptances',async()=>{
  const r=(await db.query('SELECT (SELECT count(*) FROM public.jobs)::int jobs,(SELECT count(*) FROM jobs_private.requests)::int requests,(SELECT count(*) FROM public.user_publication_policy_acceptances)::int acceptances')).rows[0];
  assert.deepEqual(r,{jobs:0,requests:0,acceptances:0});
 });
 report.fixture={source:fixturePath,sha256:sha(read(fixturePath)),substitutions:['Synthetic auth.uid JWT GUC reader','Synthetic Storage readiness predicate returns true','Minimal synthetic authority/identity/policy relations','Guard native install tests adapt ONLY expected base to actual fixture metadata; exact target body/ACL before/after pins stay unchanged'],unmodified_production_preflight_rejects_fixture:true};
 report.result='PASS';report.passed=tests.length;report.failed=0;
}catch(error){report.result='FAIL';report.error={name:error.name,message:error.message,code:error.code};console.error(error.stack);process.exitCode=1;}
finally{
 for(const c of clients){try{await c.end();}catch{}}
 if(started){try{run('pg_ctl',['-D',data,'-m','fast','-w','stop']);report.cluster_stopped=true;}catch(e){report.cluster_stopped=false;report.cleanup_error=e.message;process.exitCode=1;}}
 report.finished_at_utc=new Date().toISOString();report.sql_sha256=Object.fromEntries(['01_policy_read.sql','preflight.sql','apply.sql','verify.sql'].map(p=>[p,sha(out(p))]));
 fs.mkdirSync(path.join(root,'proof'),{recursive:true});fs.writeFileSync(path.join(root,'proof/native-report.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({result:report.result,passed:report.passed,failed:report.failed,cluster_stopped:report.cluster_stopped}));
}
