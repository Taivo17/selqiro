import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath, pathToFileURL} from 'node:url';

const out = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(process.env.SELQIRO_POLICY_AUDIT_WORKSPACE || path.join(out, '../..'));
const repo = path.join(root, 'selqiro');
const modulePath = process.env.SELQIRO_POLICY_PGLITE_PATH || path.join(root, 'source-gate-audit/runtime/node_modules/@electric-sql/pglite/dist/index.js');
const {PGlite} = await import(pathToFileURL(modulePath).href);
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const read = file => fs.readFileSync(path.join(repo, file), 'utf8');
const reportFile = 'upload/selqiro-pildisaatmise-kontroll-20261210-raport-20261210-102239Z-287da7b5ac0b.json';
const logsFile = 'upload/selqiro-pildilogide-jatk-20261210-raport-20261210-105632Z-422593f99487.json';
const raw = fs.readFileSync(path.join(root, reportFile)), rawLogs = fs.readFileSync(path.join(root, logsFile));
assert.equal(sha(raw), '6f81e3d281c057bcdd3bf36ba047ce4b5e0ca408b453bd425b1b374d5e2ae284');
assert.equal(sha(rawLogs), 'f8ca915566c9ac984255b666a2d6c10243fe25e33741f831df73c331214492d8');
const observed = JSON.parse(raw).observation.database.result;
const logs = JSON.parse(rawLogs).observation.logs.result;
const baseline = 'supabase/migrations/20260722173530_baseline_20260722.sql';
const showcase = 'supabase/migrations/20260723173859_add_product_showcase_image_foundation.sql';
const showcaseUpload = 'supabase/migrations/20260729183000_add_product_showcase_delete_rpcs.sql';
const service = 'supabase/migrations/20260805123000_add_service_image_foundation.sql';
const source = 'supabase/releases/listing-publication-hosted-preview-v1/50_storage_authority.sql';
const retirement = 'supabase/releases/legacy-v1-retirement-v1/changes.sql';
const account = 'supabase/releases/account-message-media-fence-v1/write-helpers.sql';
const messaging = 'supabase/repairs/20261030_messaging_restore/changes.sql';
const obsolete = ['Participants can upload message images', 'Participants can view message images'];
const origin = {};
for (const name of ['Anyone can view listing images', 'Identity media public read', ...obsolete,
  'Users can delete their own listing images', 'Users can update their own listing images', 'Users can upload listing images',
  'Users delete own identity media', 'Users update own identity media', 'Users upload own identity media']) origin[name] = baseline;
for (const name of ['Users can list active product showcase images', 'Users can delete active product showcase images']) origin[name] = showcase;
origin['Users can upload active product showcase images'] = showcaseUpload;
for (const name of ['Users can upload draft service images', 'Users can list draft service images', 'Users can delete draft service images']) origin[name] = service;
for (const name of ['listing_hosted_multipart_operation_fence', 'listing_hosted_multipart_source_part']) origin[name] = source;
for (const name of ['legacy_messages_retired_v1', 'legacy_messages_bucket_retired_v1', 'legacy_media_insert_retired_v1',
  'legacy_media_update_retired_v1', 'legacy_media_delete_retired_v1']) origin[name] = retirement;
for (const name of ['message_legacy_account_insert_v1', 'message_legacy_account_update_v1']) origin[name] = account;
origin.message_attachments_v2_server_only = messaging;
assert.deepEqual(Object.keys(origin).sort(), observed.storage_policies.map(p => p.name).sort());
const escaped = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const definitions = observed.storage_policies.map(p => {
  const file = origin[p.name], text = read(file);
  const found = text.match(new RegExp('CREATE\\s+POLICY\\s+(?:"' + escaped(p.name) + '"|' + escaped(p.name) + ')\\s[\\s\\S]*?;', 'i'));
  assert(found, p.name);
  return {...p, source: file, source_sha256: sha(text), statement: found[0]};
});

