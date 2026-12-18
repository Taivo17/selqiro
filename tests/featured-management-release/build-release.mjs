// Reproducible additive management release. Native fixture only; no hosted I/O.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createNativeDatabase} from '../featured-discovery-v1/native-runtime.mjs';
import {root} from '../discovery-location-v1/fixture.mjs';
import {
  prepareReleaseFixture as prepareDiscoveryFixture,
  assertCanonicalCryptoDependencies,
} from '../featured-discovery/build-release.mjs';

export const dir=path.join(root,'supabase/releases/featured-management-v1');
export const retainedDir=path.join(root,'supabase/releases/featured-discovery-v1');
export const modules=['00_management.sql'];
export const retainedModules=['00_schema.sql','01_readers.sql','02_test_activation.sql','03_impressions.sql'];
export const read=file=>fs.readFileSync(path.join(dir,file),'utf8');
export const readRetained=file=>fs.readFileSync(path.join(retainedDir,file),'utf8');
export const digest=value=>crypto.createHash('sha256').update(value).digest('hex');
export const bare=file=>read(file).trim().replace(/;$/,'');
export const catalog=async db=>(await db.query(read('catalog-query.sql'))).rows[0].result;
export const pgHash=async(db,value)=>(await db.query("SELECT encode(sha256(convert_to($1::jsonb::text,'UTF8')),'hex') hash",[value])).rows[0].hash;
const base='f60de21fc14d504c861c144edb7857a81dbe6174';
const installed='3bfb6d5329d898a6fa2b031f553d11dac5ef3efb24745d7b6a5ac482ada322b4';
const publicNames=['get_my_featured_management_v1','manage_my_featured_test_v1','get_my_featured_test_operation_v1'];

export async function prepareReleaseFixture(db){
  await prepareDiscoveryFixture(db);
  await db.exec(`CREATE TABLE auth.users(id uuid PRIMARY KEY,deleted_at timestamptz,banned_until timestamptz,created_at timestamptz);
    CREATE TABLE account_lifecycle_private.account_states(account_user_id uuid PRIMARY KEY,state text,revision bigint);
    CREATE TABLE public.business_members(business_account_id uuid,user_id uuid,status text);`);
  await db.exec(fs.readFileSync(path.join(root,'supabase/releases/account-job-write-fence-v1/account-availability.sql'),'utf8'));
  for(const file of retainedModules)await db.exec(readRetained(file));
  await db.exec('SET search_path=pg_catalog');
}

export function expectedManagementDependencies(){
  const contract=JSON.parse(read('dependency-contract.json'));
  for(const [file,expected] of Object.entries(contract.source_pins))
    assert.equal(digest(fs.readFileSync(path.join(root,file))),expected,'accepted dependency source '+file);
  const lock=JSON.parse(fs.readFileSync(path.join(root,'supabase/releases/account-job-write-fence-v1/expected-contract.json'),'utf8'))
    .after.functions.find(value=>value.signature==='jobs_private.require_available_accounts_v1(uuid,uuid)');
  assert.deepEqual(contract.functions,[lock],'exact accepted account availability lock metadata');
  const news=JSON.parse(fs.readFileSync(path.join(root,'supabase/releases/profile-news-jobs-v1/after-catalog.json'),'utf8'));
  for(const column of contract.columns){
    assert.deepEqual(column,news.dependencies.columns.find(value=>value.relation===column.relation&&value.name===column.name),
      'column type from accepted catalog '+column.relation+'.'+column.name);
  }
  assert.equal(contract.columns.length,26);
  assert.equal(new Set(contract.columns.map(value=>value.relation+'.'+value.name)).size,26);
  assert.deepEqual(contract.unexpected_overloads,[]);
  return {functions:contract.functions,columns:contract.columns,unexpected_overloads:contract.unexpected_overloads};
}

