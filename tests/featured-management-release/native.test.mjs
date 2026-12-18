import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createNativeDatabase} from '../featured-discovery-v1/native-runtime.mjs';
import {assertCanonicalCryptoDependencies} from '../featured-discovery/build-release.mjs';
import {
  dir,read,readRetained,digest,prepareReleaseFixture,catalog,pgHash,renderPhases,
  expectedManagementDependencies,assertRetainedAuthority,
} from './build-release.mjs';

const nonce='0123456789abcdef0123456789abcdef';
async function execute(db,sql){
  const results=await db.exec(sql.replace('__RUN_NONCE__',nonce));
  const rows=(Array.isArray(results)?results:[results]).flatMap(result=>result.rows??[])
    .filter(row=>Object.hasOwn(row,'result'));
  assert.equal(rows.length,1);assert.deepEqual(Object.keys(rows[0]),['result']);
  return rows[0].result;
}
async function contentFingerprint(db){
  const rows=(await db.query(`SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname='featured_discovery_private' AND c.relkind='r' ORDER BY c.relname`)).rows;
  const result={};
  for(const {relname} of rows){
    assert.match(relname,/^[a-z_]+$/);
    result[relname]=(await db.query(`SELECT count(*)::integer count,
      encode(sha256(convert_to(coalesce(jsonb_agg(value ORDER BY value::text),'[]'::jsonb)::text,'UTF8')),'hex') sha256
      FROM (SELECT to_jsonb(t) value FROM featured_discovery_private.${relname} t) q`)).rows[0];
  }
  return result;
}

