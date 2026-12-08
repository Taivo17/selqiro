// Native transaction proof. Retained fixture definitions, never old test suites.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {pins,build,compose,catalogSql,target,pgJson} from '../generator/build.mjs';
const repair=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const repo=path.resolve(repair,'../../..');
const base=await import('../../20261108_service_publication/tests/fixture.mjs');
const {db}=base;
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const tests=[];
const startedAt=new Date().toISOString();
const sourceInputs={};
const read=p=>{const bytes=fs.readFileSync(path.join(repo,p));sourceInputs[p]=sha(bytes);return bytes.toString('utf8');};
const local=p=>read(path.relative(repo,path.join(repair,p)));
async function test(name,fn){const t=Date.now();await fn();tests.push({name,passed:true,duration_ms:Date.now()-t});console.log('PASS '+name);}
async function transaction(fn){await db.exec('BEGIN');try{return await fn();}finally{await db.exec('ROLLBACK;RESET ROLE');}}
async function sqlRole(role,sql,args=[],connection=db){
 await connection.query('SAVEPOINT atomic_source_claim_call');
 try{await connection.query('SET LOCAL ROLE '+role);const result=await connection.query(sql,args);
  await connection.query('RESET ROLE');await connection.query('RELEASE SAVEPOINT atomic_source_claim_call');return result;
 }catch(error){await connection.query('ROLLBACK TO SAVEPOINT atomic_source_claim_call');await connection.query('RESET ROLE');
  await connection.query('RELEASE SAVEPOINT atomic_source_claim_call');throw error;}
}
async function denied(fn,code,message){let error;try{await fn();}catch(e){error=e;}assert(error,'expected refusal');
 assert.equal(error.code,code,error.message);if(message)assert.match(error.message,new RegExp(message));return error;}
const atomicName='record_listing_multipart_source_claim_v1';
const call=(name,args,connection=db)=>sqlRole('service_role','SELECT public.'+name+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') value',args,connection).then(r=>r.rows[0].value);
const contextArgs=p=>[p.actor_user_id,p.identity_id,p.attempt_id,p.slots[0].slot_id,p.key];
const atomic=(p,overrides={},connection=db)=>call(atomicName,
 [['user',p.actor_user_id],['identity',p.identity_id],['attempt',p.attempt_id],['slot',p.slots[0].slot_id],
  ['key',p.key],['hash',p.slots[0].expected_sha256],['bytes',100]].map(([key,value])=>Object.hasOwn(overrides,key)?overrides[key]:value),connection);
async function complete(p,kind,verify=false){
 const args=contextArgs(p),reserved=await base.service('reserve_listing_multipart_v2',[...args,kind]);assert(reserved.create_allowed);
 const session=reserved.session,upload='synthetic-'+crypto.randomUUID(),version=crypto.randomUUID(),storageId=crypto.randomUUID();
 await db.query('INSERT INTO storage.s3_multipart_uploads VALUES($1,$2,$3,$4)',[upload,session.bucket_id,session.object_path,version]);
 await base.service('record_listing_multipart_created_v2',[session.object_id,reserved.create_key,upload]);
 const part=await base.service('claim_listing_multipart_part_v2',[...args,kind]);assert(part.part_allowed);
 await db.query('INSERT INTO storage.s3_multipart_uploads_parts VALUES($1,$2,$3,$4,1,$5,0,clock_timestamp())',
  [upload,session.bucket_id,session.object_path,version,'synthetic-part-etag']);
 const completion=await base.service('claim_listing_multipart_complete_v2',[...args,kind,'synthetic-part-etag']);assert(completion.complete_allowed);
 await db.query('INSERT INTO storage.objects VALUES($1,$2,$3,$4)',[storageId,session.bucket_id,session.object_path,version]);
 await db.query('DELETE FROM storage.s3_multipart_uploads_parts WHERE upload_id=$1',[upload]);
 await db.query('DELETE FROM storage.s3_multipart_uploads WHERE id=$1',[upload]);
 await base.service('record_listing_multipart_completed_v2',[session.object_id,completion.session.complete_key,'synthetic-complete-etag']);
 if(verify)await base.service('record_listing_multipart_verified_v2',[...args,kind,session.expected_sha256,session.expected_bytes]);
 return {object:session.object_id,storageId,version};
}
async function prepare(options={}){
 if(options.identity)await db.query('UPDATE public.profiles SET active_identity_id=$2 WHERE id=$1',[options.user??base.actors.owner,options.identity]);
 const p=await base.prepare(base.content(),[base.newImage()],options);p.key=p.slots[0].client_file_id;
 p.source=await complete(p,'source');return p;
}
async function states(p,connection=db){return (await connection.query(`SELECT
 (SELECT to_jsonb(m) FROM listing_publication_private.multipart_sessions m WHERE m.object_id=$1) session,
 (SELECT to_jsonb(w) FROM listing_publication_private.web_images w WHERE w.slot_id=$2) web`,[p.source.object,p.slots[0].slot_id])).rows[0];}
