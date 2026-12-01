// Real PostgreSQL release-wrapper checks on an empty local reference fixture.
// Domain behavior is tested by listing/service/job-native suites separately.
// The hosted baseline is NEVER inferred from this fixture: the original query
// must reject it. Only the baseline projection is substituted IN MEMORY to
// exercise installation transactions, catalog drift and post-COMMIT receipts.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

const {PGlite}=await import(process.env.SELQIRO_PGLITE_MODULE||'@electric-sql/pglite');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const output=process.argv[2];assert(output,'new report output path required');
const prefix='supabase/releases/offer-location-v1/', inputs={};
const sha=value=>createHash('sha256').update(value).digest('hex');
const read=name=>{const raw=fs.readFileSync(path.join(root,name));inputs[name]=sha(raw);return raw.toString('utf8');};
const expected=JSON.parse(read(prefix+'expected-contract.json'));
const source={};
for(const name of ['preflight.sql','apply.sql','verify.sql','baseline-query.sql','new-catalog-query.sql','changes.sql']) {
 source[name]=read(prefix+name);assert.equal(sha(source[name]),expected.sql_sha256[name]);
}
const baseline=source['baseline-query.sql'].trim().replace(/;$/,'').trim();
const fixtureProjection="SELECT jsonb_build_object('coverage','complete','baseline_sha256','"+expected.baseline_sha256+"') result";
const executable=name=>{assert(source[name].includes(baseline));return source[name].replaceAll(baseline,fixtureProjection);};
const fixtureSource=read('tests/offer-location-v1/catalog-fixture.sql');
const profileSource=read('supabase/releases/profile-location-v1/changes.sql');
const profileEnd=profileSource.indexOf('CREATE FUNCTION profile_location_private.require_account');assert(profileEnd>0);
const cases=[], dbs=[];
async function fixture(){
 const db=await PGlite.create();dbs.push(db);
 await db.exec(fixtureSource);await db.exec(profileSource.slice(0,profileEnd));
 // The original bounded query names this accepted trigger parent by regclass.
 // An empty placeholder permits query parsing; it cannot satisfy the baseline.
 await db.exec('CREATE TABLE public.identity_profiles(id uuid PRIMARY KEY)');
 await db.exec("SET search_path=pg_catalog;SET timezone='UTC'");return db;
}
async function test(name,run){await run();cases.push({name,result:'PASS'});console.log('PASS '+name);}
async function fails(db,sql,message){
 let caught;
 try{await db.exec(sql);}catch(error){caught=error;}finally{await db.exec('ROLLBACK;RESET ROLE');}
 assert(caught,'expected failure: '+message);assert.match(caught.message,message);
}
async function present(db){return (await db.query("SELECT EXISTS(SELECT 1 FROM pg_namespace WHERE nspname='offer_location_private') value")).rows[0].value;}
async function receipt(db,sql){
 const results=await db.exec(sql),rows=results.flatMap(r=>r.rows||[]).filter(row=>Object.hasOwn(row,'result'));
 assert.equal(rows.length,1);return rows[0].result;
}
function checkReceipt(value,stage,installed){
 assert.deepEqual(Object.keys(value).sort(),['baseline_sha256','contract_sha256','format','no_user_rows_exported','release_sha256','stage']);
 assert.deepEqual(value,{format:'selqiro-offer-location-v1',stage,baseline_sha256:expected.baseline_sha256,
  release_sha256:expected.release_sha256,contract_sha256:installed?expected.contract_sha256:null,no_user_rows_exported:true});
}
let observedBaseline;
try{
 const db=await fixture();
 await test('execution authority and exact source hashes are required',async()=>{
  assert.equal((await db.query("SELECT current_setting('server_version') version")).rows[0].version,'17.6');
  assert.equal(sha(source['changes.sql']),expected.release_sha256);
  await db.exec('SET ROLE authenticated');await fails(db,executable('preflight.sql'),/OFFER_LOCATION_EXECUTION_AUTHORITY_REQUIRED/);
  assert.equal(await present(db),false);
 });
 await test('the original production baseline query rejects the deliberately incomplete fixture',async()=>{
  observedBaseline=(await db.query(source['baseline-query.sql'])).rows[0].result;
  assert.notEqual(observedBaseline.baseline_sha256,expected.baseline_sha256);
  await fails(db,source['preflight.sql'],/OFFER_LOCATION_BASELINE_MISMATCH/);
  assert.equal(await present(db),false);
 });
 await test('PostgreSQL canonical JSON matches the accepted job baseline hash',async()=>{
  const job=read(prefix+'job-baseline-expected.json');
  const row=(await db.query("SELECT encode(sha256(convert_to($1::jsonb::text,'UTF8')),'hex') value",[job])).rows[0];
  assert.equal(row.value,expected.baseline_facts.jobs);
 });
 await test('read-only preflight confirms absence without creating release objects',async()=>{
  checkReceipt(await receipt(db,executable('preflight.sql')),'before',false);assert.equal(await present(db),false);
 });
 await test('baseline mismatch prevents the mutation transaction before new objects exist',async()=>{
  const changed=executable('apply.sql').replaceAll(fixtureProjection,fixtureProjection.replace(expected.baseline_sha256,'0'.repeat(64)));
  await fails(db,changed,/OFFER_LOCATION_BASELINE_MISMATCH/);assert.equal(await present(db),false);
 });
 await test('an incorrect after catalog rolls back the whole installation',async()=>{
  const changed=executable('apply.sql').replaceAll(expected.contract_sha256,'0'.repeat(64));
  await fails(db,changed,/OFFER_LOCATION_AFTER_MISMATCH/);assert.equal(await present(db),false);
 });
 await test('one complete apply installs the exact new catalog and acknowledges after COMMIT',async()=>{
  assert.equal((source['apply.sql'].match(/^COMMIT;$/gm)||[]).length,1);
  assert(source['apply.sql'].indexOf("'stage','applied'")>source['apply.sql'].indexOf('\nCOMMIT;'));
  checkReceipt(await receipt(db,executable('apply.sql')),'applied',true);
  const catalog=(await db.query(source['new-catalog-query.sql'])).rows[0].result;
  assert.equal(catalog.sha256,expected.contract_sha256);assert.deepEqual(catalog.catalog,expected.new_catalog);
 });
 await test('independent verify and a later read-only preflight recognize the exact installed release',async()=>{
  checkReceipt(await receipt(db,executable('verify.sql')),'after',true);
  checkReceipt(await receipt(db,executable('preflight.sql')),'before',true);
 });
 await test('a second apply is refused instead of replaying SQL',async()=>{
  await fails(db,executable('apply.sql'),/OFFER_LOCATION_PARTIAL_OR_EXISTING_RELEASE/);
  checkReceipt(await receipt(db,executable('verify.sql')),'after',true);
 });
 await test('catalog permission drift is rejected by both preflight and verification',async()=>{
  await db.exec('GRANT USAGE ON SCHEMA offer_location_private TO anon');
  await fails(db,executable('preflight.sql'),/OFFER_LOCATION_AFTER_MISMATCH/);
  await fails(db,executable('verify.sql'),/OFFER_LOCATION_AFTER_MISMATCH/);
  await db.exec('REVOKE USAGE ON SCHEMA offer_location_private FROM anon');
  checkReceipt(await receipt(db,executable('verify.sql')),'after',true);
 });
 await test('partial schema presence is never mistaken for an absent or complete release',async()=>{
  const partial=await fixture();await partial.exec('CREATE SCHEMA offer_location_private');
  await fails(partial,executable('preflight.sql'),/OFFER_LOCATION_AFTER_MISMATCH/);
  await fails(partial,executable('apply.sql'),/OFFER_LOCATION_PARTIAL_OR_EXISTING_RELEASE/);
 });
 await test('post-COMMIT acknowledgement failure leaves an inspectable complete release without reapplying it',async()=>{
  const interrupted=await fixture();
  const broken=executable('apply.sql').replace('\nCOMMIT;','\nCOMMIT;\nSELECT 1/0;');
  await fails(interrupted,broken,/division by zero/);assert.equal(await present(interrupted),true);
  checkReceipt(await receipt(interrupted,executable('verify.sql')),'after',true);
  await fails(interrupted,executable('apply.sql'),/OFFER_LOCATION_PARTIAL_OR_EXISTING_RELEASE/);
 });
 const report={format:'selqiro-offer-location-native-release-tests-v1',result:'PASS',execution:'isolated_preparation_only',
  engine:{name:'PostgreSQL',version:'17.6'},cases:{passed:cases.length,failed:0},checks:cases,
  baseline_test_boundary:'The unmodified production query must reject the minimal fixture. Transaction/catalog tests substitute only its expected baseline projection in memory; shipped SQL remains unchanged. Separate domain suites load actual retained mutation functions.',
  original_fixture_baseline:observedBaseline,inputs_sha256:inputs};
 fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({output,passed:cases.length}));
}finally{for(const db of dbs.reverse())await db.close();}
