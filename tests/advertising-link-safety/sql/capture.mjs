import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createNativeDatabase,setup,root,dir,read,source,digest,pgHash,parts} from './fixture.mjs';
import {retainedSources as retainedMobileSources} from '../../advertising-mobile-image/sql/capture.mjs';
export const retainedBaseline='b9880dccdf1b466c5c1ec76aef657a83266d6ce65a5a64d9498bf01e8fd8362f';
export const catalog=async db=>(await db.query(read('catalog-query.sql'))).rows[0].result;
export function retainedSources(){
 const retained=retainedMobileSources(),prefix='supabase/releases/advertising-mobile-image-v1/';
 const c=JSON.parse(source(prefix+'expected-contract.json'));assert.equal(c.installed_sha256,retainedBaseline);
 for(const [file,hash]of Object.entries({...c.source_sha256,...c.sql_sha256})){assert.equal(digest(source(prefix+file)),hash,file);retained[prefix+file]=hash;}
 for(const file of ['expected-contract.json','cli-pin.json'])retained[prefix+file]=digest(source(prefix+file));
 return retained;
}
export function assertAdditive(before,after){
 assert.equal(before.linkSafety.schema,null);assert.equal(before.linkSafety.functions.length,0);assert.equal(before.linkSafety.relations.length,0);
 const restored=structuredClone(after);restored.linkSafety=before.linkSafety;
 assert.deepEqual(restored,before,'existing drafts, mobile image, review, AI, permissions and dependencies unchanged');
 const added=after.linkSafety.functions.filter(f=>f.signature.startsWith('public.'));
 assert.equal(added.length,3);assert(added.every(f=>f.definer));
 assert.equal(after.linkSafety.relations.length,2);assert(after.linkSafety.relations.every(r=>r.rls));
 for(const a of after.linkSafety.api_permissions){
  assert.equal(a.private_schema,false);assert(a.tables.every(t=>!t.table&&!t.columns));
  for(const f of a.functions)assert.equal(f.execute,a.role==='service_role'&&f.signature.startsWith('public.'));
 }
 assert.equal(after.linkSafety.storage_policy.length,0);assert.equal(after.linkSafety.outside_triggers.length,0);
 return added.map(f=>f.signature);
}
export async function capture({write=false}={}){
 const retained=retainedSources(),db=await createNativeDatabase();
 try{
  await setup(db,{upgrade:false});assert.equal((await db.query('SHOW server_version')).rows[0].server_version,'17.6');
  const before=await catalog(db),old={...before};delete old.linkSafety;
  assert.deepEqual(old,JSON.parse(source('supabase/releases/advertising-mobile-image-v1/after-catalog.json')));
  assert.equal(await pgHash(db,old),retainedBaseline);
  for(const part of parts)await db.exec(read(part));const after=await catalog(db),added=assertAdditive(before,after);
  const baseline=await pgHash(db,before),installed=await pgHash(db,after);
  if(write){
   const out=(file,v)=>fs.writeFileSync(path.join(dir,file),JSON.stringify(v,null,2)+'\n');
   fs.writeFileSync(path.join(dir,'changes.sql'),parts.map(read).join('\n'));
   out('before-catalog.json',before);out('after-catalog.json',after);
   out('catalog-pins.json',{format:'selqiro-advertising-link-safety-catalog-pins-v1',source_base_commit:'9ae50564df32eb14239a2e6f09f3aedf5c70ee01',engine:'PostgreSQL 17.6',
    baseline_sha256:baseline,installed_sha256:installed,retained_catalog_sha256:retainedBaseline,retained_source_sha256:retained,new_service_rpcs:added,
    fixture_scope:'Exact accepted optional-phone-image catalog plus entirely additive link-safety namespace and three service-only RPCs. Synthetic accounts only; no provider calls, hosted DB access, data backfill, publication or payment authority.'});
   const built=spawnSync('python3',['-I','-B',path.join(dir,'build_release.py')],{cwd:root,encoding:'utf8'});assert.equal(built.status,0,built.stdout+'\n'+built.stderr);
  }else{
   const pins=JSON.parse(read('catalog-pins.json'));assert.equal(pins.baseline_sha256,baseline);assert.equal(pins.installed_sha256,installed);
   assert.deepEqual(pins.retained_source_sha256,retained);assert.deepEqual(before,JSON.parse(read('before-catalog.json')));assert.deepEqual(after,JSON.parse(read('after-catalog.json')));
  }
  return {engine:'PostgreSQL 17.6',baseline_sha256:baseline,installed_sha256:installed,retained_catalog_sha256:retainedBaseline,
   old_definitions_unchanged:true,new_service_rpcs:added.length,new_private_tables:2,external_calls:0};
 }finally{await db.close();}
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log(JSON.stringify(await capture({write:process.argv.includes('--write')})));