export function assertRetainedAuthority(before,after){
  const added=signature=>signature.startsWith('featured_discovery_private.management_')||
    publicNames.some(name=>signature.startsWith('public.'+name+'('));
  const retained=structuredClone(after);
  retained.featured.functions=retained.featured.functions.filter(value=>!added(value.signature));
  for(const role of retained.featured.api_permissions)
    role.functions=role.functions.filter(value=>!added(value.signature));
  assert.deepEqual(retained,before,'existing authority, tables, triggers, keys, and grants remain byte-identical');
  const newFunctions=after.featured.functions.filter(value=>added(value.signature));
  assert.equal(newFunctions.length,8,'five private helpers and three public wrappers');
  for(const role of after.featured.api_permissions){
    const newPermissions=role.functions.filter(value=>added(value.signature));
    assert.equal(newPermissions.length,8);
    for(const fn of newPermissions)assert.equal(fn.execute,
      role.role==='service_role'&&fn.signature.startsWith('public.'),'new RPC authority is server-only');
  }
}

const prerequisite=readRetained('execution-prerequisite.sql');
function begin(readOnly){return `BEGIN ISOLATION LEVEL READ COMMITTED${readOnly?' READ ONLY':''};
SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL statement_timeout='25s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='30s';
${prerequisite}`;}
function guard(expected,message){return `DO $featured_management_guard$ DECLARE observed text; BEGIN
 SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') INTO observed FROM (
${bare('catalog-query.sql')}
 ) q;
 IF observed IS DISTINCT FROM '${expected}' THEN
  RAISE EXCEPTION '${message}' USING ERRCODE='55000'; END IF;
END; $featured_management_guard$;
`;}
function receipt(stage,before,after){return `WITH observed AS (
 SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') digest FROM (
${bare('catalog-query.sql')}
 ) q
), state AS (SELECT digest,CASE WHEN digest='${before}' THEN 'before'
 WHEN digest='${after}' THEN 'after' ELSE 'unknown' END state FROM observed)
SELECT jsonb_build_object('format','selqiro-profile-news-release-v1',
 'run_nonce','__RUN_NONCE__','stage','${stage}','state',state,
 'recognized',state IN('before','after'),'news_verified',state='after','authority_verified',state='after',
 'read_only',${stage!=='apply'},'baseline_sha256','${before}',
 'installed_sha256',CASE WHEN state='before' THEN NULL ELSE digest END) AS result FROM state;
`;}
export function renderPhases(before,after){
  return {
    preflight:begin(true)+receipt('preflight',before,after)+'ROLLBACK;\n',
    apply:begin(false)+`DO $featured_management_lock$ BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-featured-management-release-v1',0));
END; $featured_management_lock$;
`+guard(before,'FEATURED_MANAGEMENT_INSTALLATION_BASELINE_CHANGED')+'\n'+modules.map(read).join('\n')+'\n'
      +guard(after,'FEATURED_MANAGEMENT_INSTALLATION_VERIFICATION_FAILED')+"NOTIFY pgrst, 'reload schema';\n"
      +receipt('apply',before,after)+'COMMIT;\n',
    verify:begin(true)+receipt('verify',before,after)+'ROLLBACK;\n',
  };
}

