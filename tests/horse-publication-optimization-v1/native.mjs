// Exact retained SQL, synthetic users/Storage metadata, no older test suite runs.
// The positive catalog fixture differs only in its declared synthetic auth.uid.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {pins,catalogSql,pgJson} from '../../supabase/repairs/20261208_atomic_source_claim/generator/build.mjs';
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const base=await import('../../supabase/repairs/20261108_service_publication/tests/fixture.mjs');
const {db,actors}=base;
const horse=await import('../../supabase/repairs/20261108_horse_confirmation_reuse/tests/fixture.mjs');
const {horseCatalogSql,corroborateHorse}=await import('./contract.mjs');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const sourceInputs={},tests=[],startedAt=new Date().toISOString();
const read=p=>{const b=fs.readFileSync(path.join(repo,p));sourceInputs[p]=sha(b);return b.toString('utf8');};
const sourcePath='supabase/repairs/20261208_atomic_source_claim/01_atomic_source_claim.sql';
const webPath='supabase/repairs/20261207_atomic_web_finalization/01_atomic_web.sql';
const sourceSignature='public.record_listing_multipart_source_claim_v1(uuid,uuid,uuid,uuid,uuid,text,integer)';
const webSignature='public.record_listing_multipart_web_ready_v1(uuid,uuid,uuid,uuid,uuid,uuid,text,integer)';
const completionSignature='public.claim_listing_multipart_complete_v2(uuid,uuid,uuid,uuid,uuid,text,text)';
async function test(name,fn){const t=Date.now();try{await fn();tests.push({name,passed:true,duration_ms:Date.now()-t});
 console.log('ok '+tests.length+' - '+name);}catch(error){console.log('not ok '+(tests.length+1)+' - '+name);throw error;}}
async function transaction(fn){await db.exec('BEGIN');try{return await fn();}finally{await db.exec('ROLLBACK;RESET ROLE');}}
async function sqlRole(role,sql,args=[],user){
 await db.query('SAVEPOINT listing_optimization_call');
 try{
  if(user)await db.query("SELECT set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claims',$2,true)",
   [user,JSON.stringify({sub:user,role:'authenticated'})]);
  await db.query('SET LOCAL ROLE '+role);const result=await db.query(sql,args);
  await db.query('RESET ROLE');
  if(user)await db.query("SELECT set_config('request.jwt.claim.sub','',true),set_config('request.jwt.claims','{}',true)");
  await db.query('RELEASE SAVEPOINT listing_optimization_call');return result;
 }catch(error){await db.query('ROLLBACK TO SAVEPOINT listing_optimization_call');await db.query('RESET ROLE');
  await db.query('RELEASE SAVEPOINT listing_optimization_call');throw error;}
}
const rpc=(role,name,args,user)=>sqlRole(role,'SELECT public.'+name+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') value',args,user).then(r=>r.rows[0].value);
const call=(user,name,args)=>rpc('authenticated',name,args,user);
const service=(name,args)=>rpc('service_role',name,args);
async function denied(fn,code,message){let error;try{await fn();}catch(e){error=e;}assert(error,'expected refusal');
 assert.equal(error.code,code,error.message);if(message)assert.match(error.message,new RegExp(message));return error;}
