'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { performance } = require('node:perf_hooks');
const cfg = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const { Client } = require(cfg.pg_module);
const uid = n => '00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const sha = x => crypto.createHash('sha256').update(typeof x === 'string' ? x : JSON.stringify(x)).digest('hex');
const cases = [], timings = [], conns = new Set();
const write = (name, value) => fs.writeFileSync(path.join(cfg.output_dir,name),JSON.stringify(value,null,2)+'\n');
const pass = name => { cases.push(name); process.stdout.write('PASS '+name+'\n'); };
const statusSql = 'SELECT public.get_my_listing_publication_journey_with_terms_v1($1::uuid,$2::uuid,$3::uuid) AS result';
const changed = ['listing_publication_private.final_receipt(uuid)',
  'listing_publication_private.require_status_actor_v1(uuid, uuid)',
  'public.get_my_listing_publication_journey_v2(uuid, uuid, uuid)'];
const dependencies = [
  'listing_publication_private.require_actor','public.lock_listing_creation_actor_v1',
  'public.listing_actor_uid_hosted_v1','listing_publication_private.assert_hosted_preview_actor',
  'listing_publication_private.hosted_storage_contract_ready','public.current_user_has_identity_access',
  'listing_publication_private.snapshot','listing_publication_private.assert_non_horse_attempt_v1',
  'listing_publication_private.managed_image_family_v1','listing_publication_private.multipart_object_fully_deleted',
  'listing_publication_private.hosted_retired_web_deleted_v1','listing_publication_private.hosted_completed_source_deleted_v1',
  'horse_publication_private.retired_web_deleted','service_publication_private.retired_web_deleted',
  'public.get_my_listing_publication_journey_with_terms_v1','listing_terms_private.enrich_snapshot',
  'listing_publication_private.managed_image_root_v1','listing_publication_private.managed_image_origins_v1',
  'listing_terms_private.project_terms'];
async function connect(role=null, actor=1) {
  const c = new Client({host:cfg.socket,port:cfg.port,user:'postgres',database:'postgres',
    connectionTimeoutMillis:1500,query_timeout:12000});
  conns.add(c); await c.connect();
  await c.query("SET statement_timeout='8s'; SET join_collapse_limit=8;");
  await c.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[actor===null?'':uid(actor)]);
  if(role) await c.query('SET ROLE '+role);
  return c;
}
async function end(c) { await c.end(); conns.delete(c); }
async function result(c,sql,args=[]) { return (await c.query(sql,args)).rows[0].result; }
async function rejected(action,code,message) {
  let err; try { await action(); } catch(e) { err=e; }
  assert.ok(err,'expected rejection'); assert.equal(err.code,code);
  if(message) assert.equal(err.message,message);
  return {code:err.code,message:err.message};
}
function catalogParts(all) {
  return { changed:changed.map(signature=>all.find(x=>x.signature===signature)||{signature,exists:false}),
    dependencies:all.filter(x=>dependencies.includes(x.signature.split('(')[0])) };
}
async function catalog(c) { return (await c.query(cfg.catalog_sql)).rows[0].catalog; }