async function fixedRows(p){return (await db.query(`SELECT jsonb_build_object(
 'attempt',(SELECT to_jsonb(a) FROM listing_publication_private.attempts a WHERE a.id=$1),
 'objects',(SELECT jsonb_agg(to_jsonb(o) ORDER BY o.id) FROM listing_publication_private.objects o WHERE o.attempt_id=$1),
 'slots',(SELECT jsonb_agg(to_jsonb(s) ORDER BY s.id) FROM listing_publication_private.slots s WHERE s.attempt_id=$1),
 'cleanup',(SELECT coalesce(jsonb_agg(to_jsonb(c) ORDER BY c.object_id),'[]'::jsonb) FROM listing_publication_private.cleanup c
 JOIN listing_publication_private.objects o ON o.id=c.object_id WHERE o.attempt_id=$1),
 'service_command',(SELECT to_jsonb(c) FROM service_publication_private.commands c WHERE c.attempt_id=$1)) value`,[p.attempt_id])).rows[0].value;}
async function prepareWeb(p,claim,ready=false){
 const intent={pipeline_version:'listing-web-v1',content_type:'image/webp',source_sha256:p.slots[0].expected_sha256,
  source_bytes:100,source_format:'jpeg',web_sha256:'c'.repeat(64),web_bytes:100,width:200,height:100,
  sharp_version:'0.34.3',libvips_version:'8.17.1'};
 const write=await call('prepare_listing_web_write_v1',[...contextArgs(p).slice(0,4),claim.binding.job_id,claim.claim_id,intent]);
 assert(write.write_allowed);p.web=await complete(p,'web');
 if(ready)await call('record_listing_multipart_web_ready_v1',[...contextArgs(p),claim.binding.job_id,intent.web_sha256,100]);
}
async function seedProcessing(p,{key=p.key,expired=false}={}){
 // Synthetic exceptional row used to exercise rollback/no-takeover. The real
 // immutable trigger and all constraints remain enabled, with no rewritten API.
 return (await db.query(`WITH moment AS (SELECT clock_timestamp()-CASE WHEN $4 THEN interval '5 minutes' ELSE interval '0' END t)
 INSERT INTO listing_publication_private.web_images(attempt_id,slot_id,request_key,claimed_at,process_before_epoch,state)
 SELECT $1,$2,$3,t,floor(extract(epoch FROM t))::bigint+120,'processing' FROM moment RETURNING id`,
  [p.attempt_id,p.slots[0].slot_id,key,expired])).rows[0].id;
}
function result(r){const rows=(Array.isArray(r)?r:[r]).flatMap(v=>v.rows);assert.equal(rows.length,1);assert.deepEqual(Object.keys(rows[0]),['result']);return rows[0].result;}
let preservedAuthority;
const bind=sql=>sql.replaceAll('__SELQIRO_QUERY_NONCE__','a'.repeat(32))
 .replaceAll('__SELQIRO_AUTHORITY_FINGERPRINT__',preservedAuthority??'0'.repeat(64));
