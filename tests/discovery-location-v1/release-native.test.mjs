import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {createDatabase,releaseFixture} from './release-fixture.mjs';
import {read,root} from './fixture.mjs';
import path from 'node:path';
const dir='supabase/releases/discovery-location-v1/';
const contract=JSON.parse(read(dir+'contract.json'));
const templates=Object.fromEntries(['preflight','apply','verify'].map(s=>[s,read(dir+s+'.sql')]));
const catalog=read(dir+'catalog-query.sql').trim().replace(/;$/,'');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const cases=[];
let nativeBefore;
function bind(stage,before,nonce='0123456789abcdef0123456789abcdef'){
 let q=templates[stage].replaceAll("current_database()<>'postgres'","current_database()<>'template1'").replaceAll(contract.accepted_before_catalog,nativeBefore)
  .replace('__SELQIRO_QUERY_NONCE__',nonce);
 if(stage==='apply')q=q.replace('__SELQIRO_AUTHORITY_FINGERPRINT__',before.authority_fingerprint)
  .replace('__SELQIRO_TARGET_FINGERPRINT__',before.target_fingerprint);
 return q;
}
async function execute(db,q){let out;try{out=await db.exec(q);}catch(error){await db.exec('ROLLBACK');throw new Error(error.code+': '+error.message+' '+(error.where||''));}for(const r of out)if(r.rows?.[0]?.result)return r.rows[0].result;throw new Error('receipt missing');}
async function refused(db,q,message){let error;try{await db.exec(q);}catch(e){error=e;}await db.exec('ROLLBACK');
 assert.ok(error,'expected refusal');if(message)assert.equal(error.message,message);return error;}
