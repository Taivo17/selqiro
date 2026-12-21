import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createNativeDatabase,setup,root,dir,read,source,digest,pgHash,parts} from './fixture.mjs';
import {retainedSources as retainedAiSources} from '../../advertising-review-ai/sql/capture.mjs';
export const retainedBaseline='11c5ff34886479eee4ccdbad3797c86a4f4bc93ff3ed806c8533cfff883dbfeb';
export const catalog=async db=>(await db.query(read('catalog-query.sql'))).rows[0].result;
export const changedFunctions=[
 'advertising_drafts_private.record_json(advertising_drafts_private.drafts)',
 'public.get_my_advertising_draft_v1(uuid,uuid)',
 'public.save_my_advertising_draft_v1(uuid,uuid,uuid,uuid,jsonb)',
 'public.begin_my_advertising_draft_photo_v1(uuid,uuid,uuid,uuid,uuid,text,bigint,text,integer,text)',
 'public.get_my_advertising_draft_media_v1(uuid,uuid,uuid,uuid)',
 'public.claim_advertising_draft_cleanup_v1(uuid)',
 'public.finish_advertising_draft_cleanup_v1(uuid,uuid)',
 'advertising_review_private.snapshot(advertising_drafts_private.drafts)',
 'advertising_review_private.valid_complete(advertising_drafts_private.drafts)',
 'public.get_advertising_review_photo_v1(uuid,uuid,uuid,uuid,uuid)',
 'advertising_review_ai_private.result_ok(text,jsonb,jsonb)',
].sort();
export function retainedSources(){
 const retained=retainedAiSources(),prefix='supabase/releases/advertising-review-ai-v1/';
 const c=JSON.parse(source(prefix+'expected-contract.json'));assert.equal(c.installed_sha256,retainedBaseline);
 for(const [file,hash]of Object.entries({...c.source_sha256,...c.sql_sha256})){assert.equal(digest(source(prefix+file)),hash,file);retained[prefix+file]=hash;}
 for(const file of ['expected-contract.json','cli-pin.json'])retained[prefix+file]=digest(source(prefix+file));
 return retained;
}
export function assertBounded(before,after){
 const restored=structuredClone(after),changed=[];
 for(const [prior,current]of [[before.drafts.advertising,restored.drafts.advertising],[before.review,restored.review],[before.ai,restored.ai]]){
  assert.equal(current.functions.length,prior.functions.length,'no new RPC or private function');
  for(const f of current.functions){
   const old=prior.functions.find(v=>v.signature===f.signature);assert(old,f.signature);
   if(f.definition_sha256!==old.definition_sha256){
    assert(changedFunctions.includes(f.signature),'unexpected function: '+f.signature);changed.push(f.signature);
    f.definition_sha256=old.definition_sha256;
   }
  }
 }
 assert.deepEqual(changed.sort(),changedFunctions);
 const d=restored.drafts.advertising.relations.find(r=>r.name==='drafts');
 assert.deepEqual(d.columns.filter(c=>c.name==='mobile_photo_id'),[{acl:null,name:'mobile_photo_id',type:'uuid',default:null,identity:'',not_null:false,generated:''}]);
 d.columns=d.columns.filter(c=>c.name!=='mobile_photo_id');
 const index=d.indexes.filter(v=>v.definition.startsWith('CREATE INDEX advertising_draft_mobile_photo_ref '));
 assert.equal(index.length,1);assert.equal(index[0].valid,true);assert.equal(index[0].ready,true);
 assert.match(index[0].definition,/\(mobile_photo_id\) WHERE \(mobile_photo_id IS NOT NULL\)$/);
 d.indexes=d.indexes.filter(v=>!index.includes(v));
 const constraint=d.constraints.filter(v=>v.name==='advertising_draft_mobile_photo_role');
 assert.deepEqual(constraint,[{name:'advertising_draft_mobile_photo_role',deferred:false,validated:true,deferrable:false,
  definition:'CHECK (((mobile_photo_id IS NULL) OR ((photo_id IS NOT NULL) AND (mobile_photo_id <> photo_id) AND advertising_drafts_private.valid_id(mobile_photo_id))))'}]);
 d.constraints=d.constraints.filter(v=>!constraint.includes(v));
 assert.deepEqual(restored,before,'all other definitions, columns, ownership, permissions, storage, policies and dependencies retained');
 return changed;
}
export async function capture({write=false}={}){
 const retained=retainedSources(),db=await createNativeDatabase();
 try{
  await setup(db,{upgrade:false});assert.equal((await db.query('SHOW server_version')).rows[0].server_version,'17.6');
  const before=await catalog(db);assert.deepEqual(before,JSON.parse(source('supabase/releases/advertising-review-ai-v1/after-catalog.json')));
  assert.equal(await pgHash(db,before),retainedBaseline);
  for(const part of parts)await db.exec(read(part));
  const after=await catalog(db);assertBounded(before,after);
  const baseline=await pgHash(db,before),installed=await pgHash(db,after);
  if(write){
   const out=(file,v)=>fs.writeFileSync(path.join(dir,file),JSON.stringify(v,null,2)+'\n');
   fs.writeFileSync(path.join(dir,'changes.sql'),parts.map(read).join('\n'));
   out('before-catalog.json',before);out('after-catalog.json',after);
   out('catalog-pins.json',{format:'selqiro-advertising-mobile-image-catalog-pins-v1',source_base_commit:'170733a13a095105e0bdb7d586971a7bfe875b70',engine:'PostgreSQL 17.6',
    baseline_sha256:baseline,installed_sha256:installed,retained_catalog_sha256:retainedBaseline,retained_source_sha256:retained,changed_functions:changedFunctions,
    fixture_scope:'Exact accepted AI review catalog plus one optional draft asset role and eleven bounded function replacements. Synthetic accounts only; no provider calls, hosted DB access, data backfill or new API permissions.'});
   const built=spawnSync('python3',['-I','-B',path.join(dir,'build_release.py')],{cwd:root,encoding:'utf8'});assert.equal(built.status,0,built.stdout+'\n'+built.stderr);
  }else{
   const pins=JSON.parse(read('catalog-pins.json'));assert.equal(pins.baseline_sha256,baseline);assert.equal(pins.installed_sha256,installed);
   assert.deepEqual(pins.retained_source_sha256,retained);assert.deepEqual(before,JSON.parse(read('before-catalog.json')));assert.deepEqual(after,JSON.parse(read('after-catalog.json')));
  }
  return {engine:'PostgreSQL 17.6',baseline_sha256:baseline,installed_sha256:installed,changed_functions:changedFunctions.length,new_service_rpcs:0,new_private_tables:0,external_calls:0};
 }finally{await db.close();}
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log(JSON.stringify(await capture({write:process.argv.includes('--write')})));
