// Focused local PostgreSQL 17.6 diagnostic checks. No feature suite or live calls.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const require=createRequire(import.meta.url), here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'../..'), diagnostic=path.join(root,'supabase/diagnostics/profile-announcements-preflight-v1');
const runtime=process.env.PROFILE_ANNOUNCEMENTS_PG_RUNTIME || '/workspace/scratch/de90fa9e1734/work/test-runtime/node_modules';
const native=path.join(runtime,'@embedded-postgres/linux-x64/native/bin'), {Client}=require(path.join(runtime,'pg'));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'profile-announcements-preflight-diagnostic-'));
fs.chmodSync(dir,0o700);
const port=26459, clients=[];let started=false;
const checks=[], samples={};
const command=(bin,args)=>{const r=spawnSync(path.join(native,bin),args,{encoding:'utf8',timeout:30000,maxBuffer:2e6});assert.ifError(r.error);assert.equal(r.status,0,r.stderr+'\n'+r.stdout);return r;};
const connect=async(user='postgres')=>{const c=new Client({host:'127.0.0.1',port,user,database:'postgres',connectionTimeoutMillis:3000,query_timeout:25000});await c.connect();clients.push(c);return c;};
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const digest=value=>crypto.createHash('sha256').update(value).digest('hex');
const template=fs.readFileSync(path.join(diagnostic,'diagnostic.sql'),'utf8');
const contract=JSON.parse(fs.readFileSync(path.join(diagnostic,'expected-contract.json')));
const nonce='a'.repeat(32);
const exactKeys=(value,keys)=>assert.deepEqual(Object.keys(value).sort(),[...keys].sort());
const originalAuthority=template.split('$original_authority$')[1];
const originalObservation=template.split('$original_observation$')[1];
assert.equal(digest(template),contract.sql_sha256);assert.equal(Buffer.byteLength(template),contract.sql_bytes);
assert.equal(digest(read('supabase/releases/profile-announcements-v1/preflight.sql')),contract.source.preflight_sha256);
assert.equal(digest(originalAuthority),contract.source.authority_sha256);
assert.equal(digest(originalObservation),contract.source.observation_sha256);
assert.equal(template.split('$original_authority$').length,3);assert.equal(template.split('$original_observation$').length,3);
assert(template.startsWith('-- One read-only diagnostic'));
assert(template.includes('BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;'));
assert(template.endsWith('ROLLBACK;\n'));
assert.equal(template.match(/__RUN_NONCE__/g).length,3);
checks.push('diagnostic binds exact released preflight, authority, observation and manifest source pins');

function parsed(value) {
 exactKeys(value,contract.result_keys);assert.equal(value.format,contract.result_format);assert.equal(value.run_nonce,nonce);
 assert.equal(value.read_only,true);assert.deepEqual(value.source,contract.source);assert.deepEqual(value.expected,contract.expected);
 assert.equal(value.authority_checks.length,16);
 assert.deepEqual(value.authority_checks.map(row=>row.name),contract.authority_checks);
 for(const row of value.authority_checks){exactKeys(row,['name','value','sqlstate']);assert(row.value===null||typeof row.value==='boolean');
  assert(row.sqlstate===null||/^[0-9A-Z]{5}$/.test(row.sqlstate));assert.equal(row.value===null,row.sqlstate!==null);}
 for(const key of ['authority','observation']) {
  const row=value[key];exactKeys(row,key==='authority'?['ok','sqlstate','marker']:['ok','sqlstate','marker','value']);
  assert.equal(typeof row.ok,'boolean');assert.equal(row.ok,row.sqlstate===null);
  assert(row.sqlstate===null||/^[0-9A-Z]{5}$/.test(row.sqlstate));
  if(row.marker!==null)assert.equal(contract.markers[row.marker],row.sqlstate);
  if(row.ok)assert.equal(row.marker,null);
 }
 if(value.observation.ok){const v=value.observation.value;exactKeys(v,['baseline','installed','absent','namespace_occupied']);
  assert(/^[0-9a-f]{64}$/.test(v.baseline));assert(/^[0-9a-f]{64}$/.test(v.installed));
  assert.equal(typeof v.absent,'boolean');assert.equal(typeof v.namespace_occupied,'boolean');
  const state=v.baseline===contract.expected.baseline_sha256 && v.absent && !v.namespace_occupied?'before'
   :v.baseline===contract.expected.baseline_sha256 && v.installed===contract.expected.installed_sha256?'after':'unknown';
  assert.equal(value.catalog_state,state);
 }else {assert.equal(value.observation.value,null);assert.equal(value.catalog_state,null);}
 assert(Buffer.byteLength(JSON.stringify(value))<contract.output_max_bytes);
 assert(!JSON.stringify(value).includes('DO_NOT_EXPORT_THIS_TEXT'));
 return value;
}
async function query(db,sql=template) {
 const result=await db.query(sql.replaceAll('__RUN_NONCE__',nonce));
 const rows=(Array.isArray(result)?result:[result]).flatMap(row=>row.rows||[]).filter(row=>Object.hasOwn(row,'result'));
 assert.equal(rows.length,1);return parsed(rows[0].result);
}
const snapshotSql=`SELECT encode(sha256(convert_to(jsonb_build_object(
 'schemas',(SELECT jsonb_agg(jsonb_build_array(oid,nspname,nspowner,nspacl::text) ORDER BY oid) FROM pg_namespace),
 'relations',(SELECT jsonb_agg(jsonb_build_array(oid,relnamespace,relname,relowner,relacl::text,relrowsecurity,relforcerowsecurity) ORDER BY oid) FROM pg_class WHERE relnamespace IN(SELECT oid FROM pg_namespace WHERE nspname NOT LIKE 'pg_%' AND nspname<>'information_schema')),
 'routines',(SELECT jsonb_agg(jsonb_build_array(oid,pronamespace,proname,proowner,proacl::text,pg_get_functiondef(oid)) ORDER BY oid) FROM pg_proc WHERE prokind IN('f','p') AND pronamespace IN(SELECT oid FROM pg_namespace WHERE nspname NOT LIKE 'pg_%' AND nspname<>'information_schema')),
 'policies',(SELECT jsonb_agg(to_jsonb(p) ORDER BY oid) FROM pg_policy p),
 'memberships',(SELECT jsonb_agg(to_jsonb(m) ORDER BY roleid,member,grantor) FROM pg_auth_members m),
 'probe_rows',(SELECT count(*) FROM public.diagnostic_read_only_probe),
 'buckets',(SELECT jsonb_agg(to_jsonb(b) ORDER BY id) FROM storage.buckets b),
 'objects',(SELECT count(*) FROM storage.objects)
)::text,'UTF8')),'hex') AS digest`;
async function noEffects(db,sql=template){const before=(await db.query(snapshotSql)).rows[0].digest;const result=await query(db,sql);
 assert.equal((await db.query(snapshotSql)).rows[0].digest,before);assert.equal((await db.query('SHOW transaction_read_only')).rows[0].transaction_read_only,'off');
 assert([null,''].includes((await db.query("SELECT current_setting('selqiro.profile_announcements_preflight_diagnostic_v1',true) AS local_value")).rows[0].local_value));
 return result;}
