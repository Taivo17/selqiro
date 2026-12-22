import assert from 'node:assert/strict';
import test from 'node:test';
import {createNativeDatabase,setup,readyDraft,readyPhoto,attachPhone,submitV2,decideV2,ownerV2,
  claim,claimLink,read,source,pgHash} from './fixture.mjs';
import {capture,catalog,definitions,assertBounded,baseCommit,retainedBaseline} from './capture.mjs';
const script=(stage,nonce)=>read(stage+'.sql').replace('__RUN_NONCE__',nonce);
const receipt=results=>results.flatMap(result=>result.rows??[]).find(row=>row.result?.format==='selqiro-profile-news-release-v1')?.result;
async function dataRows(db){
  const rows={};
  for(const schema of ['advertising_drafts_private','advertising_review_private','advertising_review_ai_private','advertising_link_safety_private']){
    const tables=(await db.query('SELECT tablename FROM pg_tables WHERE schemaname=$1 ORDER BY tablename',[schema])).rows;
    for(const {tablename}of tables)rows[schema+'.'+tablename]=(await db.query(`SELECT to_jsonb(r) row FROM ${schema}."${tablename}" r ORDER BY to_jsonb(r)::text`)).rows;
  }
  return rows;
}

test('native catalog and exact function text prove only 22 terminal conflict literals in 14 accepted definitions changed',async()=>{
  const result=await capture();assert.equal(result.baseline_sha256,retainedBaseline);
  assert.equal(result.changed_functions,14);assert.equal(result.terminal_conflict_sites,22);
  assert.equal(result.new_service_rpcs,0);assert.equal(result.new_private_tables,0);assert.equal(result.external_calls,0);
});

test('guarded install under retained administrator ownership preserves all draft, review, asset, job and command rows',async()=>{
  const db=await createNativeDatabase();try{
    await setup(db,{upgrade:false});const first=await readyDraft(db),phoneId=await readyPhoto(db,first),draft=await attachPhone(db,first,phoneId);
    const review=(await submitV2(db,draft)).review;await claim(db,review);await claimLink(db,review);await decideV2(db,review);
    const before=await catalog(db),rows=await dataRows(db),owner=await ownerV2(db);
    const preflight=receipt(await db.exec(script('preflight','hardening-before')));
    assert.equal(preflight.state,'before');assert.equal(preflight.read_only,true);
    const bootstrap=await db.connect('bootstrap');
    await bootstrap.query('ALTER ROLE postgres NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS');
    const applied=receipt(await db.exec(script('apply','hardening-apply')));
    assert.equal(applied.state,'after');assert.equal(applied.read_only,false);
    const independent=await db.connect(),verified=receipt(await independent.query(script('verify','hardening-independent')));
    assert.equal(verified.state,'after');assert.equal(verified.read_only,true);assert.equal(verified.authority_verified,true);
    assert.notEqual(verified.run_nonce,applied.run_nonce);
    assertBounded(before,await catalog(db));assert.deepEqual(await dataRows(db),rows,'installation writes no user or work rows');
    assert.deepEqual(await ownerV2(db,{client:bootstrap}),owner);
    assert.equal(await pgHash(db,await catalog(db)),JSON.parse(read('expected-contract.json')).installed_sha256);
    await assert.rejects(db.exec(script('apply','hardening-repeat')),/ADVERTISING_REVIEW_HARDENING_BASELINE_CHANGED/);
    await db.exec('ROLLBACK');assert.equal(receipt(await db.exec(script('preflight','hardening-after'))).state,'after');
  }finally{await db.close();}
});

test('unexpected catalog prevents any partial function replacement',async()=>{
  const db=await createNativeDatabase();try{
    await setup(db,{upgrade:false});
    await db.exec('GRANT USAGE ON SCHEMA advertising_review_private TO authenticated');
    const original=await definitions(db);
    assert.equal(receipt(await db.exec(script('preflight','hardening-drift'))).state,'unknown');
    await assert.rejects(db.exec(script('apply','hardening-drift-apply')),/ADVERTISING_REVIEW_HARDENING_BASELINE_CHANGED/);
    await db.exec('ROLLBACK');assert.deepEqual(await definitions(db),original);
  }finally{await db.close();}
});

test('independent verification detects browser RPC privilege or function-definition drift',async()=>{
  const db=await createNativeDatabase();try{
    await setup(db);assert.equal(receipt(await db.exec(script('verify','hardening-good'))).state,'after');
    const signature='public.get_advertising_review_photo_v1(uuid,uuid,uuid,uuid,uuid)';
    await db.exec('GRANT EXECUTE ON FUNCTION '+signature+' TO authenticated');
    const independent=await db.connect();assert.equal(receipt(await independent.query(script('verify','hardening-grant-drift'))).state,'unknown');
    await db.exec('REVOKE EXECUTE ON FUNCTION '+signature+' FROM authenticated');
    assert.equal(receipt(await independent.query(script('verify','hardening-good-again'))).state,'after');
    await db.exec('ALTER FUNCTION '+signature+" SET statement_timeout='11s'");
    assert.equal(receipt(await independent.query(script('verify','hardening-definition-drift'))).state,'unknown');
  }finally{await db.close();}
});

test('exact administrator, retained CLI and independent receipt contract remain required',async()=>{
  const db=await createNativeDatabase();try{
    await setup(db,{upgrade:false});const bootstrap=await db.connect('bootstrap');
    await assert.rejects(bootstrap.query(script('apply','hardening-wrong-owner')),/ADVERTISING_REVIEW_HARDENING_EXECUTION_AUTHORITY_REQUIRED/);
    await bootstrap.query('ROLLBACK');
    const contract=JSON.parse(read('expected-contract.json'));
    assert.equal(contract.source_base_commit,baseCommit);assert.equal(contract.retained_catalog_sha256,retainedBaseline);
    assert.equal(contract.terminal_conflict_sqlstate,'PT409');assert.equal(contract.terminal_conflict_http_status,409);
    assert.equal(contract.terminal_conflict_sites,22);assert.equal(contract.changed_functions.length,14);
    for(const key of ['ai_can_decide','ai_can_publish','link_check_can_publish','storage_change','data_backfill','automatic_retry'])assert.equal(contract[key],false);
    for(const key of ['exact_version_guards_retained','current_snapshot_guards_retained','permissions_unchanged','data_rows_unchanged'])assert.equal(contract[key],true);
    assert.equal(contract.public_advertising,'closed');assert.equal(contract.paid_activation,'closed');
    assert.equal(read('cli-pin.json'),source('supabase/releases/advertising-link-safety-v1/cli-pin.json'));
    for(const stage of ['preflight','apply','verify'])assert.equal((read(stage+'.sql').match(/__RUN_NONCE__/g)||[]).length,1);
  }finally{await db.close();}
});
