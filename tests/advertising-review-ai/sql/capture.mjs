import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createNativeDatabase,setup,root,dir,read,source,digest,pgHash,parts} from './fixture.mjs';
import {retainedSources as retainedDecisionSources} from '../../advertising-review-decision/sql/capture.mjs';
export const retainedBaseline='ffd4c8f3321bbda22e34307bd76126b9ff37e012ae9daacfd24e48115b0f5202';
export const catalog=async db=>(await db.query(read('catalog-query.sql'))).rows[0].result;
export function retainedSources(){
 const retained=retainedDecisionSources(),prefix='supabase/releases/advertising-review-decision-v1/';
 const c=JSON.parse(source(prefix+'expected-contract.json'));assert.equal(c.installed_sha256,retainedBaseline);
 for(const [file,hash]of Object.entries({...c.source_sha256,...c.sql_sha256})){assert.equal(digest(source(prefix+file)),hash,file);retained[prefix+file]=hash;}
 for(const file of ['expected-contract.json','cli-pin.json'])retained[prefix+file]=digest(source(prefix+file));
 return retained;
}
export function assertAdditive(before,after){
 assert.equal(before.ai.schema,null);assert.equal(before.ai.functions.length,0);assert.equal(before.ai.relations.length,0);
 const restored=structuredClone(after);restored.ai=before.ai;
 const oldFunctions=new Set(before.review.functions.map(f=>f.signature));
 const added=after.review.functions.filter(f=>!oldFunctions.has(f.signature));assert.equal(added.length,8);
 assert(added.every(f=>f.signature.startsWith('public.')&&f.definer));
 restored.review.functions=restored.review.functions.filter(f=>oldFunctions.has(f.signature));
 for(const a of restored.review.api_permissions)a.functions=a.functions.filter(f=>oldFunctions.has(f.signature));
 assert.deepEqual(restored,before,'existing drafts, review functions, tables, grants and dependencies stay byte-for-byte unchanged');
 assert.equal(after.ai.relations.length,3);assert(after.ai.relations.every(r=>r.rls));
 for(const a of after.ai.api_permissions){assert.equal(a.private_schema,false);assert(a.tables.every(t=>!t.table&&!t.columns));assert(a.functions.every(f=>!f.execute));}
 for(const a of after.review.api_permissions)for(const f of a.functions.filter(f=>added.some(v=>v.signature===f.signature)))assert.equal(f.execute,a.role==='service_role');
 return added.map(f=>f.signature);
}
export async function capture({write=false}={}){
 const retained=retainedSources(),db=await createNativeDatabase();
 try{
  await setup(db,{upgrade:false});assert.equal((await db.query('SHOW server_version')).rows[0].server_version,'17.6');
  const before=await catalog(db),old={...before};delete old.ai;
  assert.deepEqual(old,JSON.parse(source('supabase/releases/advertising-review-decision-v1/after-catalog.json')));assert.equal(await pgHash(db,old),retainedBaseline);
  for(const part of parts)await db.exec(read(part));const after=await catalog(db);const added=assertAdditive(before,after);
  const baseline=await pgHash(db,before),installed=await pgHash(db,after);
  if(write){
   const out=(file,v)=>fs.writeFileSync(path.join(dir,file),JSON.stringify(v,null,2)+'\n');
   fs.writeFileSync(path.join(dir,'changes.sql'),parts.map(read).join('\n'));
   out('before-catalog.json',before);out('after-catalog.json',after);
   out('catalog-pins.json',{format:'selqiro-advertising-review-ai-catalog-pins-v1',source_base_commit:'7d8ab0c6106770763e224f6d7c6b4494d3a184b9',engine:'PostgreSQL 17.6',
    baseline_sha256:baseline,installed_sha256:installed,retained_catalog_sha256:retainedBaseline,retained_source_sha256:retained,new_service_rpcs:added,
    fixture_scope:'Exact accepted decision catalog plus entirely additive private AI namespace and v2 wrappers. Synthetic accounts only; no real user data, provider calls, hosted DB reads or writes.'});
   const built=spawnSync('python3',['-I','-B',path.join(dir,'build_release.py')],{cwd:root,encoding:'utf8'});assert.equal(built.status,0,built.stdout+'\n'+built.stderr);
  }else{
   const pins=JSON.parse(read('catalog-pins.json'));assert.equal(pins.baseline_sha256,baseline);assert.equal(pins.installed_sha256,installed);
   assert.deepEqual(pins.retained_source_sha256,retained);assert.deepEqual(before,JSON.parse(read('before-catalog.json')));assert.deepEqual(after,JSON.parse(read('after-catalog.json')));
  }
  return {engine:'PostgreSQL 17.6',baseline_sha256:baseline,installed_sha256:installed,retained_catalog_sha256:retainedBaseline,old_rpc_definitions_unchanged:true,new_service_rpcs:added.length,external_calls:0};
 }finally{await db.close();}
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log(JSON.stringify(await capture({write:process.argv.includes('--write')})));
