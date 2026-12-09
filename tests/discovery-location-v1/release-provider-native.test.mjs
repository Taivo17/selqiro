import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {createDatabase} from './release-fixture.mjs';
import {read} from './fixture.mjs';
const dir='supabase/releases/discovery-location-v1/';
const contract=JSON.parse(read(dir+'contract.json'));
const template=read(dir+'preflight.sql');
const fragment=read(dir+'cube-installation-context.sql');
const manifest=JSON.parse(read(dir+'target-manifest.json'));
const cubeMembers=manifest.functions.filter(x=>x.name.startsWith('discovery_geo_private.'));
assert.equal(cubeMembers.length,40);
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const cases=[];
// Exact production declarations and owner/schema predicate. The whole accepted
// catalogue is tested separately by release-native.test.mjs, never stubbed here.
const declarations=template.slice(template.indexOf('DECLARE ')+8,template.indexOf('BEGIN\nIF current_user'));
const callerGuard=template.slice(template.indexOf("IF current_user<>"),template.indexOf('SELECT result INTO STRICT v_catalog'))
 .replace("current_database()<>'postgres'","current_database()<>'template1'");
const ownerGuard=template.slice(template.indexOf('IF NOT EXISTS(SELECT 1 FROM pg_extension e JOIN pg_namespace n'),template.indexOf('FOR v_expected IN SELECT value FROM jsonb_array_elements',template.indexOf('IF NOT EXISTS(SELECT 1 FROM pg_extension e JOIN pg_namespace n')));
assert.match(ownerGuard,/extowner=v_cube_owner_oid/);
assert.equal(fragment.split('FROM pg_catalog.pg_available_extensions WHERE').length,2);
const observedContext=fragment.replaceAll('FROM pg_catalog.pg_settings WHERE','FROM public.fixture_cube_settings WHERE')
 .replace('FROM pg_catalog.pg_available_extensions WHERE','FROM public.fixture_cube_defaults WHERE');
const finish="PERFORM set_config('fixture.cube_result',jsonb_build_object('cube_installation',v_cube_context,'authority_fingerprint',v_authority_hash)::text,true);\n";
function block(body){return 'DO $guard$ DECLARE '+declarations+" BEGIN\n"+callerGuard+"v_authority:='{}'::jsonb;\n"+body+'END $guard$;\n';}
function readContext(expected,inventory=false){return 'BEGIN READ ONLY; SET LOCAL search_path=pg_catalog,public,extensions,pg_temp;\n'+
 block(observedContext+(inventory?ownerGuard:'')+(expected?"IF v_authority_hash<>'"+expected+"' THEN RAISE EXCEPTION 'discovery_location_release_authority_changed'; END IF;\n":'')+finish)+
 "SELECT current_setting('fixture.cube_result')::jsonb AS result; COMMIT;";}
// The pinned provider's restriction runs while the original non-superuser is
// still the caller. WARN removes new_version before the delegation branch.
// This models that rewrite; no Supautils binary or production GUC is changed.
function providerCreate(restrictMode='off'){
 assert.ok(['off','warn'].includes(restrictMode));
 return 'CREATE EXTENSION cube WITH SCHEMA discovery_geo_private'+(restrictMode==='warn'?'':" VERSION '1.5'")+';';
}
function install(before,{delegate=false,wrongOwner=false,restrictMode='off'}={}){
 const pre=block(observedContext+"IF v_authority_hash<>'"+before.authority_fingerprint+"' THEN RAISE EXCEPTION 'discovery_location_release_catalog_changed_before_apply'; END IF;\n");
 const create=providerCreate(restrictMode);
 const ddl='CREATE SCHEMA discovery_geo_private; REVOKE ALL ON SCHEMA discovery_geo_private FROM PUBLIC;\n'+
  (delegate?'SET LOCAL ROLE supabase_admin;\n'+create+'\nSET LOCAL ROLE postgres;\n':create+'\n');
 const check=wrongOwner?ownerGuard.replace('extowner=v_cube_owner_oid',"extowner=(SELECT oid FROM pg_roles WHERE rolname='postgres')"):ownerGuard;
 return 'BEGIN; SET LOCAL search_path=pg_catalog,public,extensions,pg_temp;\n'+pre+ddl+block(observedContext+check+finish)+
  "SELECT current_setting('fixture.cube_result')::jsonb AS result; COMMIT;";
}
async function execute(db,q){try{for(const r of await db.exec(q))if(r.rows?.[0]?.result)return r.rows[0].result;}
 catch(e){await db.exec('ROLLBACK');throw new Error(`${e.code}: ${e.message} ${e.where||''}`);}throw new Error('result missing');}
