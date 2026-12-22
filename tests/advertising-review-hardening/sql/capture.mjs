import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createNativeDatabase,setup,root,dir,read,source,digest,pgHash,parts} from './fixture.mjs';
import {retainedSources as retainedLinkSources} from '../../advertising-link-safety/sql/capture.mjs';

export const baseCommit='fb7d78a9ca809661063f0ed7e4cf33693ad234c9';
export const retainedBaseline='e7d8cf348160bf3a68a6760a47ccf1557344eef133319b51b0abf28fbe2a3b8a';
export const catalog=async db=>(await db.query(read('catalog-query.sql'))).rows[0].result;
export const changedFunctions=[
  'public.begin_my_advertising_draft_photo_v1(uuid,uuid,uuid,uuid,uuid,text,bigint,text,integer,text)',
  'public.prepare_advertising_draft_photo_v1(uuid,uuid,uuid,uuid,text,integer,text,integer,integer,integer,uuid)',
  'public.save_my_advertising_draft_v1(uuid,uuid,uuid,uuid,jsonb)',
  'public.submit_my_advertising_review_v1(uuid,uuid,uuid,uuid,uuid,uuid)',
  'public.submit_my_advertising_review_v2(uuid,uuid,uuid,uuid,uuid,uuid,text)',
  'public.get_advertising_review_photo_v1(uuid,uuid,uuid,uuid,uuid)',
  'public.decide_advertising_review_v1(uuid,uuid,uuid,uuid,text,text,uuid)',
  'public.decide_advertising_review_v2(uuid,uuid,uuid,uuid,text,text,uuid,jsonb)',
  'public.claim_advertising_review_ai_v1(uuid,uuid,text,uuid,uuid,uuid,text,text,text,jsonb)',
  'public.finish_advertising_review_ai_v1(uuid,uuid,text,uuid,uuid,uuid,jsonb,text,jsonb)',
  'public.read_advertising_review_ai_v1(uuid,uuid,uuid,uuid)',
  'public.claim_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid,uuid,text)',
  'public.finish_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid,uuid,jsonb,text,integer)',
  'public.read_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid)',
].sort();
const conflictPattern=/RAISE EXCEPTION 'AD_(?:DRAFT|REVIEW)_CONFLICT' USING ERRCODE='40001'/g;
const groups=value=>[value.drafts.advertising,value.review,value.ai,value.linkSafety];

export function retainedSources(){
  const retained=retainedLinkSources(),prefix='supabase/releases/advertising-link-safety-v1/';
  const contract=JSON.parse(source(prefix+'expected-contract.json'));
  assert.equal(contract.installed_sha256,retainedBaseline);
  for(const [file,hash]of Object.entries({...contract.source_sha256,...contract.sql_sha256})){
    assert.equal(digest(source(prefix+file)),hash,file);retained[prefix+file]=hash;
  }
  for(const file of ['expected-contract.json','cli-pin.json'])retained[prefix+file]=digest(source(prefix+file));
  return retained;
}

export function assertBounded(before,after){
  const restored=structuredClone(after),changed=[];
  for(const [index,current]of groups(restored).entries()){
    const prior=groups(before)[index];assert.equal(current.functions.length,prior.functions.length,'no new function');
    for(const fn of current.functions){
      const old=prior.functions.find(value=>value.signature===fn.signature);assert(old,fn.signature);
      if(fn.definition_sha256!==old.definition_sha256){
        assert(changedFunctions.includes(fn.signature),'unexpected function: '+fn.signature);
        changed.push(fn.signature);fn.definition_sha256=old.definition_sha256;
      }
    }
  }
  assert.deepEqual(changed.sort(),changedFunctions);
  assert.deepEqual(restored,before,'all other definitions, ownership, permissions, tables, Storage and dependencies retained');
  return changed;
}

export async function definitions(db){
  return (await db.query(`SELECT p.oid::regprocedure::text AS signature,pg_get_functiondef(p.oid) AS definition
    FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
    WHERE p.prokind='f' AND (n.nspname LIKE 'advertising_%' OR n.nspname='public' AND p.proname LIKE '%advertising%')
    ORDER BY 1`)).rows;
}

