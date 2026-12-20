import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {createNativeDatabase,setup,read,source,dir,root,digest,catalog,pgHash} from './fixture.mjs';
import {assertRetainedDependencies,retainedPins} from './capture.mjs';
const nonce='0123456789abcdef0123456789abcdef';
const execute=async(db,sql)=>{
 const results=await db.exec(sql.replace('__RUN_NONCE__',nonce));
 const rows=results.flatMap(r=>r.rows??[]).filter(r=>Object.hasOwn(r,'result'));
 assert.equal(rows.length,1);assert.deepEqual(Object.keys(rows[0]),['result']);return rows[0].result;
};
const exists=async db=>(await db.query("SELECT to_regnamespace('advertising_drafts_private') value")).rows[0].value;
const fingerprint=async db=>{
 const out={};for(const table of ['auth.users','account_lifecycle_private.account_states','public.identities','public.profiles',
  'public.business_accounts','public.business_members','discovery_private.centers','discovery_private.countries','storage.buckets','storage.objects']){
  out[table]=(await db.query("SELECT encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]'::jsonb)::text,'UTF8')),'hex') value FROM "+table+' t')).rows[0].value;
 }return out;
};

test('native guarded release recognizes only exact absence or the complete installation',async t=>{
 const db=await createNativeDatabase();const contract=JSON.parse(read('expected-contract.json'));
 try{
  await setup(db);
  await db.query("INSERT INTO storage.objects(bucket_id,name) VALUES('listing-publication-private','existing-source/keep.webp')");
  const before=await catalog(db),data=await fingerprint(db);
  const refuse=async()=>{
   assert.equal((await execute(db,read('preflight.sql'))).state,'unknown');
   await assert.rejects(db.exec(read('apply.sql').replace('__RUN_NONCE__',nonce)),e=>e.message==='ADVERTISING_DRAFTS_BASELINE_CHANGED');
   await db.query('ROLLBACK');
  };
  await t.test('all accepted function, column and source pins match; generated phases are deterministic',async()=>{
   assertRetainedDependencies(before.dependencies);assert.deepEqual(before,JSON.parse(read('before-catalog.json')));
   assert.deepEqual(before.dependencies,JSON.parse(read('dependency-contract.json')));
   assert.equal(await pgHash(db,before),contract.baseline_sha256);
   for(const [file,pin] of Object.entries({...contract.source_sha256,...contract.sql_sha256}))assert.equal(digest(read(file)),pin,file);
   assert.deepEqual(contract.retained_source_sha256,retainedPins);
   for(const [file,pin] of Object.entries(retainedPins))assert.equal(digest(source(file)),pin,file);
   assert.equal(read('cli-pin.json'),source('supabase/releases/owner-content-removal-v1/cli-pin.json'));
   const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'selqiro-advertising-render-'));
   try{
    for(const file of fs.readdirSync(dir))if(fs.statSync(path.join(dir,file)).isFile())fs.copyFileSync(path.join(dir,file),path.join(tmp,file));
    const result=spawnSync('python3',['-I','-B',path.join(tmp,'build_release.py')],{cwd:root,encoding:'utf8'});assert.equal(result.status,0,result.stderr);
    for(const file of ['preflight.sql','apply.sql','verify.sql','changes.sql','catalog-query.sql','expected-contract.json'])assert.equal(fs.readFileSync(path.join(tmp,file),'utf8'),read(file),file);
   }finally{fs.rmSync(tmp,{recursive:true,force:true});}
   for(const stage of ['preflight','apply','verify'])assert.equal(read(stage+'.sql').split('__RUN_NONCE__').length,2);
   for(const stage of ['preflight','verify']){assert.match(read(stage+'.sql'),/^BEGIN.*READ ONLY;/);assert.match(read(stage+'.sql'),/ROLLBACK;\s*$/);}
  });
  await t.test('exact absence produces a read-only before receipt',async()=>{
   assert.deepEqual(await execute(db,read('preflight.sql')),{format:'selqiro-profile-news-release-v1',run_nonce:nonce,
    stage:'preflight',state:'before',recognized:true,news_verified:false,authority_verified:false,read_only:true,
    baseline_sha256:contract.baseline_sha256,installed_sha256:null});assert.equal(await exists(db),null);
  });
  await t.test('partial installation and undeclared public overloads are refused before any installation',async()=>{
   await db.exec('CREATE SCHEMA advertising_drafts_private AUTHORIZATION postgres');await refuse();
   await db.exec('DROP SCHEMA advertising_drafts_private');
   await db.exec("CREATE FUNCTION public.get_my_advertising_draft_v1(uuid) RETURNS jsonb LANGUAGE sql AS $$SELECT '{}'::jsonb$$");
   await refuse();await db.exec('DROP FUNCTION public.get_my_advertising_draft_v1(uuid)');assert.equal(await exists(db),null);
   assert.deepEqual(await catalog(db),before);
  });
  await t.test('owner helper ACLs, canonical center permissions and private bucket configuration are pinned',async()=>{
   await db.exec('GRANT EXECUTE ON FUNCTION profile_location_private.lock_owner(uuid,uuid) TO authenticated');await refuse();
   await db.exec('REVOKE EXECUTE ON FUNCTION profile_location_private.lock_owner(uuid,uuid) FROM authenticated');
   await db.exec('GRANT USAGE ON SCHEMA discovery_private TO authenticated');await refuse();
   await db.exec('REVOKE USAGE ON SCHEMA discovery_private FROM authenticated');
   await db.exec('ALTER TABLE discovery_private.centers DISABLE ROW LEVEL SECURITY');await refuse();
   await db.exec('ALTER TABLE discovery_private.centers ENABLE ROW LEVEL SECURITY');
   await db.exec("UPDATE storage.buckets SET public=true WHERE id='listing-publication-private'");await refuse();
   await db.exec("UPDATE storage.buckets SET public=false WHERE id='listing-publication-private'");
   assert.deepEqual(await catalog(db),before);assert.deepEqual(await fingerprint(db),data);
  });
  await t.test('a spoofed provider setting cannot replace actual Storage policy-management authority',async()=>{
   await db.exec(`BEGIN;
    CREATE ROLE fixture_storage_owner NOLOGIN;
    ALTER TABLE storage.objects OWNER TO fixture_storage_owner;
    GRANT SELECT,UPDATE,MAINTAIN ON storage.objects TO postgres;
    ALTER ROLE postgres NOSUPERUSER BYPASSRLS;
    SET LOCAL "supautils.policy_grants"='{"postgres":["storage.objects"]}';`);
   assert.equal((await db.query("SELECT pg_has_role('postgres','fixture_storage_owner','USAGE') value")).rows[0].value,false);
   assert.equal((await db.query("SELECT has_table_privilege('postgres','storage.objects','SELECT,UPDATE,MAINTAIN') AND has_schema_privilege('postgres','auth','USAGE') value")).rows[0].value,true);
   await assert.rejects(db.exec(read('apply.sql').replace('__RUN_NONCE__',nonce)),e=>e.message==='ADVERTISING_DRAFTS_EXECUTION_AUTHORITY_REQUIRED');
   await db.query('ROLLBACK');assert.equal(await exists(db),null);assert.deepEqual(await catalog(db),before);
  });
  await t.test('legitimate inherited Storage owner authority is accepted without requiring a postgres table owner',async()=>{
   await db.exec(`BEGIN;
    CREATE ROLE fixture_storage_owner NOLOGIN;
    ALTER TABLE storage.objects OWNER TO fixture_storage_owner;
    GRANT fixture_storage_owner TO postgres;
    ALTER ROLE postgres NOSUPERUSER BYPASSRLS;`);
   await db.exec(read('execution-prerequisite.sql'));
   await db.query('ROLLBACK');assert.equal(await exists(db),null);assert.deepEqual(await catalog(db),before);
  });
  await t.test('a failed final catalog check atomically rolls back the schema, all RPCs and the Storage policy',async()=>{
   const altered=read('apply.sql').replaceAll(contract.installed_sha256,'f'.repeat(64));
   await assert.rejects(db.exec(altered.replace('__RUN_NONCE__',nonce)),e=>e.message==='ADVERTISING_DRAFTS_VERIFICATION_FAILED');
   await db.query('ROLLBACK');assert.equal(await exists(db),null);
   assert.deepEqual(await catalog(db),before);assert.deepEqual(await fingerprint(db),data);
  });
  await t.test('one atomic apply preserves existing rows and grants only the nine service RPCs',async()=>{
   const receipt=await execute(db,read('apply.sql'));
   assert.deepEqual(receipt,{format:'selqiro-profile-news-release-v1',run_nonce:nonce,stage:'apply',state:'after',
    recognized:true,news_verified:true,authority_verified:true,read_only:false,
    baseline_sha256:contract.baseline_sha256,installed_sha256:contract.installed_sha256});
   const after=await catalog(db);assert.deepEqual(after,JSON.parse(read('after-catalog.json')));
   assert.deepEqual(after.dependencies,before.dependencies);assert.deepEqual(await fingerprint(db),data);
   assert.equal(after.advertising.functions.filter(f=>f.signature.startsWith('public.')).length,9);
   for(const p of after.advertising.api_permissions){
    assert.equal(p.private_schema,false);assert(p.tables.every(table=>!table.table&&!table.columns));
    assert(p.functions.every(f=>f.execute===(p.role==='service_role'&&f.signature.startsWith('public.'))));
   }
   assert.equal((await execute(db,read('preflight.sql'))).state,'after');
   await assert.rejects(db.exec(read('apply.sql').replace('__RUN_NONCE__',nonce)),e=>e.message==='ADVERTISING_DRAFTS_BASELINE_CHANGED');await db.query('ROLLBACK');
  });
  await t.test('independent readback rejects policy, grants, RLS, extra types and retained function drift',async()=>{
   const expected=JSON.parse(read('after-catalog.json'));
   const unknown=async()=>assert.equal((await execute(db,read('verify.sql'))).state,'unknown');
   await db.exec('GRANT EXECUTE ON FUNCTION public.get_my_advertising_draft_v1(uuid,uuid) TO authenticated');await unknown();
   await db.exec('REVOKE EXECUTE ON FUNCTION public.get_my_advertising_draft_v1(uuid,uuid) FROM authenticated');
   await db.exec('ALTER TABLE advertising_drafts_private.drafts DISABLE ROW LEVEL SECURITY');await unknown();
   await db.exec('ALTER TABLE advertising_drafts_private.drafts ENABLE ROW LEVEL SECURITY');
   await db.exec('ALTER POLICY advertising_drafts_server_only_v1 ON storage.objects USING(true) WITH CHECK(true)');await unknown();
   await db.exec('DROP POLICY advertising_drafts_server_only_v1 ON storage.objects');
   await db.exec(read('00_schema.sql').slice(read('00_schema.sql').indexOf('CREATE POLICY advertising_drafts_server_only_v1')));
   await db.exec("CREATE TYPE advertising_drafts_private.unexpected_fixture_type AS ENUM('a')");await unknown();
   await db.exec('DROP TYPE advertising_drafts_private.unexpected_fixture_type');
   const definition=(await db.query("SELECT pg_get_functiondef('profile_location_private.valid_location(jsonb)'::regprocedure) value")).rows[0].value;
   await db.exec('CREATE OR REPLACE FUNCTION profile_location_private.valid_location(p_location jsonb) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $$SELECT true$$');await unknown();
   await db.exec(definition);assert.deepEqual(await catalog(db),expected);
   const receipt=await execute(db,read('verify.sql'));assert.equal(receipt.state,'after');assert.equal(receipt.stage,'verify');assert.equal(receipt.read_only,true);
   assert.deepEqual(await fingerprint(db),data);
  });
 }finally{await db.close();}
});
