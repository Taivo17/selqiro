// Isolated native PostgreSQL capture. No linked database, application rows,
// credentials or historical source rewrites.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createNativeDatabase,setup,root,dir,read,parts,source,digest,pgHash} from './fixture.mjs';
import {retainedSources as retainedDraftSources} from '../../advertising-banner/sql/capture.mjs';
export const retainedDraftCatalog='a8e65ccde0e5a86d7e2ad85ca672f8c9e0cca6c60cdab58e8b12c1b6f7577e5c';
export function retainedSources(){
 const pins=retainedDraftSources(),contract=JSON.parse(source('supabase/releases/advertising-banner-v1/expected-contract.json'));
 assert.equal(contract.installed_sha256,retainedDraftCatalog);
 for(const [file,expected] of Object.entries({...contract.source_sha256,...contract.sql_sha256})){
  const p='supabase/releases/advertising-banner-v1/'+file;assert.equal(digest(source(p)),expected,p);pins[p]=expected;
 }
 for(const p of ['supabase/releases/advertising-banner-v1/expected-contract.json','supabase/releases/advertising-banner-v1/cli-pin.json',
  'supabase/releases/featured-discovery-v1/02_test_activation.sql','supabase/releases/featured-discovery-v1/dependency-contract.json',
  'supabase/releases/featured-management-v1/00_management.sql','supabase/releases/featured-management-v1/dependency-query.sql'])pins[p]=digest(source(p));
 return pins;
}
export const catalog=async db=>(await db.query(read('catalog-query.sql'))).rows[0].result;
export async function capture({write=false}={}){
 const retained=retainedSources(),db=await createNativeDatabase();
 try{
  await setup(db,{install:false});assert.equal((await db.query('SHOW server_version')).rows[0].server_version,'17.6');
  const before=await catalog(db);
  assert.deepEqual(before.drafts,JSON.parse(source('supabase/releases/advertising-banner-v1/after-catalog.json')));
  assert.equal(await pgHash(db,before.drafts),retainedDraftCatalog);
  const adminColumns=JSON.parse(source('supabase/releases/featured-discovery-v1/dependency-contract.json')).columns.filter(c=>c.relation==='public.admin_users');
  assert.deepEqual(before.administrator,adminColumns);
  assert.equal(before.review.schema,null);assert.deepEqual(before.review.functions,[]);assert.deepEqual(before.review.relations,[]);
  for(const part of parts)await db.exec(read(part));
  const after=await catalog(db);
  assert.deepEqual(after.drafts,before.drafts);assert.deepEqual(after.administrator,before.administrator);
  assert.equal(after.review.relations.length,2);assert.equal(after.review.functions.filter(f=>f.signature.startsWith('public.')).length,6);
  for(const role of after.review.api_permissions){
   assert.equal(role.private_schema,false);assert(role.tables.every(t=>!t.table&&!t.columns));
   assert(role.functions.every(f=>f.execute===(role.role==='service_role'&&f.signature.startsWith('public.'))));
  }
  const baseline_sha256=await pgHash(db,before),installed_sha256=await pgHash(db,after);
  if(write){
   const out=(file,value)=>fs.writeFileSync(path.join(dir,file),JSON.stringify(value,null,2)+'\n');
   fs.writeFileSync(path.join(dir,'changes.sql'),parts.map(read).join('\n'));
   out('before-catalog.json',before);out('after-catalog.json',after);
   out('catalog-pins.json',{format:'selqiro-advertising-review-catalog-pins-v1',source_base_commit:'deb7820e71bfc4ad396c8c454fd2848cb1753246',
    engine:'PostgreSQL 17.6',baseline_sha256,installed_sha256,retained_installed_drafts_sha256:retainedDraftCatalog,
    retained_source_sha256:retained,fixture_scope:'Exact accepted private draft/banner catalog; active-admin column types independently matched to retained featured-discovery contract. Only synthetic accounts and media descriptors; no actual media or hosted user rows.'});
   const result=spawnSync('python3',['-I','-B',path.join(dir,'build_release.py')],{cwd:root,encoding:'utf8'});
   assert.equal(result.status,0,result.stderr+'\n'+result.stdout);
  }else{
   const pins=JSON.parse(read('catalog-pins.json'));assert.equal(pins.baseline_sha256,baseline_sha256);assert.equal(pins.installed_sha256,installed_sha256);
   assert.deepEqual(pins.retained_source_sha256,retained);assert.deepEqual(before,JSON.parse(read('before-catalog.json')));assert.deepEqual(after,JSON.parse(read('after-catalog.json')));
  }
  assert.deepEqual(retainedSources(),retained);
  return {baseline_sha256,installed_sha256,retained_installed_drafts_sha256:retainedDraftCatalog,
   private_tables:after.review.relations.length,service_rpc_count:6,unchanged_draft_catalog:true,external_calls:0};
 }finally{await db.close();}
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log(JSON.stringify(await capture({write:process.argv.includes('--write')})));
