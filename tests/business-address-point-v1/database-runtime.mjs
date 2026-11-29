// New business-address SQL only, using the unchanged accepted source as fixture.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {runCases} from './database-cases.mjs';
import {runRaces} from './database-races.mjs';
const here=path.dirname(fileURLToPath(import.meta.url)),source=path.resolve(here,'../..');
const out=path.resolve(process.argv[2]),port=Number(process.argv[3]),testRuntime=path.resolve(process.argv[4]),mode=process.argv[5];
assert(['capture','verify'].includes(mode));
const require=createRequire(path.join(testRuntime,'package.json')),{Client}=require('pg');
const release=path.join(source,'supabase/releases/business-address-point-v1');
const sql=n=>fs.readFileSync(path.join(release,n),'utf8'),sha=v=>createHash('sha256').update(v).digest('hex');
const files=['changes.sql','new-catalog-query.sql','baseline-query.sql','contract.json',...(mode==='verify'?
 ['preflight.sql','apply.sql','verify.sql','sql_contract.py','expected-contract.json']:[])];
const inputs=Object.fromEntries(files.map(n=>[n,sha(sql(n))]));
for(const name of ['supabase/releases/account-public-profile-fence-v1/public-profile.sql',
 'supabase/releases/account-public-profile-fence-v1/account-availability.sql','supabase/repairs/20261120_profile_editor/apply.sql',
 'supabase/releases/profile-location-v1/changes.sql','supabase/releases/public-profile-map-v1/changes.sql',
 'tests/profile-location-v1/sql/fixture.sql','tests/public-profile-map-v1/sql/fixture.sql',
 'tests/business-address-point-v1/database-runtime.mjs','tests/business-address-point-v1/database-cases.mjs',
 'tests/business-address-point-v1/database-races.mjs','tests/business-address-point-v1/database-support.mjs'])
 inputs[name]=sha(fs.readFileSync(path.join(source,name)));
