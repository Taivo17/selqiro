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
const descriptor=()=>({client_file_id:crypto.randomUUID(),byte_length:100,sha256:'b'.repeat(64)});
const input=()=>({basics:{title:'Synthetic ordinary listing',description:'Focused native optimization validation.',condition:'used'},
 price:{kind:'fixed',amount:'15.00',currency:'EUR'},category_path:['electronics','computers'],
 location:{country:'Estonia',city:'Paide',latitude:null,longitude:null},
 attributes:{manufacturer:'',part_number:'',oem_number:'',vehicle_brand:'',vehicle_model:'',vehicle_year:'',engine:''},details:{},language:'et'});
const args=p=>[p.actor_user_id,p.identity_id,p.attempt_id,p.slots[0].slot_id,p.slots[0].client_file_id];
const sourceClaim=p=>service('record_listing_multipart_source_claim_v1',[...args(p),p.slots[0].expected_sha256,100]);
async function ordinary(count=1){
 const request=crypto.randomUUID();const p=await call(actors.owner,'prepare_my_listing_publication_v1',
  [actors.owner,actors.ownerIdentity,request,input(),Array.from({length:count},descriptor)]);
 assert.equal(p.payload.version,1);return p;
}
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
 return {object:s.object_id,storageId,version,path:s.object_path};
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
async function publish(p){
 const c=await call(p.actor_user_id,'get_my_listing_publication_confirmation_v1',[p.actor_user_id,p.identity_id,p.attempt_id]);
 const context=[p.actor_user_id,p.identity_id,p.attempt_id,c.confirmation.confirmation_sha256];
 const receipt=await call(p.actor_user_id,'publish_my_listing_v1',context);assert.equal(receipt.state,'published');
 return {receipt,context,item:{id:Number(receipt.listing_id),attempt:p.attempt_id,request:p.request_key,author:p.actor_user_id,identity:p.identity_id}};
}
const gallery=item=>call(item.author,'get_my_managed_listing_images_v1',[item.author,item.identity,item.id,item.attempt]);
const childKey=(item,request)=>[item.author,item.identity,item.id,item.attempt,request];
const childPrepare=(item,request,revision)=>call(item.author,'prepare_my_managed_listing_image_addition_v1',
 [...childKey(item,request),revision,descriptor()]);
const childAppend=(item,request,p,receipt,revision)=>call(item.author,'append_my_managed_listing_image_v1',
 [...childKey(item,request),p.attempt_id,receipt,revision]);
async function rows(p){return (await db.query(`SELECT jsonb_build_object(
 'attempt',(SELECT to_jsonb(a) FROM listing_publication_private.attempts a WHERE id=$1),
 'sessions',(SELECT jsonb_agg(to_jsonb(s) ORDER BY s.object_id) FROM listing_publication_private.multipart_sessions s
 JOIN listing_publication_private.objects o ON o.id=s.object_id WHERE o.attempt_id=$1),
 'web',(SELECT jsonb_agg(to_jsonb(w) ORDER BY w.id) FROM listing_publication_private.web_images w WHERE attempt_id=$1),
 'cleanup',(SELECT jsonb_agg(to_jsonb(c) ORDER BY c.object_id) FROM listing_publication_private.cleanup c
 JOIN listing_publication_private.objects o ON o.id=c.object_id WHERE o.attempt_id=$1)) value`,[p.attempt_id])).rows[0].value;}
const result=results=>{const rows=(Array.isArray(results)?results:[results]).flatMap(r=>r.rows);assert.equal(rows.length,1);
 assert.deepEqual(Object.keys(rows[0]),['result']);return rows[0].result;};
