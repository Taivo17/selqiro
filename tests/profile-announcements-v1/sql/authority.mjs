// Focused local PostgreSQL 17.6 execution-prerequisite regression.
// There is no Supautils binary in this fixture. Registered-setting parser cases
// explicitly substitute fixed metadata into a TEST COPY of the shared guard;
// they never claim to execute Supautils' native policy delegation hook.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const require=createRequire(import.meta.url), root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..');
const release=path.join(root,'supabase/releases/profile-announcements-v1');
const runtime=process.env.PROFILE_ANNOUNCEMENTS_PG_RUNTIME || '/workspace/scratch/de90fa9e1734/work/test-runtime/node_modules';
const native=path.join(runtime,'@embedded-postgres/linux-x64/native/bin'), {Client}=require(path.join(runtime,'pg'));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'profile-announcements-authority-'));fs.chmodSync(dir,0o700);
const port=26551,clients=[],checks=[],parserCases=[];let started=false;
const read=name=>fs.readFileSync(path.join(release,name),'utf8');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const quote=s=>"'"+s.replaceAll("'","''")+"'";
const command=(bin,args)=>{const p=spawnSync(path.join(native,bin),args,{encoding:'utf8',timeout:30000,maxBuffer:2e6});assert.ifError(p.error);assert.equal(p.status,0,p.stderr+'\n'+p.stdout);return p;};
const connect=async(user='postgres')=>{const c=new Client({host:'127.0.0.1',port,user,database:'postgres',connectionTimeoutMillis:3000,query_timeout:25000});await c.connect();clients.push(c);return c;};
const jsonQuery=async(db,sql)=>{const r=await db.query(sql),arr=Array.isArray(r)?r:[r],found=arr.flatMap(x=>x.rows||[]).filter(x=>Object.hasOwn(x,'result'));assert.equal(found.length,1);return found[0].result;};
const authority=read('execution-prerequisite.sql'), pins=JSON.parse(read('expected-contract.json'));
const registeredSelect="SELECT s.setting INTO storage_setting FROM pg_catalog.pg_settings s\n    WHERE s.name='supautils.policy_grants' AND s.context='sighup' AND s.vartype='string';";
assert.equal(authority.split(registeredSelect).length,2);
const parserFixture=({setting,name='supautils.policy_grants',context='sighup',vartype='string'})=>authority.replace(registeredSelect,
 "SELECT s.setting INTO storage_setting FROM (VALUES ("+[name,context,vartype,setting].map(quote).join(',')+")) AS s(name,context,vartype,setting)\n    WHERE s.name='supautils.policy_grants' AND s.context='sighup' AND s.vartype='string';");
const allowedParser=parserFixture({setting:'{"postgres":["storage.objects"]}'});
const wrapped=a=>"BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;SET LOCAL search_path=pg_catalog;SET LOCAL statement_timeout='20s';"+a+'ROLLBACK;';
const expectAuthority=async(db,sql)=>{await assert.rejects(db.query(sql),e=>e.code==='42501'&&e.message==='PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED');await db.query('ROLLBACK');};
const nonce='c'.repeat(32),stageSql=stage=>read(stage+'.sql').replaceAll('__RUN_NONCE__',nonce);
const beforePin='233e70ef68e580e698738efaab9c2bf7032fc511358912d8aef9df2f4e3d5c9f';
const afterPin='f5312f27117b9b347264ce7847c0f807465c82ac865e39c3df9e360d9942d08c';
const changesPin='4b00eccfae687e26184dfc07605b4faa778b559353b9577f84c8df35fa86ec9f';