const args=p=>[p.actor_user_id,p.identity_id,p.attempt_id,p.slots[0].slot_id,p.slots[0].client_file_id];
const sourceClaim=p=>service('record_listing_multipart_source_claim_v1',[...args(p),p.slots[0].expected_sha256,100]);
async function prepare(images=[horse.newImage()],options={}){
 const user=options.user??actors.owner,identity=options.identity??actors.ownerIdentity;
 const content=horse.content('sale',{offerId:options.offerId??null,...options.content});
 return call(user,'prepare_my_horse_publication_v1',[user,identity,crypto.randomUUID(),options.offerId??null,
  options.revision??null,content,images,horse.confirmations,horse.shownPolicies]);
}
const publish=p=>call(p.actor_user_id,'publish_my_horse_offer_v1',[p.actor_user_id,p.identity_id,p.attempt_id,p.request_key]);
const ownerRead=p=>call(p.actor_user_id,'get_my_horse_offer_publication_snapshot_v1',[p.actor_user_id,p.identity_id,p.horse_offer_id]);
const binding=p=>call(p.actor_user_id,'get_my_horse_publication_image_binding_v1',args(p));
async function complete(p,kind){
 const context=args(p),start=await service('reserve_listing_multipart_v2',[...context,kind]);assert(start.create_allowed);
 const s=start.session,upload='synthetic-'+crypto.randomUUID(),version=crypto.randomUUID(),storageId=crypto.randomUUID();
 await db.query('INSERT INTO storage.s3_multipart_uploads VALUES($1,$2,$3,$4)',[upload,s.bucket_id,s.object_path,version]);
 await service('record_listing_multipart_created_v2',[s.object_id,start.create_key,upload]);
 const part=await service('claim_listing_multipart_part_v2',[...context,kind]);assert(part.part_allowed);
 await db.query('INSERT INTO storage.s3_multipart_uploads_parts VALUES($1,$2,$3,$4,1,$5,0,clock_timestamp())',
  [upload,s.bucket_id,s.object_path,version,'"Synthetic-Opaque-Part-ETag"']);
 const c=await service('claim_listing_multipart_complete_v2',[...context,kind,'"Synthetic-Opaque-Part-ETag"']);assert(c.complete_allowed);
 await db.query('INSERT INTO storage.objects VALUES($1,$2,$3,$4)',[storageId,s.bucket_id,s.object_path,version]);
 await db.query('DELETE FROM storage.s3_multipart_uploads_parts WHERE upload_id=$1',[upload]);
 await db.query('DELETE FROM storage.s3_multipart_uploads WHERE id=$1',[upload]);
 await service('record_listing_multipart_completed_v2',[s.object_id,c.session.complete_key,'synthetic-complete-etag']);
 return {object:s.object_id,storageId,version,path:s.object_path,bucket:s.bucket_id,upload};
}
async function ready(p){
 p.source=await complete(p,'source');const a=await sourceClaim(p);assert(a.claim.process_allowed);assert(a.session.verified);
 const intent={pipeline_version:'listing-web-v1',content_type:'image/webp',source_sha256:p.slots[0].expected_sha256,
  source_bytes:100,source_format:'jpeg',web_sha256:'c'.repeat(64),web_bytes:100,width:200,height:100,
  sharp_version:'0.34.3',libvips_version:'8.17.1'};
 const w=await service('prepare_listing_web_write_v1',[...args(p).slice(0,4),a.claim.binding.job_id,a.claim.claim_id,intent]);assert(w.write_allowed);
 p.web=await complete(p,'web');
 const r=await service('record_listing_multipart_web_ready_v1',[...args(p),a.claim.binding.job_id,intent.web_sha256,100]);
 return {claim:a.claim,output:r,intent};
}
async function rows(p){return (await db.query(`SELECT jsonb_build_object(
 'attempt',(SELECT to_jsonb(a) FROM listing_publication_private.attempts a WHERE id=$1),
 'sessions',(SELECT jsonb_agg(to_jsonb(s) ORDER BY s.object_id) FROM listing_publication_private.multipart_sessions s
 JOIN listing_publication_private.objects o ON o.id=s.object_id WHERE o.attempt_id=$1),
 'web',(SELECT jsonb_agg(to_jsonb(w) ORDER BY w.id) FROM listing_publication_private.web_images w WHERE attempt_id=$1),
 'cleanup',(SELECT jsonb_agg(to_jsonb(c) ORDER BY c.object_id) FROM listing_publication_private.cleanup c
 JOIN listing_publication_private.objects o ON o.id=c.object_id WHERE o.attempt_id=$1)) value`,[p.attempt_id])).rows[0].value;}
const result=results=>{const rows=(Array.isArray(results)?results:[results]).flatMap(r=>r.rows);assert.equal(rows.length,1);
 assert.deepEqual(Object.keys(rows[0]),['result']);return rows[0].result;};
