// Native metadata gates and actual transaction envelopes, synthetic local DB.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {root, fixture, install, read} from './fixture.mjs';

const require = createRequire(import.meta.url);
const runtime = process.env.PROFILE_NEWS_PG_RUNTIME || path.join(root, 'node_modules');
const bin = path.join(runtime, '@embedded-postgres/linux-x64/native/bin');
const {Client} = require(path.join(runtime, 'pg'));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'selqiro-news-jobs-release-'));
fs.chmodSync(dir, 0o700);
const release = 'supabase/releases/profile-news-jobs-v1/';
const port = 26528, clients = [], checks = []; let started = false;
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const write = (file, value) => fs.writeFileSync(path.join(root, file), JSON.stringify(value, null, 2) + '\n');
const command = (name, args) => {
  const result = spawnSync(path.join(bin, name), args, {encoding:'utf8', timeout:30000, maxBuffer:2e6});
  assert.ifError(result.error); assert.equal(result.status, 0, result.stderr + '\n' + result.stdout);
};
const connect = async (user='postgres') => {
  const db = new Client({host:'127.0.0.1', port, user, database:'postgres', connectionTimeoutMillis:3000, query_timeout:30000});
  await db.connect(); clients.push(db); return db;
};
const builder = (...args) => {
  const r = spawnSync('python3', [path.join(root, release, 'build_release.py'), ...args], {encoding:'utf8', timeout:10000});
  assert.ifError(r.error); assert.equal(r.status, 0, r.stderr); return r.stdout;
};
const nonce = crypto.randomBytes(16).toString('hex');
try {
  command('initdb', ['-D',dir+'/data','-U','fixture_bootstrap','-A','trust','--no-locale','--encoding=UTF8']);
  command('pg_ctl', ['-D',dir+'/data','-l',dir+'/server.log','-o',"-k '' -h 127.0.0.1 -p "+port,'-w','start']);
  started = true;
  const bootstrap = await connect('fixture_bootstrap');
  await bootstrap.query('CREATE ROLE postgres LOGIN SUPERUSER BYPASSRLS CREATEDB CREATEROLE;ALTER DATABASE postgres OWNER TO postgres;');
  const db = await connect(); await fixture(db);
  await db.query('GRANT anon,authenticated,service_role TO postgres;ALTER ROLE postgres NOSUPERUSER BYPASSRLS CREATEROLE;');
  // Job catalogs retain complete callable metadata and a body hash, while the
  // newer release guard uses pg_get_functiondef. Verify accepted metadata first
  // before deriving any additional exact-definition pin from native PostgreSQL.
  const dependency = JSON.parse(read(release+'dependency-contract.json'));
  const jobBasis = JSON.parse(read(release+'job-dependency-basis.json'));
  for(const entry of jobBasis.functions){
    const signature=entry.function.signature;
    const actual=(await db.query(`SELECT jsonb_build_object('signature',p.oid::regprocedure::text,
     'body',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),'owner',pg_get_userbyid(p.proowner),
     'config',p.proconfig,'result',pg_get_function_result(p.oid),'strict',p.proisstrict,'definer',p.prosecdef,
     'defaults',pg_get_expr(p.proargdefaults,0),'language',l.lanname,'parallel',p.proparallel::text,
     'arguments',p.proargnames,'leakproof',p.proleakproof,'volatility',p.provolatile::text) value,
     encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex') definition_sha256
     FROM pg_proc p JOIN pg_language l ON l.oid=p.prolang WHERE p.oid=to_regprocedure($1)`,[signature])).rows[0];
    assert.deepEqual(actual.value,entry.function,signature+' matches independently accepted job catalog');
    const pin=dependency.functions.find(row=>row.signature===signature);assert(pin);
    if(pin.definition_sha256!==null)assert.equal(pin.definition_sha256,actual.definition_sha256);
    pin.definition_sha256=actual.definition_sha256;
  }
  write(release+'dependency-contract.json',dependency);
  builder('--catalog-only');
  const observe = async () => {
    await db.query("SET search_path=pg_catalog;SET TimeZone='UTC'");
    const catalog = (await db.query(read(release+'catalog-query.sql'))).rows[0].result;
    const digest = (await db.query("SELECT encode(sha256(convert_to($1::jsonb::text,'UTF8')),'hex') digest",[JSON.stringify(catalog)])).rows[0].digest;
    return {catalog, digest};
  };
  const expected = JSON.parse(read(release+'dependency-contract.json'));
  const before = await observe();
  assert.deepEqual(before.catalog.dependencies.functions, expected.functions, 'fixture dependencies must equal accepted source function definitions');
  assert.deepEqual(before.catalog.dependencies.columns, expected.columns, 'all required column types must be present');
  assert.deepEqual(before.catalog.dependencies.unexpected_overloads, []);
  assert.deepEqual(before.catalog.dependencies.triggers,expected.triggers,'accepted service and job source guards present');
  const retained = JSON.parse(read('supabase/releases/profile-news-services-v1/after-catalog.json')).news;
  assert.deepEqual(before.catalog.news,retained,'installed v1/v2 News surface must exactly match the accepted catalog');
  checks.push(`${expected.functions.length} accepted dependency function hashes and ${expected.columns.length} required column types plus five accepted source triggers match native fixture; accepted job body/callable metadata verified independently; accepted v1/v2 News surface exact; additive v3 surface absent`);
  // Capture exact installed metadata transactionally; leave the before state
  // intact so the real preflight/apply/independent verify can then run.
  await db.query('BEGIN'); await install(db); const after = await observe(); await db.query('ROLLBACK');
  assert.deepEqual(after.catalog.dependencies, before.catalog.dependencies);
  const changedRetained=[];
  for(const old of before.catalog.news.functions){
    const installed=after.catalog.news.functions.find(f=>f.signature===old.signature);assert(installed);
    if(old.signature==='profile_news_private.publisher(uuid)'){
      assert.notEqual(installed.definition_sha256,old.definition_sha256);changedRetained.push(old.signature);
      assert.deepEqual({...installed,definition_sha256:old.definition_sha256},old);
    }else assert.deepEqual(installed,old,'retained News function unchanged: '+old.signature);
  }
  assert.deepEqual(changedRetained,['profile_news_private.publisher(uuid)']);
  for(const old of before.catalog.news.relations)assert.deepEqual(after.catalog.news.relations.find(r=>r.name===old.name),old);
  for(const old of before.catalog.news.capture_triggers)assert.deepEqual(after.catalog.news.capture_triggers.find(t=>t.relation===old.relation&&t.name===old.name),old);
  checks.push('v1/v2 News readers, ledgers, view tokens, grants and captures unchanged; only shared publisher helper intentionally switches to current canonical managed media');
  write(release+'before-catalog.json', before.catalog);
  write(release+'after-catalog.json', after.catalog);
  write(release+'catalog-pins.json', {baseline_sha256:before.digest, installed_sha256:after.digest});
  builder();
  const receipt = async stage => {
    const results = await db.query(read(release+stage+'.sql').replace('__RUN_NONCE__', nonce));
    const rows = (Array.isArray(results)?results:[results]).flatMap(result=>result.rows || []);
    const found = rows.filter(row=>row.result?.format==='selqiro-profile-news-release-v1');
    assert.equal(found.length, 1); const result = found[0].result;
    assert.equal(result.run_nonce, nonce); assert.equal(result.stage, stage);
    assert.equal(result.read_only, stage!=='apply'); return result;
  };
  const preflight = await receipt('preflight'); assert.equal(preflight.state, 'before');
  const realApply=read(release+'apply.sql').replace('__RUN_NONCE__',nonce);
  const broken=realApply.replace('-- Reference-only backfill of finalized managed jobs.',
   'ALTER TABLE profile_news_private.job_events DISABLE ROW LEVEL SECURITY;\n-- Reference-only backfill of finalized managed jobs.');
  assert.notEqual(broken,realApply);await assert.rejects(db.query(broken),error=>error.message==='NEWS_CATALOG_CHANGED');
  await db.query('ROLLBACK');assert.equal((await observe()).digest,before.digest);
  checks.push('injected final-catalog mismatch rolls back the entire additive release; before state remains exact');
  const applied = await receipt('apply'); assert.equal(applied.state, 'after'); assert(applied.news_verified);
  const verified = await receipt('verify'); assert.equal(verified.state, 'after'); assert(verified.authority_verified);
  assert.equal((await observe()).digest, after.digest);
  checks.push('actual guarded preflight, one additive transaction, committed ACK and separate read-only verification under non-superuser postgres');
  await assert.rejects(receipt('apply'), error=>error.message==='NEWS_CATALOG_CHANGED');
  await db.query('ROLLBACK'); assert.equal((await observe()).digest, after.digest);
  checks.push('second apply refuses installed catalog before any repeated module write');
  for (const [label, change] of [
    ['public execute grant', 'GRANT EXECUTE ON FUNCTION profile_news_private.canonical_owner(uuid) TO PUBLIC'],
    ['table exposure', 'GRANT SELECT ON profile_news_private.views TO authenticated'],
    ['disabled retained publication guard','ALTER TABLE service_publication_private.commands DISABLE TRIGGER service_command_immutable'],
    ['anonymous v3 execution','GRANT EXECUTE ON FUNCTION public.get_my_profile_news_v3(uuid,uuid,uuid,text) TO anon'],
    ['disabled job removal guard','ALTER TABLE jobs_private.requests DISABLE TRIGGER owner_job_request_removed'],
    ['changed managed avatar resolver', `CREATE OR REPLACE FUNCTION profile_media_private.slot_url(p_identity_id uuid,p_slot text) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$SELECT NULL::text$$`],
    ['disabled capture trigger', 'ALTER TABLE jobs_private.requests DISABLE TRIGGER profile_news_job_first'],
    ['changed union view', 'CREATE OR REPLACE VIEW profile_news_private.events_v3 AS SELECT * FROM profile_news_private.events_v2'],
    ['disabled row security', 'ALTER TABLE profile_news_private.events DISABLE ROW LEVEL SECURITY'],
    ['overloaded public API', 'CREATE FUNCTION public.get_my_profile_news_v1() RETURNS jsonb LANGUAGE sql AS $$SELECT NULL::jsonb$$'],
  ]) {
    await db.query('BEGIN'); await db.query(change);
    assert.notEqual((await observe()).digest, after.digest, label);
    await db.query('ROLLBACK'); assert.equal((await observe()).digest, after.digest);
  }
  checks.push('unexpected execute/table grants, changed union view, disabled capture or retained publication guard/RLS and API overload each invalidate installed catalog');
  const contract = JSON.parse(read(release+'expected-contract.json'));
  assert.deepEqual(Object.keys(contract.sql_sha256).sort(), ['apply.sql','preflight.sql','verify.sql'], 'runner accepts exactly three execution envelopes');
  for (const [file, hash] of Object.entries(contract.sql_sha256)) assert.equal(sha(read(release+file)), hash);
  for (const [file, hash] of Object.entries(contract.source_sha256)) assert.equal(sha(read(release+file)), hash);
  for (const stage of ['preflight','apply','verify']) {
    const sql = read(release+stage+'.sql'); assert.equal(sql.split('__RUN_NONCE__').length-1, 1);
    assert(Buffer.byteLength(sql)<2*1024*1024);
    if(stage!=='apply'){assert(sql.includes('READ ONLY;'));assert(sql.trim().endsWith('ROLLBACK;'));}
  }
  checks.push('all sealed SQL hashes, one nonce, size bounds and read-only transaction endings match contract');
  write('tests/profile-news-jobs-v1/release-proof.json', {
    format:'selqiro-profile-news-jobs-release-native-proof-v1', passed:true,
    postgres:(await db.query('SHOW server_version')).rows[0].server_version,
    fixture_only:true, hosted_requests:0, baseline_sha256:before.digest, installed_sha256:after.digest,
    checks, receipts:[preflight,applied,verified].map(({run_nonce,...receipt})=>receipt),
    sql_sha256:contract.sql_sha256, source_sha256:contract.source_sha256,
  });
  console.log(JSON.stringify({passed:true, checks, baseline_sha256:before.digest, installed_sha256:after.digest},null,2));
} finally {
  await Promise.allSettled(clients.map(db=>db.end()));
  if(started) command('pg_ctl',['-D',dir+'/data','-m','immediate','-w','stop']);
  assert(!fs.existsSync(dir+'/data/postmaster.pid'));
}