export async function capture({write=false}={}){
  const retained=retainedSources(),db=await createNativeDatabase();
  try{
    await setup(db,{upgrade:false});assert.equal((await db.query('SHOW server_version')).rows[0].server_version,'17.6');
    const before=await catalog(db);assert.deepEqual(before,JSON.parse(source('supabase/releases/advertising-link-safety-v1/after-catalog.json')));
    assert.equal(await pgHash(db,before),retainedBaseline);
    const original=await definitions(db),changed=original.filter(fn=>fn.definition.includes("'40001'"));
    assert.deepEqual(changed.map(fn=>fn.signature).sort(),changedFunctions,'all advertising custom serialization failures are bounded');
    const replacements=changed.map(fn=>{
      const count=[...fn.definition.matchAll(conflictPattern)].length;assert(count>0,fn.signature);
      const definition=fn.definition.replace(conflictPattern,match=>match.replace("'40001'","'PT409'"));
      assert(!definition.includes("'40001'"),'no unrelated serialization code is rewritten');
      return {...fn,installedDefinition:definition,conflictSites:count};
    });
    assert.equal(replacements.reduce((sum,fn)=>sum+fn.conflictSites,0),22);
    const sql='-- Exact accepted PostgreSQL definitions. Only intentional AD_DRAFT_CONFLICT /\n'
      +'-- AD_REVIEW_CONFLICT SQLSTATE changes from retryable 40001 to terminal PT409.\n'
      +'-- Version, current-snapshot, ownership, asset and decision guards remain unchanged.\n'
      +replacements.map(fn=>fn.installedDefinition.trimEnd()+';\n').join('\n');
    if(write)fs.writeFileSync(path.join(dir,parts[0]),sql);else assert.equal(read(parts[0]),sql);
    await db.exec(sql);
    const after=await catalog(db);assertBounded(before,after);
    const installedDefinitions=await definitions(db);
    for(const fn of original){
      const expected=replacements.find(value=>value.signature===fn.signature)?.installedDefinition??fn.definition;
      assert.equal(installedDefinitions.find(value=>value.signature===fn.signature)?.definition,expected,fn.signature);
    }
    assert(installedDefinitions.every(fn=>!fn.definition.includes("'40001'")));
    const baseline=await pgHash(db,before),installed=await pgHash(db,after);
    const inventory=replacements.map(fn=>({signature:fn.signature,before_definition_sha256:digest(fn.definition),
      after_definition_sha256:digest(fn.installedDefinition),conflict_sites:fn.conflictSites,from_sqlstate:'40001',to_sqlstate:'PT409'}));
    if(write){
      const out=(file,value)=>fs.writeFileSync(path.join(dir,file),JSON.stringify(value,null,2)+'\n');
      fs.writeFileSync(path.join(dir,'changes.sql'),sql);
      out('before-catalog.json',before);out('after-catalog.json',after);out('function-replacements.json',inventory);
      out('catalog-pins.json',{format:'selqiro-advertising-review-hardening-catalog-pins-v1',source_base_commit:baseCommit,engine:'PostgreSQL 17.6',
        baseline_sha256:baseline,installed_sha256:installed,retained_catalog_sha256:retainedBaseline,retained_source_sha256:retained,
        changed_functions:changedFunctions,terminal_conflict_sites:22,
        fixture_scope:'Exact accepted link-safety catalog. Fourteen existing function definitions change only 22 intentional AD_*_CONFLICT SQLSTATE values from 40001 to PT409. Synthetic accounts; no hosted database, provider, data backfill, new API authority or Storage changes.'});
      const built=spawnSync('python3',['-I','-B',path.join(dir,'build_release.py')],{cwd:root,encoding:'utf8'});
      assert.equal(built.status,0,built.stdout+'\n'+built.stderr);
    }else{
      const pins=JSON.parse(read('catalog-pins.json'));assert.equal(pins.baseline_sha256,baseline);assert.equal(pins.installed_sha256,installed);
      assert.deepEqual(pins.retained_source_sha256,retained);assert.deepEqual(before,JSON.parse(read('before-catalog.json')));
      assert.deepEqual(after,JSON.parse(read('after-catalog.json')));assert.deepEqual(inventory,JSON.parse(read('function-replacements.json')));
      assert.equal(read('changes.sql'),sql);
    }
    return {engine:'PostgreSQL 17.6',baseline_sha256:baseline,installed_sha256:installed,
      changed_functions:changedFunctions.length,terminal_conflict_sites:22,new_service_rpcs:0,new_private_tables:0,external_calls:0};
  }finally{await db.close();}
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log(JSON.stringify(await capture({write:process.argv.includes('--write')})));