try {
 assert.equal(pins.baseline_sha256,beforePin);assert.equal(pins.installed_sha256,afterPin);
 assert.equal(pins.changes_sha256,changesPin);assert.equal(hash(read('changes.sql')),changesPin);
 for(const [name,expected] of Object.entries(pins.sql_sha256))assert.equal(hash(read(name)),expected,name);
 for(const [stage,count] of [['preflight',1],['apply',2],['verify',1]])assert.equal(stageSql(stage).split(authority).length,count+1,stage);
 checks.push('all three guarded stages share the exact prerequisite; mutation and before/after catalog pins are unchanged');
 command('initdb',['-D',dir+'/data','-U','fixture_bootstrap','-A','trust','--no-locale','--encoding=UTF8']);
 command('pg_ctl',['-D',dir+'/data','-l',dir+'/server.log','-o',"-k '' -h 127.0.0.1 -p "+port,'-w','start']);started=true;
 const bootstrap=await connect('fixture_bootstrap');
 await bootstrap.query('CREATE ROLE postgres LOGIN SUPERUSER BYPASSRLS CREATEDB CREATEROLE;ALTER DATABASE postgres OWNER TO postgres;');
 const db=await connect();
 await db.query(fs.readFileSync(path.join(root,'tests/profile-following-v1/sql-fixture.sql'),'utf8'));
 await db.query(fs.readFileSync(path.join(root,'supabase/releases/profile-following-v1/changes.sql'),'utf8'));
 await db.query(fs.readFileSync(path.join(root,'tests/profile-announcements-v1/sql/storage-fixture.sql'),'utf8'));
 await db.query('ALTER ROLE postgres NOSUPERUSER BYPASSRLS CREATEROLE;');
 assert.equal((await db.query("SELECT rolsuper FROM pg_roles WHERE rolname='postgres'")).rows[0].rolsuper,false);
 const state=()=>jsonQuery(db,read('state-query.sql'));
 const before=await state();assert.equal(before.baseline,beforePin);assert.equal(before.absent,true);assert.equal(before.namespace_occupied,false);
 const initialPreflight=await jsonQuery(db,stageSql('preflight'));assert.equal(initialPreflight.state,'before');
 assert.equal((await jsonQuery(db,stageSql('verify'))).state,'before');
 checks.push('real inherited relation-owner authority recognizes the exact accepted baseline under non-superuser postgres');

 await bootstrap.query('REVOKE supabase_storage_admin FROM postgres;');
 assert.equal((await db.query("SELECT pg_has_role('postgres','supabase_storage_admin','USAGE') AS allowed")).rows[0].allowed,false);
 assert.equal((await db.query("SELECT count(*)::int AS count FROM pg_settings WHERE name='supautils.policy_grants'")).rows[0].count,0);
 await db.query("BEGIN;LOCK TABLE storage.objects IN SHARE ROW EXCLUSIVE MODE;SELECT 1 FROM storage.buckets WHERE id='listing-publication-private' FOR SHARE;ROLLBACK;");
 await expectAuthority(db,stageSql('preflight'));assert.deepEqual(await state(),before);
 checks.push('ordinary lock/read privileges alone do not claim policy ownership or delegation');

 await db.query("SELECT set_config('supautils.policy_grants',$1,false)",['{"postgres":["storage.objects"]}']);
 assert.equal((await db.query("SELECT count(*)::int AS count FROM pg_settings WHERE name='supautils.policy_grants' AND context='sighup' AND vartype='string'")).rows[0].count,0);
 await expectAuthority(db,stageSql('preflight'));assert.deepEqual(await state(),before);
 await db.query('RESET supautils.policy_grants;');
 checks.push('a spoofed unregistered custom GUC cannot establish provider authority and causes no release write');

 const objectsOid=(await db.query("SELECT 'storage.objects'::regclass::oid::text AS oid")).rows[0].oid;
 const cases=[
  ['exact current role and qualified table',{setting:'{"postgres":["storage.objects"]}'},true],
  ['quoted qualified table name',{setting:JSON.stringify({postgres:['"storage"."objects"']})},true],
  ['different role',{setting:'{"service_role":["storage.objects"]}'},false],
  ['case-distinct role',{setting:'{"Postgres":["storage.objects"]}'},false],
  ['different table',{setting:'{"postgres":["storage.buckets"]}'},false],
  ['unqualified absent table',{setting:'{"postgres":["objects"]}'},false],
  ['numeric relation OID is not a table name',{setting:JSON.stringify({postgres:[objectsOid]})},false],
  ['malformed table identifier',{setting:'{"postgres":["storage.objects; SELECT true"]}'},false],
  ['malformed JSON',{setting:'{"postgres":['},false],
  ['non-object top level',{setting:'["storage.objects"]'},false],
  ['non-array role grant',{setting:'{"postgres":"storage.objects"}'},false],
  ['non-string array entry',{setting:'{"postgres":["storage.objects",1]}'},false],
  ['invalid unrelated role entry',{setting:'{"postgres":["storage.objects"],"other":false}'},false],
  ['wrong registered context',{setting:'{"postgres":["storage.objects"]}',context:'user'},false],
  ['wrong registered type',{setting:'{"postgres":["storage.objects"]}',vartype:'integer'},false],
  ['different registered setting',{setting:'{"postgres":["storage.objects"]}',name:'supautils.privileged_role'},false],
 ];
 for(const [name,metadata,accepted] of cases){const sql=wrapped(parserFixture(metadata));if(accepted)await db.query(sql);else await expectAuthority(db,sql);parserCases.push({name,accepted});}
 assert.deepEqual(await state(),before);
 checks.push('synthetic registered-metadata parser accepts exact provider grants and rejects 14 malformed, unrelated or spoofed variants');

 const syntheticApply=stageSql('apply').replaceAll(authority,allowedParser);
 await assert.rejects(db.query(syntheticApply),e=>e.code==='42501'&&e.message==='must be owner of table objects');await db.query('ROLLBACK');
 assert.deepEqual(await state(),before);
 assert.equal((await db.query("SELECT to_regnamespace('profile_announcements_private') AS namespace")).rows[0].namespace,null);
 assert.equal((await db.query("SELECT count(*)::int AS count FROM pg_policy WHERE polname='profile_announcements_server_only_v1'")).rows[0].count,0);
 checks.push('stock PostgreSQL still enforces CREATE POLICY ownership and rolls back the entire synthetic-delegation attempt');

 await bootstrap.query('REVOKE MAINTAIN,UPDATE,DELETE,TRUNCATE ON storage.objects FROM postgres;');
 await expectAuthority(db,wrapped(allowedParser));
 await assert.rejects(db.query('BEGIN;LOCK TABLE storage.objects IN SHARE ROW EXCLUSIVE MODE;'),e=>e.code==='42501');await db.query('ROLLBACK');
 await bootstrap.query('GRANT MAINTAIN ON storage.objects TO postgres;');
 await db.query(wrapped(allowedParser));await db.query('BEGIN;LOCK TABLE storage.objects IN SHARE ROW EXCLUSIVE MODE;ROLLBACK;');
 await bootstrap.query('GRANT ALL ON storage.objects TO postgres;');
 checks.push('SHARE ROW EXCLUSIVE prerequisite matches real PG17 denial with SELECT/INSERT and acceptance with MAINTAIN');

 await bootstrap.query('REVOKE UPDATE ON storage.buckets FROM postgres;');
 await expectAuthority(db,wrapped(allowedParser));
 await assert.rejects(db.query("BEGIN;SELECT 1 FROM storage.buckets WHERE id='listing-publication-private' FOR SHARE;"),e=>e.code==='42501');await db.query('ROLLBACK');
 await bootstrap.query('GRANT UPDATE(id) ON storage.buckets TO postgres;');
 await db.query(wrapped(allowedParser));await db.query("BEGIN;SELECT 1 FROM storage.buckets WHERE id='listing-publication-private' FOR SHARE;ROLLBACK;");
 await bootstrap.query('REVOKE UPDATE(id) ON storage.buckets FROM postgres;GRANT ALL ON storage.buckets TO postgres;');
 checks.push('bucket FOR SHARE prerequisite matches real denial without UPDATE and acceptance with a single UPDATE column');

 await bootstrap.query('GRANT supabase_storage_admin TO postgres;');
 assert.deepEqual(await state(),before);
 const refusal=async(sql)=>{await assert.rejects(db.query(sql),e=>e.code==='55000'&&e.message==='PROFILE_ANNOUNCEMENTS_RELEASE_STATE_MISMATCH');await db.query('ROLLBACK');};
 await db.query("UPDATE storage.buckets SET public=true WHERE id='listing-publication-private'");
 assert.equal((await jsonQuery(db,stageSql('preflight'))).state,'unknown');await refusal(stageSql('apply'));
 await db.query("UPDATE storage.buckets SET public=false WHERE id='listing-publication-private'");assert.deepEqual(await state(),before);
 checks.push('corrected authority still refuses changed private-bucket metadata before the first release write');

 const drift=stageSql('apply').replace(read('changes.sql'),()=>read('changes.sql')+'\nGRANT SELECT ON profile_announcements_private.assets TO authenticated;\n');
 assert.notEqual(drift,stageSql('apply'));await refusal(drift);assert.deepEqual(await state(),before);
 checks.push('unchanged installed-catalog guard still rolls back the schema and Storage fence on unexpected final ACLs');

 const receipts={preflight:await jsonQuery(db,stageSql('preflight')),apply:await jsonQuery(db,stageSql('apply')),verify:await jsonQuery(db,stageSql('verify'))};
 assert.equal(receipts.preflight.state,'before');assert.equal(receipts.apply.state,'after');assert.equal(receipts.verify.state,'after');
 for(const [stage,result] of Object.entries(receipts)){assert.deepEqual(Object.keys(result).sort(),pins.receipt_keys.toSorted());assert.equal(result.stage,stage);assert.equal(result.run_nonce,nonce);assert.equal(result.baseline_sha256,beforePin);if(stage!=='preflight')assert.equal(result.installed_sha256,afterPin);}
 const installed=await state();assert.equal(installed.baseline,beforePin);assert.equal(installed.installed,afterPin);
 checks.push('real native owner install commits the identical approved mutation body and independent verification matches the original installed hash');
 await refusal(stageSql('apply'));assert.deepEqual(await state(),installed);
 checks.push('an already committed guarded installation still cannot be blindly replayed');
 await bootstrap.query('REVOKE supabase_storage_admin FROM postgres;');
 const readbackOnly=stageSql('verify').replaceAll(authority,allowedParser);
 assert.equal((await jsonQuery(db,readbackOnly)).state,'after');
 await expectAuthority(db,stageSql('verify'));assert.deepEqual(await state(),installed);
 checks.push('registered-metadata parser also preserves after-state readback; absent actual provider registration remains fail-closed');

 const proof={format:'selqiro-profile-announcements-authority-tests-v1',postgres:(await db.query('SHOW server_version')).rows[0].server_version,
  fixture_only:true,live_requests:0,postgres_superuser:false,supautils_native_hook_tested:false,registered_metadata_cases_synthetic:true,
  limitation:'No local Supautils binary is installed; parser tests substitute fixed pg_settings metadata in a test copy only. Hosted registration, lock privileges and final CREATE POLICY remain freshly enforced by the actual release.',
  baseline_sha256:beforePin,installed_sha256:afterPin,changes_sha256:changesPin,
  execution_prerequisite_sha256:hash(authority),passed:true,check_count:checks.length,checks,registered_metadata_cases:parserCases};
 fs.writeFileSync(path.join(root,'tests/profile-announcements-v1/sql/authority-proof.json'),JSON.stringify(proof,null,2)+'\n');
 fs.writeFileSync(path.join(root,'tests/profile-announcements-v1/sql/authority-receipts.json'),JSON.stringify(receipts,null,2)+'\n');
 console.log(JSON.stringify(proof,null,2));
} finally {
 await Promise.allSettled(clients.map(c=>c.end()));
 if(started)command('pg_ctl',['-D',dir+'/data','-m','immediate','-w','stop']);
 assert(!fs.existsSync(dir+'/data/postmaster.pid'));console.log('Fixture stopped: '+dir);
}