async function main() {
  const db = await connect();
  await db.query("SET statement_timeout='30s'");
  await db.query(fs.readFileSync(cfg.fixture_sql,'utf8'));
  await db.query("SET statement_timeout='8s'");
  const attempts = Object.fromEntries((await db.query('SELECT id,request_key FROM listing_publication_private.attempts')).rows.map(r=>[r.id,r.request_key]));
  const request = n => attempts[uid(n)];
  const before = await catalog(db);
  const oidsBefore = (await db.query("SELECT oid::text,proname FROM pg_proc WHERE oid IN('listing_publication_private.final_receipt(uuid)'::regprocedure,'public.get_my_listing_publication_journey_v2(uuid,uuid,uuid)'::regprocedure) ORDER BY proname")).rows;
  const beforeParts = catalogParts(before);
  assert.equal(beforeParts.dependencies.length,19);
  assert.deepEqual(beforeParts.changed[1],{signature:changed[1],exists:false});
  pass('baseline_owner_acl_and_all_19_exact_dependencies_loaded');

  const receiptCases = [
    ['published_with_attached_and_unattached_family',20000,'published',3],
    ['published_ten_photos',30000,'published',10],
    ['deleting_pending_web',7000,'deleting',1],['deleting_pending_source',7010,'deleting',1],
    ['deleted_valid_terminal_receipt',7020,'deleted',0],['missing_terminal_receipt',7030,'deleting',1],
    ['wrong_terminal_receipt_key',7040,'deleting',1],['fresh_storage_presence_after_receipt',7050,'deleting',1],
    ['completed_source_absence',7060,'deleted',0],['wrong_source_hash',7070,'deleting',1],
    ['legacy_no_multipart_deleted',7080,'deleted',0],['missing_cleanup_row',7090,'deleting',1],
    ['published_other_cleanup_reason',71000,'published',0],['published_missing_cleanup',71100,'published',0],
    ['empty_deleted_publication',80000,'deleted',0],['closed_without_publication',90000,null,null],
    ['unknown_attempt',99999,null,null]
  ];
  const baselineReceipts = new Map();
  for(const [name,n,state,count] of receiptCases) {
    const r=await result(db,'SELECT listing_publication_private.final_receipt($1::uuid) AS result',[uid(n)]);
    if(state===null) assert.equal(r,null,name); else {assert.equal(r.state,state,name);assert.equal(r.files_remaining,count,name);}
    baselineReceipts.set(name,r);
  }
  const statusCases = [
    ['published_family',20000,request(20000)],['published_ten',30000,request(30000)],
    ['deleted_empty',80000,request(80000)],['cancelled',90000,request(90000)],
    ['expired_open',90100,request(90100)],['editable_open',90200,request(90200)],
    ['closed_intent_no_attempt',null,uid(90301)],['unknown_intent',null,uid(99999)],
    ['foreign_account_request',null,request(60000)]
  ];
  const baselineStatus = new Map();
  const browser = await connect('authenticated');
  for(const [name,,req] of statusCases) baselineStatus.set(name,await result(browser,statusSql,[uid(1),uid(11),req]));
  await end(browser);

  // An actual completed status RPC keeps its transaction row locks. This
  // baseline demonstrates the read/read conflict without sleeps or mocks.
  const holder = await connect('authenticated');
  const contender = await connect('authenticated');
  await holder.query('BEGIN');
  await result(holder,statusSql,[uid(1),uid(11),request(30000)]);
  await rejected(()=>result(contender,statusSql,[uid(1),uid(11),request(20000)]),'55P03');
  await holder.query('ROLLBACK');
  await end(holder);await end(contender);
  pass('retained_status_read_serializes_same_actor_second_status');

  // Cold per-session measurements isolate planning/cache effects. All variants
  // use the same synthetic schema/data; these are not production benchmarks.
  async function measure(variant) {
    for(const [kind,n] of [['receipt_ten',30000],['receipt_deleting',7000],['status_ten',30000]]) {
      const c=await connect(kind.startsWith('status')?'authenticated':null);
      const started=performance.now();
      const value=kind.startsWith('status') ? await result(c,statusSql,[uid(1),uid(11),request(n)]) :
        await result(c,'SELECT listing_publication_private.final_receipt($1::uuid) AS result',[uid(n)]);
      timings.push({variant,kind,elapsed_ms:Number((performance.now()-started).toFixed(3)),result_sha256:sha(value)});
      assert.deepEqual(value,kind.startsWith('status')?baselineStatus.get('published_ten'):
        baselineReceipts.get(kind==='receipt_ten'?'published_ten_photos':'deleting_pending_web'));
      assert.equal((await c.query("SELECT current_setting('join_collapse_limit') AS value")).rows[0].value,'8');
      await end(c);
    }
  }
  await measure('retained');
  await db.query(cfg.receipt_scoped_only);await measure('scoped_only');
  await db.query(cfg.receipt_after);await measure('scoped_and_local_planner');
  await db.query(cfg.actor_after);
  const after = await catalog(db);
  const afterParts = catalogParts(after);
  const oidsAfter = (await db.query("SELECT oid::text,proname FROM pg_proc WHERE oid IN('listing_publication_private.final_receipt(uuid)'::regprocedure,'public.get_my_listing_publication_journey_v2(uuid,uuid,uuid)'::regprocedure) ORDER BY proname")).rows;
  assert.deepEqual(oidsAfter,oidsBefore);
  assert.deepEqual(afterParts.dependencies,beforeParts.dependencies);
  assert.deepEqual(after.filter(x=>!changed.includes(x.signature)),before.filter(x=>!changed.includes(x.signature)));
  for(const signature of [changed[0],changed[2]]) {
    const old=before.find(x=>x.signature===signature), next=after.find(x=>x.signature===signature);
    for(const key of Object.keys(old)) if(!['body_sha256','definition_sha256','configuration'].includes(key)) assert.deepEqual(next[key],old[key],signature+':'+key);
  }
  assert.deepEqual(afterParts.changed[0].configuration,['search_path=pg_catalog, pg_temp','join_collapse_limit=1']);
  assert.deepEqual(afterParts.changed[1].acl,[{grantee:'postgres',grantor:'postgres',privilege:'EXECUTE',grantable:false}]);
  write('native-status-catalog.json',{before:beforeParts.changed,after:afterParts.changed,
    dependencies_before:beforeParts.dependencies,dependencies_after:afterParts.dependencies,
    full_catalog_before:before,full_catalog_after:after,module_sha256:cfg.module_sha256,
    existing_oids_before:oidsBefore,existing_oids_after:oidsAfter,
    native_fixture_authority:'Retained declarations and exact scoped grants; production catalog still requires guarded verification.'});
  write('retained-source-provenance.json',cfg.retained_functions);
  pass('replace_preserves_oids_owner_acl_metadata_and_all_retained_dependencies');

  for(const [name,n] of receiptCases) {
    assert.deepEqual(await result(db,'SELECT listing_publication_private.final_receipt($1::uuid) AS result',[uid(n)]),baselineReceipts.get(name),name);
    pass('exact_receipt_'+name);
  }
  const newBrowser=await connect('authenticated');
  for(const [name,,req] of statusCases) {
    assert.deepEqual(await result(newBrowser,statusSql,[uid(1),uid(11),req]),baselineStatus.get(name),name);
    pass('exact_status_'+name);
  }
  await end(newBrowser);

  // Restore SOURCE seed facts to completed absence inside one rolled-back
  // transaction; compare the old and new exact receipts and full status result.
  await db.query('BEGIN');
  await db.query(`ALTER TABLE listing_publication_private.cleanup DISABLE TRIGGER USER;
    DELETE FROM storage.objects z USING listing_publication_private.objects o
    WHERE o.attempt_id='${uid(30000)}' AND o.kind='source' AND z.bucket_id=o.bucket_id AND z.name=o.object_path;
    UPDATE listing_publication_private.cleanup SET state='deleted',work_key=gen_random_uuid(),deleted_at=clock_timestamp()
    WHERE object_id IN(SELECT id FROM listing_publication_private.objects WHERE attempt_id='${uid(30000)}' AND kind='source');
    ALTER TABLE listing_publication_private.cleanup ENABLE TRIGGER USER;`);
  await db.query(cfg.receipt_before);
  const oldComplete=await result(db,statusSql,[uid(1),uid(11),request(30000)]);
  await db.query(cfg.receipt_after);
  const newComplete=await result(db,statusSql,[uid(1),uid(11),request(30000)]);
  assert.deepEqual(newComplete,oldComplete);assert.equal(newComplete.receipt.files_remaining,0);
  await db.query('ROLLBACK');pass('exact_published_ten_after_sources_fully_deleted');

  // Proof instrumentation runs only inside a rolled-back synthetic transaction.
  // The exact proof body is delegated unchanged; every call records its object
  // and nested planner setting, detecting foreign/out-of-scope work.
  await db.query('BEGIN');
  const proofDef=(await db.query("SELECT pg_get_functiondef('listing_publication_private.multipart_object_fully_deleted(uuid)'::regprocedure) AS d")).rows[0].d;
  await db.query(proofDef.replace('listing_publication_private.multipart_object_fully_deleted','test_terminal.retained_deleted'));
  await db.query(`CREATE TABLE test_terminal.proof_calls(object_id uuid,planner text);
    CREATE OR REPLACE FUNCTION listing_publication_private.multipart_object_fully_deleted(p_id uuid)
    RETURNS boolean LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp AS $proof$
    BEGIN
      INSERT INTO test_terminal.proof_calls VALUES(p_id,current_setting('join_collapse_limit'));
      RETURN test_terminal.retained_deleted(p_id);
    END $proof$;`);
  assert.deepEqual(await result(db,'SELECT listing_publication_private.final_receipt($1::uuid) AS result',[uid(20000)]),baselineReceipts.get('published_with_attached_and_unattached_family'));
  const calls=(await db.query('SELECT object_id,planner FROM test_terminal.proof_calls ORDER BY object_id')).rows;
  assert.deepEqual(calls.map(x=>x.object_id),[uid(20002),uid(20102),uid(20202)]);
  assert.ok(calls.every(x=>x.planner==='1'));
  assert.equal((await db.query("SELECT current_setting('join_collapse_limit') AS value")).rows[0].value,'8');
  await db.query('TRUNCATE test_terminal.proof_calls');
  await result(db,'SELECT listing_publication_private.final_receipt($1::uuid) AS result',[uid(7000)]);
  assert.equal((await db.query('SELECT count(*)::int AS n FROM test_terminal.proof_calls')).rows[0].n,1);
  await db.query('ROLLBACK');
  pass('exact_family_scoped_once_no_foreign_calls_and_nested_planner_restored');

  // The full retained status chain must deny the same actors and isolation
  // modes. Each mutation is a synthetic fixture change rolled back immediately.
  const authCases=[
    ['anonymous_claim',null,uid(1),uid(11),'', '42501'],
    ['expected_user_changed',1,uid(2),uid(11),'','42501'],
    ['null_expected_identity',1,uid(1),null,'','42501'],
    ['active_identity_changed',1,uid(1),uid(12),'','42501'],
    ['profile_missing',1,uid(1),uid(11),`DELETE FROM public.profiles WHERE id='${uid(1)}'`,'42501'],
    ['identity_inactive',1,uid(1),uid(11),`UPDATE public.identities SET status='inactive' WHERE id='${uid(11)}'`,'42501'],
    ['identity_owner_changed',1,uid(1),uid(11),`UPDATE public.identities SET user_id='${uid(2)}' WHERE id='${uid(11)}'`,'42501'],
    ['business_member_missing',1,uid(1),uid(12),`UPDATE public.profiles SET active_identity_id='${uid(12)}' WHERE id='${uid(1)}';DELETE FROM public.business_members WHERE user_id='${uid(1)}'`,'42501'],
    ['business_member_inactive',1,uid(1),uid(12),`UPDATE public.profiles SET active_identity_id='${uid(12)}' WHERE id='${uid(1)}';UPDATE public.business_members SET status='inactive' WHERE user_id='${uid(1)}'`,'42501'],
    ['allowlist_revoked',1,uid(1),uid(11),`DELETE FROM listing_publication_private.hosted_preview_actors WHERE actor_user_id='${uid(1)}'`,'42501'],
    ['hosted_disabled',1,uid(1),uid(11),'UPDATE listing_publication_private.hosted_preview_settings SET enabled=false','55000'],
    ['storage_contract_changed',1,uid(1),uid(11),'UPDATE storage.buckets SET public=true','55000']
  ];
  const oldJourney = cfg.journey_before;
  const newJourney = cfg.actor_after.slice(cfg.actor_after.indexOf('CREATE OR REPLACE FUNCTION public.get_my_listing_publication_journey_v2'));
  for(const [name,actor,user,identity,setup,code] of authCases) {
    const observations=[];
    for(const journey of [oldJourney,newJourney]) {
      await db.query('BEGIN'); await db.query(journey); if(setup)await db.query(setup);
      await db.query("SELECT set_config('request.jwt.claim.sub',$1,true)",[actor===null?'':uid(actor)]);
      await db.query('SET LOCAL ROLE authenticated');
      observations.push(await rejected(()=>result(db,statusSql,[user,identity,request(30000)]),code));
      await db.query('ROLLBACK');
    }
    assert.deepEqual(observations[0],observations[1],name);pass('actor_fence_'+name);
  }
  for(const isolation of ['REPEATABLE READ','SERIALIZABLE']) {
    await db.query('BEGIN ISOLATION LEVEL '+isolation);
    await rejected(()=>result(db,statusSql,[uid(1),uid(11),request(30000)]),'25001','publication_read_committed_required');
    await db.query('ROLLBACK');pass('reject_'+isolation.toLowerCase().replace(' ','_'));
  }
  for(const [name,n] of [['horse',30100],['service',30200]]) {
    await rejected(()=>result(db,statusSql,[uid(1),uid(11),request(n)]),'55000');pass('ordinary_status_denies_'+name+'_attempt');
  }
  for(const role of ['anon','authenticated','service_role']) {
    const c=await connect(role);
    await rejected(()=>result(c,'SELECT listing_publication_private.require_status_actor_v1($1,$2) AS result',[uid(1),uid(11)]),'42501');
    await end(c);pass('new_private_helper_not_callable_by_'+role);
  }

  // Concurrent real transactions: status/status succeeds; writes and every
  // existing authority invalidator still conflict with the retained SHARE lock.
  const readHolder=await connect('authenticated');
  const reader=await connect('authenticated');
  const writer=await connect();
  await writer.query("SET lock_timeout='180ms'");
  await readHolder.query('BEGIN');
  await result(readHolder,statusSql,[uid(1),uid(11),request(30000)]);
  assert.deepEqual(await result(reader,statusSql,[uid(1),uid(11),request(20000)]),baselineStatus.get('published_family'));
  pass('two_sessions_same_actor_status_reads_are_concurrent');
  const locks=[
    ['active_identity_update',`UPDATE public.profiles SET active_identity_id='${uid(12)}' WHERE id='${uid(1)}'`],
    ['canonical_writer_actor',`SELECT listing_publication_private.require_actor('${uid(1)}','${uid(11)}')`],
    ['identity_status_update',`UPDATE public.identities SET status='inactive' WHERE id='${uid(11)}'`],
    ['attempt_write',`SELECT id FROM listing_publication_private.attempts WHERE id='${uid(30000)}' FOR UPDATE`],
    ['hosted_disable','UPDATE listing_publication_private.hosted_preview_settings SET enabled=false'],
    ['allowlist_remove',`DELETE FROM listing_publication_private.hosted_preview_actors WHERE actor_user_id='${uid(1)}'`]
  ];
  for(const [name,sql] of locks) {await rejected(()=>writer.query(sql),'55P03');pass('shared_status_still_blocks_'+name);}
  await readHolder.query('ROLLBACK');
  await writer.query('BEGIN');
  await writer.query(`SELECT listing_publication_private.require_actor('${uid(1)}','${uid(11)}')`);
  await rejected(()=>result(reader,statusSql,[uid(1),uid(11),request(30000)]),'55P03');
  await writer.query('ROLLBACK');pass('canonical_writer_still_blocks_status_read');
  await db.query(`UPDATE public.profiles SET active_identity_id='${uid(12)}' WHERE id='${uid(1)}'`);
  await readHolder.query('BEGIN');
  const business=await result(readHolder,statusSql,[uid(1),uid(12),request(7000)]);
  assert.equal(business.receipt.state,'deleting');
  await rejected(()=>writer.query(`UPDATE public.business_members SET status='inactive' WHERE user_id='${uid(1)}'`),'55P03');
  await readHolder.query('ROLLBACK');
  await db.query(`UPDATE public.profiles SET active_identity_id='${uid(11)}' WHERE id='${uid(1)}'`);
  pass('business_membership_share_fence_preserved');
  await end(readHolder);await end(reader);await end(writer);

  assert.deepEqual(await catalog(db),after);
  pass('test_instrumentation_rolled_back_and_target_catalog_unchanged');
  write('native-status-report.json',{format:'selqiro-status-read-native-tests-v1',passed:true,
    cases:cases.length,case_names:cases,timings,module_sha256:cfg.module_sha256,
    postgres_version:(await db.query('SHOW server_version')).rows[0].server_version,
    real_concurrent_sessions:true,private_unix_socket:true,tcp_listener:false,
    production_access:false,credential_reads:0,external_network_requests:0,
    interpretation:'Exact retained functions on minimal synthetic tables. Relative cold-session timings only; not production-equivalent profiling or proof of a specific phone request cause.'});
  await end(db);
  process.stdout.write(JSON.stringify({passed:true,cases:cases.length,report:path.join(cfg.output_dir,'native-status-report.json')})+'\n');
}
main().catch(e=>{process.stderr.write((e.stack||String(e))+'\n');process.exitCode=1;})
  .finally(async()=>{for(const c of conns) {try {await c.end();} catch{}}});