function faultObservation(sql){assert.equal(template.split('$original_observation$').length,3);
 return template.replace('$original_observation$'+originalObservation+'$original_observation$','$original_observation$'+sql+'$original_observation$');}

try {
 command('initdb',['-D',dir+'/data','-U','fixture_bootstrap','-A','trust','--no-locale','--encoding=UTF8']);
 command('pg_ctl',['-D',dir+'/data','-l',dir+'/server.log','-o',"-k '' -h 127.0.0.1 -p "+port,'-w','start']);started=true;
 const bootstrap=await connect('fixture_bootstrap');
 await bootstrap.query('CREATE ROLE postgres LOGIN SUPERUSER BYPASSRLS CREATEDB CREATEROLE;ALTER DATABASE postgres OWNER TO postgres;');
 const db=await connect();
 // Reconstruct metadata only. None of the announcement feature/RPC tests run.
 await db.query(read('tests/profile-following-v1/sql-fixture.sql'));
 await db.query(read('supabase/releases/profile-following-v1/changes.sql'));
 await db.query(read('tests/profile-announcements-v1/sql/storage-fixture.sql'));
 await db.query("CREATE FUNCTION public.diagnostic_throw(p_message text,p_state text) RETURNS jsonb LANGUAGE plpgsql AS $fault$ BEGIN RAISE EXCEPTION USING MESSAGE=p_message,ERRCODE=p_state,DETAIL='DO_NOT_EXPORT_THIS_TEXT'; END; $fault$");
 await db.query('CREATE TABLE public.diagnostic_read_only_probe(value text);GRANT anon,authenticated,service_role TO postgres;ALTER ROLE postgres NOSUPERUSER BYPASSRLS CREATEROLE;');
 assert.equal((await db.query("SELECT rolsuper FROM pg_roles WHERE rolname='postgres'")).rows[0].rolsuper,false);
 samples.before=await noEffects(db);
 assert(samples.before.authority_checks.every(row=>row.value===true));assert.equal(samples.before.authority.ok,true);
 assert.equal(samples.before.observation.ok,true);assert.equal(samples.before.catalog_state,'before');
 checks.push('exact released authority and observation return one bounded before receipt in READ ONLY without persistent changes');

 await bootstrap.query('REVOKE supabase_storage_admin FROM postgres;GRANT USAGE ON SCHEMA storage TO postgres;GRANT SELECT ON storage.buckets,storage.objects TO postgres;');
 samples.storageAuthority=await noEffects(db);
 assert.deepEqual(samples.storageAuthority.authority,{ok:false,sqlstate:'42501',marker:'PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED'});
 assert.equal(samples.storageAuthority.authority_checks.find(row=>row.name==='storage_owner_role_usage').value,false);
 assert(samples.storageAuthority.authority_checks.filter(row=>row.name!=='storage_owner_role_usage').every(row=>row.value===true));
 assert.equal(samples.storageAuthority.observation.ok,true);assert.equal(samples.storageAuthority.catalog_state,'before');
 await bootstrap.query('GRANT supabase_storage_admin TO postgres;REVOKE USAGE ON SCHEMA storage FROM postgres;REVOKE SELECT ON storage.buckets,storage.objects FROM postgres;');
 checks.push('missing inherited Storage owner privilege is identified independently from readable matching catalog metadata');

 await db.query("UPDATE storage.buckets SET public=true WHERE id='listing-publication-private'");
 samples.catalogMismatch=await noEffects(db);
 assert.equal(samples.catalogMismatch.authority.ok,true);assert.equal(samples.catalogMismatch.observation.ok,true);
 assert.equal(samples.catalogMismatch.catalog_state,'unknown');assert.notEqual(samples.catalogMismatch.observation.value.baseline,contract.expected.baseline_sha256);
 await db.query("UPDATE storage.buckets SET public=false WHERE id='listing-publication-private'");
 checks.push('catalog mismatch exports observed hashes and unknown state instead of claiming the expected baseline');

 samples.sqlError=await noEffects(db,faultObservation("SELECT jsonb_build_object('unused',1/0) AS result"));
 assert.deepEqual(samples.sqlError.observation,{ok:false,sqlstate:'22012',marker:null,value:null});
 checks.push('runtime SQL failure is caught as a bounded SQLSTATE with no raw message or context');

 samples.readOnlyWrite=await noEffects(db,faultObservation("INSERT INTO public.diagnostic_read_only_probe(value) VALUES('DO_NOT_EXPORT_THIS_TEXT') RETURNING jsonb_build_object('written',true) AS result"));
 assert.deepEqual(samples.readOnlyWrite.observation,{ok:false,sqlstate:'25006',marker:null,value:null});
 assert.equal((await db.query('SELECT count(*)::int AS count FROM public.diagnostic_read_only_probe')).rows[0].count,0);
 samples.readOnlyDdl=await noEffects(db,faultObservation('CREATE TABLE public.diagnostic_forbidden_write(value text)'));
 assert.deepEqual(samples.readOnlyDdl.observation,{ok:false,sqlstate:'25006',marker:null,value:null});
 assert.equal((await db.query("SELECT to_regclass('public.diagnostic_forbidden_write') AS relation")).rows[0].relation,null);
 checks.push('READ ONLY rejects injected DML and DDL; rollback preserves rows, schema, tables, routines, policies and local settings');

 samples.rawError=await noEffects(db,faultObservation("SELECT public.diagnostic_throw('DO_NOT_EXPORT_THIS_TEXT','P0001') AS result"));
 assert.deepEqual(samples.rawError.observation,{ok:false,sqlstate:'P0001',marker:null,value:null});
 samples.markerMismatch=await noEffects(db,faultObservation("SELECT public.diagnostic_throw('PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED','P0001') AS result"));
 assert.deepEqual(samples.markerMismatch.observation,{ok:false,sqlstate:'P0001',marker:null,value:null});
 checks.push('raw exception text and a release marker paired with the wrong SQLSTATE are never exported');

 // Only this synthetic fault copy shortens the timer. Production retains 20s.
 samples.canceled=await noEffects(db,faultObservation("SELECT jsonb_build_object('unused',true) AS result FROM pg_sleep(0.5)").replace("SET LOCAL statement_timeout='20s';","SET LOCAL statement_timeout='100ms';"));
 assert.deepEqual(samples.canceled.observation,{ok:false,sqlstate:'57014',marker:null,value:null});
 checks.push('statement cancellation is caught explicitly as SQLSTATE 57014 and still rolls back cleanly');

 const proof={format:'selqiro-profile-announcements-preflight-diagnostic-tests-v1',postgres:(await db.query('SHOW server_version')).rows[0].server_version,
  fixture_only:true,live_requests:0,postgres_superuser:false,released_files_changed:false,synthetic_fault_injections:true,
  passed:true,check_count:checks.length,checks,sql_sha256:contract.sql_sha256,source:contract.source};
 fs.writeFileSync(path.join(here,'proof.json'),JSON.stringify(proof,null,2)+'\n');
 fs.writeFileSync(path.join(here,'receipts.json'),JSON.stringify(samples,null,2)+'\n');
 console.log(JSON.stringify(proof,null,2));
} finally {
 await Promise.allSettled(clients.map(client=>client.end()));
 if(started)command('pg_ctl',['-D',dir+'/data','-m','immediate','-w','stop']);
 assert(!fs.existsSync(dir+'/data/postmaster.pid'));console.log('Diagnostic fixture stopped: '+dir);
}