test('management SQL preserves installed authority and refuses unknown source or readback',async t=>{
  const db=await createNativeDatabase();let scenarios=0;
  const scenario=(name,run)=>t.test(name,async()=>{await run();scenarios++;});
  try{
    await prepareReleaseFixture(db);
    // Explicit, expired synthetic rows make preservation observable. These are
    // local test data only and are never part of a source module or installer.
    await db.exec(`INSERT INTO featured_discovery_private.entitlements(id,kind,offer_id,identity_id,country_code,
      starts_at,ends_at,operation_key,reason,created_by_user_id,created_at)
      VALUES('90000000-0000-4000-8000-000000000001','listing','901',
        '11111111-1111-4111-8111-111111111111','EE','2000-01-01Z','2001-01-01Z',
        '90000000-0000-4000-8000-000000000002','Local preservation fixture',
        'a1111111-1111-4111-8111-111111111111','2000-01-01Z');
      INSERT INTO featured_discovery_private.test_commands(operation_key,command,entitlement_id,admin_user_id,reason,created_at)
      VALUES('90000000-0000-4000-8000-000000000002','grant','90000000-0000-4000-8000-000000000001',
        'a1111111-1111-4111-8111-111111111111','Local preservation fixture','2000-01-01Z');
      INSERT INTO featured_discovery_private.impression_daily VALUES('90000000-0000-4000-8000-000000000001','2000-01-02',4);
      INSERT INTO featured_discovery_private.impression_receipts VALUES(decode(repeat('00',32),'hex'),'2000-01-03Z');`);
    const contract=JSON.parse(read('expected-contract.json'));
    const before=await catalog(db),beforeHash=await pgHash(db,before);
    const expectedAfter=JSON.parse(read('after-catalog.json'));
    const after={...expectedAfter,retained:{...expectedAfter.retained,dependencies:before.retained.dependencies}};
    const afterHash=await pgHash(db,after),phases=renderPhases(beforeHash,afterHash);
    const initialData=await contentFingerprint(db);
    const managementExists=async()=>(await db.query("SELECT to_regprocedure('public.manage_my_featured_test_v1(uuid,uuid,jsonb)') value")).rows[0].value;

    await scenario('reviewed dependency pins and retained installed catalog are exact',async()=>{
      for(const [file,expected] of Object.entries({...contract.sql_sha256,...contract.source_sha256}))
        assert.equal(digest(read(file)),expected,file);
      const root=path.resolve(dir,'../../..');
      for(const [file,expected] of Object.entries(contract.retained_source_sha256))
        assert.equal(digest(fs.readFileSync(path.join(root,file))),expected,file);
      assert.equal(digest(fs.readFileSync(new URL('./build-release.mjs',import.meta.url))),contract.builder_sha256);
      const accepted=JSON.parse(readRetained('after-catalog.json'));
      assert.equal(await pgHash(db,accepted),contract.retained_featured_installed_sha256);
      assert.equal(contract.retained_featured_installed_sha256,'3bfb6d5329d898a6fa2b031f553d11dac5ef3efb24745d7b6a5ac482ada322b4');
      assert.deepEqual(before.retained.featured,accepted.featured);
      assertCanonicalCryptoDependencies(before.retained.dependencies,JSON.parse(readRetained('dependency-contract.json')));
      assert.deepEqual(before.management_dependencies,expectedManagementDependencies());
      assert.equal((await execute(db,read('preflight.sql'))).state,'unknown','production pins do not authorize synthetic account/Auth witnesses');
      assert.equal(await managementExists(),null);
    });
    await scenario('an unexpected featured routine blocks apply before any management object exists',async()=>{
      await db.exec('CREATE FUNCTION public.unexpected_featured_management_fixture() RETURNS boolean LANGUAGE sql AS $$SELECT true$$');
      assert.equal((await execute(db,phases.preflight)).state,'unknown');
      await assert.rejects(db.exec(phases.apply.replace('__RUN_NONCE__',nonce)),
        error=>error.message==='FEATURED_MANAGEMENT_INSTALLATION_BASELINE_CHANGED');
      await db.exec('ROLLBACK');
      assert.equal(await managementExists(),null);
      assert.deepEqual(await contentFingerprint(db),initialData);
      await db.exec('DROP FUNCTION public.unexpected_featured_management_fixture()');
    });
    await scenario('account-lock privilege drift and undeclared overloads block apply',async()=>{
      const refuse=async()=>{
        assert.equal((await execute(db,phases.preflight)).state,'unknown');
        await assert.rejects(db.exec(phases.apply.replace('__RUN_NONCE__',nonce)),
          error=>error.message==='FEATURED_MANAGEMENT_INSTALLATION_BASELINE_CHANGED');
        await db.exec('ROLLBACK');assert.equal(await managementExists(),null);
      };
      await db.exec('GRANT EXECUTE ON FUNCTION jobs_private.require_available_accounts_v1(uuid,uuid) TO authenticated');
      await refuse();
      await db.exec('REVOKE EXECUTE ON FUNCTION jobs_private.require_available_accounts_v1(uuid,uuid) FROM authenticated');
      await db.exec('CREATE FUNCTION jobs_private.require_available_accounts_v1(uuid,uuid,boolean) RETURNS void LANGUAGE plpgsql AS $$BEGIN NULL; END$$');
      await refuse();
      await db.exec('DROP FUNCTION jobs_private.require_available_accounts_v1(uuid,uuid,boolean)');
      assert.deepEqual(await catalog(db),before);
    });
    await scenario('failed final verification rolls back all new routines and preserves existing data',async()=>{
      await assert.rejects(db.exec(phases.apply.replaceAll(afterHash,'f'.repeat(64)).replace('__RUN_NONCE__',nonce)),
        error=>error.message==='FEATURED_MANAGEMENT_INSTALLATION_VERIFICATION_FAILED');
      await db.exec('ROLLBACK');
      assert.equal(await managementExists(),null);
      assert.deepEqual(await catalog(db),before);
      assert.deepEqual(await contentFingerprint(db),initialData);
    });
    await scenario('one additive install retains every existing function table row and authority',async()=>{
      const receipt=await execute(db,phases.apply);
      assert.deepEqual(receipt,{format:'selqiro-profile-news-release-v1',run_nonce:nonce,stage:'apply',state:'after',
        recognized:true,news_verified:true,authority_verified:true,read_only:false,
        baseline_sha256:beforeHash,installed_sha256:afterHash});
      const observed=await catalog(db);
      assertRetainedAuthority(before.retained,observed.retained);
      assert.deepEqual(observed,after);
      assert.deepEqual(await contentFingerprint(db),initialData,'installation grants no offers and changes no key or impression');
      assert.equal(initialData.entitlements.count,1);assert.equal(initialData.test_commands.count,1);
      assert.equal(initialData.impression_daily.count,1);assert.equal(initialData.impression_receipts.count,1);
      assert.equal((await execute(db,phases.preflight)).state,'after');
      await assert.rejects(db.exec(phases.apply.replace('__RUN_NONCE__',nonce)),
        error=>error.message==='FEATURED_MANAGEMENT_INSTALLATION_BASELINE_CHANGED');
      await db.exec('ROLLBACK');
    });
    await scenario('independent readback rejects new browser authority and changed retained privacy',async()=>{
      const valid=await execute(db,phases.verify);
      assert.equal(valid.state,'after');assert.equal(valid.stage,'verify');assert.equal(valid.read_only,true);
      await db.exec('GRANT EXECUTE ON FUNCTION public.manage_my_featured_test_v1(uuid,uuid,jsonb) TO authenticated');
      assert.equal((await execute(db,phases.verify)).state,'unknown');
      await db.exec('REVOKE EXECUTE ON FUNCTION public.manage_my_featured_test_v1(uuid,uuid,jsonb) FROM authenticated');
      const definition=(await db.query("SELECT pg_get_functiondef('discovery_private.eligible(text,text,jsonb,uuid)'::regprocedure) value")).rows[0].value;
      await db.exec("CREATE OR REPLACE FUNCTION discovery_private.eligible(p_kind text,p_id text,f jsonb,actor uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$SELECT true$$");
      assert.equal((await execute(db,phases.verify)).state,'unknown');
      await db.exec(definition);
      assert.equal((await execute(db,phases.verify)).state,'after');
      assert.deepEqual(await contentFingerprint(db),initialData);
    });
    await scenario('sealed production SQL has one nonce and exact generated read-only boundaries',()=>{
      const production=renderPhases(contract.baseline_sha256,contract.installed_sha256);
      for(const stage of ['preflight','apply','verify']){
        assert.equal(read(stage+'.sql'),production[stage]);
        assert.equal(production[stage].split('__RUN_NONCE__').length,2);
      }
      for(const stage of ['preflight','verify']){
        assert.match(production[stage],/^BEGIN.*READ ONLY;/);
        assert.match(production[stage],/ROLLBACK;\s*$/);
      }
      assert.equal(contract.source_base_commit,'f60de21fc14d504c861c144edb7857a81dbe6174');
      assert.equal(contract.new_provider_resources,false);assert.equal(contract.installer_deletes_user_content,false);
    });
    assert.equal(scenarios,7);
    const proof={format:'selqiro-featured-management-release-native-v1',status:'passed',completed_scenarios:scenarios,
      engine:(await db.query('SHOW server_version')).rows[0].server_version,hosted_writes:false,
      retained_featured_installed_sha256:contract.retained_featured_installed_sha256,
      production_baseline_sha256:contract.baseline_sha256,production_installed_sha256:contract.installed_sha256,
      native_before_sha256:beforeHash,native_after_sha256:afterHash,
      fixture_scope:'Retained native discovery fixture with explicit account/Auth/horse witnesses; production preflight rejects witnesses. New account-lock helper and column types match accepted exact metadata. No hosted database accessed.',
      source_sha256:digest(fs.readFileSync(new URL(import.meta.url))),
      checks:['source_hashes','accepted_installed_catalog','canonical_crypto','new_dependency_pins','unknown_baseline',
        'lock_helper_acl_drift','lock_helper_overload','atomic_rollback','all_retained_authority_unchanged',
        'all_existing_rows_unchanged','no_automatic_activation','one_atomic_apply','separate_read_only_verify',
        'browser_privilege_drift','privacy_authority_drift','exact_production_phases']};
    if(process.env.FEATURED_MANAGEMENT_WRITE_PROOF==='1')
      fs.writeFileSync(path.join(dir,'release-native-proof.json'),JSON.stringify(proof,null,2)+'\n');
  }finally{await db.close();}
});
