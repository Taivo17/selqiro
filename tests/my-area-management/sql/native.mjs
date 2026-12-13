// Disposable native PostgreSQL 17.6 only; no hosted database/provider calls.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {buildFixture, changedNames, functionCatalog, inputs, modules, read, releaseChanges, root, sha} from './fixture.mjs';
import {verifyRetained} from './retained.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const runtime = process.env.SELQIRO_TEST_RUNTIME ?? '/workspace/scratch/de90fa9e1734/work/test-runtime';
process.env.SELQIRO_TEST_RUNTIME = runtime;
const require = createRequire(runtime + '/package.json'), {Client} = require('pg');
const native = path.join(runtime, 'node_modules/@embedded-postgres/linux-x64/native/bin');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'selqiro-owner-removal-')); fs.chmodSync(dir, 0o700);
const port = await new Promise((resolve, reject) => {const server = net.createServer(); server.on('error', reject);
  server.listen(0, '127.0.0.1', () => {const value = server.address().port; server.close(error => error ? reject(error) : resolve(value));});});
const command = (name, args) => {const result = spawnSync(path.join(native, name), args, {encoding: 'utf8', timeout: 30000, maxBuffer: 2e6});
  assert.ifError(result.error); assert.equal(result.status, 0, result.stderr + result.stdout); return result.stdout.trim();};
const output = process.env.SELQIRO_OWNER_REMOVAL_PROOF_DIR ?? path.join(here, 'proof');
const guarded = process.argv.includes('--guarded');
fs.mkdirSync(output, {recursive: true});
const save = (name, value) => fs.writeFileSync(path.join(output, name), JSON.stringify(value, null, 2) + '\n');
const releaseDir = path.join(root, 'supabase/releases/owner-content-removal-v1');
const saveRelease = (name, value) => fs.writeFileSync(path.join(releaseDir, name), JSON.stringify(value, null, 2) + '\n');
const clients = []; let started = false, fixture;
const checks = [];
async function test(name, fn) {await fn(); checks.push(name); console.log('PASS ' + name);}
async function connect() {const client = new Client({host: '127.0.0.1', port, user: 'postgres', database: 'postgres', connectionTimeoutMillis: 3000, query_timeout: 25000});
  await client.connect(); clients.push(client); await client.query("SET search_path=pg_catalog,pg_temp; SET timezone='UTC';"); return client;}
