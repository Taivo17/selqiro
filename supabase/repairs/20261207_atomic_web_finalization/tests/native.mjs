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
 await connection.query('SAVEPOINT atomic_web_call');
 try{await connection.query('SET LOCAL ROLE '+role);const result=await connection.query(sql,args);
  await connection.query('RESET ROLE');await connection.query('RELEASE SAVEPOINT atomic_web_call');return result;
 }catch(error){await connection.query('ROLLBACK TO SAVEPOINT atomic_web_call');await connection.query('RESET ROLE');
  await connection.query('RELEASE SAVEPOINT atomic_web_call');throw error;}
}
async function denied(fn,code,message){let error;try{await fn();}catch(e){error=e;}assert(error,'expected refusal');
 assert.equal(error.code,code,error.message);if(message)assert.match(error.message,new RegExp(message));return error;}
const atomicName='record_listing_multipart_web_ready_v1';
const call=(name,args,connection=db)=>sqlRole('service_role','SELECT public.'+name+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') value',args,connection).then(r=>r.rows[0].value);
const atomic=(prepared,overrides={},connection=db)=>call(atomicName,
 [overrides.user??prepared.actor_user_id,overrides.identity??prepared.identity_id,overrides.attempt??prepared.attempt_id,
 overrides.slot??prepared.slots[0].slot_id,overrides.key??prepared.key,overrides.job??prepared.job_id,
 overrides.hash??prepared.hash,overrides.bytes??100],connection);
async function complete(p,kind,verify){
 const slot=p.slots[0],args=[p.actor_user_id,p.identity_id,p.attempt_id,slot.slot_id,p.key];
 const reserved=await base.service('reserve_listing_multipart_v2',[...args,kind]);assert(reserved.create_allowed);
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
 if(verify)await base.service('record_listing_multipart_verified_v2',[...args,kind,slot.expected_sha256,100]);
 return {object:session.object_id,storageId,version};
}
async function prepare(options={}){
 if(options.identity)await db.query('UPDATE public.profiles SET active_identity_id=$2 WHERE id=$1',[options.user??base.actors.owner,options.identity]);
 const p=await base.prepare(base.content(),[base.newImage()],options);p.key=p.slots[0].client_file_id;p.hash='c'.repeat(64);
 await complete(p,'source',true);
 const ctx=[p.actor_user_id,p.identity_id,p.attempt_id,p.slots[0].slot_id];
 const claim=await base.service('claim_listing_web_image_v1',[...ctx,p.key]);assert(claim.process_allowed);p.job_id=claim.binding.job_id;
 const intent={pipeline_version:'listing-web-v1',content_type:'image/webp',source_sha256:p.slots[0].expected_sha256,
  source_bytes:100,source_format:'jpeg',web_sha256:p.hash,web_bytes:100,width:200,height:100,
  sharp_version:'0.34.3',libvips_version:'8.17.1'};
 const write=await base.service('prepare_listing_web_write_v1',[...ctx,p.job_id,claim.claim_id,intent]);assert(write.write_allowed);
 p.web=await complete(p,'web',false);return p;
}
async function states(p,connection=db){return (await connection.query(`SELECT
 (SELECT to_jsonb(m) FROM listing_publication_private.multipart_sessions m WHERE m.object_id=$1) session,
 (SELECT to_jsonb(w) FROM listing_publication_private.web_images w WHERE w.id=$2) web`,[p.web.object,p.job_id])).rows[0];}
async function fixedRows(p){return (await db.query(`SELECT jsonb_build_object(
 'attempt',(SELECT to_jsonb(a) FROM listing_publication_private.attempts a WHERE a.id=$1),
 'objects',(SELECT jsonb_agg(to_jsonb(o) ORDER BY o.id) FROM listing_publication_private.objects o WHERE o.attempt_id=$1),
 'slots',(SELECT jsonb_agg(to_jsonb(s) ORDER BY s.id) FROM listing_publication_private.slots s WHERE s.attempt_id=$1),
 'cleanup',(SELECT coalesce(jsonb_agg(to_jsonb(c) ORDER BY c.object_id),'[]'::jsonb) FROM listing_publication_private.cleanup c
 JOIN listing_publication_private.objects o ON o.id=c.object_id WHERE o.attempt_id=$1),
 'service_command',(SELECT to_jsonb(c) FROM service_publication_private.commands c WHERE c.attempt_id=$1)) value`,[p.attempt_id])).rows[0].value;}
