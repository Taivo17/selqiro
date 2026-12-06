// Actual status handler/parser/budget. HTTP, clocks and credentials are synthetic.
// Run with --conditions=react-server; no production request or SQL execution.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {PUBLICATION_STATUS_READ_BUDGET: budget} = require('../../src/shared/config/publicationStatusReadBudget.ts');
const statusModel = require('../../src/entities/listing/model/publicationStatusFailure.ts');
const {PublicationRecoveryError, publicationRecoveryDetail} = require('../../src/entities/listing/model/publicationRecovery.ts');
const {hostedPreviewConfig} = require('../../src/server/listing-publication/journey/hostedPreviewConfig.ts');
const {createJourneyRequestHandler} = require('../../src/server/listing-publication/journey/createJourneyHandler.ts');
const format = 'selqiro-publication-status-failure-v1';
const report = (sqlstate, upstreamHttpStatus = 500) => ({format, code: sqlstate === '57014' ? 'query_canceled'
  : sqlstate === '55P03' ? 'lock_not_available' : 'upstream_failure', upstreamHttpStatus, sqlstate});
const REF = 'abcdefghijklmnopqrst', API = `https://${REF}.supabase.co`, APP = 'https://status-budget-fixture.vercel.app';
const id = n => `81000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const USER = id(1), IDENTITY = id(2), REQUEST = id(3), INSTANCE = id(4), TOKEN = 'synthetic-only-status-token';
const flush = async () => {for (let n = 0; n < 100; n++) await Promise.resolve();};
const json = (value, status = 200) => Response.json(value, {status});
function config() {
  const now = Date.now(), jwt = role => [{alg: 'HS256', typ: 'JWT'}, {ref: REF, role, exp: Math.floor(now / 1000) + 3600}, 'synthetic']
    .map(v => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url')).join('.');
  return hostedPreviewConfig({NODE_ENV: 'production', VERCEL: '1', VERCEL_ENV: 'preview', VERCEL_URL: new URL(APP).host,
    SELQIRO_V2_HOSTED_PREVIEW: 'v1', NEXT_PUBLIC_SELQIRO_V2_HOSTED_PREVIEW: 'v1', SELQIRO_V2_HOSTED_PROJECT_REF: REF,
    SELQIRO_V2_HOSTED_INSTANCE_ID: INSTANCE, SELQIRO_V2_HOSTED_REGION: 'eu-central-1', NEXT_PUBLIC_SUPABASE_URL: API,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: jwt('anon'), SUPABASE_SERVICE_ROLE_KEY: jwt('service_role'),
    SELQIRO_V2_S3_ACCESS_KEY_ID: 'synthetic-access', SELQIRO_V2_S3_SECRET_ACCESS_KEY: 'synthetic-secret'}, now);
}
function fixture(options = {}) {
  const c = config(); assert.ok(c); const calls = [], controller = new AbortController();
  const output = {schema_version: 3, snapshot: null, receipt: null, intent_closed: false};
  const handler = createJourneyRequestHandler(c, {prepare: () => assert.fail('Unexpected image'),
    verify: () => assert.fail('Unexpected verify'), settle: () => assert.fail('Unexpected cleanup')}, async (url, init) => {
    assert.equal(new URL(url).origin, API); const name = new URL(url).pathname.split('/').pop();
    calls.push({name, signal: init.signal, body: init.body ? JSON.parse(init.body) : null});
    if (options.delay) await new Promise(resolve => setTimeout(resolve, options.delay));
    if (name === 'user') return json({id: options.authDenied ? IDENTITY : USER});
    if (name === 'get_selqiro_hosted_preview_readiness_v1') return json({schema_version: 1, scope: 'hosted-preview-v1',
      storage_contract: 'supabase-s3-session-v1', cleanup_mode: 'held', project_ref: REF,
      release_id: 'listing-publication-hosted-preview-v1', instance_id: INSTANCE, enabled: true,
      actor_user_id: USER, actor_allowed: true});
    assert.equal(name, 'get_my_listing_publication_journey_with_terms_v1');
    if (options.stall) return new Promise(() => {});
    if (options.invalid) return new Response('{not JSON', {status: 500});
    return json(options.body ?? output, options.status ?? 200);
  });
  const invoke = () => handler(new Request(APP + '/api/v2/publication/status', {method: 'POST', signal: controller.signal,
    headers: {origin: APP, host: new URL(APP).host, authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json'},
    body: JSON.stringify({expectedUserId: USER, expectedIdentityId: IDENTITY, requestKey: REQUEST})}), 'status');
  return {calls, output, controller, invoke};
}

test('one coherent status budget includes SDK auth, both server gates and the complete RPC', () => {
  assert.equal(budget.browserSessionMs, 15000); assert.equal(budget.serverAuthMs, 10000);
  assert.equal(budget.serverReadinessMs, 10000); assert.equal(budget.rpcMs, 10000);
  assert.equal(budget.httpMs, 35000); assert.equal(budget.totalMs, 55000);
  assert.ok(budget.httpMs > budget.serverAuthMs + budget.serverReadinessMs + budget.rpcMs);
  assert.ok(budget.totalMs > budget.browserSessionMs + budget.httpMs);
  assert.equal(budget.automaticCooldownMs, 10000); assert.equal(Object.isFrozen(budget), true);
});

for (const sqlstate of ['57014', '55P03']) test(`status RPC ${sqlstate} retains only its finite safe failure through the handler and recovery model`, async () => {
  const f = fixture({status: 500, body: {code: sqlstate, message: 'SECRET upstream SQL', details: USER, hint: TOKEN}});
  const response = await f.invoke(); assert.equal(response.status, 503);
  const value = await response.json(); assert.deepEqual(value, {error: 'outcome_unknown', statusReport: report(sqlstate)});
  assert.deepEqual(f.calls.map(x => x.name), ['user', 'get_selqiro_hosted_preview_readiness_v1', 'get_my_listing_publication_journey_with_terms_v1']);
  const error = new PublicationRecoveryError('outcome_unknown', {code: 'service_unavailable', stage: 'status', httpStatus: 503,
    statusReport: value.statusReport});
  assert.deepEqual(publicationRecoveryDetail(error), {code: 'service_unavailable', stage: 'status', httpStatus: 503, statusReport: report(sqlstate)});
  assert.doesNotMatch(JSON.stringify(error), /SECRET|upstream SQL|81000000|synthetic-only/);
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  assert.match(response.headers.get('server-timing'), /status_rpc;dur=/);
});

test('an unrecognized SQL code keeps finite upstream status without copying provider text', async () => {
  const f = fixture({status: 500, body: {code: 'XX000', message: TOKEN, hint: USER}}), response = await f.invoke();
  assert.equal(response.status, 503); assert.deepEqual(await response.json(), {error: 'outcome_unknown', statusReport: report(null)});
});

for (const status of [401, 403]) test(`status RPC authorization ${status} retains its authority boundary without diagnostic leakage`, async () => {
  const f = fixture({status, body: {code: '57014', message: TOKEN}}), response = await f.invoke();
  assert.equal(response.status, 403); assert.deepEqual(await response.json(), {error: 'unauthorized'});
});

test('auth gate refusal never reaches the status RPC or manufactures a status failure report', async () => {
  const f = fixture({authDenied: true}), response = await f.invoke();
  assert.equal(response.status, 403); assert.deepEqual(await response.json(), {error: 'context_changed'});
  assert.deepEqual(f.calls.map(x => x.name), ['user']);
});

for (const status of [400, 404, 409, 422]) test(`status RPC refusal ${status} keeps the existing 409 application outcome`, async () => {
  const f = fixture({status, body: {code: '22023', message: TOKEN}}), response = await f.invoke();
  assert.equal(response.status, 409); assert.deepEqual(await response.json(), {error: 'refused', statusReport: report(null, status)});
});

test('invalid upstream status JSON remains uncertain and cannot retain raw bytes', async () => {
  const f = fixture({invalid: true}), response = await f.invoke(); assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {error: 'outcome_unknown', statusReport: statusModel.publicationStatusTransportFailure('outcome_unknown')});
});

test('server auth, readiness and status RPC each retain their separate 10 s bounds', async t => {
  t.mock.timers.enable({apis: ['setTimeout']}); const f = fixture({delay: 9000}); const work = f.invoke(); await flush();
  assert.equal(f.calls.length, 1); t.mock.timers.tick(8000); await flush(); assert.equal(f.calls.length, 1);
  t.mock.timers.tick(1000); await flush(); assert.equal(f.calls.length, 2);
  t.mock.timers.tick(9000); await flush(); assert.equal(f.calls.length, 3);
  t.mock.timers.tick(9000); await flush(); const response = await work;
  assert.equal(response.status, 200); assert.deepEqual(await response.json(), f.output);
  assert.equal(f.calls.length, 3);
});

test('server status transport timeout makes one RPC and returns finite uncertainty', async t => {
  t.mock.timers.enable({apis: ['setTimeout']}); const f = fixture({stall: true}); const work = f.invoke(); await flush();
  assert.equal(f.calls.length, 3); t.mock.timers.tick(9999); await flush(); assert.equal(f.calls[2].signal.aborted, false);
  t.mock.timers.tick(1); await flush(); const response = await work;
  assert.equal(response.status, 503); assert.deepEqual(await response.json(), {error: 'outcome_unknown',
    statusReport: statusModel.publicationStatusTransportFailure('outcome_unknown')});
  t.mock.timers.tick(100000); await flush(); assert.equal(f.calls.length, 3);
});

test('strict status reports reject extra fields, getters, inconsistent codes and unbounded values', () => {
  const valid = report('57014'); assert.deepEqual(statusModel.parsePublicationStatusFailure(valid), valid);
  const invalid = [{...valid, token: TOKEN}, {...valid, sqlstate: '55P03'}, {...valid, code: 'private-error'},
    {...valid, upstreamHttpStatus: 200}, {...valid, upstreamHttpStatus: 401}, {...valid, upstreamHttpStatus: 600},
    {...valid, upstreamHttpStatus: '500'}, {...valid, upstreamHttpStatus: NaN}, {...valid, format: 'arbitrary'},
    {...valid, code: 'read_deadline'}, {...valid, sqlstate: 'XX000'}, {...valid, sqlstate: null},
    Object.defineProperty({...valid}, 'code', {enumerable: true, get() {assert.fail('Getter executed');}})];
  for (const value of invalid) assert.equal(statusModel.parsePublicationStatusFailure(value), null);
  const hostile = Object.defineProperty({}, 'statusReport', {get() {assert.fail('Getter executed');}});
  assert.equal(statusModel.readPublicationStatusFailure(hostile), null);
  assert.deepEqual(statusModel.publicationStatusUpstreamFailure(500, Object.defineProperty({}, 'code', {get() {assert.fail('Getter executed');}})), report(null));
});

test('invalid nested diagnostics cannot enter the recovery detail through an arbitrary error object', () => {
  const invalid = {...report('55P03'), token: TOKEN};
  const error = new PublicationRecoveryError('outcome_unknown', {code: 'service_unavailable', stage: 'status', statusReport: invalid});
  assert.deepEqual(publicationRecoveryDetail(error), {code: 'service_unavailable', stage: 'status'});
  assert.deepEqual(publicationRecoveryDetail({statusReport: report('55P03')}, 'status'), {code: 'unknown', stage: 'status'});
});
