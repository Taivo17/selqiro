import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {
  createDatabase, setupOrderFixture, horse, listing, service, job, place,
  declaration, source, provenance, repairDirectory, ids, uid, cardIds, search,
  projectionRows, rowSnapshots,
} from './fixture.mjs';

const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const historicalRelease = 'e1612dade0a5bf7a99ce2f725faa9e2fb130beea1163b5999198db91445d5167';
const contract = JSON.parse(source(repairDirectory + 'expected-contract.json'));
const pins = JSON.parse(source(repairDirectory + 'receipt-pins.json'));
const templates = Object.fromEntries(['preflight','apply','verify'].map(stage =>
  [stage,source(repairDirectory + stage + '.sql')]));
const catalogSource = source(repairDirectory + 'catalog.sql');
const catalogQuery = catalogSource.replace(/\) INTO observed;\s*$/,') AS value;');
assert.notEqual(catalogQuery,catalogSource);
for (const name of ['guards.sql','row_checks.sql','changes.sql','backfill.sql','build_release.py']) {
  source(repairDirectory + name);
}
const nonce = '0123456789abcdef0123456789abcdef';
const horseA = uid(600), horseB = uid(601);
const proof = {format:'selqiro-discovery-publication-order-guarded-v1',passed:false,cases:[],rejections:[],receipts:[],
  boundaries:[
    'Local separately pinned PGlite 0.3.14 / PostgreSQL 17 engine only; no hosted database, network or production changes.',
    'Complete generated preflight/apply/verify templates execute unchanged except documented nonce and observed preflight fingerprints.',
    'Hosted settings and historical release stamp match the retained contract inside an explicitly synthetic local fixture. No production authority fingerprint is substituted.',
    'Retained discovery and lifecycle predicates execute; full content/media-finality remains the documented synthetic fixture witness.',
    'The one explicit mid-transaction fault case adds a local exception after backfill to prove rollback; it is not counted as an unchanged-template success.',
    'Single-session PostgreSQL atomicity is exercised. This fixture does not simulate concurrent hosted sessions or prove production lock-wait timing.',
  ]};

async function setupGuardFixture(db) {
  await setupOrderFixture(db);
  await db.exec(`CREATE SCHEMA listing_publication_private AUTHORIZATION postgres;
    CREATE TABLE listing_publication_private.hosted_preview_settings(
      singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),project_ref text NOT NULL,
      instance_id uuid NOT NULL,release_id text NOT NULL,enabled boolean NOT NULL,
      release_ready boolean NOT NULL,storage_authority_version text NOT NULL);
    ALTER TABLE listing_publication_private.hosted_preview_settings ENABLE ROW LEVEL SECURITY;
    REVOKE ALL ON SCHEMA listing_publication_private FROM PUBLIC,anon,authenticated,service_role;
    REVOKE ALL ON TABLE listing_publication_private.hosted_preview_settings FROM PUBLIC,anon,authenticated,service_role;`);
  await db.query(`INSERT INTO listing_publication_private.hosted_preview_settings
    VALUES(true,$1,$2,$3,true,true,$4)`,[contract.project_ref,contract.instance_id,contract.release_id,contract.storage_authority_version]);
  // Only release identity is a historical contract value. The other receipt
  // fingerprints are synthetic state which this repair must leave unchanged.
  await db.query(`INSERT INTO discovery_private.installation(singleton,release_fingerprint,
    authority_fingerprint,target_fingerprint) VALUES(true,$1,$2,$3)`,
  [historicalRelease,'b'.repeat(64),'c'.repeat(64)]);
  await horse(db,600,{created:'2026-01-01',published:'2026-12-10',location:place()});
  await horse(db,601,{created:'2026-12-09',published:'2026-12-09'});
  await horse(db,602,{created:'2026-01-02',published:null,activeUntil:null,status:'draft'});
  await listing(db,603,{sort:'2026-12-08',location:place()});
  await service(db,604,{location:place()});
  await job(db,605,{location:place()});
}

function render(stage,{bound=null,runNonce=nonce}={}) {
  let sql=templates[stage];
  assert.equal(sql.split('__SELQIRO_QUERY_NONCE__').length,2);
  sql=sql.replace('__SELQIRO_QUERY_NONCE__',runNonce);
  if(stage==='apply') {
    assert.ok(bound,'apply requires a captured preflight');
    for(const [marker,field] of [['__SELQIRO_AUTHORITY_FINGERPRINT__','authority_fingerprint'],
      ['__SELQIRO_TARGET_FINGERPRINT__','target_fingerprint']]) {
      assert.equal(sql.split(marker).length,2);sql=sql.replace(marker,bound[field]);
    }
  }
  return sql;
}