function result(r){const rows=(Array.isArray(r)?r:[r]).flatMap(v=>v.rows);assert.equal(rows.length,1);assert.deepEqual(Object.keys(rows[0]),['result']);return rows[0].result;}
let preservedAuthority;
const bind=sql=>sql.replaceAll('__SELQIRO_QUERY_NONCE__','a'.repeat(32))
 .replaceAll('__SELQIRO_AUTHORITY_FINGERPRINT__',preservedAuthority??'0'.repeat(64));
async function catalog(connection=db){return (await connection.query(catalogSql()+' SELECT b,t,base_fingerprint,target_fingerprint,authority_contract_ready,context_ready,authority_sha256 FROM measured')).rows[0];}
let extraConnection;
try{
 const version=(await db.query("SELECT current_setting('server_version') version")).rows[0].version;
 assert.equal(version,'17.6');
 console.log(JSON.stringify({fixture_loaded:true,version,provenance_files:base.provenance.length}));
 if(process.argv.includes('--catalog-only')){
  await db.exec('SET search_path=pg_catalog,pg_temp');
  const {fnFacts}=await import('../../20261122_job_owner_read_lock/generator/core.mjs');
  const observed=await db.query(`SELECT p.oid::regprocedure::text signature,${fnFacts} facts
   FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang
   WHERE n.nspname IN('public','listing_publication_private','horse_publication_private','service_publication_private')
   AND p.prokind='f' ORDER BY p.oid::regprocedure::text COLLATE "C"`);
  fs.mkdirSync(path.join(repair,'proof'),{recursive:true});
  fs.writeFileSync(path.join(repair,'proof','fixture-function-catalog.json'),JSON.stringify({
   format:'selqiro-atomic-web-native-fixture-catalog-v1',production_executed:false,
   fixture_provenance:base.provenance,functions:observed.rows.map(r=>r.facts)},null,2)+'\n');
 }else{
  build();await db.exec('SET search_path=pg_catalog,pg_temp');
  for(const p of ['01_atomic_web.sql','preflight.sql','apply.sql','verify.sql','catalog-query.sql','dependency-pins.json',
   'expected-contract.json','generator/build.mjs','generator/authority.mjs','generator/dependencies.mjs',
   'tests/native.mjs','tests/native-backend.mjs','tests/run-native.mjs'])local(p);
  const prior=await catalog();preservedAuthority=prior.authority_sha256;
  await test('retained native declarations match all 26 exact source and current actor pins',async()=>{
   assert.deepEqual(prior.b.functions,pins.base.functions);assert.equal(prior.authority_contract_ready,true);
   const retained=base.provenance;assert(retained.length>=79);for(const p of retained)assert.equal(sha(fs.readFileSync(path.join(repo,p.path))),p.sha256);
  });
  await test('unmodified hosted preflight rejects synthetic auth metadata without any mutation',async()=>{
   const r=result(await db.exec(bind(local('preflight.sql'))));assert.equal(r.state,'unknown');assert.equal(r.recognized,false);
   assert.equal((await catalog()).target_fingerprint,pins.fingerprints.before);
  });
  // Only the known synthetic auth fixture metadata differs. All 26 retained
  // dependency bodies/ACLs and both target pins stay exact. No shipped SQL edits.
  const fixturePins=structuredClone(pins);fixturePins.base=prior.b;
  fixturePins.fingerprints.base=sha(pgJson(prior.b));
  const sql=compose(fixturePins);
  await test('read-only exact absence is recognized under explicit fixture baseline',async()=>{
   const r=result(await db.exec(bind(sql.preflight)));assert.equal(r.state,'before');assert(r.read_only&&r.authority_verified&&r.context_verified);
  });
  await test('original API ACL drift changes the exact pinned dependency fingerprint',()=>transaction(async()=>{
   await db.exec('GRANT EXECUTE ON FUNCTION public.record_listing_web_ready_v1(uuid,uuid,uuid,uuid,uuid,text,integer) TO authenticated');
   const c=await catalog();assert.notEqual(c.base_fingerprint,fixturePins.fingerprints.base);
  }));
  await test('preservation metadata drift after preflight refuses before creating the facade',async()=>{
   await db.exec('CREATE TABLE public.fixture_atomic_preflight_drift(flag boolean)');
   const drift=await catalog();assert.equal(drift.authority_contract_ready,true);assert.equal(drift.base_fingerprint,fixturePins.fingerprints.base);
   await denied(()=>db.exec(bind(sql.apply)),'55000','ATOMIC_WEB_BEFORE_STATE_MISMATCH');await db.exec('ROLLBACK');
   assert.equal((await catalog()).target_fingerprint,pins.fingerprints.before);
   await db.exec('DROP TABLE public.fixture_atomic_preflight_drift');assert.equal((await catalog()).authority_sha256,prior.authority_sha256);
  });
  await test('after-state mismatch rolls back the complete additive install',async()=>{
   const broken=sql.apply.replaceAll(pins.fingerprints.after,'0'.repeat(64));
   await denied(()=>db.exec(bind(broken)),'55000','ATOMIC_WEB_AFTER_STATE_MISMATCH');await db.exec('ROLLBACK');
   assert.equal((await catalog()).target_fingerprint,pins.fingerprints.before);
  });
  await test('one install preserves original functions roles RLS triggers and grants and emits after COMMIT',async()=>{
   const r=result(await db.exec(bind(sql.apply)));assert.equal(r.state,'after');assert(r.apply_committed&&r.read_only);
   const c=await catalog();assert.deepEqual(c.b,prior.b);assert.equal(c.authority_sha256,prior.authority_sha256);
   assert.deepEqual(c.t,pins.after);assert(sql.apply.indexOf("NOTIFY pgrst,'reload schema'")<sql.apply.indexOf('\nCOMMIT;'));
   assert(sql.apply.indexOf("'stage','apply'")>sql.apply.indexOf('\nCOMMIT;'));
  });
  const require=createRequire(process.env.SELQIRO_TEST_RUNTIME+'/package.json');const {Client}=require('pg');
  extraConnection=new Client({host:'127.0.0.1',port:Number(process.env.SELQIRO_ATOMIC_WEB_TEST_PORT),user:'postgres',database:'postgres'});
  await extraConnection.connect();await extraConnection.query('SET search_path=pg_catalog,pg_temp');
  await test('independent connection verifies committed capability and unchanged preservation fingerprint',async()=>{
   const r=result(await extraConnection.query(bind(sql.verify)));assert.equal(r.state,'after');assert.equal(r.authority_fingerprint,prior.authority_sha256);
  });
  await test('repeat install is refused without modifying the already committed capability',async()=>{
   await denied(()=>db.exec(bind(sql.apply)),'55000','ATOMIC_WEB_BEFORE_STATE_MISMATCH');await db.exec('ROLLBACK');
   assert.deepEqual((await catalog()).t,pins.after);
  });
  await test('facade denies PUBLIC anonymous and authenticated roles and adds no private privileges',()=>transaction(async()=>{
   for(const role of ['anon','authenticated'])await denied(()=>sqlRole(role,'SELECT public.'+atomicName+'(NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL)'), '42501','permission denied');
   const privileges=(await db.query(`SELECT has_function_privilege('service_role',$1,'EXECUTE') allowed,
    has_schema_privilege('service_role','listing_publication_private','USAGE') private_access`,[target])).rows[0];
   assert.equal(privileges.allowed,true);assert.equal(privileges.private_access,false);
   await denied(()=>db.query('SELECT public.'+atomicName+'(NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL)'),'42501','publication_upload_service_required');
  }));
  await test('atomic success exactly returns retained verified session and ready receipt and preserves quota lineage',()=>transaction(async()=>{
   const p=await prepare(),before=await states(p),fixed=await fixedRows(p);
   const output=await atomic(p);assert.deepEqual(Object.keys(output).sort(),['receipt','session']);assert.equal(output.session.verified,true);
   const actual=(await db.query('SELECT listing_publication_private.multipart_binding($1) session,listing_publication_private.web_receipt($2) receipt',[p.web.object,p.job_id])).rows[0];
   assert.deepEqual(output,actual);assert.deepEqual(await fixedRows(p),fixed);
   const after=await states(p);assert.equal(before.session.verified_at,null);assert(after.session.verified_at);assert.equal(after.web.state,'ready');
   assert.deepEqual({...after.session,verified_at:null,observed_sha256:null,observed_bytes:null},before.session);
   assert.deepEqual({...after.web,state:'prepared',ready_id:null,ready_at:null},before.web);
  }));
  await test('wrong ready job rolls back successful first verification and returns no receipt',()=>transaction(async()=>{
   const p=await prepare(),before=await states(p);await denied(()=>atomic(p,{job:crypto.randomUUID()}),'55000','publication_web_not_prepared');
   assert.deepEqual(await states(p),before);assert.equal(before.session.verified_at,null);
  }));
  await test('existing verified partial state finishes without rewriting verification evidence',()=>transaction(async()=>{
   const p=await prepare();await call('record_listing_multipart_verified_v2',[p.actor_user_id,p.identity_id,p.attempt_id,p.slots[0].slot_id,p.key,'web',p.hash,100]);
   const before=await states(p);const output=await atomic(p);const after=await states(p);
   assert.deepEqual(after.session,before.session);assert.equal(output.receipt.receipt_id,after.web.ready_id);
  }));
  await test('explicit replay after lost committed response returns same receipt and no new writes',()=>transaction(async()=>{
   const p=await prepare(),first=await atomic(p),before=await states(p),fixed=await fixedRows(p);
   assert.deepEqual(await atomic(p),first);assert.deepEqual(await states(p),before);assert.deepEqual(await fixedRows(p),fixed);
   const legacy=await call('record_listing_web_ready_v1',[p.actor_user_id,p.identity_id,p.attempt_id,p.slots[0].slot_id,p.job_id,p.hash,100]);
   assert.deepEqual(legacy.receipt,first.receipt);
  }));
  for(const [name,override,code,message] of [
   ['different request key',{key:crypto.randomUUID()},'22023','publication_multipart_readback_mismatch'],
   ['different content hash',{hash:'d'.repeat(64)},'22023','publication_multipart_readback_mismatch'],
   ['different byte length',{bytes:101},'22023','publication_multipart_readback_mismatch'],
   ['different slot',{slot:crypto.randomUUID()},'P0002','publication_multipart_object_unavailable'],
   ['different attempt',{attempt:crypto.randomUUID()},'P0002','publication_attempt_unavailable'],
   ['different actor',{user:base.actors.peer},'42501','listing_price_identity_changed'],
  ])await test(name+' retains existing refusal and leaves both states unchanged',()=>transaction(async()=>{
   const p=await prepare(),before=await states(p);await denied(()=>atomic(p,override),code,message);assert.deepEqual(await states(p),before);
  }));
  await test('provider object version mismatch refuses atomically without replacing evidence',()=>transaction(async()=>{
   const p=await prepare(),before=await states(p);await db.query('UPDATE storage.objects SET version=$2 WHERE id=$1',[p.web.storageId,crypto.randomUUID()]);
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
  await test('changed active service policy retains the established acceptance gate',()=>transaction(async()=>{
   const p=await prepare(),before=await states(p);
   await db.query("UPDATE public.publication_policy_documents SET status='retired' WHERE id=$1",[base.shownPolicies[0].documentId]);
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
   const p=await prepare(),claims=JSON.stringify({sub:base.actors.peer,role:'authenticated'});
   await db.query("SELECT set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claims',$2,true)",[base.actors.peer,claims]);
   const settings=async()=> (await db.query("SELECT current_setting('request.jwt.claim.sub') sub,current_setting('request.jwt.claims') claims")).rows[0];
   const before=await settings();await denied(()=>atomic(p,{job:crypto.randomUUID()}),'55000','publication_web_not_prepared');
   assert.deepEqual(await settings(),before);await atomic(p);assert.deepEqual(await settings(),before);
  }));
  await test('retained immutable triggers still refuse direct lineage rewrites',()=>transaction(async()=>{
   const p=await prepare();await atomic(p);const before=await states(p);
   await denied(()=>sqlRole('selqiro_listing_final_writer_v1','UPDATE listing_publication_private.multipart_sessions SET observed_bytes=101 WHERE object_id=$1',[p.web.object]),'55000','publication_multipart_immutable');
   await denied(()=>sqlRole('postgres','UPDATE listing_publication_private.web_images SET ready_id=$2 WHERE id=$1',[p.job_id,crypto.randomUUID()]),'55000','publication_web_immutable');
   assert.deepEqual(await states(p),before);
  }));
  await test('two native connections preserve actor-first lock order and bounded rollback with old ready API',async()=>{
   const p=await prepare(),before=await states(p);
   await db.exec('BEGIN');await atomic(p);
   await extraConnection.query('BEGIN');const t=Date.now();
   await denied(()=>call('record_listing_web_ready_v1',[p.actor_user_id,p.identity_id,p.attempt_id,p.slots[0].slot_id,p.job_id,p.hash,100],extraConnection),'55P03');
   assert(Date.now()-t>=1500&&Date.now()-t<7000);await extraConnection.query('ROLLBACK');await db.exec('ROLLBACK');
   assert.deepEqual(await states(p),before);
   await db.exec('BEGIN');await call('record_listing_multipart_verified_v2',[p.actor_user_id,p.identity_id,p.attempt_id,p.slots[0].slot_id,p.key,'web',p.hash,100]);await db.exec('COMMIT');
   const partial=await states(p);await extraConnection.query('BEGIN');
   await call('record_listing_web_ready_v1',[p.actor_user_id,p.identity_id,p.attempt_id,p.slots[0].slot_id,p.job_id,p.hash,100],extraConnection);
   await db.exec('BEGIN');await denied(()=>atomic(p),'55P03');await db.exec('ROLLBACK');await extraConnection.query('ROLLBACK');
   assert.deepEqual(await states(p),partial);await db.exec('BEGIN');const recovered=await atomic(p);await db.exec('COMMIT');
   assert.equal(recovered.session.verified,true);assert.deepEqual((await states(p)).session,partial.session);
  });
  const report={format:'selqiro-atomic-web-native-tests-v1',result:'PASS',production_executed:false,production_rows_used:false,
   postgres:'17.6',pg:'8.16.3',started_at_utc:startedAt,finished_at_utc:new Date().toISOString(),
   passed:tests.length,failed:0,tests,source_inputs_sha256:sourceInputs,fixture_provenance:base.provenance,
   fixture_boundary:'Retained service declaration fixture with synthetic auth, provider metadata and data; all 26 effective transitive dependency bodies and ACLs exact. Hosted guard rejects synthetic auth; installation tests substitute only observed fixture base in memory. Actual HTTP object GET/hash and provider operations are separate app proof.',
   provider_network_requests:0,credential_reads:0,database_installation_scope:'One additive SECURITY INVOKER function; all old functions, relations, roles, RLS, triggers and grants retained.',
   fingerprints:pins.fingerprints,fixture_base_fingerprint:fixturePins.fingerprints.base,
   preserved_authority_sha256:prior.authority_sha256};
  fs.mkdirSync(path.join(repair,'proof'),{recursive:true});fs.writeFileSync(path.join(repair,'proof/native-report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({passed:tests.length,failed:0}));
 }
}finally{if(extraConnection)await extraConnection.end();await db.close();}
