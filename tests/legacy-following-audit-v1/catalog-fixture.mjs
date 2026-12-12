// Offline PostgreSQL 17 fixture only. No package installation or hosted access.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const sql=fs.readFileSync(path.join(root,'supabase/releases/legacy-following-audit-v1/catalog-query.sql'),'utf8');
const [clientModule,socket,portText]=process.argv.slice(2);
const single=clientModule==='--single';
const fixtureDirectory=single?path.dirname(portText):socket;
assert(fixtureDirectory && path.isAbsolute(fixtureDirectory) && path.basename(fixtureDirectory).startsWith('legacy-following-fixture-'));
const info=fs.statSync(fixtureDirectory);
assert.equal(info.uid,process.getuid());assert.equal(info.mode&0o077,0);
const require=createRequire(import.meta.url);
let db;
if(single){
 assert(path.isAbsolute(socket) && path.isAbsolute(portText) && path.basename(portText)==='data');
 db={connect:async()=>{},end:async()=>{},query:async command=>{
  const p=spawnSync(socket,['--single','-j','-D',portText,'postgres'],{
   input:command+'\n\n',encoding:'utf8',timeout:15000,maxBuffer:2*1024*1024});
  assert.ifError(p.error);assert.equal(p.status,0,p.stderr);
  assert(!/\b(?:ERROR|FATAL|PANIC):/.test(p.stderr),p.stderr);
  const rows=[...p.stdout.matchAll(/1: result = "(.*)"\t\(typeid/g)].map(m=>({result:JSON.parse(m[1])}));
  return {rows};
 }};
}else{
 assert(clientModule && path.isAbsolute(clientModule));assert(/^[0-9]{4,5}$/.test(portText));
 const { Client }=require(clientModule);
 db=new Client({host:socket,port:Number(portText),database:'postgres',user:'postgres',
  connectionTimeoutMillis:5000,query_timeout:10000});
}
const nonce='a'.repeat(32);
const responseDirectory=process.env.LEGACY_FOLLOWING_RESPONSE_DIR;
if(responseDirectory)assert(path.isAbsolute(responseDirectory));
const saveResponse=(name,result)=>{
 if(responseDirectory)fs.writeFileSync(path.join(responseDirectory,name+'.json'),JSON.stringify([{result}],null,2)+'\n',{mode:0o600});
};
const checks=[];
const check=(name,body)=>{body();checks.push(name);};
const read=async()=>{
 if(single){
  const result=await db.query("BEGIN READ ONLY; SET LOCAL statement_timeout='5s'; SET LOCAL lock_timeout='1s'; SET LOCAL search_path=pg_catalog;\n"+
   sql.replaceAll('__RUN_NONCE__',nonce)+'\nROLLBACK;');
  assert.equal(result.rows.length,1);return result.rows[0].result;
 }
 await db.query('BEGIN READ ONLY');
 try{
  await db.query("SET LOCAL statement_timeout='5s'; SET LOCAL lock_timeout='1s'; SET LOCAL search_path=pg_catalog");
  const result=await db.query(sql.replaceAll('__RUN_NONCE__',nonce));
  assert.equal(result.rows.length,1);
  return result.rows[0].result;
 } finally {await db.query('ROLLBACK');}
};
const findFn=(r,n)=>r.functions.find(f=>f.signature===n);
const findRel=(r,n)=>r.relations.find(f=>f.name===n);

await db.connect();
try{
 const empty=await read();
 saveResponse('catalog-empty-response',empty);
 check('empty catalog records every missing target',()=>{
  assert.equal(empty.format,'selqiro-legacy-following-catalog-20261212-v1');
  assert.equal(empty.run_nonce,nonce);assert.equal(empty.context.transaction_read_only,'on');
  assert.equal(empty.functions.length,25);assert(empty.functions.every(f=>!f.exists));
  assert.equal(empty.relations.length,10);assert(empty.relations.every(r=>!r.exists));
  assert(findRel(empty,'public.profiles').missing_columns.includes('active_identity_id'));
  assert.equal(empty.output_overflow,false);
 });
 await db.query(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
  CREATE ROLE inherited_follow_reader; GRANT inherited_follow_reader TO authenticated;
  CREATE SCHEMA auth; CREATE SCHEMA account_lifecycle_private;
  CREATE SCHEMA profile_location_private; CREATE SCHEMA provider_controls_private;
  CREATE TABLE public.store_follows(id uuid PRIMARY KEY,follower_id uuid NOT NULL,
   store_owner_id uuid NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),
   follower_identity_id uuid,store_identity_id uuid,
   UNIQUE(follower_identity_id,store_identity_id),CHECK(follower_id<>store_owner_id));
  CREATE TABLE public.profiles(id uuid PRIMARY KEY,active_identity_id uuid);
  CREATE TABLE public.identities(id uuid,type text,user_id uuid,business_account_id uuid,status text);
  CREATE TABLE public.identity_profiles(identity_id uuid,created_by_user_id uuid,slug text);
  CREATE TABLE public.business_accounts(id uuid,owner_user_id uuid,status text);
  CREATE TABLE public.business_members(business_account_id uuid,user_id uuid,status text,role text);
  CREATE TABLE public.user_blocks(blocker_id uuid,blocked_id uuid);
  CREATE TABLE account_lifecycle_private.account_states(account_user_id uuid,state text,revision bigint);
  CREATE TABLE auth.users(id uuid,created_at timestamptz,deleted_at timestamptz,banned_until timestamptz);
  CREATE TABLE public.admin_users(user_id uuid,is_active boolean);
  ALTER TABLE public.store_follows ENABLE ROW LEVEL SECURITY;
  CREATE POLICY own_follow ON public.store_follows FOR SELECT TO authenticated USING(follower_id IS NOT NULL);
  GRANT SELECT ON public.store_follows TO inherited_follow_reader;
  GRANT INSERT(follower_id,store_owner_id) ON public.store_follows TO authenticated;
  INSERT INTO public.identity_profiles VALUES(NULL,NULL,'DO_NOT_EXPORT_APPLICATION_ROW');`);
 for(const f of empty.functions){
  const split=f.signature.indexOf('(');const name=f.signature.slice(0,split);
  const args=f.signature.slice(split+1,-1);
  await db.query(`CREATE FUNCTION ${name}(${args}) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
   SET search_path=pg_catalog AS $fixture$ BEGIN RAISE EXCEPTION 'TARGET_FUNCTION_INVOKED'; END $fixture$`);
 }
 await db.query(`CREATE FUNCTION public.get_store_follow_state_identity(text) RETURNS text LANGUAGE sql
  AS $$ SELECT 'UNAPPROVED_OVERLOAD_BODY'::text $$;
  REVOKE ALL ON SCHEMA provider_controls_private FROM PUBLIC,anon,authenticated,service_role;
  CREATE VIEW public.follow_dependency_fixture AS SELECT id FROM public.store_follows;`);
 const observed=await read();
 saveResponse('catalog-observed-response',observed);
 check('scoped objects and structural columns present',()=>{
  assert(observed.functions.every(f=>f.exists));
  assert(observed.relations.every(r=>r.exists && r.missing_columns.length===0));
  assert(!JSON.stringify(observed).includes('DO_NOT_EXPORT_APPLICATION_ROW'));
 });
 check('null function ACL expands PostgreSQL default PUBLIC execute',()=>{
  const f=findFn(observed,'public.toggle_store_follow_identity(uuid)');
  assert(f.acl.some(a=>a.grantee==='PUBLIC'&&a.privilege==='EXECUTE'));
  assert.equal(f.effective.find(r=>r.role==='anon').execute,true);
 });
 check('inherited table and column-specific privileges are distinct',()=>{
  const f=findRel(observed,'public.store_follows');
  const a=f.effective.find(r=>r.role==='authenticated');
  assert.equal(a.select,true);assert.equal(a.insert,false);
  assert.equal(f.columns.find(c=>c.name==='follower_id').effective.find(r=>r.role==='authenticated').insert,true);
  assert.equal(f.columns.find(c=>c.name==='id').effective.find(r=>r.role==='authenticated').insert,false);
  assert.equal(f.rls,true);assert.equal(observed.store_follows.policies.length,1);
 });
 check('function EXECUTE and namespace USAGE are separate',()=>{
  const a=findFn(observed,'provider_controls_private.require_actor(uuid)').effective.find(r=>r.role==='anon');
  assert.equal(a.execute,true);assert.equal(a.schema_usage,false);
 });
 check('schema ACL and direct inherited role membership are exported',()=>{
  assert(observed.schemas.find(s=>s.name==='public').acl.some(a=>a.grantee==='PUBLIC'));
  assert(observed.roles.some(r=>r.name==='inherited_follow_reader'&&r.exists));
  assert(observed.memberships.some(m=>m.role==='inherited_follow_reader'&&m.member==='authenticated'&&m.inherit));
 });
 check('named ownership columns include key and unique index evidence',()=>{
  const p=findRel(observed,'public.profiles');
  assert(p.keys.some(k=>k.type==='p'&&k.definition.includes('id')));
  assert(p.unique_indexes.some(i=>i.valid&&i.definition.includes('(id)')));
 });
 check('unknown overload exposes signature only',()=>{
  assert(observed.unexpected_overloads.includes('public.get_store_follow_state_identity(text)'));
  assert(!JSON.stringify(observed).includes('UNAPPROVED_OVERLOAD_BODY'));
 });
 check('direct view dependency is captured without expansion',()=>{
  assert(observed.dependencies.some(d=>d.object.includes('follow_dependency_fixture')));
  assert.equal(observed.dependencies_overflow,false);
 });
 await db.query('REVOKE EXECUTE ON FUNCTION public.toggle_store_follow_identity(uuid) FROM PUBLIC');
 const revoked=await read();
 check('live revoke changes effective legacy RPC ACL',()=>{
  assert.equal(findFn(revoked,'public.toggle_store_follow_identity(uuid)').effective.find(r=>r.role==='anon').execute,false);
 });
 await db.query('DROP FUNCTION public.user_has_identity_access_v2(uuid,uuid)');
 await db.query(`CREATE OR REPLACE FUNCTION public.toggle_store_follow_identity(uuid) RETURNS jsonb
  LANGUAGE plpgsql AS $long$ BEGIN /*${'x'.repeat(17000)}*/ RAISE EXCEPTION 'DO_NOT_CALL'; END $long$`);
 for(let i=0;i<34;i++)await db.query(`CREATE POLICY overflow_${i} ON public.store_follows USING(true)`);
 const overflow=await read();
 check('missing helper and large definition remain explicit',()=>{
  assert.equal(findFn(overflow,'public.user_has_identity_access_v2(uuid,uuid)').exists,false);
  const f=findFn(overflow,'public.toggle_store_follow_identity(uuid)');
  assert.equal(f.definition_overflow,true);assert.equal(f.definition,null);
  assert.equal(f.definition_sha256.length,64);
 });
 check('collection overflow is labelled rather than silent truncation',()=>{
  assert.equal(overflow.store_follows.policies.length,32);
  assert.equal(overflow.store_follows.policies_overflow,true);
 });
 const largeExpression="length('"+'😀'.repeat(4090)+"')>0";
 await db.query(Array.from({length:34},(_,i)=>`ALTER POLICY overflow_${i} ON public.store_follows
  USING(${largeExpression}) WITH CHECK(${largeExpression});`).join('\n'));
 const aggregateOverflow=await read();
 saveResponse('catalog-aggregate-overflow-response',aggregateOverflow);
 check('aggregate byte limit returns only bounded overflow receipt',()=>{
  assert.equal(aggregateOverflow.output_overflow,true);
  assert.deepEqual(Object.keys(aggregateOverflow).sort(),['context','format','observed_bytes','output_overflow','run_nonce']);
  assert(aggregateOverflow.observed_bytes>900000);
  assert(Buffer.byteLength(JSON.stringify(aggregateOverflow))<1024);
 });
 check('read-only probes preserve application fixture row',()=>{
  assert.equal(observed.functions.length,empty.functions.length);
 });
 const rows=(await db.query('SELECT jsonb_agg(slug) AS result FROM public.identity_profiles')).rows;
 assert.deepEqual(rows,[{result:['DO_NOT_EXPORT_APPLICATION_ROW']}]);
 const version=(await db.query("SELECT to_jsonb(current_setting('server_version')) AS result")).rows[0].result;
 console.log(JSON.stringify({format:'selqiro-legacy-following-catalog-fixture-v1',
  postgres:version,mode:single?'standalone-no-sockets':'isolated-unix-socket',
  checks,check_count:checks.length,passed:true,production_requests:0,
  fixture_only:true,query_bytes:Buffer.byteLength(sql),response_bytes:Buffer.byteLength(JSON.stringify(observed))},null,2));
}finally{await db.end();}
