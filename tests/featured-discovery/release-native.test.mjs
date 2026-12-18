import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createNativeDatabase} from '../featured-discovery-v1/native-runtime.mjs';
import {dir,read,digest,prepareReleaseFixture,catalog,pgHash,renderPhases} from './build-release.mjs';

const nonce='0123456789abcdef0123456789abcdef';
async function execute(db,sql){
 const results=await db.exec(sql.replace('__RUN_NONCE__',nonce));
 const rows=(Array.isArray(results)?results:[results]).flatMap(result=>result.rows??[]).filter(row=>Object.hasOwn(row,'result'));
 assert.equal(rows.length,1);assert.deepEqual(Object.keys(rows[0]),['result']);return rows[0].result;
}
test('featured release is additive nonce-bound read-only observed and guarded atomically',async t=>{
 const db=await createNativeDatabase();
 try{
  await prepareReleaseFixture(db);
  const contract=JSON.parse(read('expected-contract.json'));
  for(const [file,expected] of Object.entries({...contract.sql_sha256,...contract.source_sha256}))assert.equal(digest(read(file)),expected,file);
  assert.equal(digest(fs.readFileSync(new URL('./build-release.mjs',import.meta.url))),contract.builder_sha256);
  for(const name of ['preflight','apply','verify'])assert.equal(read(name+'.sql').split('__RUN_NONCE__').length,2);
  assert.match(read('preflight.sql'),/^BEGIN.*READ ONLY;/);assert.match(read('verify.sql'),/^BEGIN.*READ ONLY;/);
  assert.match(read('preflight.sql'),/ROLLBACK;\s*$/);assert.match(read('verify.sql'),/ROLLBACK;\s*$/);
  assert.equal((await execute(db,read('preflight.sql'))).state,'unknown','production dependency pins reject explicit fixture witnesses');

  // Only test-local hashes adapt the retained account/horse/Auth witnesses.
  // Production SQL and expected pins are never changed by this test.
  const before=await catalog(db),beforeHash=await pgHash(db,before);
  const after={dependencies:before.dependencies,featured:JSON.parse(read('after-catalog.json')).featured};
  const afterHash=await pgHash(db,after),phases=renderPhases(beforeHash,afterHash);
  const receipt=await execute(db,phases.preflight);
  assert.deepEqual(receipt,{format:'selqiro-profile-news-release-v1',run_nonce:nonce,stage:'preflight',state:'before',recognized:true,
   news_verified:false,authority_verified:false,read_only:true,baseline_sha256:beforeHash,installed_sha256:null});
  assert.equal((await db.query("SELECT to_regnamespace('featured_discovery_private') value")).rows[0].value,null);
  await t.test('an unknown baseline fails before any featured schema exists',async()=>{
   await db.exec("CREATE FUNCTION public.unexpected_featured_fixture() RETURNS boolean LANGUAGE sql AS $$SELECT true$$");
   assert.equal((await execute(db,phases.preflight)).state,'unknown');
   await assert.rejects(db.exec(phases.apply.replace('__RUN_NONCE__',nonce)),error=>error.message==='FEATURED_INSTALLATION_BASELINE_CHANGED');
   await db.exec('ROLLBACK');
   assert.equal((await db.query("SELECT to_regnamespace('featured_discovery_private') value")).rows[0].value,null);
   await db.exec('DROP FUNCTION public.unexpected_featured_fixture()');
  });
  await t.test('failed after-write verification rolls back tables keys grants and functions',async()=>{
   const bad=phases.apply.replaceAll(afterHash,'f'.repeat(64));
   await assert.rejects(db.exec(bad.replace('__RUN_NONCE__',nonce)),error=>error.message==='FEATURED_INSTALLATION_VERIFICATION_FAILED');
   await db.exec('ROLLBACK');assert.deepEqual(await catalog(db),before);
  });
  await t.test('one atomic install leaves all content and ordinary authority unchanged',async()=>{
   const result=await execute(db,phases.apply);
   assert.equal(result.state,'after');assert.equal(result.read_only,false);assert.equal(result.installed_sha256,afterHash);
   assert.equal(result.run_nonce,nonce);assert.equal(result.authority_verified,true);
   assert.deepEqual((await catalog(db)).dependencies,before.dependencies);
   const counts=(await db.query(`SELECT (SELECT count(*) FROM featured_discovery_private.entitlements) grants,
    (SELECT count(*) FROM featured_discovery_private.test_commands) commands,
    (SELECT count(*) FROM featured_discovery_private.impression_daily) impressions,
    (SELECT count(*) FROM featured_discovery_private.impression_signing_key) keys`)).rows[0];
   assert.deepEqual(Object.fromEntries(Object.entries(counts).map(([k,v])=>[k,Number(v)])),{grants:0,commands:0,impressions:0,keys:1});
   assert.equal((await execute(db,phases.preflight)).state,'after');
   const verified=await execute(db,phases.verify);assert.equal(verified.state,'after');assert.equal(verified.read_only,true);
   await assert.rejects(db.exec(phases.apply.replace('__RUN_NONCE__',nonce)),error=>error.message==='FEATURED_INSTALLATION_BASELINE_CHANGED');
   await db.exec('ROLLBACK');
  });
  await t.test('verification refuses extra browser privilege or changed existing privacy authority',async()=>{
   await db.exec('GRANT USAGE ON SCHEMA featured_discovery_private TO anon');
   assert.equal((await execute(db,phases.verify)).state,'unknown');
   await db.exec('REVOKE USAGE ON SCHEMA featured_discovery_private FROM anon');
   assert.equal((await execute(db,phases.verify)).state,'after');
   const definition=(await db.query("SELECT pg_get_functiondef('discovery_private.eligible(text,text,jsonb,uuid)'::regprocedure) value")).rows[0].value;
   await db.exec("CREATE OR REPLACE FUNCTION discovery_private.eligible(p_kind text,p_id text,f jsonb,actor uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$SELECT true$$");
   assert.equal((await execute(db,phases.verify)).state,'unknown');
   await db.exec(definition);assert.equal((await execute(db,phases.verify)).state,'after');
  });
  await t.test('source artifacts contain no public data seed paid pricing or legacy activation',()=>{
   assert.equal(read('00_schema.sql').includes('INSERT INTO featured_discovery_private.entitlements'),false);
   assert.equal(read('01_readers.sql').includes('listing_boosts'),false);
   assert.equal(read('01_readers.sql').includes('is_featured'),false);
   assert.equal(read('02_test_activation.sql').includes('commit_user_energy_v2'),false);
   assert.equal(contract.activation.includes('TEST'),true);
  });
  const proof={format:'selqiro-featured-release-native-v1',status:'passed',engine:(await db.query('SHOW server_version')).rows[0].server_version,
   hosted_writes:false,production_baseline_sha256:contract.baseline_sha256,production_installed_sha256:contract.installed_sha256,
   native_before_sha256:beforeHash,native_after_sha256:afterHash,fixture_scope:'Retained discovery SQL plus explicit account,horse,Auth witnesses; production dependency pins deliberately reject these witnesses.',
   source_sha256:digest(fs.readFileSync(new URL(import.meta.url))),checks:['source_hashes','unknown_baseline','atomic_rollback','no_content_seed','metadata_apply_verify','privilege_drift','privacy_authority_drift']};
  if(process.env.FEATURED_WRITE_PROOF==='1')fs.writeFileSync(path.join(dir,'release-native-proof.json'),JSON.stringify(proof,null,2)+'\n');
 }finally{await db.close();}
});