// Every policy expression is exact; only schema/table shape and called helper
// implementations below are synthetic. The SOURCE shim deliberately allows the
// narrow fixture path so a different policy's table privilege can be isolated.
const setup = `
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
CREATE SCHEMA auth; CREATE SCHEMA storage;
GRANT USAGE ON SCHEMA public,auth,storage TO anon,authenticated,service_role;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$SELECT '00000000-0000-4000-8000-000000000001'::uuid$$;
CREATE FUNCTION storage.foldername(text) RETURNS text[] LANGUAGE sql IMMUTABLE AS $$SELECT string_to_array($1,'/')$$;
CREATE FUNCTION public.can_manage_product_showcase_storage_v2(text) RETURNS boolean LANGUAGE sql AS $$SELECT false$$;
CREATE FUNCTION public.can_upload_product_showcase_storage_v2(text) RETURNS boolean LANGUAGE sql AS $$SELECT false$$;
CREATE FUNCTION public.can_manage_service_storage_v2(text) RETURNS boolean LANGUAGE sql AS $$SELECT false$$;
CREATE FUNCTION public.message_photo_write_available_v1(text) RETURNS boolean LANGUAGE sql AS $$SELECT true$$;
CREATE FUNCTION public.listing_source_part_allowed_hosted_v1(text,text) RETURNS boolean LANGUAGE sql AS $$
 SELECT current_setting('fixture.source_gate',true)='allow' AND $1='listing-publication-private'
   AND $2 LIKE 'v1/%/source.upload'$$;
CREATE FUNCTION public.archive_conversation_if_all_deleted(bigint) RETURNS void LANGUAGE sql AS $$SELECT$$;
CREATE FUNCTION public.restore_conversation_for_participants(bigint) RETURNS void LANGUAGE sql AS $$SELECT$$;
CREATE TABLE public.messages(id bigint); CREATE TABLE public.conversations(id bigint);
CREATE TABLE public.conversation_participants(conversation_id bigint,user_id uuid);
CREATE TABLE storage.buckets(id text PRIMARY KEY);
CREATE TABLE storage.objects(id bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,bucket_id text,name text,owner uuid,
 metadata jsonb,version text, UNIQUE(bucket_id,name));
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
ALTER TABLE storage.buckets ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE,DELETE ON storage.objects TO anon,authenticated,service_role;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.messages,public.conversations,public.conversation_participants TO authenticated;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA storage TO anon,authenticated,service_role;
INSERT INTO public.conversation_participants VALUES(42,'00000000-0000-4000-8000-000000000001');
INSERT INTO storage.buckets VALUES('listing-publication-private'),('messages');
INSERT INTO storage.objects(bucket_id,name,owner,metadata,version) VALUES
 ('listing-publication-private','v1/existing/source.upload','00000000-0000-4000-8000-000000000001','{}','initial'),
 ('messages','42/existing.jpg','00000000-0000-4000-8000-000000000001','{}','initial');
SELECT set_config('fixture.source_gate','allow',false);
`;
const beforeRetirement = definitions.filter(p => p.source !== retirement);
const fixture = '-- SYNTHETIC SCHEMA / HELPERS; exact production policy expressions follow.\n' + setup
  + '\n' + beforeRetirement.map(p => '-- ' + p.source + '\n' + p.statement).join('\n\n');
fs.writeFileSync(path.join(out, 'fixture.sql'), fixture + '\n');
fs.writeFileSync(path.join(out, 'retirement-exact.sql'), read(retirement));
fs.writeFileSync(path.join(out, 'obsolete-policies-exact.sql'), definitions.filter(p => obsolete.includes(p.name))
  .map(p => '-- ' + p.source + '\n' + p.statement).join('\n\n') + '\n');

const catalogSql = `SELECT polname AS name,polrelid::regclass::text relation,polcmd command,polpermissive permissive,
 ARRAY(SELECT CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END FROM unnest(polroles) x ORDER BY 1) roles,
 pg_get_expr(polqual,polrelid) AS using_expression,pg_get_expr(polwithcheck,polrelid) AS check_expression
 FROM pg_policy WHERE polrelid IN('storage.objects'::regclass,'storage.buckets'::regclass) ORDER BY polname`;
const canonical = p => ({name:p.name,relation:p.relation,command:p.command,permissive:p.permissive,roles:p.roles,
  using_sha256:p.using_expression === null ? null : sha(p.using_expression),
  check_sha256:p.check_expression === null ? null : sha(p.check_expression)});
