// Reproducible SQL artifact builder. The database is disposable/native/local.
// Existing authority pins come from accepted repository contracts, never from
// synthetic fixture functions or an unreviewed hosted catalog observation.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createNativeDatabase} from '../featured-discovery-v1/native-runtime.mjs';
import {setup as discoverySetup,declaration,root} from '../discovery-location-v1/fixture.mjs';

export const dir=path.join(root,'supabase/releases/featured-discovery-v1');
export const modules=['00_schema.sql','01_readers.sql','02_test_activation.sql','03_impressions.sql'];
export const read=file=>fs.readFileSync(path.join(dir,file),'utf8');
export const digest=value=>crypto.createHash('sha256').update(value).digest('hex');
export const bare=file=>read(file).trim().replace(/;$/,'');
export async function prepareReleaseFixture(db){
 await discoverySetup(db);
 await db.exec(`ALTER TABLE public.profiles ADD COLUMN active_identity_id uuid;
  ALTER TABLE public.horse_offers ADD COLUMN published_at timestamptz;
  CREATE TABLE public.admin_users(user_id uuid PRIMARY KEY,is_active boolean NOT NULL);
  CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $$SELECT current_setting('fixture.role',true)$$;
  CREATE SCHEMA extensions;CREATE EXTENSION pgcrypto WITH SCHEMA extensions;`);
 for(const name of ['discovery_private.refresh','discovery_private.search'])
  await db.exec(declaration('supabase/repairs/20261210_discovery_publication_order/changes.sql',name));
 await db.exec('SET search_path=pg_catalog');
}
export const catalog=async db=>(await db.query(read('catalog-query.sql'))).rows[0].result;
export const pgHash=async(db,value)=>(await db.query("SELECT encode(sha256(convert_to($1::jsonb::text,'UTF8')),'hex') hash",[value])).rows[0].hash;

export function assertCanonicalCryptoDependencies(dependencies,contract){
 const expected=contract.functions.filter(value=>value.signature.startsWith('extensions.'));
 assert.deepEqual(expected.map(value=>value.signature),[
  'extensions.gen_random_bytes(integer)',
  'extensions.hmac(bytea,bytea,text)',
  'extensions.hmac(text,text,text)',
 ],'the reviewed contract must pin both standard HMAC overloads');
 assert(expected.every(value=>value.owner==='postgres'&&/^[0-9a-f]{64}$/.test(value.definition_sha256)));
 assert.deepEqual(dependencies.functions.filter(value=>value.signature.startsWith('extensions.')),expected,
  'native pgcrypto definitions and owners must match reviewed pins before fixture adaptation');
 assert.deepEqual(contract.unexpected_overloads,[],'the contract must not permit undeclared overloads');
 assert.deepEqual(dependencies.unexpected_overloads,contract.unexpected_overloads,
  'undeclared same-name overloads must fail before fixture adaptation');
}