export async function build(){
  const db=await createNativeDatabase();
  try{
    await prepareReleaseFixture(db);
    assert.equal(read('catalog-query.sql'),
      'WITH featured_catalog AS (\n'+readRetained('catalog-query.sql').trim().replace(/;$/,'')+
      '\n), management_dependencies AS (\n'+bare('dependency-query.sql')+
      '\n) SELECT jsonb_build_object(\'retained\',featured_catalog.result,\'management_dependencies\',management_dependencies.result) AS result\n FROM featured_catalog,management_dependencies;\n',
      'aggregate preserves the exact installed featured query');
    const existing=JSON.parse(readRetained('after-catalog.json'));
    assert.equal(await pgHash(db,existing),installed,'accepted installed production catalog');
    assert.equal(JSON.parse(readRetained('expected-contract.json')).installed_sha256,installed);
    const nativeBefore=await catalog(db),dependencies=expectedManagementDependencies();
    assertCanonicalCryptoDependencies(nativeBefore.retained.dependencies,JSON.parse(readRetained('dependency-contract.json')));
    assert.deepEqual(nativeBefore.retained.featured,existing.featured,'new release starts from exact installed featured objects');
    assert.deepEqual(nativeBefore.management_dependencies,dependencies,'new native dependency metadata matches reviewed source pins');
    const before={retained:existing,management_dependencies:dependencies};
    for(const file of modules)await db.exec(read(file));
    const nativeAfter=await catalog(db);
    assertRetainedAuthority(nativeBefore.retained,nativeAfter.retained);
    assert.deepEqual(nativeAfter.management_dependencies,nativeBefore.management_dependencies);
    const after={retained:{dependencies:existing.dependencies,featured:nativeAfter.retained.featured},management_dependencies:dependencies};
    const beforeHash=await pgHash(db,before),afterHash=await pgHash(db,after);
    const phases=renderPhases(beforeHash,afterHash);
    for(const [name,value] of Object.entries(phases)){
      assert.equal(value.split('__RUN_NONCE__').length,2);
      fs.writeFileSync(path.join(dir,name+'.sql'),value);
    }
    fs.writeFileSync(path.join(dir,'execution-prerequisite.sql'),prerequisite);
    for(const [name,value] of [['before-catalog.json',before],['after-catalog.json',after]])
      fs.writeFileSync(path.join(dir,name),JSON.stringify(value,null,2)+'\n');
    const sourceFiles=[...modules,'dependency-contract.json','dependency-query.sql','catalog-query.sql','execution-prerequisite.sql'];
    const retainedFiles=[...retainedModules,'after-catalog.json','catalog-query.sql','expected-contract.json','dependency-contract.json','execution-prerequisite.sql'];
    const contract={
      format:'selqiro-profile-news-release-contract-v1',source_base_commit:base,
      baseline_sha256:beforeHash,installed_sha256:afterHash,retained_featured_installed_sha256:installed,
      sql_sha256:Object.fromEntries(Object.keys(phases).map(name=>[name+'.sql',digest(read(name+'.sql'))])),
      source_sha256:Object.fromEntries(sourceFiles.map(file=>[file,digest(read(file))])),
      retained_source_sha256:Object.fromEntries(retainedFiles.map(file=>['supabase/releases/featured-discovery-v1/'+file,digest(readRetained(file))])),
      receipt_keys:['format','run_nonce','stage','state','recognized','news_verified','authority_verified','read_only','baseline_sha256','installed_sha256'],
      receipt_protocol_note:'The retained news_verified slot verifies the full installed featured catalog plus the additive owner-management wrappers and dependencies.',
      catalog_source:'Exact accepted installed featured catalog plus separately pinned existing identity/source/account columns and the accepted account-lock helper. New wrapper metadata captured on isolated native PostgreSQL. Hosted metadata is checked before any write.',
      activation:'No activation during install. Explicit administrator free TEST grant/revoke for own active-profile published offers only; no paid activation or role provisioning.',
      installer_deletes_user_content:false,new_provider_resources:false,
      application_reads_use:'Discovery retains viewer JWT. Management API verifies Bearer user and same-origin action, then uses server-only wrappers; no browser service key.',
      builder_sha256:digest(fs.readFileSync(fileURLToPath(import.meta.url))),
    };
    fs.writeFileSync(path.join(dir,'expected-contract.json'),JSON.stringify(contract,null,2)+'\n');
    console.log(JSON.stringify({baseline_sha256:beforeHash,installed_sha256:afterHash,
      retained_installed_sha256:installed,new_functions:8,new_tables:0}));
  }finally{await db.close();}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await build();