await test('atomic discovery release uses exact catalogue and one independent readback',async t=>{
 const db=await createDatabase();await releaseFixture(db);
 await db.exec('SET search_path=pg_catalog,public,extensions,pg_temp');
 nativeBefore=(await db.query('SELECT encode(sha256(convert_to(result::text,\'UTF8\')),\'hex\') hash FROM ('+catalog+') q')).rows[0].hash;
 let before,applied,verified;
 async function sub(name,fn){await t.test(name,async()=>{await fn();cases.push({name,passed:true});});}
 await sub('production baseline refuses a different catalogue without mutation',async()=>{
  await refused(db,templates.preflight.replaceAll("current_database()<>'postgres'","current_database()<>'template1'").replace('__SELQIRO_QUERY_NONCE__','0123456789abcdef0123456789abcdef'),'discovery_location_release_before_catalog_changed');
  assert.equal((await db.query("SELECT to_regnamespace('discovery_private') value")).rows[0].value,null);
 });
 await sub('fixture-only database name and catalogue hash preserve every production permission predicate',async()=>{
  assert.notEqual(nativeBefore,contract.accepted_before_catalog);before=await execute(db,bind('preflight'));
  assert.equal(before.state,'before');assert.equal(before.read_only,true);assert.equal(before.offer_rows_read,true);
  assert.equal(before.target_fingerprint,nativeBefore);
 });
 await sub('bounded bootstrap rejects 10001 sources and does not create partial index',async()=>{
  await db.exec('INSERT INTO public.listings(id) SELECT n FROM generate_series(1,10001)n');
  await refused(db,bind('preflight'),'discovery_location_release_bootstrap_capacity');
  assert.equal((await db.query("SELECT to_regnamespace('discovery_private') value")).rows[0].value,null);
  await db.exec('DELETE FROM public.listings');
 });
 await sub('wrong caller fingerprint refuses atomic apply before DDL',async()=>{
  await refused(db,bind('apply',{...before,authority_fingerprint:'0'.repeat(64)}),'discovery_location_release_catalog_changed_before_apply');
  assert.equal((await db.query("SELECT count(*)::int n FROM pg_extension WHERE extname='cube'")).rows[0].n,0);
 });
 await sub('intervening DML grant refuses the stale before catalogue',async()=>{
  await db.exec('GRANT SELECT ON public.listings TO anon');
  await refused(db,bind('apply',before),'discovery_location_release_before_catalog_changed');
  await db.exec('REVOKE SELECT ON public.listings FROM anon');
 });
 await sub('mid-transaction fault rolls back schemas extension ACLs and horse changes',async()=>{
  const q=bind('apply',before).replace('-- Add coarse, explicitly selected horse locations',"DO $fault$ BEGIN RAISE EXCEPTION 'fixture_failure'; END $fault$;\n-- Add coarse, explicitly selected horse locations");
  assert.notEqual(q,bind('apply',before));await refused(db,q,'fixture_failure');
  assert.equal((await db.query("SELECT to_regnamespace('discovery_private') value")).rows[0].value,null);
  assert.equal((await db.query("SELECT count(*)::int n FROM pg_extension WHERE extname='cube'")).rows[0].n,0);
  assert.equal((await execute(db,bind('preflight'))).target_fingerprint,nativeBefore);
 });
 await sub('exact source applies atomically with independently bounded receipt',async()=>{
  applied=await execute(db,bind('apply',before));assert.equal(applied.state,'after');assert.equal(applied.read_only,false);
  assert.equal(applied.apply_committed,true);assert.equal(applied.authority_fingerprint,before.authority_fingerprint);
  assert.notEqual(applied.target_fingerprint,before.target_fingerprint);assert.ok(JSON.stringify([{result:applied}]).length<8192);
 });
 await sub('independent read-only verify matches committed catalogue and authority',async()=>{
  verified=await execute(db,bind('verify'));assert.equal(verified.state,'after');assert.equal(verified.read_only,true);
  assert.equal(verified.apply_committed,false);assert.equal(verified.offer_rows_read,false);
  assert.equal(verified.target_fingerprint,applied.target_fingerprint);assert.equal(verified.authority_fingerprint,before.authority_fingerprint);
 });
 await sub('already-applied state remains read-only recognizable, never a second apply',async()=>{
  const r=await execute(db,bind('preflight'));assert.equal(r.state,'after');assert.equal(r.target_fingerprint,applied.target_fingerprint);
  await refused(db,bind('apply',before),'discovery_location_release_before_catalog_changed');
  assert.equal((await execute(db,bind('verify'))).target_fingerprint,applied.target_fingerprint);
 });
 async function drift(sql,expected,restore){await db.exec(sql);await refused(db,bind('verify'),expected);await db.exec(restore);}
 await sub('private table grant drift is rejected including service bypass-RLS role',async()=>{
  await drift('GRANT SELECT ON discovery_private.offers TO service_role','discovery_location_release_private_access_changed','REVOKE SELECT ON discovery_private.offers FROM service_role');
 });
 await sub('new public function grant drift is rejected',async()=>{
  await drift('GRANT EXECUTE ON FUNCTION public.select_discovery_location_center_v1(jsonb) TO anon','discovery_location_release_private_access_changed','REVOKE EXECUTE ON FUNCTION public.select_discovery_location_center_v1(jsonb) FROM anon');
 });
 await sub('private cube schema is inaccessible even though extension functions retain bootstrap ACLs',async()=>{
  await drift('GRANT USAGE ON SCHEMA discovery_geo_private TO anon','discovery_location_release_private_access_changed','REVOKE USAGE ON SCHEMA discovery_geo_private FROM anon');
 });
 await sub('existing table DML grants and role attributes remain exact',async()=>{
  await drift('GRANT SELECT ON public.listings TO anon','discovery_location_release_authority_changed','REVOKE SELECT ON public.listings FROM anon');
  await drift('ALTER ROLE anon LOGIN','discovery_location_release_authority_changed','ALTER ROLE anon NOLOGIN');
 });
 await sub('new function implementation/config drift is rejected',async()=>{
  await drift("ALTER FUNCTION discovery_private.metres(double precision) SET statement_timeout='5s'",'discovery_location_release_target_inventory_changed','ALTER FUNCTION discovery_private.metres(double precision) RESET statement_timeout');
 });
 await sub('installation receipt changes cannot assert authority or target success',async()=>{
  await drift("UPDATE discovery_private.installation SET authority_fingerprint=repeat('0',64)",'discovery_location_release_authority_changed',"UPDATE discovery_private.installation SET authority_fingerprint='"+before.authority_fingerprint+"'");
  await drift("UPDATE discovery_private.installation SET target_fingerprint=repeat('0',64)",'discovery_location_release_after_catalog_changed',"UPDATE discovery_private.installation SET target_fingerprint='"+applied.target_fingerprint+"'");
 });
 await sub('final readback still matches exact after catalogue and no old source rows changed',async()=>{
  const r=await execute(db,bind('verify'));assert.equal(r.target_fingerprint,applied.target_fingerprint);
  assert.equal((await db.query('SELECT count(*)::int n FROM public.listings')).rows[0].n,0);
 });
 const proof={schema_version:1,scope:'local_atomic_discovery_release',hosted_writes:false,
  postgres:(await db.query('SHOW server_version')).rows[0].server_version,cases,
  fixture_before_hash:nativeBefore,production_before_hash:contract.accepted_before_catalog,
  fixture_substitution:'Only the accepted catalogue literal and exact database-name literal are substituted for PGlite template1 and its synthetic catalogue. All role, extension, ACL, inventory, preservation, timeout and atomicity predicates remain unchanged.',
  source_hashes:Object.fromEntries(['preflight.sql','apply.sql','verify.sql','catalog-query.sql','target-manifest.json','contract.json','sql_contract.py'].map(p=>[p,hash(read(dir+p))])),
  receipt_semantics:{before:before.state,apply:applied?.state,verify:verified?.state,authority_equal:before.authority_fingerprint===verified?.authority_fingerprint,target_equal:applied?.target_fingerprint===verified?.target_fingerprint}};
 if(process.env.SELQIRO_RELEASE_PROOF)fs.writeFileSync(process.env.SELQIRO_RELEASE_PROOF,JSON.stringify(proof,null,2)+'\n');
 await db.close();
});