async function execute(db,stage,options={}) {
  let sql=render(stage,options);
  if(options.injectFault) {
    const marker=' GET DIAGNOSTICS changed_count=ROW_COUNT;';
    assert.equal(sql.split(marker).length,2);
    sql=sql.replace(marker,marker+"\n RAISE EXCEPTION 'fixture_failure_after_publication_sort_backfill';");
  }
  let results;
  try {results=await db.exec(sql);}
  catch(error) {await db.exec('ROLLBACK');throw error;}
  assert.equal(await db.isInTransaction(),false,'wrapper must finish its transaction');
  const rows=results.flatMap(result=>result.rows||[]);
  assert.equal(rows.length,1);assert.deepEqual(Object.keys(rows[0]),['result']);
  return rows[0].result;
}

function validate(receipt,stage,state) {
  assert.equal(receipt.format,contract.format);assert.equal(receipt.stage,stage);
  assert.equal(receipt.state,state);assert.equal(receipt.run_nonce,nonce);
  for(const key of ['recognized','context_verified','authority_verified','offer_rows_read'])assert.equal(receipt[key],true,key);
  for(const key of ['account_rows_read','account_rows_exported','offer_rows_exported','apply_committed'])assert.equal(receipt[key],false,key);
  assert.equal(receipt.read_only,stage!=='apply');assert.equal(receipt.base_fingerprint,pins.base_fingerprint);
  assert.equal(receipt.target_fingerprint,pins[state+'_target_fingerprint']);
  assert.match(receipt.authority_fingerprint,/^[a-f0-9]{64}$/);
  assert.equal(Number.isInteger(receipt.changed_sort_count),true);
  assert.ok(JSON.stringify(receipt).length<4096,'receipt remains bounded metadata');
}

async function state(db) {
  const value={catalog:(await db.query(catalogQuery)).rows[0].value,tables:{}};
  const tables=['public.horse_offers','public.horse_offer_images','public.listings','public.listing_images',
    'public.services','public.jobs','offer_location_private.command_locations',
    'offer_location_private.horse_locations','offer_location_private.listing_locations',
    'offer_location_private.service_locations','offer_location_private.job_locations',
    'discovery_private.offers','discovery_private.installation','listing_publication_private.hosted_preview_settings'];
  for(const table of tables) {
    value.tables[table]=(await db.query(`SELECT count(*)::integer count,
      encode(sha256(convert_to(coalesce(jsonb_agg(jsonb_build_object('row',to_jsonb(t),'xmin',t.xmin::text)
      ORDER BY to_jsonb(t)::text),'[]'::jsonb)::text,'UTF8')),'hex') hash FROM ${table} t`)).rows[0];
  }
  value.rules=(await db.query(`SELECT rulename,pg_get_ruledef(oid) definition FROM pg_rewrite
    WHERE ev_class='discovery_private.offers'::regclass ORDER BY rulename`)).rows;
  return value;
}

async function refused(db,stage,options,message,code='P0001') {
  const before=await state(db);
  await assert.rejects(execute(db,stage,options),error=>{
    assert.equal(error.message,message);assert.equal(error.code,code);
    proof.rejections.push({stage,message:error.message,code:error.code});return true;
  });
  assert.equal(await db.isInTransaction(),false);
  assert.deepEqual(await state(db),before,'a refused wrapper must preserve all existing fixture rows and catalog');
}