const contractDir=process.env.SELQIRO_LISTING_READONLY_CONTRACT;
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
 await test('native exact retained function authority matches accepted atomic SOURCE and WEB contracts',async()=>{
  assert.deepEqual(catalog.b.functions,pins.base.functions);assert.deepEqual(catalog.t,pins.after);
  assert.equal(catalog.authority_contract_ready,true);assert.equal(catalog.context_ready,true);
  assert.notDeepEqual(catalog.b.auth_uid,pins.base.auth_uid);
  for(const p of base.provenance)assert.equal(sha(fs.readFileSync(path.join(repo,p.path))),p.sha256);
  assert.equal(sha(query),contract.query_sha256);assert.equal(Buffer.byteLength(query),contract.query_bytes);
  assert.equal(query.split('__SELQIRO_QUERY_NONCE__').length-1,1);
 });
 await test('native unchanged hosted read-only gate refuses synthetic auth metadata',async()=>{
  hostedRejection=result(await db.exec(bind(query)));assert.equal(hostedRejection.compatibility_verified,false);
  assert.equal(hostedRejection.atomic_dependencies_verified,false);assert.equal(hostedRejection.read_only,true);
 });
 fixtureFingerprint=sha(pgJson(catalog.b));
 fixtureQuery=query.replaceAll(pins.fingerprints.base,fixtureFingerprint);
 await test('native explicit synthetic auth baseline verifies expanded one-row read-only gate',async()=>{
  fixtureAcceptance=result(await db.exec(bind(fixtureQuery)));
  assert.deepEqual(fixtureAcceptance,{...contract.expected_result,run_nonce:nonce});
  assert(Buffer.byteLength(JSON.stringify(fixtureAcceptance))<8192);
 });
 await test('native read-only gate refuses missing atomic SOURCE wrapper',()=>gateDrift(
  'DROP FUNCTION '+sourceSignature,read(sourcePath),'atomic_wrappers_verified'));
 await test('native read-only gate refuses atomic WEB executable ACL drift',()=>gateDrift(
  'GRANT EXECUTE ON FUNCTION '+webSignature+' TO authenticated','REVOKE EXECUTE ON FUNCTION '+webSignature+' FROM authenticated','atomic_dependencies_verified'));
 await test('native read-only gate refuses retained completion executable ACL drift',()=>gateDrift(
  'GRANT EXECUTE ON FUNCTION '+completionSignature+' TO authenticated','REVOKE EXECUTE ON FUNCTION '+completionSignature+' FROM authenticated','completion_function_verified'));
 await test('native read-only gate refuses provider metadata view API exposure',()=>gateDrift(
  'GRANT SELECT ON listing_publication_private.hosted_s3_multipart_uploads_parts TO authenticated',
  'REVOKE SELECT ON listing_publication_private.hosted_s3_multipart_uploads_parts FROM authenticated','metadata_view_verified'));
 await test('native read-only gate refuses disabled shared request-key authority trigger',()=>gateDrift(
  'ALTER TABLE listing_publication_private.web_images DISABLE TRIGGER guard_service_web_key',
  'ALTER TABLE listing_publication_private.web_images ENABLE TRIGGER guard_service_web_key','atomic_authority_verified'));
 await test('native ordinary atomic image reaches public listing and exact publication replay',()=>transaction(async()=>{
  const p=await ordinary(),r=await ready(p);assert(r.output.receipt.receipt_id);
  const replay=await service('record_listing_multipart_web_ready_v1',[...args(p),r.claim.binding.job_id,r.intent.web_sha256,100]);
  assert.deepEqual(replay.receipt,r.output.receipt);
  const done=await publish(p);assert.equal(done.receipt.files_remaining,1);
  assert.equal((await call(p.actor_user_id,'publish_my_listing_v1',done.context)).replayed,true);
  assert.equal((await gallery(done.item)).images.length,1);
  assert.equal((await service('get_public_listing_media_binding_v1',[p.attempt_id,0])).object_path,p.web.path);
  const counts=(await db.query(`SELECT (SELECT count(*)::int FROM service_publication_private.commands WHERE attempt_id=$1) service,
   (SELECT count(*)::int FROM horse_publication_private.commands WHERE attempt_id=$1) horse`,[p.attempt_id])).rows[0];
  assert.deepEqual(counts,{service:0,horse:0});
 }));
 await test('native ordinary committed SOURCE claim replay never grants second processing authority',()=>transaction(async()=>{
  const p=await ordinary();p.source=await complete(p,'source');const first=await sourceClaim(p);assert(first.claim.process_allowed);
  const before=await rows(p),again=await sourceClaim(p);assert.equal(again.claim.process_allowed,false);assert.deepEqual(await rows(p),before);
 }));
 await test('native ordinary SOURCE verification rolls back when retained processing authority refuses',()=>transaction(async()=>{
  const p=await ordinary();p.source=await complete(p,'source');const before=await rows(p);
  await db.exec('REVOKE EXECUTE ON FUNCTION public.claim_listing_web_image_v1(uuid,uuid,uuid,uuid,uuid) FROM service_role');
  await denied(()=>sourceClaim(p),'42501','permission denied');assert.deepEqual(await rows(p),before);
 }));
 await test('native ordinary cancelled attempt preserves cleanup and refuses atomic image progress',()=>transaction(async()=>{
  const p=await ordinary();p.source=await complete(p,'source');
  await call(p.actor_user_id,'cancel_my_listing_publication_v1',[p.actor_user_id,p.identity_id,p.request_key]);
  const before=await rows(p);await denied(()=>sourceClaim(p),'55000','publication_attempt_closed');assert.deepEqual(await rows(p),before);
 }));
 await test('native ordinary changed policy acceptance refuses atomic image progress without mutations',()=>transaction(async()=>{
  const p=await ordinary();p.source=await complete(p,'source');const before=await rows(p);
  await db.query("UPDATE public.publication_policy_documents SET status='retired' WHERE id=$1",[base.shownPolicies[0].documentId]);
  await denied(()=>sourceClaim(p),'42501','publication_policy_acceptance_required:marketplace-general');assert.deepEqual(await rows(p),before);
 }));
 await test('native ordinary wrong actor cannot acquire atomic image progress',()=>transaction(async()=>{
  const p=await ordinary();p.source=await complete(p,'source');const before=await rows(p);
  await denied(()=>service('record_listing_multipart_source_claim_v1',
   [actors.peer,actors.peerIdentity,...args(p).slice(2),p.slots[0].expected_sha256,100]),'P0002','publication_attempt_unavailable');assert.deepEqual(await rows(p),before);
 }));
 await test('native managed photo-add child atomically readies and appends exactly once',()=>transaction(async()=>{
  const parent=await ordinary(0),{item}=await publish(parent),old=await gallery(item),request=crypto.randomUUID();
  const prepared=await childPrepare(item,request,old.revision),child=prepared.snapshot;
  assert.equal(child.payload.purpose,'listing_image_addition');const r=await ready(child);
  const appended=await childAppend(item,request,child,r.output.receipt.receipt_id,old.revision);
  assert(appended.changed&&!appended.replayed);assert.equal(appended.gallery.images.length,1);assert.equal(appended.snapshot.state,'published');
  const again=await childAppend(item,request,child,r.output.receipt.receipt_id,old.revision);
  assert(!again.changed&&again.replayed);assert.deepEqual(again.receipt,appended.receipt);assert.deepEqual(again.gallery,appended.gallery);
  assert.equal((await service('get_public_listing_media_binding_v1',[child.attempt_id,0])).object_path,child.web.path);
  assert.equal((await db.query('SELECT count(*)::int n FROM listing_publication_private.publications WHERE attempt_id=ANY($1::uuid[])',
   [[parent.attempt_id,child.attempt_id]])).rows[0].n,1);
 }));
 await test('native managed child append stale revision retains ready receipt for safe retry',()=>transaction(async()=>{
  const parent=await ordinary(0),{item}=await publish(parent),old=await gallery(item),ra=crypto.randomUUID(),rb=crypto.randomUUID();
  const a=(await childPrepare(item,ra,old.revision)).snapshot,b=(await childPrepare(item,rb,old.revision)).snapshot;
  const ar=await ready(a),br=await ready(b);const first=await childAppend(item,ra,a,ar.output.receipt.receipt_id,old.revision);
  await denied(()=>childAppend(item,rb,b,br.output.receipt.receipt_id,old.revision),'40001','listing_images_conflict');
  const pending=await call(item.author,'get_my_managed_listing_image_addition_v1',childKey(item,rb));
  assert.equal(pending.snapshot.state,'open');assert.equal(pending.receipt,null);assert.equal(pending.gallery.revision,first.gallery.revision);
  const second=await childAppend(item,rb,b,br.output.receipt.receipt_id,first.gallery.revision);assert.equal(second.gallery.images.length,2);
  assert.equal(second.gallery.images.filter(i=>i.is_primary).length,1);
 }));
 for(const p of ['tests/listing-publication-optimization-v1/native.mjs','tests/listing-publication-optimization-v1/run-native.mjs'])read(p);
 const output={format:'selqiro-listing-publication-optimization-native-proof-v1',passed:true,started_at:startedAt,finished_at:new Date().toISOString(),
  runtime:{postgresql:'17.6',pg:'8.16.3',database:'fresh disposable local cluster',provider_network_calls:0,production_sql_apply_count:0},
  test_count:tests.length,tests,source_sha256:sourceInputs,retained_fixture_source_count:base.provenance.length,retained_fixture_sources:base.provenance,
  read_only_gate:{query_sha256:sha(query),contract_sha256:contract.expected_result.contract_sha256,query_bytes:Buffer.byteLength(query),
   hosted_query_rejected_synthetic_auth:true,hosted_rejection:hostedRejection,fixture_base_fingerprint:fixtureFingerprint,
   fixture_acceptance:fixtureAcceptance,positive_fixture_difference:'Only accepted base auth.uid metadata is replaced in memory by the declared synthetic fixture auth.uid; all 31 retained functions and atomic SOURCE target match exact accepted pins. The shipped query is unmodified.'},
  limitations:['Provider metadata is synthetic; this does not prove a live Storage/network or browser timing gain.',
   'Fresh production catalog compatibility remains checked by the packaged read-only preflight before source writes and before publication.']};
 fs.mkdirSync(path.dirname(process.env.SELQIRO_LISTING_NATIVE_REPORT),{recursive:true});
 fs.writeFileSync(process.env.SELQIRO_LISTING_NATIVE_REPORT,JSON.stringify(output,null,2)+'\n');
 console.log('1..'+tests.length);
}finally{await db.close();}