async function refused(db,q,message){let e;try{await db.exec(q);}catch(error){e=error;}await db.exec('ROLLBACK');assert.ok(e,'expected refusal');assert.equal(e.message,message);}
async function members(db){
 const rows=(await db.query(`SELECT n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')' signature,
  encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex') definition_sha256,p.proowner
  FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='discovery_geo_private'`)).rows;
 assert.equal(rows.length,40);for(const pin of cubeMembers){const actual=rows.find(x=>x.signature===pin.signature);assert.ok(actual,pin.signature);
  assert.equal(actual.proowner,10);assert.equal(actual.definition_sha256,pin.definition_sha256);}
}
async function fixture(provider){
 const db=await createDatabase();
 // This is a disposable engine fixture, not a production action. PostgreSQL's
 // bootstrap OID 10 and the installing postgres role are deliberately distinct.
 await db.exec(`UPDATE pg_authid SET rolname='supabase_admin' WHERE oid=10; CREATE ROLE postgres LOGIN NOSUPERUSER CREATEDB;
  CREATE ROLE anon NOLOGIN; ALTER DATABASE template1 OWNER TO postgres; SET ROLE postgres;
  CREATE TABLE public.fixture_cube_settings(name text PRIMARY KEY,context text,vartype text,setting text);
  CREATE TABLE public.fixture_cube_defaults AS SELECT name,default_version FROM pg_catalog.pg_available_extensions WHERE name='cube';`);
 assert.equal((await db.query('SELECT default_version FROM public.fixture_cube_defaults')).rows[0].default_version,'1.5');
 if(provider)await db.exec(`INSERT INTO public.fixture_cube_settings VALUES
  ('supautils.privileged_extensions','sighup','string','cube, pg_trgm, uuid-ossp'),
  ('supautils.restrict_extension_versions','superuser','enum','off'),
  ('supautils.privileged_role','sighup','string','postgres'),
  ('supautils.superuser','sighup','string','supabase_admin'),
  ('supautils.privileged_extensions_superuser','sighup','string','supabase_admin'),
  ('supautils.extensions_parameter_overrides','sighup','string','{"pg_cron":{"schema":"pg_catalog"}}'),
  ('supautils.extension_custom_scripts_path','sighup','string','/fixture/provider-scripts'),
  ('supautils.privileged_extensions_custom_scripts_path','sighup','string','/fixture/provider-scripts');`);
 const role=(await db.query("SELECT oid,rolsuper FROM pg_roles WHERE rolname=current_user")).rows[0];assert.notEqual(role.oid,10);assert.equal(role.rolsuper,false);
 return {db,postgresOid:role.oid};
}
await test('isolated provider configuration and exact cube owner guards',async t=>{
 async function sub(name,fn){await t.test(name,async()=>{await fn();cases.push({name,passed:true});});}
 let normal,hosted,before,installed,verified,warnHost,warnBefore,warnInstalled,warnVerified;
 await sub('ordinary trusted creation by nonbootstrap postgres retains its extension and all 40 bootstrap members',async()=>{
  normal=await fixture(false);const b=await execute(normal.db,readContext());assert.equal(b.cube_installation.mode,'caller');
  assert.equal(b.cube_installation.extension_owner_oid,normal.postgresOid);
  const a=await execute(normal.db,install(b));assert.deepEqual(a.cube_installation,b.cube_installation);await members(normal.db);
  await execute(normal.db,readContext(b.authority_fingerprint,true));await normal.db.close();
 });
 await sub('registered provider metadata predicts only bootstrap OID 10 before any DDL',async()=>{
  hosted=await fixture(true);before=await execute(hosted.db,readContext());assert.equal(before.cube_installation.mode,'supautils_bootstrap');
  assert.equal(before.cube_installation.extension_owner,'supabase_admin');assert.equal(before.cube_installation.extension_owner_oid,10);
  assert.equal((await hosted.db.query("SELECT to_regnamespace('discovery_geo_private') value")).rows[0].value,null);
 });
 async function configRefused(sql,restore){await hosted.db.exec(sql);await refused(hosted.db,readContext(),'discovery_location_release_cube_configuration_unrecognized');
  assert.equal((await hosted.db.query("SELECT count(*)::int n FROM pg_extension WHERE extname='cube'")).rows[0].n,0);await hosted.db.exec(restore);}
 await sub('user-settable placeholders cannot impersonate registered provider configuration',async()=>{
  await configRefused("UPDATE public.fixture_cube_settings SET context='user' WHERE name='supautils.privileged_extensions'",
   "UPDATE public.fixture_cube_settings SET context='sighup' WHERE name='supautils.privileged_extensions'");
 });
 await sub('wildcards malformed lists conflicting aliases and nonbootstrap delegated owners are refused',async()=>{
  for(const value of ['cube*','cube,,pg_trgm','"cube"'])await configRefused(
   `UPDATE public.fixture_cube_settings SET setting='${value}' WHERE name='supautils.privileged_extensions'`,
   "UPDATE public.fixture_cube_settings SET setting='cube, pg_trgm, uuid-ossp' WHERE name='supautils.privileged_extensions'");
  await configRefused("UPDATE public.fixture_cube_settings SET setting='postgres' WHERE name='supautils.superuser'",
   "UPDATE public.fixture_cube_settings SET setting='supabase_admin' WHERE name='supautils.superuser'");
  await configRefused("UPDATE public.fixture_cube_settings SET setting='postgres' WHERE name IN('supautils.superuser','supautils.privileged_extensions_superuser')",
   "UPDATE public.fixture_cube_settings SET setting='supabase_admin' WHERE name IN('supautils.superuser','supautils.privileged_extensions_superuser')");
 });
 await sub('cube schema overrides and malformed override JSON are refused',async()=>{
  for(const value of ['{"cube":{"schema":"public"}}','[]','{broken'])await configRefused(
   `UPDATE public.fixture_cube_settings SET setting='${value}' WHERE name='supautils.extensions_parameter_overrides'`,
   `UPDATE public.fixture_cube_settings SET setting='{"pg_cron":{"schema":"pg_catalog"}}' WHERE name='supautils.extensions_parameter_overrides'`);
 });
 await sub('cube allowlist membership alone does not grant privileged-role membership',async()=>{
  await hosted.db.exec("UPDATE public.fixture_cube_settings SET setting='anon' WHERE name='supautils.privileged_role'");
  const r=await execute(hosted.db,readContext());assert.equal(r.cube_installation.mode,'caller');assert.equal(r.cube_installation.extension_owner_oid,hosted.postgresOid);
  await hosted.db.exec("UPDATE public.fixture_cube_settings SET setting='postgres' WHERE name='supautils.privileged_role'");
 });
 await sub('changed provider configuration invalidates the previously observed authority before DDL',async()=>{
  await hosted.db.exec("UPDATE public.fixture_cube_settings SET setting='/fixture/changed' WHERE name LIKE '%custom_scripts_path'");
  await refused(hosted.db,install(before,{delegate:true}),'discovery_location_release_catalog_changed_before_apply');
  assert.equal((await hosted.db.query("SELECT to_regnamespace('discovery_geo_private') value")).rows[0].value,null);
  await hosted.db.exec("UPDATE public.fixture_cube_settings SET setting='/fixture/provider-scripts' WHERE name LIKE '%custom_scripts_path'");
 });
 await sub('the obsolete caller-owner expectation rejects delegated creation and its isolated transaction rolls back',async()=>{
  await refused(hosted.db,install(before,{delegate:true,wrongOwner:true}),'discovery_location_release_cube_owner_changed');
  assert.equal((await hosted.db.query("SELECT to_regnamespace('discovery_geo_private') value")).rows[0].value,null);
  assert.equal((await hosted.db.query("SELECT count(*)::int n FROM pg_extension WHERE extname='cube'")).rows[0].n,0);
  assert.deepEqual(await execute(hosted.db,readContext()),before);
 });
 await sub('correctly predicted delegated creation retains exact native members and matches independent owner readback',async()=>{
  installed=await execute(hosted.db,install(before,{delegate:true}));verified=await execute(hosted.db,readContext(before.authority_fingerprint,true));
  assert.deepEqual(installed,before);assert.deepEqual(verified,before);await members(hosted.db);
  assert.equal((await hosted.db.query("SELECT extowner FROM pg_extension WHERE extname='cube'")).rows[0].extowner,10);
 });
 await sub('post-install provider configuration drift is rejected by an independently evaluated context guard',async()=>{
  await hosted.db.exec("UPDATE public.fixture_cube_settings SET setting='/fixture/changed' WHERE name LIKE '%custom_scripts_path'");
  await refused(hosted.db,readContext(before.authority_fingerprint,true),'discovery_location_release_authority_changed');
  await hosted.db.exec("UPDATE public.fixture_cube_settings SET setting='/fixture/provider-scripts' WHERE name LIKE '%custom_scripts_path'");
  assert.deepEqual(await execute(hosted.db,readContext(before.authority_fingerprint,true)),verified);
 });
 await sub('off keeps explicit version 1.5 even when the observed control default differs',async()=>{
  assert.match(providerCreate('off'),/VERSION '1\.5';$/);
  await hosted.db.exec("UPDATE public.fixture_cube_defaults SET default_version='1.4'");
  const changed=await execute(hosted.db,readContext());
  assert.equal(changed.cube_installation.mode,'supautils_bootstrap');
  assert.notEqual(changed.cube_installation.configuration_fingerprint,before.cube_installation.configuration_fingerprint);
  assert.notEqual(changed.authority_fingerprint,before.authority_fingerprint);
  await hosted.db.exec("UPDATE public.fixture_cube_defaults SET default_version='1.5'");
  assert.deepEqual(await execute(hosted.db,readContext()),before);
 });
 await sub('warn is accepted only with the actual available default 1.5 and unchanged provider metadata',async()=>{
  warnHost=await fixture(true);
  await warnHost.db.exec("UPDATE public.fixture_cube_settings SET setting='warn' WHERE name='supautils.restrict_extension_versions'");
  const settingsBefore=(await warnHost.db.query('SELECT * FROM public.fixture_cube_settings ORDER BY name')).rows;
  warnBefore=await execute(warnHost.db,readContext());
  assert.equal(warnBefore.cube_installation.mode,'supautils_bootstrap');
  assert.equal(warnBefore.cube_installation.extension_owner_oid,10);
  assert.deepEqual((await warnHost.db.query('SELECT * FROM public.fixture_cube_settings ORDER BY name')).rows,settingsBefore);
  assert.equal((await warnHost.db.query("SELECT count(*)::int n FROM pg_extension WHERE extname='cube'")).rows[0].n,0);
 });
 await sub('warn refuses a mismatching control default before creating any target',async()=>{
  await warnHost.db.exec("UPDATE public.fixture_cube_defaults SET default_version='1.4'");
  await refused(warnHost.db,readContext(),'discovery_location_release_cube_default_version_unrecognized');
  await refused(warnHost.db,install(warnBefore,{delegate:true,restrictMode:'warn'}),'discovery_location_release_cube_default_version_unrecognized');
  assert.equal((await warnHost.db.query("SELECT to_regnamespace('discovery_geo_private') value")).rows[0].value,null);
  await warnHost.db.exec("UPDATE public.fixture_cube_defaults SET default_version='1.5'");
 });
 await sub('warn refuses a null or missing default row before any DDL',async()=>{
  await warnHost.db.exec('UPDATE public.fixture_cube_defaults SET default_version=NULL');
  await refused(warnHost.db,readContext(),'discovery_location_release_cube_default_version_unrecognized');
  await warnHost.db.exec('DELETE FROM public.fixture_cube_defaults');
  await refused(warnHost.db,readContext(),'discovery_location_release_cube_default_version_unrecognized');
  assert.equal((await warnHost.db.query("SELECT count(*)::int n FROM pg_extension WHERE extname='cube'")).rows[0].n,0);
  await warnHost.db.exec("INSERT INTO public.fixture_cube_defaults VALUES('cube','1.5')");
 });
 await sub('error and unknown restriction modes remain refused without changing settings',async()=>{
  for(const mode of ['error','unknown','']){
   await warnHost.db.query("UPDATE public.fixture_cube_settings SET setting=$1 WHERE name='supautils.restrict_extension_versions'",[mode]);
   await refused(warnHost.db,readContext(),'discovery_location_release_cube_configuration_unrecognized');
   assert.equal((await warnHost.db.query("SELECT setting FROM public.fixture_cube_settings WHERE name='supautils.restrict_extension_versions'")).rows[0].setting,mode);
  }
  await warnHost.db.exec("UPDATE public.fixture_cube_settings SET setting='warn' WHERE name='supautils.restrict_extension_versions'");
  assert.deepEqual(await execute(warnHost.db,readContext()),warnBefore);
 });
 await sub('control default drift invalidates both a retained authority and an independent readback',async()=>{
  await hosted.db.exec("UPDATE public.fixture_cube_defaults SET default_version='1.4'");
  await refused(hosted.db,install(before,{delegate:true}),'discovery_location_release_catalog_changed_before_apply');
  await refused(hosted.db,readContext(before.authority_fingerprint,true),'discovery_location_release_authority_changed');
  await hosted.db.exec("UPDATE public.fixture_cube_defaults SET default_version='1.5'");
  assert.deepEqual(await execute(hosted.db,readContext(before.authority_fingerprint,true)),verified);
 });
 await sub('warn version removal before elevation installs the same exact native cube 1.5 and 40 members',async()=>{
  const statement=install(warnBefore,{delegate:true,restrictMode:'warn'});
  assert.equal(providerCreate('warn'),'CREATE EXTENSION cube WITH SCHEMA discovery_geo_private;');
  assert.ok(statement.includes('SET LOCAL ROLE supabase_admin;\n'+providerCreate('warn')+'\nSET LOCAL ROLE postgres;'));
  const settingsBefore=(await warnHost.db.query('SELECT * FROM public.fixture_cube_settings ORDER BY name')).rows;
  warnInstalled=await execute(warnHost.db,statement);
  warnVerified=await execute(warnHost.db,readContext(warnBefore.authority_fingerprint,true));
  assert.deepEqual(warnInstalled,warnBefore);assert.deepEqual(warnVerified,warnBefore);await members(warnHost.db);
  assert.deepEqual((await warnHost.db.query("SELECT extversion,extowner FROM pg_extension WHERE extname='cube'")).rows[0],{extversion:'1.5',extowner:10});
  assert.deepEqual((await warnHost.db.query('SELECT * FROM public.fixture_cube_settings ORDER BY name')).rows,settingsBefore);
 });
 const proof={schema_version:1,scope:'isolated_native_cube_configuration_and_owner_guards',hosted_writes:false,
  postgres:(await hosted.db.query('SHOW server_version')).rows[0].server_version,cases,
  production_before_hash:contract.accepted_before_catalog,
  limits:['The 16 full atomic release cases remain a separate proof; these isolated cases do not assert full catalogue BEFORE/AFTER acceptance.',
   'PGlite 0.3.14 cannot grant pg_database SELECT to a new non-superuser: a minimal GRANT returns XX000 tuple concurrently deleted. The isolated fixture does not query or change that catalog ACL.',
   'There is no Supautils binary. Registered setting rows are synthetic. Pinned provider source semantics are modeled by removing VERSION before the fixture-only SET ROLE around real CREATE EXTENSION.',
   'The control default fixture is initially read from the real pg_available_extensions view. Only negative or drift cases alter its local copy; the production view and provider settings are never modified.',
   'The disposable bootstrap role is renamed and a distinct non-superuser postgres is created before observation. No production query changes roles or writes catalog tables.',
   'Production caller/schema/owner guards and the configuration fragment execute unchanged, except the fixture database-name literal, registered-settings relation and control-default relation. Authority catalogue input is an explicit empty object only in this isolated test.'],
  source_hashes:Object.fromEntries(['preflight.sql','apply.sql','verify.sql','cube-installation-context.sql','catalog-query.sql','target-manifest.json','contract.json','sql_contract.py'].map(p=>[p,hash(read(dir+p))])),
  test_sha256:hash(read('tests/discovery-location-v1/release-provider-native.test.mjs')),
  observations:{configuration_before:before,installed_owner_check:installed,independent_owner_check:verified,
   warn_before:warnBefore,warn_installed:warnInstalled,warn_verified:warnVerified,
   warn_model:{original_caller_superuser:false,rewrite_before_elevation:true,explicit_version_removed:true,
    native_control_default:'1.5',actual_extension_version:'1.5',provider_setting_unchanged:true,
    source_commit:'f5f96758c728d88a61d8eb6f860f966745ee49b9'}}};
 if(process.env.SELQIRO_PROVIDER_PROOF)fs.writeFileSync(process.env.SELQIRO_PROVIDER_PROOF,JSON.stringify(proof,null,2)+'\n');
 await hosted.db.close();await warnHost.db.close();
});
