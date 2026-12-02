// Native PostgreSQL 17.6 installation transaction tests in disposable databases.
// The unchanged hosted baseline must reject the incomplete reference database.
// Only that projection is substituted IN MEMORY for transaction/receipt tests.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const require=createRequire(process.env.SELQIRO_TEST_RUNTIME+'/package.json');
const {Client}=require('pg');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const prefix='supabase/releases/listing-details-location-v1/';
const output=process.argv[2];assert(output);
const port=Number(process.env.SELQIRO_LISTING_DETAILS_TEST_PORT);
assert(Number.isInteger(port)&&port>1024&&port<65536);
const data=process.env.SELQIRO_LISTING_DETAILS_TEST_DATA;assert(data?.startsWith('/'));
const sha=raw=>createHash('sha256').update(raw).digest('hex'),inputs={};
const read=name=>{const raw=fs.readFileSync(path.join(root,name));inputs[name]=sha(raw);return raw.toString('utf8');};
const expected=JSON.parse(read(prefix+'expected-contract.json')),source={};
for(const name of ['preflight.sql','apply.sql','verify.sql','baseline-query.sql','dependency-query.sql',
 'new-catalog-query.sql','retained-offer-query.sql','changes.sql']){
 source[name]=read(prefix+name);assert.equal(sha(source[name]),expected.sql_sha256[name]);
}
const baseline=source['baseline-query.sql'].trim().replace(/;$/,'').trim();
const projection="SELECT jsonb_build_object('coverage','complete','baseline_sha256','"+expected.baseline_sha256+"') result";
const executable=name=>{assert(source[name].includes(baseline));return source[name].replaceAll(baseline,projection);};
const admin=new Client({host:'127.0.0.1',port,user:'supabase_admin',database:'postgres'});
await admin.connect();
const server=(await admin.query("SELECT current_setting('server_version') version,current_setting('data_directory') directory")).rows[0];
assert.deepEqual(server,{version:'17.6',directory:data});
const cases=[],clients=[];
let counter=0,originalBaseline;
const run='edit_wrapper_'+Date.now();
async function fixture(){
 const name=run+'_'+(++counter);
 await admin.query('CREATE DATABASE '+name+' TEMPLATE selqiro_listing_details_fixture OWNER postgres');
 const db=new Client({host:'127.0.0.1',port,user:'supabase_admin',database:name});await db.connect();clients.push(db);
 await db.query("SET ROLE postgres;SET search_path=pg_catalog;SET timezone='UTC';SET jit=off");
 // Restore exact retained hosted grants omitted in the domain fixture.
 await db.query('GRANT EXECUTE ON FUNCTION public.lock_my_listing_basics_v1(text,uuid,boolean) TO selqiro_listing_price_writer_v1');
 await db.query('GRANT EXECUTE ON FUNCTION public.listing_basics_search_text_v1(public.listings) TO selqiro_listing_final_writer_v1');
 return db;
}
async function test(name,work){await work();cases.push({name,result:'PASS'});console.log('PASS '+name);}
async function fail(db,sql,pattern){
 let error;try{await db.query(sql);}catch(caught){error=caught;}finally{
  await db.query("ROLLBACK;SET ROLE postgres;SET search_path=pg_catalog;SET timezone='UTC'");
 }
 assert(error,'expected failure '+pattern);assert.match(error.message,pattern);
}
async function receipt(db,sql){
 const result=await db.query(sql),rows=(Array.isArray(result)?result:[result]).flatMap(value=>value.rows||[])
  .filter(row=>Object.hasOwn(row,'result'));assert.equal(rows.length,1);return rows[0].result;
}
async function count(db){return Number((await db.query(source['new-catalog-query.sql'])).rows[0].result.catalog.function_count);}
function exact(value,stage,installed){assert.deepEqual(value,{format:'selqiro-listing-details-location-v1',stage,
 baseline_sha256:expected.baseline_sha256,release_sha256:expected.release_sha256,
 contract_sha256:installed?expected.contract_sha256:null,no_user_rows_exported:true});}
