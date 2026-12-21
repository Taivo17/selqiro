// Exact accepted review catalog, measured only in native PostgreSQL 17.6.
// This captures schema definitions and permissions; it never copies user rows.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createNativeDatabase,setup,root,dir,read,source,digest,pgHash} from './fixture.mjs';
import {retainedSources as retainedReviewSources} from '../../advertising-review/sql/capture.mjs';
export const baseline='d060a6752f8aa9073229e964389be468d7923de1f50fcbda4eb15865c86e62b5';
export const changedFunction='public.decide_advertising_review_v1(uuid,uuid,uuid,uuid,text,text,uuid)';
export const changedConstraint='advertising_review_private.reviews.reviews_check1';
export const catalog=async db=>(await db.query(read('catalog-query.sql'))).rows[0].result;
export function assertOnlyDecisionChanged(before,after){
 const old=before.review.functions.find(f=>f.signature===changedFunction);
 const next=after.review.functions.find(f=>f.signature===changedFunction);
 assert(old&&next);assert.notEqual(old.definition_sha256,next.definition_sha256);
 const oldCheck=before.review.relations.find(r=>r.name==='reviews').constraints.find(c=>c.name==='reviews_check1');
 const nextCheck=after.review.relations.find(r=>r.name==='reviews').constraints.find(c=>c.name==='reviews_check1');
 assert.notEqual(oldCheck.definition,nextCheck.definition);
 const restored=structuredClone(after);
 restored.review.functions.find(f=>f.signature===changedFunction).definition_sha256=old.definition_sha256;
 restored.review.relations.find(r=>r.name==='reviews').constraints.find(c=>c.name==='reviews_check1').definition=oldCheck.definition;
 assert.deepEqual(restored,before,'only the decision RPC and conditional reason CHECK may differ');
}
export function retainedSources(){
 const retained=retainedReviewSources();
 const prefix='supabase/releases/advertising-review-v1/';
 const contract=JSON.parse(source(prefix+'expected-contract.json'));assert.equal(contract.installed_sha256,baseline);
 for(const [file,expected] of Object.entries({...contract.source_sha256,...contract.sql_sha256})){
  assert.equal(digest(source(prefix+file)),expected,file);retained[prefix+file]=expected;
 }
 for(const file of ['expected-contract.json','cli-pin.json'])retained[prefix+file]=digest(source(prefix+file));
 return retained;
}
export async function capture({write=false}={}){
 const retained=retainedSources(),db=await createNativeDatabase();
 try{
  await setup(db,{upgrade:false});assert.equal((await db.query('SHOW server_version')).rows[0].server_version,'17.6');
  const before=await catalog(db);assert.deepEqual(before,JSON.parse(source('supabase/releases/advertising-review-v1/after-catalog.json')));
  assert.equal(await pgHash(db,before),baseline);
  await db.exec(read('changes.sql'));const after=await catalog(db);assertOnlyDecisionChanged(before,after);
  const installed=await pgHash(db,after);
  if(write){
   const out=(file,value)=>fs.writeFileSync(path.join(dir,file),JSON.stringify(value,null,2)+'\n');
   out('before-catalog.json',before);out('after-catalog.json',after);
   out('catalog-pins.json',{format:'selqiro-advertising-review-decision-catalog-pins-v1',
    source_base_commit:'850fd29314faf02558bc3fcfb02a286f958e32b5',engine:'PostgreSQL 17.6',
    baseline_sha256:baseline,installed_sha256:installed,retained_source_sha256:retained,
    changed_functions:[changedFunction],changed_constraints:[changedConstraint],
    fixture_scope:'Exact accepted manual-review catalog reconstructed from immutable sources in isolated PostgreSQL 17.6. One decision RPC body and one reason CHECK change; synthetic accounts only, no user data copied or rewritten.'});
   const generated=spawnSync('python3',['-I','-B',path.join(dir,'build_release.py')],{cwd:root,encoding:'utf8'});
   assert.equal(generated.status,0,generated.stderr+'\n'+generated.stdout);
  }else{
   const pins=JSON.parse(read('catalog-pins.json'));
   assert.deepEqual(before,JSON.parse(read('before-catalog.json')));assert.deepEqual(after,JSON.parse(read('after-catalog.json')));
   assert.equal(pins.baseline_sha256,baseline);assert.equal(pins.installed_sha256,installed);
   assert.deepEqual(pins.retained_source_sha256,retained);
  }
  assert.deepEqual(retainedSources(),retained,'historical sources remain immutable');
  return {engine:'PostgreSQL 17.6',baseline_sha256:baseline,installed_sha256:installed,
   changed_functions:[changedFunction],changed_constraints:[changedConstraint],
   unchanged_draft_catalog:true,unchanged_permissions:true,external_calls:0};
 }finally{await db.close();}
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log(JSON.stringify(await capture({write:process.argv.includes('--write')})));