try {
  assert.equal(command('postgres', ['--version']), 'postgres (PostgreSQL) 17.6');
  command('initdb', ['-D', dir + '/data', '-U', 'postgres', '-A', 'trust', '--no-locale', '--encoding=UTF8']);
  command('pg_ctl', ['-D', dir + '/data', '-l', dir + '/server.log', '-o', "-k '' -h 127.0.0.1 -p " + port, '-w', 'start']); started = true;
  process.env.SELQIRO_OWNER_REMOVAL_TEST_PORT = String(port); process.env.SELQIRO_OWNER_REMOVAL_TEST_DATA = dir + '/data';
  process.env.SELQIRO_PGLITE_MODULE = new URL('./native-backend.mjs', import.meta.url).href;
  fixture = await buildFixture(); const {db} = fixture;
  const changes = releaseChanges(), names = changedNames(changes);
  const catalogQuery = read('supabase/releases/owner-content-removal-v1/catalog-query.sql');
  async function captureCatalog(label) {
    const result = (await db.query(catalogQuery)).rows[0].result;
    const hash = (await db.query("SELECT encode(sha256(convert_to($1::jsonb::text,'UTF8')),'hex') value", [JSON.stringify(result)])).rows[0].value;
    if (!guarded) saveRelease(label + '-catalog.json', result);
    return hash;
  }
  const dependencyNames = ['auth.uid', 'auth.role', 'profile_location_private.lock_owner', 'profile_location_private.require_account',
    'listing_publication_private.require_actor', 'public.lock_listing_creation_actor_v1',
    'jobs_private.require_actor', 'jobs_private.require_available_accounts_v1', 'jobs_private.mutate',
    'horse_publication_private.is_public', 'service_publication_private.is_public',
    'listing_publication_private.object_cleanup_state', 'listing_publication_private.multipart_object_fully_deleted'];
  const guardedNames = JSON.parse(read('supabase/releases/owner-content-removal-v1/catalog-functions.json'));
  const before = await functionCatalog(db, [...names, ...dependencyNames, ...guardedNames]);
  save('retained-functions.json', verifyRetained(before));
  save('before-functions.json', {fixture_only: true, source_inputs_sha256: Object.fromEntries(inputs), functions: before});
  const baselineHash = await captureCatalog('before');
  console.log('Captured accepted native baseline: ' + before.length + ' functions');
  if (!process.argv.includes('--before-only')) {
    const ctx = {...fixture, connect, test, read, checks, root};
    if (guarded) {
      assert.equal(baselineHash, JSON.parse(read('supabase/releases/owner-content-removal-v1/catalog-pins.json')).baseline_sha256);
      const {installGuarded} = await import('./guarded-release.mjs'); await installGuarded(ctx);
    } else await db.exec('BEGIN;\n' + changes + '\nCOMMIT;');
    const after = await functionCatalog(db, [...names, ...dependencyNames, ...guardedNames]);
    save('after-functions.json', {fixture_only: true, release_sha256: sha(changes), source_inputs_sha256: Object.fromEntries(inputs), functions: after});
    const installedHash = await captureCatalog('after');
    if (guarded) assert.equal(installedHash, JSON.parse(read('supabase/releases/owner-content-removal-v1/catalog-pins.json')).installed_sha256);
    else saveRelease('catalog-pins.json', {baseline_sha256: baselineHash, installed_sha256: installedHash});
    console.log('Installed removal modules: ' + modules.join(', '));
    if (!process.argv.includes('--catalog-only')) {
      const {commonCases} = await import('./common-cases.mjs'); await commonCases(ctx);
      const {serviceJobCases} = await import('./service-job-cases.mjs'); await serviceJobCases(ctx);
      const {horseCases} = await import('./horse-cases.mjs'); await horseCases(ctx);
      const {mediaConcurrencyCases} = await import('./media-concurrency.mjs'); await mediaConcurrencyCases(ctx);
      const {legacyCases} = await import('./legacy-cases.mjs'); await legacyCases(ctx);
    }
  }
  for (const name of ['native.mjs', 'native-backend.mjs', 'fixture.mjs', 'retained.mjs', 'common-cases.mjs', 'service-job-cases.mjs', 'horse-cases.mjs', 'media-concurrency.mjs', 'guarded-release.mjs', 'legacy-foundation.mjs', 'legacy-cases.mjs']) read('tests/my-area-management/sql/' + name);
  save('native-proof.json', {format: 'selqiro-owner-content-removal-native-tests-v1', passed: true,
    mode: process.argv.includes('--before-only') ? 'baseline-capture' : process.argv.includes('--catalog-only') ? 'catalog-capture' : 'behavior',
    fixture_only: true, live_requests: 0, postgres: '17.6', concurrent_sessions: true, guarded_envelope_executed: guarded,
    source_inputs_sha256: Object.fromEntries(inputs), checks,
    boundary: 'Exact retained application SQL in a disposable native database. Synthetic Auth rows/JWT GUC reader and provider metadata; no hosted Auth or Storage requests. No historical test suites run. Hosted catalog readiness is not inferred from this fixture.'});
  console.log(JSON.stringify({proof: output, passed: checks.length}));
} catch (error) {
  // Never leave a previous successful report looking like this failed run.
  save('native-proof.json', {format: 'selqiro-owner-content-removal-native-tests-v1', passed: false,
    fixture_only: true, live_requests: 0, guarded_envelope_executed: guarded,
    source_inputs_sha256: Object.fromEntries(inputs), checks,
    error: {code: error.code ?? null, message: error.message}});
  throw error;
} finally {
  await Promise.allSettled(clients.map(client => client.end())); await fixture?.db.close();
  if (started) command('pg_ctl', ['-D', dir + '/data', '-m', 'immediate', '-w', 'stop']);
  assert(!fs.existsSync(dir + '/data/postmaster.pid')); console.log('Fixture stopped: ' + dir);
}
