// Capture the exact installed advertising catalog and a one-function update.
// No hosted database, remote credentials or historical release writes.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createNativeDatabase,setup,root,read as oldRead,digest,catalog,pgHash} from '../../advertising-server/sql/fixture.mjs';
import {assertRetainedSources,assertRetainedDependencies} from '../../advertising-server/sql/capture.mjs';

export const dir=path.join(root,'supabase/releases/advertising-banner-v1');
export const read=file=>fs.readFileSync(path.join(dir,file),'utf8');
export const baseline='ef1e8cc4d7f1fc44ae188985713bc5502fecd269ade9e2ca07ef2bfce467bc10';
export const changedFunction='advertising_drafts_private.valid_fields(text)';

export function assertOnlyValidatorChanged(before,after){
 const old=before.advertising.functions.find(f=>f.signature===changedFunction);
 const next=after.advertising.functions.find(f=>f.signature===changedFunction);
 assert(old&&next);assert.notEqual(old.definition_sha256,next.definition_sha256);
 const restored=structuredClone(after);
 restored.advertising.functions.find(f=>f.signature===changedFunction).definition_sha256=old.definition_sha256;
 assert.deepEqual(restored,before,'only the private validator definition may differ');
}

export function retainedSources(){
 assertRetainedSources();
 const oldContract=JSON.parse(oldRead('expected-contract.json'));
 assert.equal(oldContract.installed_sha256,baseline);
 const pins={...oldContract.retained_source_sha256};
 for(const [file,expected] of Object.entries({...oldContract.source_sha256,...oldContract.sql_sha256})){
  assert.equal(digest(oldRead(file)),expected,file);
  pins['supabase/releases/advertising-drafts-v1/'+file]=expected;
 }
 for(const file of ['expected-contract.json','cli-pin.json'])pins['supabase/releases/advertising-drafts-v1/'+file]=digest(oldRead(file));
 return pins;
}

export async function capture({write=false}={}){
 const retained=retainedSources();
 const db=await createNativeDatabase();
 try{
  await setup(db,{install:true});
  assert.equal((await db.query('SHOW server_version')).rows[0].server_version,'17.6');
  const before=await catalog(db);assertRetainedDependencies(before.dependencies);
  assert.deepEqual(before,JSON.parse(oldRead('after-catalog.json')));
  assert.equal(await pgHash(db,before),baseline);
  await db.exec(read('changes.sql'));
  const after=await catalog(db);assertOnlyValidatorChanged(before,after);
  const installed=await pgHash(db,after);
  if(write){
   const out=(file,value)=>fs.writeFileSync(path.join(dir,file),JSON.stringify(value,null,2)+'\n');
   out('before-catalog.json',before);out('after-catalog.json',after);
   out('catalog-pins.json',{format:'selqiro-advertising-banner-catalog-pins-v1',source_base_commit:'4c5795e21837bef8625925d10e3c0a448a5dfe37',
    engine:'PostgreSQL 17.6',baseline_sha256:baseline,installed_sha256:installed,retained_source_sha256:retained,
    changed_function:changedFunction,fixture_scope:'Accepted installed private-draft catalog reconstructed from immutable sources in isolated PostgreSQL 17.6; one validator definition changes; no user data is copied or rewritten.'});
   const generated=spawnSync('python3',['-I','-B',path.join(dir,'build_release.py')],{cwd:root,encoding:'utf8'});
   assert.equal(generated.status,0,generated.stderr+'\n'+generated.stdout);
  }else{
   const pins=JSON.parse(read('catalog-pins.json'));
   assert.deepEqual(before,JSON.parse(read('before-catalog.json')));assert.deepEqual(after,JSON.parse(read('after-catalog.json')));
   assert.equal(pins.baseline_sha256,baseline);assert.equal(pins.installed_sha256,installed);
   assert.deepEqual(pins.retained_source_sha256,retained);
  }
  assert.deepEqual(retainedSources(),retained,'historical sources remain immutable');
  return {baseline_sha256:baseline,installed_sha256:installed,changed_functions:[changedFunction],private_tables:after.advertising.relations.length,
   service_rpc_count:after.advertising.functions.filter(f=>f.signature.startsWith('public.')).length};
 }finally{await db.close();}
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log(JSON.stringify(await capture({write:process.argv.includes('--write')})));