const db = await PGlite.create();
const result = {format:'selqiro-legacy-storage-policy-regression-v1',main:'46a5e53a4d56ce2026c765319263c3a54200f593',
  pglite:'0.3.14',production_contacted:false,production_modified:false,
  provider_statement_shape:'INSERT INTO storage.objects (...) VALUES (...) ON CONFLICT(name,bucket_id) DO UPDATE SET ... RETURNING *; synthetic row/columns, actual PostgreSQL INSERT+UPDATE+SELECT permissions',
  evidence:{database_report:{path:reportFile,sha256:sha(raw),bytes:raw.length,observed_at:observed.observed_at},
    logs_report:{path:logsFile,sha256:sha(rawLogs),bytes:rawLogs.length,rows:logs.rows},
    earlier_gate_audit:{path:'source-gate-audit/audit-result.json',sha256:sha(fs.readFileSync(path.join(root,'source-gate-audit/audit-result.json')))},
    source_gate_metadata:observed.gate_functions.find(f=>f.signature==='public.listing_source_part_allowed_hosted_v1(text,text)')},
  cases:[],policy_inventory:[],dependency_inventory:[],dropped_policies:obsolete,
  boundaries:['All 26 current Storage policy expressions, roles, commands and permissiveness must match recorded production hashes.',
    'PostgreSQL table-privilege and RLS behavior is real inside PGlite; Auth, SOURCE gate and other helper implementations are synthetic shims.',
    'No real HTTP upload, JWT/signature, provider operation or current production ACL query is performed.',
    'The recent source-ledger snapshot is not the historical database state of the two failed PUT requests.',
    'The fixture proves an independently sufficient catalog regression, not completion of a production repair or upload.']};
const role = name => db.exec('SET ROLE '+name);
async function exercise(stage,label,sql,{actor='authenticated',error=null,rows=null}={}) {
  await role(actor); let outcome;
  try {const response=await db.query(sql);outcome={ok:true,rows:response.rows};}
  catch(e){outcome={ok:false,code:e.code,message:e.message};}
  finally{await db.exec('RESET ROLE');}
  if(error) {assert.equal(outcome.ok,false,label);assert.equal(outcome.code,error,label);}
  else {assert.equal(outcome.ok,true,JSON.stringify({label,outcome}));if(rows!==null)assert.equal(outcome.rows.length,rows,label);}
  result.cases.push({stage,label,actor,sql,...outcome}); return outcome;
}
const insert = (bucket,name,upsert=false) => `INSERT INTO storage.objects(bucket_id,name,owner,metadata,version)
 VALUES('${bucket}','${name}','00000000-0000-4000-8000-000000000001','{"fixture":true}','updated')`
 +(upsert?' ON CONFLICT(name,bucket_id) DO UPDATE SET owner=EXCLUDED.owner,metadata=EXCLUDED.metadata,version=EXCLUDED.version':'')
 +' RETURNING *';