const contractDir=process.env.SELQIRO_HORSE_READONLY_CONTRACT;
const contract=JSON.parse(fs.readFileSync(path.join(contractDir,'contract.json'),'utf8'));
const query=fs.readFileSync(path.join(contractDir,'preflight.sql'),'utf8');
const nonce='a'.repeat(32),bind=sql=>sql.replaceAll('__SELQIRO_QUERY_NONCE__',nonce);
let fixtureQuery,hostedRejection,fixtureAcceptance,fixtureFingerprint;
async function gateDrift(mutate,restore,flag){
 await db.exec(mutate);try{const r=result(await db.exec(bind(fixtureQuery)));assert.equal(r[flag],false);assert.equal(r.compatibility_verified,false);}
 finally{await db.exec(restore);}
 assert.deepEqual(result(await db.exec(bind(fixtureQuery))),{...contract.expected_result,run_nonce:nonce});
}
try{
 console.log('TAP version 13');
 assert.equal((await db.query("SELECT current_setting('server_version') version")).rows[0].version,'17.6');
 await db.exec(read(webPath));await db.exec(read(sourcePath));await db.exec('SET search_path=pg_catalog,pg_temp');
 const catalog=(await db.query(catalogSql()+' SELECT b,t,base_fingerprint,target_fingerprint,authority_contract_ready,context_ready FROM measured')).rows[0];
 const horseCatalog=(await db.query(horseCatalogSql())).rows[0];
 await test('native exact retained horse binding and finality match accepted generic atomic capabilities',async()=>{
  assert.deepEqual(catalog.b.functions,pins.base.functions);assert.deepEqual(catalog.t,pins.after);
  assert.equal(catalog.authority_contract_ready,true);assert.equal(catalog.context_ready,true);
  assert.notDeepEqual(catalog.b.auth_uid,pins.base.auth_uid);
  assert.deepEqual(corroborateHorse(repo,horseCatalog),contract.pinned_facts.horse);
  for(const p of base.provenance)assert.equal(sha(fs.readFileSync(path.join(repo,p.path))),p.sha256);
  for(const [p,hash] of Object.entries(contract.source_sha256))assert.equal(sha(read(p)),hash,p);
  assert.equal(sha(query),contract.query_sha256);assert.equal(Buffer.byteLength(query),contract.query_bytes);
  assert.equal(query.split('__SELQIRO_QUERY_NONCE__').length-1,1);
 });
 await test('native unchanged hosted read-only horse gate refuses synthetic auth metadata',async()=>{
  hostedRejection=result(await db.exec(bind(query)));assert.equal(hostedRejection.compatibility_verified,false);
  assert.equal(hostedRejection.atomic_dependencies_verified,false);assert.equal(hostedRejection.read_only,true);
  for(const flag of ['horse_dependencies_verified','horse_authority_verified','horse_context_verified'])assert.equal(hostedRejection[flag],true);
 });
 fixtureFingerprint=sha(pgJson(catalog.b));fixtureQuery=query.replaceAll(pins.fingerprints.base,fixtureFingerprint);
 await test('native explicit synthetic auth baseline verifies all generic and horse flags in one bounded row',async()=>{
  fixtureAcceptance=result(await db.exec(bind(fixtureQuery)));
  assert.deepEqual(fixtureAcceptance,{...contract.expected_result,run_nonce:nonce});
  assert(Buffer.byteLength(JSON.stringify(fixtureAcceptance))<8192);
 });
 await test('native horse preflight refuses a missing atomic SOURCE capability',()=>gateDrift(
  'DROP FUNCTION '+sourceSignature,read(sourcePath),'atomic_wrappers_verified'));
 await test('native horse preflight refuses an exposed atomic WEB capability',()=>gateDrift(
  'GRANT EXECUTE ON FUNCTION '+webSignature+' TO authenticated','REVOKE EXECUTE ON FUNCTION '+webSignature+' FROM authenticated','atomic_dependencies_verified'));
 await test('native horse preflight refuses altered completion authority',()=>gateDrift(
  'GRANT EXECUTE ON FUNCTION '+completionSignature+' TO authenticated','REVOKE EXECUTE ON FUNCTION '+completionSignature+' FROM authenticated','completion_function_verified'));
 await test('native horse preflight refuses provider metadata view API exposure',()=>gateDrift(
  'GRANT SELECT ON listing_publication_private.hosted_s3_multipart_uploads_parts TO authenticated',
  'REVOKE SELECT ON listing_publication_private.hosted_s3_multipart_uploads_parts FROM authenticated','metadata_view_verified'));
 await test('native horse preflight refuses disabled shared horse request-key guard',()=>gateDrift(
  'ALTER TABLE listing_publication_private.web_images DISABLE TRIGGER guard_horse_web_key',
  'ALTER TABLE listing_publication_private.web_images ENABLE TRIGGER guard_horse_web_key','atomic_authority_verified'));
 const bindingSignature='public.get_my_horse_publication_image_binding_v1(uuid,uuid,uuid,uuid,uuid)';
 await test('native horse preflight refuses missing horse domain binding dependency',()=>gateDrift(
  'ALTER FUNCTION '+bindingSignature+' RENAME TO fixture_missing_horse_binding',
  'ALTER FUNCTION public.fixture_missing_horse_binding(uuid,uuid,uuid,uuid,uuid) RENAME TO get_my_horse_publication_image_binding_v1','horse_dependencies_verified'));
 await test('native horse preflight refuses widened horse domain binding execution grants',()=>gateDrift(
  'GRANT EXECUTE ON FUNCTION '+bindingSignature+' TO service_role',
  'REVOKE EXECUTE ON FUNCTION '+bindingSignature+' FROM service_role','horse_dependencies_verified'));
 await test('native horse preflight refuses disabled immutable command guard',()=>gateDrift(
  'ALTER TABLE horse_publication_private.commands DISABLE TRIGGER protect_horse_command',
  'ALTER TABLE horse_publication_private.commands ENABLE TRIGGER protect_horse_command','horse_authority_verified'));
 await test('native horse preflight refuses a mismatched retained installation context',async()=>{
  const old=fixtureQuery;
  // This negative specimen changes only the expected context literal in memory;
  // the shipped query and the fixture database retain their original settings.
  fixtureQuery=fixtureQuery.replaceAll('vyjletlmwoiwxsnsunlm','syntheticwrongproject');
  try{const r=result(await db.exec(bind(fixtureQuery)));assert.equal(r.horse_context_verified,false);assert.equal(r.compatibility_verified,false);}
  finally{fixtureQuery=old;}
  assert.deepEqual(result(await db.exec(bind(fixtureQuery))),{...contract.expected_result,run_nonce:nonce});
 });
 await test('native horse fresh atomic photo publishes exact canonical gallery and replays one event',()=>transaction(async()=>{
  const p=await prepare(),authorized=await binding(p);assert.equal(authorized.content_type,'horse_offer');
  assert.equal(authorized.client_file_id,p.slots[0].client_file_id);
  const r=await ready(p),again=await service('record_listing_multipart_web_ready_v1',
   [...args(p),r.claim.binding.job_id,r.intent.web_sha256,100]);assert.deepEqual(again.receipt,r.output.receipt);
  const receipt=await publish(p);assert.equal(receipt.state,'published');assert.equal(receipt.content_type,'horse_offer');
  assert.deepEqual(await publish(p),receipt);
  const owner=await ownerRead(p);assert.equal(owner.images.length,1);assert.equal(owner.images[0].is_primary,true);
  assert.equal((await service('get_public_horse_media_binding_v1',[p.attempt_id,0])).object_path,p.web.path);
  const counts=(await db.query(`SELECT
   (SELECT count(*)::int FROM public.horse_offer_publication_events WHERE horse_offer_id=$1) events,
   (SELECT count(*)::int FROM horse_publication_private.gallery WHERE horse_offer_id=$1) gallery,
   (SELECT count(*)::int FROM service_publication_private.commands WHERE attempt_id=$2) service,
   (SELECT count(*)::int FROM listing_publication_private.publications WHERE attempt_id=$2) ordinary`,[p.horse_offer_id,p.attempt_id])).rows[0];
  assert.deepEqual(counts,{events:1,gallery:1,service:0,ordinary:0});
 }));
 await test('native horse owner edit readies one new photo while preserving retained photo and order',()=>transaction(async()=>{
  const first=await prepare();await ready(first);const saved=await publish(first),owner=await ownerRead(first);
  const existing=owner.images[0],newPhoto=horse.newImage();
  const edit=await prepare([newPhoto,{imageId:existing.id,isPrimary:false}],
   {offerId:first.horse_offer_id,revision:saved.edit_revision,content:{title:'Synthetic edited horse'}});
  assert.equal(edit.slots.length,1);assert.equal(edit.slots[0].ordinal,0);await binding(edit);
  const before=await rows(first);await ready(edit);const published=await publish(edit),after=await ownerRead(edit);
  assert.equal(published.state,'published');assert.equal(after.images.length,2);
  assert.notEqual(after.images[0].id,existing.id);assert.equal(after.images[0].is_primary,true);
  assert.equal(after.images[1].id,existing.id);assert.equal(after.images[1].is_primary,false);
  const retained=await rows(first);assert.deepEqual(retained.sessions,before.sessions);assert.deepEqual(retained.web,before.web);
  assert.equal((await db.query('SELECT count(*)::int n FROM listing_publication_private.multipart_sessions s JOIN listing_publication_private.objects o ON o.id=s.object_id WHERE o.attempt_id=$1',[edit.attempt_id])).rows[0].n,2);
  assert.deepEqual(await publish(edit),published);
 }));
 await test('native horse retained-photo-only edit preserves gallery without allocating image work',()=>transaction(async()=>{
  const first=await prepare();await ready(first);const saved=await publish(first),owner=await ownerRead(first);
  const edit=await prepare([{imageId:owner.images[0].id,isPrimary:true}],
   {offerId:first.horse_offer_id,revision:saved.edit_revision,content:{title:'Synthetic text only edit'}});
  assert.deepEqual(edit.slots,[]);await publish(edit);const after=await ownerRead(edit);
  assert.deepEqual(after.images,owner.images);
  assert.equal((await db.query('SELECT count(*)::int n FROM listing_publication_private.objects WHERE attempt_id=$1',[edit.attempt_id])).rows[0].n,0);
 }));
 await test('native horse committed SOURCE replay never grants second processing authority',()=>transaction(async()=>{
  const p=await prepare();p.source=await complete(p,'source');const a=await sourceClaim(p);assert(a.claim.process_allowed);
  const before=await rows(p),again=await sourceClaim(p);assert.equal(again.claim.process_allowed,false);assert.deepEqual(await rows(p),before);
 }));
 await test('native horse SOURCE verification rolls back when retained processing authority refuses',()=>transaction(async()=>{
  const p=await prepare();p.source=await complete(p,'source');const before=await rows(p);
  await db.exec('REVOKE EXECUTE ON FUNCTION public.claim_listing_web_image_v1(uuid,uuid,uuid,uuid,uuid) FROM service_role');
  await denied(()=>sourceClaim(p),'42501','permission denied');assert.deepEqual(await rows(p),before);
 }));
 await test('native horse browser roles cannot call either privileged atomic capability',()=>transaction(async()=>{
  const p=await prepare();p.source=await complete(p,'source');const before=await rows(p);
  await denied(()=>call(p.actor_user_id,'record_listing_multipart_source_claim_v1',[...args(p),'b'.repeat(64),100]),'42501','permission denied');
  await denied(()=>call(p.actor_user_id,'record_listing_multipart_web_ready_v1',[...args(p),crypto.randomUUID(),'c'.repeat(64),100]),'42501','permission denied');
  assert.deepEqual(await rows(p),before);
 }));
 await test('native horse exact actor slot and client-file authority refuses foreign image commands',()=>transaction(async()=>{
  const p=await prepare(),context=args(p),before=await rows(p);
  for(const bad of [[actors.peer,actors.peerIdentity,...context.slice(2)],
   [...context.slice(0,3),crypto.randomUUID(),context[4]],[...context.slice(0,4),crypto.randomUUID()]])
   await denied(()=>call(bad[0],'get_my_horse_publication_image_binding_v1',bad),'42501','horse_offer_image_unavailable');
  await denied(()=>service('reserve_listing_multipart_v2',[...context.slice(0,4),crypto.randomUUID(),'source']),
   '22023','horse_offer_image_request_conflict');assert.deepEqual(await rows(p),before);
 }));
 await test('native horse current identity switch prevents SOURCE progress without state changes',()=>transaction(async()=>{
  const p=await prepare();p.source=await complete(p,'source');await horse.setIdentity(actors.owner,actors.otherIdentity);
  const before=await rows(p);await denied(()=>sourceClaim(p),'42501');assert.deepEqual(await rows(p),before);
 }));
 await test('native horse current policy and cancelled attempt boundaries remain enforced',()=>transaction(async()=>{
  const p=await prepare();p.source=await complete(p,'source');const before=await rows(p);
  await db.query("UPDATE public.publication_policy_documents SET status='retired' WHERE id=$1",[horse.shownPolicies[1].documentId]);
  await denied(()=>sourceClaim(p),'55000','horse_offer_policy_unavailable');assert.deepEqual(await rows(p),before);
  await db.query("UPDATE public.publication_policy_documents SET status='active' WHERE id=$1",[horse.shownPolicies[1].documentId]);
  await call(p.actor_user_id,'cancel_my_horse_publication_v1',[p.actor_user_id,p.identity_id,p.attempt_id,p.request_key]);
  const cancelled=await rows(p);await denied(()=>sourceClaim(p),'55000','publication_attempt_closed');assert.deepEqual(await rows(p),cancelled);
 }));
 await test('native horse EE-only content boundary remains enforced before allocation',()=>transaction(async()=>{
  for(const content of [{marketCountryCode:'FI'},{horseLocationCountryCode:'FI'},{currency:'USD'}])
   await denied(()=>prepare([horse.newImage()],{content}),'22023');
  assert.equal((await db.query('SELECT count(*)::int n FROM horse_publication_private.commands')).rows[0].n,0);
 }));
 await test('native horse final publication requires exact live versions and no unresolved multipart witnesses',()=>transaction(async()=>{
  const p=await prepare();await ready(p);
  for(const object of [p.source,p.web]){
   await db.query('UPDATE storage.objects SET version=$2 WHERE id=$1',[object.storageId,crypto.randomUUID()]);
   const before=await rows(p);await denied(()=>publish(p),'55000','publication_multipart_web_completion_required');assert.deepEqual(await rows(p),before);
   await db.query('UPDATE storage.objects SET version=$2 WHERE id=$1',[object.storageId,object.version]);
  }
  await db.query('INSERT INTO storage.s3_multipart_uploads_parts VALUES($1,$2,$3,$4,1,$5,0,clock_timestamp())',
   [p.web.upload,p.web.bucket,p.web.path,p.web.version,'"Synthetic-Stale-Part"']);
  const before=await rows(p);await denied(()=>publish(p),'55000','publication_multipart_web_completion_required');assert.deepEqual(await rows(p),before);
  await db.query('DELETE FROM storage.s3_multipart_uploads_parts WHERE upload_id=$1',[p.web.upload]);
  assert.equal((await publish(p)).state,'published');
 }));
 await test('native horse stale owner edit retains prepared result and never overwrites newer publication',()=>transaction(async()=>{
  const parent=await prepare();await ready(parent);const saved=await publish(parent),owner=await ownerRead(parent);
  const gallery=[{imageId:owner.images[0].id,isPrimary:true}],options={offerId:parent.horse_offer_id,revision:saved.edit_revision};
  const first=await prepare(gallery,{...options,content:{title:'New current title'}}),stale=await prepare(gallery,{...options,content:{title:'Stale title'}});
  const current=await publish(first),before=await ownerRead(parent);
  await denied(()=>publish(stale),'40001','horse_offer_edit_conflict');assert.deepEqual(await ownerRead(parent),before);
  assert.equal((await call(stale.actor_user_id,'get_my_horse_publication_attempt_v1',
   [stale.actor_user_id,stale.identity_id,stale.attempt_id,stale.request_key])).state,'prepared');
  assert.deepEqual(await publish(first),current);
 }));
 for(const p of ['tests/horse-publication-optimization-v1/native.mjs','tests/horse-publication-optimization-v1/run-native.mjs',
  'tests/horse-publication-optimization-v1/contract.mjs','supabase/repairs/20261208_atomic_source_claim/tests/native-backend.mjs'])read(p);
 const output={format:'selqiro-horse-performance-optimization-native-proof-v1',passed:true,started_at:startedAt,finished_at:new Date().toISOString(),
  runtime:{postgresql:'17.6',pg:'8.16.3',database:'fresh disposable local cluster',provider_network_calls:0,production_sql_apply_count:0},
  test_count:tests.length,tests,source_sha256:sourceInputs,retained_fixture_source_count:base.provenance.length,retained_fixture_sources:base.provenance,
  read_only_gate:{query_sha256:sha(query),contract_sha256:contract.expected_result.contract_sha256,query_bytes:Buffer.byteLength(query),
   hosted_query_rejected_synthetic_auth:true,hosted_rejection:hostedRejection,fixture_base_fingerprint:fixtureFingerprint,
   fixture_acceptance:fixtureAcceptance,positive_fixture_difference:'Only accepted base auth.uid metadata is replaced in memory by the declared synthetic fixture auth.uid; all 31 generic functions, atomic SOURCE target and eight exact retained horse dependencies/authority match the contract. The shipped query is unmodified.'},
  limitations:['Provider metadata is synthetic; this does not prove a live Storage/network or browser timing gain.',
   'Fresh production catalog compatibility remains checked by the packaged read-only preflight before source writes and before publication.']};
 fs.mkdirSync(path.dirname(process.env.SELQIRO_HORSE_NATIVE_REPORT),{recursive:true});
 fs.writeFileSync(process.env.SELQIRO_HORSE_NATIVE_REPORT,JSON.stringify(output,null,2)+'\n');
 console.log('1..'+tests.length);
}finally{await db.close();}