try{
 const db=await fixture();
 await test('native engine, exact dependencies and empty additive function scope',async()=>{
  assert.equal(sha(source['changes.sql']),expected.release_sha256);
  assert.equal((await db.query(source['dependency-query.sql'])).rows[0].result.sha256,expected.baseline_facts.listing_edit_dependencies);
  assert.equal(await count(db),0);
 });
 await test('only postgres may install this release',async()=>{
  await db.query('SET ROLE authenticated');await fail(db,executable('preflight.sql'),/LISTING_DETAILS_EXECUTION_AUTHORITY_REQUIRED/);
  assert.equal(await count(db),0);
 });
 await test('unchanged hosted baseline rejects the deliberately incomplete reference fixture',async()=>{
  originalBaseline=(await db.query(source['baseline-query.sql'])).rows[0].result;
  assert.notEqual(originalBaseline.baseline_sha256,expected.baseline_sha256);
  await fail(db,source['preflight.sql'],/LISTING_DETAILS_BASELINE_MISMATCH/);assert.equal(await count(db),0);
 });
 await test('read-only preflight confirms absence',async()=>{
  exact(await receipt(db,executable('preflight.sql')),'before',false);assert.equal(await count(db),0);
 });
 await test('wrong baseline prevents any new function from being created',async()=>{
  await fail(db,executable('apply.sql').replaceAll(projection,projection.replace(expected.baseline_sha256,'0'.repeat(64))),
   /LISTING_DETAILS_BASELINE_MISMATCH/);assert.equal(await count(db),0);
 });
 await test('incorrect after contract rolls back all five new functions',async()=>{
  await fail(db,executable('apply.sql').replaceAll(expected.contract_sha256,'0'.repeat(64)),/LISTING_DETAILS_AFTER_MISMATCH/);
  assert.equal(await count(db),0);
 });
 await test('single apply acknowledges after COMMIT and leaves exact catalog',async()=>{
  assert.equal((source['apply.sql'].match(/^COMMIT;$/gm)||[]).length,1);
  assert(source['apply.sql'].indexOf("'stage','applied'")>source['apply.sql'].indexOf('\nCOMMIT;'));
  const before=(await db.query(source['retained-offer-query.sql'])).rows[0].result;
  exact(await receipt(db,executable('apply.sql')),'applied',true);
  const after=(await db.query(source['new-catalog-query.sql'])).rows[0].result;
  assert.equal(after.sha256,expected.contract_sha256);assert.deepEqual(after.catalog,expected.new_catalog);
  assert.deepEqual((await db.query(source['retained-offer-query.sql'])).rows[0].result,before);
 });
 await test('independent verify and read-only preflight recognize exact installation',async()=>{
  exact(await receipt(db,executable('verify.sql')),'after',true);
  exact(await receipt(db,executable('preflight.sql')),'before',true);
 });
 await test('second apply refuses to replay even an exact installation',async()=>{
  await fail(db,executable('apply.sql'),/LISTING_DETAILS_PARTIAL_OR_EXISTING_RELEASE/);
  exact(await receipt(db,executable('verify.sql')),'after',true);
 });
 await test('unexpected execute grant makes both preflight and verify fail',async()=>{
  await db.query('GRANT EXECUTE ON FUNCTION public.get_my_listing_details_v1(text,uuid,uuid) TO anon');
  await fail(db,executable('preflight.sql'),/LISTING_DETAILS_AFTER_MISMATCH/);
  await fail(db,executable('verify.sql'),/LISTING_DETAILS_AFTER_MISMATCH/);
  await db.query('REVOKE EXECUTE ON FUNCTION public.get_my_listing_details_v1(text,uuid,uuid) FROM anon');
  exact(await receipt(db,executable('verify.sql')),'after',true);
 });
 await test('a partial same-name function is not mistaken for absence or exact installation',async()=>{
  const partial=await fixture();
  await partial.query("CREATE FUNCTION public.get_my_listing_details_v1() RETURNS integer LANGUAGE sql AS 'SELECT 1'");
  await fail(partial,executable('preflight.sql'),/LISTING_DETAILS_AFTER_MISMATCH/);
  await fail(partial,executable('apply.sql'),/LISTING_DETAILS_PARTIAL_OR_EXISTING_RELEASE/);
 });
 await test('post-COMMIT acknowledgement failure leaves inspectable installation and forbids replay',async()=>{
  const uncertain=await fixture();
  await fail(uncertain,executable('apply.sql').replace('\nCOMMIT;','\nCOMMIT;\nSELECT 1/0;'),/division by zero/);
  assert.equal(await count(uncertain),5);exact(await receipt(uncertain,executable('verify.sql')),'after',true);
  await fail(uncertain,executable('apply.sql'),/LISTING_DETAILS_PARTIAL_OR_EXISTING_RELEASE/);
 });
 const report={format:'selqiro-listing-details-native-release-tests-v1',result:'PASS',execution:'isolated_preparation_only',
  engine:{name:'PostgreSQL',version:'17.6'},cases:{passed:cases.length,failed:0},checks:cases,inputs_sha256:inputs,
  baseline_test_boundary:'Original hosted query rejects incomplete fixture. Transaction/catalog tests replace only its baseline projection IN MEMORY; shipped SQL unchanged. No production connection, installation or concurrency assertion.',
  original_fixture_baseline:originalBaseline};
 fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({passed:cases.length,output}));
}finally{for(const db of clients.reverse())await db.end();await admin.end();}
