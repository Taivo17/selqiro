// Reproducible local catalog capture. Never substitutes synthetic function pins
// for accepted ones and never contacts the linked/hosted project.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createNativeDatabase,setup,source,dir,root,read,digest,parts,catalog,pgHash} from './fixture.mjs';
export const retainedPins={
 'supabase/releases/profile-location-v1/changes.sql':'efb63861ed24b046df17cfcf4d634e8fc292fac75514b920a99f4f1eb3b5369d',
 'supabase/releases/profile-location-v1/expected-contract.json':'9a78b7ce6cd9aa6ba0221803095b98b1e21c54c5335a4b3d910d3c4af7d5657a',
 'supabase/releases/discovery-location-v1/00_core.sql':'1f5edf660e139ec1a67d01157a66ae5ddefb185eed4d5a10515ad6502f7e9eff',
 'supabase/releases/discovery-location-v1/01_centers.sql':'2d46808d3c7e502ebfbf0eb884c0ba127bb1fd789ff71b1fdbe641168c4fc187',
 'supabase/releases/discovery-location-v1/target-manifest.json':'a59c87ec5d67990b8feb61c424e302164ea4e5a8850ab932724e0916ecfde89d',
};
export function assertRetainedSources(){
 for(const [file,expected] of Object.entries(retainedPins))assert.equal(digest(source(file)),expected,file);
 const target=JSON.parse(source('supabase/releases/discovery-location-v1/target-manifest.json'));
 for(const file of ['00_core.sql','01_centers.sql'])assert.equal(digest(source('supabase/releases/discovery-location-v1/'+file)),target.sources.find(x=>x.path===file).sha256);
}
export function assertRetainedDependencies(actual){
 assertRetainedSources();
 const accepted=JSON.parse(source('supabase/releases/profile-location-v1/expected-contract.json'));
 const expected=accepted.new_catalog.functions.filter(f=>['lock_owner','require_account','valid_location'].some(n=>f.name==='profile_location_private.'+n+'('+({lock_owner:'uuid,uuid',require_account:'uuid',valid_location:'jsonb'})[n]+')'));
 assert.equal(expected.length,3);assert.equal(actual.functions.length,4);
 for(const pin of expected){
  const found=actual.functions.find(f=>f.signature===pin.name);assert(found,pin.name);
  assert.equal(found.owner,pin.owner);assert.equal(found.definition_sha256,pin.definition_sha256);
  assert.deepEqual(found.private_acl,pin.grants.map(({grantee,grantable,privilege})=>({grantee,grantable,privilege})));
  assert.deepEqual(found.private_api_execute,pin.effective);
 }
 assert.deepEqual(actual.functions.find(f=>f.signature==='auth.role()'),{signature:'auth.role()',owner:'supabase_auth_admin',
  definition_sha256:'c96a9358b02089b03f3962fd85c5f83c9d64f32240481915c0efe74398dc761b',private_acl:null,private_api_execute:null});
 const types={
  'auth.users':{id:'uuid',created_at:'timestamp with time zone',deleted_at:'timestamp with time zone',banned_until:'timestamp with time zone'},
  'account_lifecycle_private.account_states':{account_user_id:'uuid',state:'text',revision:'bigint'},
  'public.profiles':{id:'uuid',active_identity_id:'uuid'},
  'public.identities':{id:'uuid',type:'text',status:'text',user_id:'uuid',business_account_id:'uuid'},
  'public.business_accounts':{id:'uuid',owner_user_id:'uuid',status:'text'},
  'public.business_members':{business_account_id:'uuid',user_id:'uuid',status:'text'},
  'storage.objects':{bucket_id:'text',name:'text'},
  'storage.buckets':{id:'text',public:'boolean',file_size_limit:'bigint',allowed_mime_types:'text[]'},
 };
 const columns=Object.entries(types).flatMap(([relation,columns])=>Object.entries(columns).map(([name,type])=>({relation,name,type})))
  .sort((a,b)=>a.relation<b.relation?-1:a.relation>b.relation?1:a.name<b.name?-1:a.name>b.name?1:0);
 assert.deepEqual(actual.columns,columns);assert.deepEqual(actual.unexpected_overloads,[]);
 assert.deepEqual(actual.private_bucket,{id:'listing-publication-private',public:false,file_size_limit:26214400,
  allowed_mime_types:['application/octet-stream','image/webp']});
 assert.deepEqual(actual.storage_rls,{rls:true,force_rls:false});
 assert.deepEqual(actual.browser_roles,[{name:'anon',superuser:false,bypass_rls:false},{name:'authenticated',superuser:false,bypass_rls:false}]);
 assert.deepEqual(actual.canonical_relations.map(r=>r.name),['centers','countries']);
 for(const table of actual.canonical_relations){
  assert.equal(table.owner,'postgres');assert.equal(table.kind,'r');assert.equal(table.rls,true);assert.equal(table.force_rls,false);
  assert.equal(table.policies,0);assert(table.constraints.length>0&&table.constraints.every(c=>c.validated));
  assert(table.api_permissions.every(p=>!p.schema&&!p.table&&!p.columns));
  assert(table.acl.every(p=>p.grantee==='postgres'));
 }
}
export async function capture({write=false}={}){
 assertRetainedSources();
 const generate=(...args)=>{const r=spawnSync('python3',['-I','-B',path.join(dir,'build_release.py'),...args],{cwd:root,encoding:'utf8'});assert.equal(r.status,0,r.stderr);};
 generate('--catalog-only');
 const db=await createNativeDatabase();
 try{
  await setup(db);
  assert.equal((await db.query('SHOW server_version')).rows[0].server_version,'17.6');
  const before=await catalog(db);assertRetainedDependencies(before.dependencies);
  assert.equal(before.advertising.schema,null);assert.deepEqual(before.advertising.functions,[]);assert.deepEqual(before.advertising.relations,[]);
  assert.deepEqual(before.advertising.storage_policy,[]);
  for(const part of parts)await db.exec(read(part));
  const after=await catalog(db);assert.deepEqual(after.dependencies,before.dependencies);
  assert.equal(after.advertising.relations.length,4);assert.equal(after.advertising.functions.filter(f=>f.signature.startsWith('public.')).length,9);
  const baseline_sha256=await pgHash(db,before),installed_sha256=await pgHash(db,after);
  if(write){
   const out=(file,value)=>fs.writeFileSync(path.join(dir,file),JSON.stringify(value,null,2)+'\n');
   const expectedPath=path.join(dir,'dependency-contract.json');
   if(fs.existsSync(expectedPath))assert.deepEqual(JSON.parse(read('dependency-contract.json')),before.dependencies,'retained dependencies must not silently drift');
   out('dependency-contract.json',before.dependencies);out('before-catalog.json',before);out('after-catalog.json',after);
   out('catalog-pins.json',{format:'selqiro-advertising-drafts-catalog-pins-v1',source_base_commit:'ca488b7b37bb7d4e1ad4b68bd37ddebd3853b0d8',
    engine:'PostgreSQL 17.6',baseline_sha256,installed_sha256,retained_source_sha256:retainedPins,
    fixture_scope:'Only synthetic account, identity, bucket and center rows. All four retained function definitions and all required columns match accepted pins. Canonical center DDL is extracted from verified retained sources; no replacement fixture pins are used.'});
   const cli=source('supabase/releases/owner-content-removal-v1/cli-pin.json');fs.writeFileSync(path.join(dir,'cli-pin.json'),cli);
   generate();
  }else{
   assert.deepEqual(before,JSON.parse(read('before-catalog.json')));assert.deepEqual(after,JSON.parse(read('after-catalog.json')));
   const pins=JSON.parse(read('catalog-pins.json'));assert.equal(baseline_sha256,pins.baseline_sha256);assert.equal(installed_sha256,pins.installed_sha256);
  }
  return {baseline_sha256,installed_sha256,private_tables:after.advertising.relations.length,
   private_functions:after.advertising.functions.filter(f=>!f.signature.startsWith('public.')).length,
   service_rpc_count:after.advertising.functions.filter(f=>f.signature.startsWith('public.')).length};
 }finally{await db.close();}
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log(JSON.stringify(await capture({write:process.argv.includes('--write')})));