const select = bucket => `SELECT bucket_id,name FROM storage.objects WHERE bucket_id='${bucket}' ORDER BY name`;
try {
  await db.exec(fixture); result.postgres=(await db.query('SELECT version() AS version')).rows[0].version;
  await exercise('before_retirement','SOURCE insert returning',insert('listing-publication-private','v1/before-new/source.upload'),{rows:1});
  await exercise('before_retirement','SOURCE conflict update returning',insert('listing-publication-private','v1/existing/source.upload',true),{rows:1});
  await exercise('before_retirement','SOURCE SELECT',select('listing-publication-private'),{rows:2});
  await exercise('before_retirement','Legacy message read was allowed',select('messages'),{rows:1});
  await db.exec(read(retirement));
  await db.exec('SET search_path=pg_catalog,pg_temp');
  const catalog=(await db.query(catalogSql)).rows;
  assert.equal(catalog.length,observed.storage_policies.length);
  for(const p of catalog){const expected=observed.storage_policies.find(x=>x.name===p.name);assert.deepEqual(canonical(p),expected,p.name);
    result.policy_inventory.push({...definitions.find(x=>x.name===p.name),using_expression:p.using_expression,check_expression:p.check_expression,matches_observed:true});}
  result.dependency_inventory=(await db.query(`SELECT p.polname AS policy,d.refclassid::regclass::text AS class,
   CASE WHEN d.refclassid='pg_class'::regclass THEN d.refobjid::regclass::text
    WHEN d.refclassid='pg_proc'::regclass THEN d.refobjid::regprocedure::text ELSE d.refobjid::text END AS dependency
   FROM pg_depend d JOIN pg_policy p ON d.classid='pg_policy'::regclass AND d.objid=p.oid
   WHERE p.polrelid IN('storage.objects'::regclass,'storage.buckets'::regclass)
   AND d.refclassid IN('pg_class'::regclass,'pg_proc'::regclass)
   GROUP BY p.polname,d.refclassid,d.refobjid ORDER BY p.polname,class,dependency`)).rows;
  const revokedRelations=['public.messages','public.conversations','public.conversation_participants'];
  result.direct_revoked_relation_dependencies=result.dependency_inventory.filter(d=>d.class==='pg_class'&&revokedRelations.includes(d.dependency));
  assert.deepEqual(result.direct_revoked_relation_dependencies.map(d=>d.policy).sort(),obsolete.slice().sort());
  for(const [label,sql] of [
    ['SOURCE insert returning',insert('listing-publication-private','v1/after-new/source.upload')],
    ['SOURCE upsert new returning',insert('listing-publication-private','v1/after-upsert/source.upload',true)],
    ['SOURCE conflict update returning',insert('listing-publication-private','v1/existing/source.upload',true)],
    ['SOURCE SELECT',select('listing-publication-private')]]){
    const outcome=await exercise('after_retirement',label,sql,{error:'42501'});
    assert.equal(outcome.message,'permission denied for table conversation_participants');
  }
  await db.exec('DROP POLICY "Participants can upload message images" ON storage.objects');
  await exercise('only_insert_policy_removed','SELECT dependency still breaks provider upsert returning',
    insert('listing-publication-private','v1/existing/source.upload',true),{error:'42501'});
  await db.exec('DROP POLICY "Participants can view message images" ON storage.objects');
  const after=(await db.query(catalogSql)).rows.map(canonical);
  assert.deepEqual(after,catalog.filter(p=>!obsolete.includes(p.name)).map(canonical));
  result.surviving_policy_catalog_unchanged=true;
  for(const [label,sql] of [
    ['SOURCE insert returning',insert('listing-publication-private','v1/fixed-new/source.upload')],
    ['SOURCE upsert new returning',insert('listing-publication-private','v1/fixed-upsert/source.upload',true)],
    ['SOURCE conflict update returning',insert('listing-publication-private','v1/existing/source.upload',true)]])
    await exercise('both_obsolete_policies_removed',label,sql,{rows:1});
  await exercise('both_obsolete_policies_removed','SOURCE SELECT',select('listing-publication-private'),{rows:4});
  for(const actor of ['authenticated','anon']){
    await exercise('both_obsolete_policies_removed','Legacy message SELECT remains closed',select('messages'),{actor,rows:0});
    await exercise('both_obsolete_policies_removed','Legacy message INSERT remains closed',insert('messages','42/new.jpg'),{actor,error:'42501'});
    await exercise('both_obsolete_policies_removed','Legacy message conflict upsert remains closed',insert('messages','42/existing.jpg',true),{actor,error:'42501'});
  }
  await db.exec("SELECT set_config('fixture.source_gate','deny',false)");
  await exercise('gate_refuses','SOURCE INSERT stays closed when its own gate refuses',insert('listing-publication-private','v1/denied/source.upload'),{error:'42501'});
  await exercise('gate_refuses','SOURCE SELECT stays closed when its own gate refuses',select('listing-publication-private'),{rows:0});
  result.revoked_privileges_preserved=(await db.query(`SELECT name,
    has_table_privilege('authenticated',name,'SELECT') AS authenticated_select,
    has_table_privilege('authenticated',name,'INSERT,UPDATE,DELETE') AS authenticated_dml,
    has_any_column_privilege('authenticated',name,'SELECT,INSERT,UPDATE,REFERENCES') AS authenticated_any_column,
    has_table_privilege('anon',name,'SELECT,INSERT,UPDATE,DELETE') AS anon_access
    FROM unnest(ARRAY['public.messages','public.conversations','public.conversation_participants']) name`)).rows;
  assert(result.revoked_privileges_preserved.every(x=>!x.authenticated_select&&!x.authenticated_dml&&!x.authenticated_any_column&&!x.anon_access));
  result.passed=true;
} catch(e) {result.passed=false;result.failure={code:e.code??null,message:e.message};process.exitCode=1;}
finally {await db.close();result.inputs={script_sha256:sha(fs.readFileSync(fileURLToPath(import.meta.url))),fixture_sha256:sha(fixture+'\n'),
 retirement_sha256:sha(read(retirement)),package_lock_sha256:sha(fs.readFileSync(path.join(root,'source-gate-audit/runtime/package-lock.json')))};
 fs.writeFileSync(path.join(out,'proof.json'),JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({passed:result.passed,cases:result.cases.length,policies:result.policy_inventory.length,
   direct_revoked_relation_dependencies:result.direct_revoked_relation_dependencies,failure:result.failure??null}));}