const cases=[],record=(id,extra={})=>{cases.push({id,passed:true,...extra});console.log('PASS '+id);};
const write=(n,v)=>fs.writeFileSync(path.join(out,n),JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const config={host:'127.0.0.1',port,database:'postgres',user:'postgres',connectionTimeoutMillis:2000,query_timeout:25000,application_name:'selqiro_business_address_isolated_fixture'};
const db=new Client(config);let failure=null,version=null;
const query=(q,args=[])=>db.query(q,args),capture=async q=>(await query(q)).rows[0].result;
const wrapper=async q=>{const r=await query(q),rows=(Array.isArray(r)?r:[r]).flatMap(x=>x.rows??[]);
 assert.equal(rows.length,1);assert.deepEqual(Object.keys(rows[0]),['result']);return rows[0].result;};
const reject=async(fn,code,message)=>assert.rejects(fn,e=>{assert.equal(e.code,code);if(message)assert.equal(e.message,message);return true;});
try{
 await db.connect();const g=(await query("SELECT current_setting('data_directory') directory,host(inet_server_addr()) address,current_setting('server_version') version")).rows[0];
 assert.equal(g.directory,path.join(out,'data'));assert.equal(g.address,'127.0.0.1');assert.match(g.version,/^17\.6(?:\s|$)/);version=g.version;
 await query(fs.readFileSync(path.join(source,'tests/profile-location-v1/sql/fixture.sql'),'utf8'));
 const accepted=fs.readFileSync(path.join(source,'supabase/repairs/20261120_profile_editor/apply.sql'),'utf8');
 const editor=accepted.slice(accepted.indexOf('\nCREATE SCHEMA profile_editor_private')+1,accepted.indexOf('\n-- Table grants include'));
 assert(editor.startsWith('CREATE SCHEMA profile_editor_private'));await query(editor);
 for(const name of ['supabase/releases/account-public-profile-fence-v1/account-availability.sql','tests/public-profile-map-v1/sql/fixture.sql',
  'supabase/releases/account-public-profile-fence-v1/public-profile.sql','supabase/releases/profile-location-v1/changes.sql',
  'supabase/releases/public-profile-map-v1/changes.sql']) await query(fs.readFileSync(path.join(source,name),'utf8'));
 await query('REVOKE EXECUTE ON FUNCTION public.get_store_by_slug(text) FROM PUBLIC');
 await query('GRANT EXECUTE ON FUNCTION public.get_store_by_slug(text) TO anon,authenticated,service_role');
 await query('SET search_path=pg_catalog');
 if(mode==='capture'){
  await query(sql('changes.sql'));write('new-contract.json',await capture(sql('new-catalog-query.sql')));
  record('isolated_new_metadata_capture_only',{postgres:version});
 }else{
  const expected=JSON.parse(sql('expected-contract.json')),before=await capture(sql('baseline-query.sql'));
  write('fixture-baseline.json',before);assert.equal(before.coverage,'complete');
  const adapted=name=>sql(name).replaceAll(expected.baseline_sha256,before.baseline_sha256);
  await reject(()=>wrapper(sql('preflight.sql')),'55000','BUSINESS_ADDRESS_BASELINE_MISMATCH');await query('ROLLBACK');
  assert.equal((await wrapper(adapted('preflight.sql'))).contract_sha256,null);
  record('real_production_pin_rejects_synthetic_catalog_and_readonly_absence_is_recognized');
  await query('CREATE SCHEMA profile_address_private');
  await reject(()=>wrapper(adapted('preflight.sql')),'55000','BUSINESS_ADDRESS_AFTER_MISMATCH');await query('ROLLBACK');
  await reject(()=>wrapper(adapted('apply.sql')),'55000','BUSINESS_ADDRESS_PARTIAL_OR_EXISTING_RELEASE');await query('ROLLBACK');
  await query('DROP SCHEMA profile_address_private');
  record('partial_private_schema_is_refused_without_repair');
  await query('ALTER FUNCTION public.get_store_by_slug(text) SECURITY INVOKER');
  await reject(()=>wrapper(adapted('preflight.sql')),'55000','BUSINESS_ADDRESS_BASELINE_MISMATCH');await query('ROLLBACK');
  await query('ALTER FUNCTION public.get_store_by_slug(text) SECURITY DEFINER');
  record('canonical_public_eligibility_drift_refuses_install');
  await reject(()=>wrapper(adapted('apply.sql').replaceAll(expected.contract_sha256,'0'.repeat(64))),'55000','BUSINESS_ADDRESS_AFTER_MISMATCH');await query('ROLLBACK');
  assert.equal((await query("SELECT to_regnamespace('profile_address_private') value")).rows[0].value,null);
  assert(!sql('apply.sql').slice(0,sql('apply.sql').indexOf('COMMIT;')).includes("'stage','applied'"));
  record('failed_after_guard_rolls_back_new_schema_and_acknowledgement_is_post_commit');
  const contentSql="SELECT jsonb_build_object('profiles',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.identity_id) FROM public.identity_profiles p),'locations',(SELECT jsonb_agg(to_jsonb(l) ORDER BY l.identity_id) FROM profile_location_private.profile_locations l)) result";
  const content=await capture(contentSql),applied=await wrapper(adapted('apply.sql'));assert.equal(applied.stage,'applied');
  write('fixture-apply-receipt.json',applied);
  assert.equal((await wrapper(adapted('verify.sql'))).contract_sha256,expected.contract_sha256);
  assert.equal((await wrapper(adapted('preflight.sql'))).contract_sha256,expected.contract_sha256);
  await reject(()=>wrapper(adapted('apply.sql')),'55000','BUSINESS_ADDRESS_PARTIAL_OR_EXISTING_RELEASE');await query('ROLLBACK');
  assert.deepEqual(await capture(contentSql),content);
  record('one_apply_independent_verify_exact_installed_state_and_no_backfill');
  await query('ALTER TABLE public.identity_profiles DISABLE TRIGGER business_address_text_changed_v1');
  await reject(()=>wrapper(adapted('verify.sql')),'55000','BUSINESS_ADDRESS_AFTER_MISMATCH');await query('ROLLBACK');
  await query('ALTER TABLE public.identity_profiles ENABLE TRIGGER business_address_text_changed_v1');
  await query('GRANT EXECUTE ON FUNCTION public.get_public_profile_location_v2(uuid) TO service_role');
  await reject(()=>wrapper(adapted('verify.sql')),'55000','BUSINESS_ADDRESS_AFTER_MISMATCH');await query('ROLLBACK');
  await query('REVOKE EXECUTE ON FUNCTION public.get_public_profile_location_v2(uuid) FROM service_role');
  record('new_trigger_or_rpc_grant_drift_fails_independent_verification');
  await runCases({db,record});
  await runRaces({db,record,Client,config});
  assert.equal((await capture(sql('baseline-query.sql'))).baseline_sha256,before.baseline_sha256);
  const catalog=await capture(sql('new-catalog-query.sql'));assert.equal(catalog.sha256,expected.contract_sha256);
  write('new-contract.json',catalog);
  record('all_old_functions_grants_coarse_contracts_and_new_metadata_preserved');
 }
}catch(error){failure={message:error.message,code:error.code??null,stack:error.stack};console.error(error);}
finally{await db.end().catch(()=>{});write('native-result.json',{format:'selqiro-business-address-point-native-v1',mode,postgres:version,
 live_database_accessed:false,provider_calls:0,inputs,cases,passed:failure===null,failure});}
if(failure)process.exitCode=1;