const prerequisite=`DO $featured_authority$
BEGIN
 IF current_user<>'postgres' OR NOT has_database_privilege(current_user,current_database(),'CREATE')
  OR NOT has_schema_privilege(current_user,'public','CREATE')
  OR EXISTS(SELECT 1 FROM pg_roles WHERE rolname IN('anon','authenticated','service_role')
   AND (rolsuper OR rolcreaterole OR pg_has_role(oid,'postgres','MEMBER')))
  OR NOT EXISTS(SELECT 1 FROM pg_extension e JOIN pg_namespace n ON n.oid=e.extnamespace
   WHERE e.extname='pgcrypto' AND e.extversion='1.3' AND n.nspname='extensions') THEN
  RAISE EXCEPTION 'FEATURED_INSTALLER_AUTHORITY_REQUIRED' USING ERRCODE='42501'; END IF;
END;
$featured_authority$;
`;
function begin(readOnly){return `BEGIN ISOLATION LEVEL READ COMMITTED${readOnly?' READ ONLY':''};
SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL statement_timeout='25s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='30s';
${prerequisite}`;}
function guard(expected,message){return `DO $featured_guard$ DECLARE observed text; BEGIN
 SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') INTO observed FROM (
${bare('catalog-query.sql')}
 ) q;
 IF observed IS DISTINCT FROM '${expected}' THEN
  RAISE EXCEPTION '${message}' USING ERRCODE='55000'; END IF;
END; $featured_guard$;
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
  apply:begin(false)+`DO $featured_lock$ BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-featured-discovery-release-v1',0));
END; $featured_lock$;
`+guard(before,'FEATURED_INSTALLATION_BASELINE_CHANGED')+'\n'+modules.map(read).join('\n')+'\n'
   +guard(after,'FEATURED_INSTALLATION_VERIFICATION_FAILED')+"NOTIFY pgrst, 'reload schema';\n"
   +receipt('apply',before,after)+'COMMIT;\n',
  verify:begin(true)+receipt('verify',before,after)+'ROLLBACK;\n',
 };
}

export async function build(){
 const db=await createNativeDatabase();
 try{
  await prepareReleaseFixture(db);
  const nativeBefore=await catalog(db),dep=JSON.parse(read('dependency-contract.json'));
  assertCanonicalCryptoDependencies(nativeBefore.dependencies,dep);
  const expectedDependencies={functions:dep.functions,columns:dep.columns,unexpected_overloads:dep.unexpected_overloads};
  const before={dependencies:expectedDependencies,featured:nativeBefore.featured};
  for(const file of modules)await db.exec(read(file));
  const nativeAfter=await catalog(db),after={dependencies:expectedDependencies,featured:nativeAfter.featured};
  const beforeHash=await pgHash(db,before),afterHash=await pgHash(db,after);
  const phases=renderPhases(beforeHash,afterHash);
  for(const [name,value] of Object.entries(phases)){
   assert.equal(value.split('__RUN_NONCE__').length,2);
   fs.writeFileSync(path.join(dir,name+'.sql'),value);
  }
  fs.writeFileSync(path.join(dir,'execution-prerequisite.sql'),prerequisite);
  for(const [name,value] of [['before-catalog.json',before],['after-catalog.json',after]])
   fs.writeFileSync(path.join(dir,name),JSON.stringify(value,null,2)+'\n');
  const sourceFiles=[...modules,'dependency-contract.json','dependency-query.sql','new-catalog-query.sql','catalog-query.sql','execution-prerequisite.sql'];
  const contract={format:'selqiro-profile-news-release-contract-v1',baseline_sha256:beforeHash,installed_sha256:afterHash,
   source_base_commit:'c426919748203893aabf7317069625748aba5f9f',
   sql_sha256:Object.fromEntries(Object.keys(phases).map(name=>[name+'.sql',digest(read(name+'.sql'))])),
   source_sha256:Object.fromEntries(sourceFiles.map(file=>[file,digest(read(file))])),
   receipt_keys:['format','run_nonce','stage','state','recognized','news_verified','authority_verified','read_only','baseline_sha256','installed_sha256'],
   receipt_protocol_note:'The retained guarded installer calls its verification slot news_verified. Here it verifies the complete featured-discovery catalog, not News behavior.',
   catalog_source:'Existing dependency definition/owner pins from accepted repository contracts; new target metadata and canonical pgcrypto1.3 functions independently captured on isolated native PostgreSQL17.6. Hosted metadata is checked before any write.',
   activation:'Explicit audited administrative TEST grants only. Empty entitlement table on install; no paid activation or price/duration defaults.',
   installer_deletes_user_content:false,new_provider_resources:false,
   application_reads_use:'Captured browser/viewer JWT and public API key; no service-role discovery path.',
   builder_sha256:digest(fs.readFileSync(fileURLToPath(import.meta.url))),
  };
  fs.writeFileSync(path.join(dir,'expected-contract.json'),JSON.stringify(contract,null,2)+'\n');
  console.log(JSON.stringify({baseline_sha256:beforeHash,installed_sha256:afterHash,modules:modules.length,
   new_functions:after.featured.functions.length,new_tables:after.featured.relations.length}));
 }finally{await db.close();}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await build();