test('guarded first-publication repair executes exact PostgreSQL transaction wrappers',async t=>{
  let allPassed=true;
  async function check(name,run) {
    await t.test(name,async()=>{
      const db=await createDatabase();
      try {
        await setupGuardFixture(db);
        proof.postgres=(await db.query('SHOW server_version')).rows[0].server_version;
        await run(db);proof.cases.push({name,passed:true});
      } catch(error) {allPassed=false;proof.cases.push({name,passed:false,error:error.message});throw error;}
      finally {await db.close();}
    });
  }
  try {
    await check('read-only preflight recognizes before state and independent verify rejects it',async db=>{
      const before=await state(db),receipt=await execute(db,'preflight');
      validate(receipt,'preflight','before');assert.equal(receipt.changed_sort_count,0);
      assert.deepEqual(await state(db),before);proof.receipts.push(receipt);
      await refused(db,'verify',{},'discovery_publication_order_not_installed');
    });

    await check('exact apply commits one corrected sort value and independent verify confirms preservation',async db=>{
      const before=await execute(db,'preflight');validate(before,'preflight','before');
      const original=await state(db),rows=await rowSnapshots(db),nonSort=await projectionRows(db,{omitSort:true});
      const applied=await execute(db,'apply',{bound:before});validate(applied,'apply','after');
      assert.equal(applied.changed_sort_count,1);assert.equal(applied.authority_fingerprint,before.authority_fingerprint);
      assert.deepEqual(await rowSnapshots(db),rows);assert.deepEqual(await projectionRows(db,{omitSort:true}),nonSort);
      const after=await state(db);
      for(const [name,value] of Object.entries(original.tables))if(name!=='discovery_private.offers')assert.deepEqual(after.tables[name],value,name);
      const verified=await execute(db,'verify');validate(verified,'verify','after');
      assert.equal(verified.authority_fingerprint,applied.authority_fingerprint);
      assert.equal(verified.target_fingerprint,applied.target_fingerprint);
      assert.deepEqual(cardIds(await search(db)),[horseA,horseB,'603']);
      proof.receipts.push(applied,verified);
      proof.exact_apply={changed_sort_count:applied.changed_sort_count,source_and_location_rows_unchanged:true,
        historical_installation_row_unchanged:true,authority_preserved:true,independent_readback:true};
    });

    await check('fresh after preflight and reapply are physical no-ops; old before binding is rejected',async db=>{
      const before=await execute(db,'preflight');await execute(db,'apply',{bound:before});
      const after=await execute(db,'preflight');validate(after,'preflight','after');
      await refused(db,'apply',{bound:before},'discovery_publication_order_original_fingerprint_changed');
      const snapshot=await state(db),again=await execute(db,'apply',{bound:after});validate(again,'apply','after');
      assert.equal(again.changed_sort_count,0);assert.deepEqual(await state(db),snapshot);
      const verified=await execute(db,'verify');assert.equal(verified.target_fingerprint,after.target_fingerprint);
    });

    await check('invalid nonce and wrong preflight fingerprints cannot authorize writes',async db=>{
      const before=await execute(db,'preflight');
      for(const stage of ['preflight','apply','verify'])for(const runNonce of ['bad','__SELQIRO_QUERY_NONCE__']) {
        await refused(db,stage,{bound:before,runNonce},'discovery_publication_order_nonce');
      }
      for(const field of ['authority_fingerprint','target_fingerprint']) {
        await refused(db,'apply',{bound:{...before,[field]:'0'.repeat(64)}},'discovery_publication_order_original_fingerprint_changed');
      }
    });

    await check('intervening authority change rejects a stale preflight without mutation',async db=>{
      const before=await execute(db,'preflight');await db.exec('ALTER ROLE anon LOGIN');
      await refused(db,'apply',{bound:before},'discovery_publication_order_original_fingerprint_changed');
    });

    await check('only one replaced target function is rejected as a partial installation',async db=>{
      const before=await execute(db,'preflight');
      await db.exec(declaration(repairDirectory+'changes.sql','discovery_private.refresh'));
      await refused(db,'preflight',{},'discovery_publication_order_target_drift_or_partial');
      await refused(db,'apply',{bound:before},'discovery_publication_order_target_drift_or_partial');
    });

    await check('both new functions without the backfill are rejected as inconsistent projection state',async db=>{
      await db.exec(source(repairDirectory+'changes.sql'));
      await refused(db,'preflight',{},'discovery_publication_order_projection_sort');
      await refused(db,'verify',{},'discovery_publication_order_projection_sort');
    });

    await check('unknown target definition is rejected without replacing it',async db=>{
      await db.exec('ALTER FUNCTION discovery_private.refresh(text,text) COST 101');
      await refused(db,'preflight',{},'discovery_publication_order_target_drift_or_partial');
    });

    await check('changed protected definition is rejected rather than overwritten',async db=>{
      await db.exec('ALTER FUNCTION discovery_private.metres(double precision) COST 101');
      await refused(db,'preflight',{},'discovery_publication_order_retained_contract_drift');
    });

    await check('wrong project and historical release settings cannot be adopted',async db=>{
      await db.exec("UPDATE listing_publication_private.hosted_preview_settings SET project_ref='different-project'");
      await refused(db,'preflight',{},'discovery_publication_order_project_binding');
      await db.query('UPDATE listing_publication_private.hosted_preview_settings SET project_ref=$1',[contract.project_ref]);
      await db.exec("UPDATE discovery_private.installation SET release_fingerprint=repeat('0',64)");
      await refused(db,'preflight',{},'discovery_publication_order_historical_installation');
    });

    await check('nonfinite source publication time is rejected before changing the projection',async db=>{
      await db.query("UPDATE public.horse_offers SET published_at='infinity' WHERE id=$1",[horseA]);
      await refused(db,'preflight',{},'discovery_publication_order_source_time');
    });

    await check('missing horse projection is rejected without inserting or deleting source data',async db=>{
      await db.query("DELETE FROM discovery_private.offers WHERE kind='horse_offer' AND offer_id=$1",[horseA]);
      await refused(db,'preflight',{},'discovery_publication_order_projection_membership');
    });

    await check('orphan horse projection is rejected without silently removing it',async db=>{
      await db.query(`INSERT INTO discovery_private.offers(kind,offer_id,scope,identity_id,country_code,sort_at)
        VALUES('horse_offer',$1,'marketplace',$2,'EE','2026-01-01')`,[uid(699),ids.private]);
      await refused(db,'preflight',{},'discovery_publication_order_projection_membership');
    });

    await check('migration capacity rejects more than 10000 horse sources before hashing or updating them',async db=>{
      await db.exec(`INSERT INTO public.horse_offers(id,identity_id,created_by_user_id,created_at,status,published_at,active_until)
        SELECT ('01234567-89ab-4cde-8fab-'||lpad(n::text,12,'0'))::uuid,'${ids.private}','${ids.owner}',
        '2026-01-01','published','2026-12-10','2099-01-01' FROM generate_series(10000,20000)n;`);
      await refused(db,'preflight',{},'discovery_publication_order_capacity');
    });

    await check('unexpected derived-table trigger blocks the repair before any writes',async db=>{
      await db.exec(`CREATE FUNCTION public.fixture_order_trigger() RETURNS trigger LANGUAGE plpgsql
        AS $f$ BEGIN RETURN NEW; END $f$;
        CREATE TRIGGER fixture_order_trigger AFTER UPDATE ON discovery_private.offers
        FOR EACH ROW EXECUTE FUNCTION public.fixture_order_trigger();`);
      await refused(db,'preflight',{},'discovery_publication_order_projection_write_authority');
    });

    await check('unexpected derived-table rewrite rule blocks the repair',async db=>{
      await db.exec(`CREATE RULE fixture_order_rule AS ON UPDATE TO discovery_private.offers DO INSTEAD NOTHING`);
      await refused(db,'preflight',{},'discovery_publication_order_projection_write_authority');
    });

    await check('private projection grants to browser and service roles are rejected',async db=>{
      for(const name of ['anon','authenticated','service_role']) {
        await db.exec(`GRANT SELECT ON discovery_private.offers TO ${name}`);
        await refused(db,'preflight',{},'discovery_publication_order_private_exposure');
        await db.exec(`REVOKE SELECT ON discovery_private.offers FROM ${name}`);
      }
      await db.exec('GRANT UPDATE(sort_at) ON discovery_private.offers TO service_role');
      await refused(db,'preflight',{},'discovery_publication_order_private_exposure');
    });

    await check('fault after both replacements and backfill rolls back functions rows and receipt',async db=>{
      const before=await execute(db,'preflight');
      await refused(db,'apply',{bound:before,injectFault:true},'fixture_failure_after_publication_sort_backfill');
      const again=await execute(db,'preflight');validate(again,'preflight','before');
      assert.equal(again.authority_fingerprint,before.authority_fingerprint);
      assert.equal(again.target_fingerprint,before.target_fingerprint);
      proof.fault_injection={stage:'after backfill and both function replacements',rolled_back:true,template_modified_only_for_this_fault:true};
    });

    await check('independent verification rejects drift introduced after a successful apply',async db=>{
      const before=await execute(db,'preflight');await execute(db,'apply',{bound:before});
      await db.query("UPDATE discovery_private.offers SET sort_at='2026-01-01' WHERE kind='horse_offer' AND offer_id=$1",[horseA]);
      await refused(db,'verify',{},'discovery_publication_order_projection_sort');
    });
    proof.passed=allPassed;
  } finally {
    proof.inputs=[...new Map(provenance.map(value=>[value.path,value])).values()];
    proof.test_sha256=hash(fs.readFileSync(new URL(import.meta.url)));
    proof.fixture_sha256=hash(fs.readFileSync(new URL('./fixture.mjs',import.meta.url)));
    if(process.env.SELQIRO_ORDER_GUARD_PROOF)fs.writeFileSync(process.env.SELQIRO_ORDER_GUARD_PROOF,JSON.stringify(proof,null,2)+'\n');
  }
});