async function catalog(connection=db){return (await connection.query(catalogSql()+' SELECT b,t,base_fingerprint,target_fingerprint,authority_contract_ready,context_ready,authority_sha256 FROM measured')).rows[0];}
let extraConnection;
try{
 const version=(await db.query("SELECT current_setting('server_version') version")).rows[0].version;assert.equal(version,'17.6');
 const retainedWeb='supabase/repairs/20261207_atomic_web_finalization/01_atomic_web.sql';
 await db.exec(read(retainedWeb));
 const provenance=[...base.provenance,{path:retainedWeb,sha256:sourceInputs[retainedWeb]}];
 console.log(JSON.stringify({fixture_loaded:true,version,provenance_files:provenance.length}));
 build();await db.exec('SET search_path=pg_catalog,pg_temp');
 for(const p of ['01_atomic_source_claim.sql','preflight.sql','apply.sql','verify.sql','catalog-query.sql','dependency-pins.json',
  'expected-contract.json','generator/build.mjs','generator/authority.mjs','generator/dependencies.mjs',
  'tests/native.mjs','tests/native-backend.mjs','tests/run-native.mjs'])local(p);
 const prior=await catalog();preservedAuthority=prior.authority_sha256;
 await test('all 31 current retained function facts match exact source and accepted WEB/actor pins',async()=>{
  assert.deepEqual(prior.b.functions,pins.base.functions);assert.equal(prior.authority_contract_ready,true);
  assert(provenance.length>=80);for(const p of provenance)assert.equal(sha(fs.readFileSync(path.join(repo,p.path))),p.sha256);
 });
 await test('hosted preflight rejects synthetic auth metadata without creating a capability',async()=>{
  const r=result(await db.exec(bind(local('preflight.sql'))));assert.equal(r.state,'unknown');assert.equal(r.recognized,false);
  assert.equal((await catalog()).target_fingerprint,pins.fingerprints.before);
 });
 // Only known synthetic auth fixture metadata differs. Every retained function
 // body/owner/ACL and target pin stays exact; no shipped template is rewritten.
 const fixturePins=structuredClone(pins);fixturePins.base=prior.b;fixturePins.fingerprints.base=sha(pgJson(prior.b));
 const sql=compose(fixturePins);
 await test('read-only exact absence is recognized under explicit fixture baseline',async()=>{
  const r=result(await db.exec(bind(sql.preflight)));assert.equal(r.state,'before');assert(r.read_only&&r.authority_verified&&r.context_verified);
 });
 await test('retained claim ACL drift refuses exact dependency recognition',()=>transaction(async()=>{
  await db.exec('GRANT EXECUTE ON FUNCTION public.claim_listing_web_image_v1(uuid,uuid,uuid,uuid,uuid) TO authenticated');
  assert.notEqual((await catalog()).base_fingerprint,fixturePins.fingerprints.base);
 }));
 await test('absence of already accepted WEB wrapper refuses the new capability baseline',()=>transaction(async()=>{
  await db.exec('DROP FUNCTION public.record_listing_multipart_web_ready_v1(uuid,uuid,uuid,uuid,uuid,uuid,text,integer)');
  assert.notEqual((await catalog()).base_fingerprint,fixturePins.fingerprints.base);
 }));
 await test('disabled service WEB key guard refuses authority recognition',()=>transaction(async()=>{
  await db.exec('ALTER TABLE listing_publication_private.web_images DISABLE TRIGGER guard_service_web_key');
  assert.equal((await catalog()).authority_contract_ready,false);
 }));
 await test('preservation metadata drift after preflight refuses before creating wrapper',async()=>{
  await db.exec('CREATE TABLE public.fixture_source_claim_drift(flag boolean)');
  const drift=await catalog();assert.equal(drift.authority_contract_ready,true);assert.equal(drift.base_fingerprint,fixturePins.fingerprints.base);
  await denied(()=>db.exec(bind(sql.apply)),'55000','ATOMIC_SOURCE_CLAIM_BEFORE_STATE_MISMATCH');await db.exec('ROLLBACK');
  assert.equal((await catalog()).target_fingerprint,pins.fingerprints.before);
  await db.exec('DROP TABLE public.fixture_source_claim_drift');assert.equal((await catalog()).authority_sha256,prior.authority_sha256);
 });
 await test('after-state mismatch rolls back the complete additive install',async()=>{
  await denied(()=>db.exec(bind(sql.apply.replaceAll(pins.fingerprints.after,'0'.repeat(64)))),'55000','ATOMIC_SOURCE_CLAIM_AFTER_STATE_MISMATCH');
  await db.exec('ROLLBACK');assert.equal((await catalog()).target_fingerprint,pins.fingerprints.before);
 });
 await test('single install preserves retained functions roles RLS triggers grants and emits receipt after COMMIT',async()=>{
  const r=result(await db.exec(bind(sql.apply)));assert.equal(r.state,'after');assert(r.apply_committed&&r.read_only);
  const c=await catalog();assert.deepEqual(c.b,prior.b);assert.equal(c.authority_sha256,prior.authority_sha256);assert.deepEqual(c.t,pins.after);
  assert(sql.apply.indexOf("NOTIFY pgrst,'reload schema'")<sql.apply.indexOf('\nCOMMIT;'));
  assert(sql.apply.indexOf("'stage','apply'")>sql.apply.indexOf('\nCOMMIT;'));
 });
 const require=createRequire(process.env.SELQIRO_TEST_RUNTIME+'/package.json');const {Client}=require('pg');
 extraConnection=new Client({host:'127.0.0.1',port:Number(process.env.SELQIRO_ATOMIC_SOURCE_CLAIM_TEST_PORT),user:'postgres',database:'postgres'});
 await extraConnection.connect();await extraConnection.query('SET search_path=pg_catalog,pg_temp');
 await test('independent connection confirms committed capability and unchanged preservation metadata',async()=>{
  const r=result(await extraConnection.query(bind(sql.verify)));assert.equal(r.state,'after');assert.equal(r.authority_fingerprint,prior.authority_sha256);
 });
 await test('repeat installer refuses without modifying the already committed capability',async()=>{
  await denied(()=>db.exec(bind(sql.apply)),'55000','ATOMIC_SOURCE_CLAIM_BEFORE_STATE_MISMATCH');await db.exec('ROLLBACK');
  assert.deepEqual((await catalog()).t,pins.after);
 });
 await test('facade denies anonymous authenticated and direct-owner calls without adding private privileges',()=>transaction(async()=>{
  for(const role of ['anon','authenticated'])await denied(()=>sqlRole(role,'SELECT public.'+atomicName+'(NULL,NULL,NULL,NULL,NULL,NULL,NULL)'),'42501','permission denied');
  const privileges=(await db.query(`SELECT has_function_privilege('service_role',$1,'EXECUTE') allowed,
   has_schema_privilege('service_role','listing_publication_private','USAGE') private_access`,[target])).rows[0];
  assert.equal(privileges.allowed,true);assert.equal(privileges.private_access,false);
  await denied(()=>db.query('SELECT public.'+atomicName+'(NULL,NULL,NULL,NULL,NULL,NULL,NULL)'),'42501','publication_upload_service_required');
 }));
 await test('atomic success returns exact verified SOURCE and one processing claim while preserving quota lineage',()=>transaction(async()=>{
  const p=await prepare(),before=await states(p),fixed=await fixedRows(p),output=await atomic(p);
  assert.deepEqual(Object.keys(output).sort(),['claim','session']);assert.equal(output.session.verified,true);
  const actual=(await db.query('SELECT listing_publication_private.multipart_binding($1) session,listing_publication_private.web_binding($2) binding',
   [p.source.object,output.claim.binding.job_id])).rows[0];
  assert.deepEqual(output.session,actual.session);assert.deepEqual(output.claim.binding,actual.binding);
  assert.equal(output.claim.process_allowed,true);assert.equal(output.claim.state,'processing');assert.equal(output.claim.intent,null);assert.equal(output.claim.receipt,null);
  assert.deepEqual(await fixedRows(p),fixed);const after=await states(p);
  assert.equal(before.web,null);assert.equal(before.session.verified_at,null);assert(after.session.verified_at);
  assert.deepEqual({...after.session,verified_at:null,observed_sha256:null,observed_bytes:null},before.session);
  assert.equal(output.claim.claim_id,after.web.claim_id);assert.equal(output.claim.process_before_epoch,Number(after.web.process_before_epoch));
 }));
 await test('second-call EXECUTE refusal rolls back first successful verification with no new claim',()=>transaction(async()=>{
  const p=await prepare(),before=await states(p),fixed=await fixedRows(p);
  // Only this disposable transaction changes the retained function grant. Its
  // unchanged body and all real immutable/key triggers stay enabled.
  await db.exec('REVOKE EXECUTE ON FUNCTION public.claim_listing_web_image_v1(uuid,uuid,uuid,uuid,uuid) FROM service_role');
  await denied(()=>atomic(p),'42501','permission denied');assert.deepEqual(await states(p),before);assert.deepEqual(await fixedRows(p),fixed);
  assert.equal(before.session.verified_at,null);
 }));
 await test('retained service key trigger independently rejects inconsistent synthetic WEB request keys',()=>transaction(async()=>{
  const p=await prepare(),before=await states(p);await db.exec('SAVEPOINT incompatible_fixture_key');
  await denied(()=>seedProcessing(p,{key:crypto.randomUUID()}),'22023','service_image_request_conflict');
  await db.exec('ROLLBACK TO SAVEPOINT incompatible_fixture_key; RELEASE SAVEPOINT incompatible_fixture_key');
  assert.deepEqual(await states(p),before);
 }));
 await test('existing verified SOURCE evidence is retained exactly while claiming first WEB processing',()=>transaction(async()=>{
  const p=await prepare();await call('record_listing_multipart_verified_v2',[...contextArgs(p),'source',p.slots[0].expected_sha256,100]);
  const before=await states(p),output=await atomic(p);assert(output.claim.process_allowed);assert.deepEqual((await states(p)).session,before.session);
 }));
 await test('explicit replay after lost committed claim keeps IDs and denies processing takeover',()=>transaction(async()=>{
  const p=await prepare(),first=await atomic(p),before=await states(p),fixed=await fixedRows(p),again=await atomic(p);
  assert.deepEqual(again,{...first,claim:{...first.claim,process_allowed:false,claim_id:null}});
  assert.deepEqual(await states(p),before);assert.deepEqual(await fixedRows(p),fixed);
  assert.deepEqual(await call('claim_listing_web_image_v1',contextArgs(p)),again.claim);
 }));
 await test('expired processing claim remains pending and is never renewed or replaced',()=>transaction(async()=>{
  const p=await prepare(),job=await seedProcessing(p,{expired:true}),before=await states(p),output=await atomic(p);
  assert.equal(output.claim.binding.job_id,job);assert.equal(output.claim.process_allowed,false);assert.equal(output.claim.claim_id,null);
  assert(output.claim.process_before_epoch<Math.floor(Date.now()/1000));assert.deepEqual((await states(p)).web,before.web);
 }));
 for(const ready of [false,true])await test('existing '+(ready?'ready receipt':'prepared WEB intent')+' is returned without new processing or state changes',()=>transaction(async()=>{
  const p=await prepare(),first=await atomic(p);await prepareWeb(p,first.claim,ready);const before=await states(p),fixed=await fixedRows(p),output=await atomic(p);
  assert.equal(output.claim.state,ready?'ready':'prepared');assert.equal(output.claim.process_allowed,false);assert.equal(output.claim.claim_id,null);
  assert.deepEqual(output.claim.intent,before.web.intent);assert.equal(output.claim.binding.job_id,first.claim.binding.job_id);
  assert.equal(output.claim.receipt?.receipt_id??null,before.web.ready_id);assert.deepEqual(await states(p),before);assert.deepEqual(await fixedRows(p),fixed);
 }));
 for(const [name,override,code,message] of [
  ['different request key',{key:crypto.randomUUID()},'22023','publication_multipart_readback_mismatch'],
  ['null request key',{key:null},'22023','publication_multipart_readback_mismatch'],
  ['different content hash',{hash:'d'.repeat(64)},'22023','publication_multipart_readback_mismatch'],
  ['different byte length',{bytes:101},'22023','publication_multipart_readback_mismatch'],
  ['different slot',{slot:crypto.randomUUID()},'P0002','publication_multipart_object_unavailable'],
  ['different attempt',{attempt:crypto.randomUUID()},'P0002','publication_attempt_unavailable'],
  ['different actor',{user:base.actors.peer},'42501','listing_price_identity_changed'],
 ])await test(name+' retains existing refusal and changes neither SOURCE nor WEB state',()=>transaction(async()=>{
  const p=await prepare(),before=await states(p);await denied(()=>atomic(p,override),code,message);assert.deepEqual(await states(p),before);
 }));
 await test('provider object version mismatch refuses before verification and claim',()=>transaction(async()=>{
  const p=await prepare(),before=await states(p);await db.query('UPDATE storage.objects SET version=$2 WHERE id=$1',[p.source.storageId,crypto.randomUUID()]);
  await denied(()=>atomic(p),'22023','publication_multipart_readback_mismatch');assert.deepEqual(await states(p),before);
 }));
 await test('stale active identity refuses before either write',()=>transaction(async()=>{
  const p=await prepare(),before=await states(p);await db.query('UPDATE public.profiles SET active_identity_id=$2 WHERE id=$1',[p.actor_user_id,base.actors.otherIdentity]);
  await denied(()=>atomic(p),'42501','listing_price_identity_changed');assert.deepEqual(await states(p),before);
 }));
 await test('inactive identity retains existing authorization refusal',()=>transaction(async()=>{
  const p=await prepare(),before=await states(p);await db.query("UPDATE public.identities SET status='inactive' WHERE id=$1",[p.identity_id]);
  await denied(()=>atomic(p),'42501','listing_price_identity_forbidden');assert.deepEqual(await states(p),before);
 }));
 await test('inactive business membership cannot be bypassed by service facade',()=>transaction(async()=>{
  const p=await prepare({identity:base.actors.businessIdentity}),before=await states(p);
  await db.query("UPDATE public.business_members SET status='inactive' WHERE business_account_id=$1 AND user_id=$2",[base.actors.business,p.actor_user_id]);
  await denied(()=>atomic(p),'42501','listing_price_identity_forbidden');assert.deepEqual(await states(p),before);
 }));
 await test('changed active service policy retains established acceptance gate',()=>transaction(async()=>{
  const p=await prepare(),before=await states(p);await db.query("UPDATE public.publication_policy_documents SET status='retired' WHERE id=$1",[base.shownPolicies[0].documentId]);
  await denied(()=>atomic(p),'55000','service_policy_unavailable');assert.deepEqual(await states(p),before);
 }));
 await test('hosted account removal retains existing actor admission refusal',()=>transaction(async()=>{
  const p=await prepare(),before=await states(p);await db.query('DELETE FROM listing_publication_private.hosted_preview_actors WHERE actor_user_id=$1',[p.actor_user_id]);
  await denied(()=>atomic(p),'42501','publication_hosted_preview_actor_forbidden');assert.deepEqual(await states(p),before);
 }));
 await test('cancelled service attempt retains closed-attempt refusal and exact cleanup lineage',()=>transaction(async()=>{
  const p=await prepare();await base.cancel(p);const before=await states(p),fixed=await fixedRows(p);
  await denied(()=>atomic(p),'55000','publication_attempt_closed');assert.deepEqual(await states(p),before);assert.deepEqual(await fixedRows(p),fixed);
 }));
 await test('retained JWT settings are restored after successful and failed calls',()=>transaction(async()=>{
  const p=await prepare(),conflict=await prepare(),claims=JSON.stringify({sub:base.actors.peer,role:'authenticated'});
  await db.query("SELECT set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claims',$2,true)",[base.actors.peer,claims]);
  const settings=async()=> (await db.query("SELECT current_setting('request.jwt.claim.sub') sub,current_setting('request.jwt.claims') claims")).rows[0];
  const before=await settings();await db.exec('REVOKE EXECUTE ON FUNCTION public.claim_listing_web_image_v1(uuid,uuid,uuid,uuid,uuid) FROM service_role');
  await denied(()=>atomic(conflict),'42501','permission denied');assert.deepEqual(await settings(),before);
  await db.exec('GRANT EXECUTE ON FUNCTION public.claim_listing_web_image_v1(uuid,uuid,uuid,uuid,uuid) TO service_role');
  await atomic(p);assert.deepEqual(await settings(),before);
 }));
 await test('retained immutable triggers refuse direct verification and processing-claim lineage rewrites',()=>transaction(async()=>{
  const p=await prepare(),output=await atomic(p),before=await states(p);
  await denied(()=>sqlRole('selqiro_listing_final_writer_v1','UPDATE listing_publication_private.multipart_sessions SET observed_bytes=101 WHERE object_id=$1',[p.source.object]),'55000','publication_multipart_immutable');
  await denied(()=>sqlRole('postgres','UPDATE listing_publication_private.web_images SET claim_id=$2 WHERE id=$1',[output.claim.binding.job_id,crypto.randomUUID()]),'55000','publication_web_immutable');
  assert.deepEqual(await states(p),before);
 }));
 await test('two native connections preserve actor-first lock ordering and bounded refusal in both old-claim directions',async()=>{
  const p=await prepare(),before=await states(p);await db.exec('BEGIN');await atomic(p);await extraConnection.query('BEGIN');let start=Date.now();
  await denied(()=>call('claim_listing_web_image_v1',contextArgs(p),extraConnection),'55P03');assert(Date.now()-start>=1500&&Date.now()-start<7000);
  await extraConnection.query('ROLLBACK');await db.exec('ROLLBACK');assert.deepEqual(await states(p),before);
  await db.exec('BEGIN');await call('record_listing_multipart_verified_v2',[...contextArgs(p),'source',p.slots[0].expected_sha256,100]);await db.exec('COMMIT');
  const partial=await states(p);await extraConnection.query('BEGIN');await call('claim_listing_web_image_v1',contextArgs(p),extraConnection);
  await db.exec('BEGIN');start=Date.now();await denied(()=>atomic(p),'55P03');assert(Date.now()-start>=1500&&Date.now()-start<7000);
  await db.exec('ROLLBACK');await extraConnection.query('ROLLBACK');assert.deepEqual(await states(p),partial);
  await db.exec('BEGIN');const recovered=await atomic(p);await db.exec('COMMIT');assert(recovered.claim.process_allowed);
  assert.deepEqual((await states(p)).session,partial.session);
 });
 const report={format:'selqiro-atomic-source-claim-native-tests-v1',result:'PASS',production_executed:false,production_rows_used:false,
  postgres:'17.6',pg:'8.16.3',started_at_utc:startedAt,finished_at_utc:new Date().toISOString(),passed:tests.length,failed:0,tests,
  source_inputs_sha256:sourceInputs,fixture_provenance:provenance,
  fixture_boundary:'Retained service declaration fixture plus already accepted atomic WEB wrapper; synthetic auth, provider metadata and data. All 31 effective dependency bodies/owners/ACLs exact. Hosted guard rejects synthetic auth; install tests substitute only observed fixture base in memory. Actual HTTP object GET/hash and provider operations are separate application proof.',
  provider_network_requests:0,credential_reads:0,database_installation_scope:'One additive SECURITY INVOKER function; all old functions, relations, roles, RLS, triggers and grants retained.',
  fingerprints:pins.fingerprints,fixture_base_fingerprint:fixturePins.fingerprints.base,preserved_authority_sha256:prior.authority_sha256};
 fs.mkdirSync(path.join(repair,'proof'),{recursive:true});fs.writeFileSync(path.join(repair,'proof/native-report.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({passed:tests.length,failed:0}));
}finally{if(extraConnection)await extraConnection.end();await db.close();}
