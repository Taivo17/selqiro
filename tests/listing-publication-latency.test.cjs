// node --conditions=react-server --test tests/listing-publication-latency.test.cjs
// Actual server handler and bounded worker; all HTTP and lifecycle scheduling are synthetic.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {hostedPreviewConfig} = require('../src/server/listing-publication/journey/hostedPreviewConfig.ts');
const {createJourneyRequestHandler} = require('../src/server/listing-publication/journey/createJourneyHandler.ts');

const REF = 'abcdefghijklmnopqrst', API = `https://${REF}.supabase.co`, APP = 'https://publication-latency-fixture.vercel.app';
const id = n => `71000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const USER = id(1), IDENTITY = id(2), ATTEMPT = id(3), REQUEST = id(4), INSTANCE = id(5);
const TOKEN = 'synthetic-user-token', STAMP = '2026-12-06T15:00:00.000000Z';
const price = {kind: 'fixed', amount: '20', currency: 'EUR'};
const actor = {expectedUserId: USER, expectedIdentityId: IDENTITY};
const confirmation = {schema_version: 1, attempt_id: ATTEMPT, request_key: REQUEST, actor_user_id: USER,
  identity_id: IDENTITY, price, image_count: 10, confirmation_sha256: 'a'.repeat(64)};
const receipt = (state = 'published', count = state === 'deleted' ? 0 : 10) => ({schema_version: 1,
  attempt_id: ATTEMPT, request_key: REQUEST, actor_user_id: USER, identity_id: IDENTITY, listing_id: '900001',
  state, published_at: STAMP, content_deleted: state !== 'published', files_remaining: count});
const json = (body, status = 200) => Response.json(body, {status});
function config() {
  const now = Date.now();
  const jwt = role => [{alg: 'HS256', typ: 'JWT'}, {ref: REF, role, exp: Math.floor(now / 1000) + 3600}, 'synthetic']
    .map(value => Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)).toString('base64url')).join('.');
  return hostedPreviewConfig({NODE_ENV: 'production', VERCEL: '1', VERCEL_ENV: 'preview', VERCEL_URL: new URL(APP).host,
    SELQIRO_V2_HOSTED_PREVIEW: 'v1', NEXT_PUBLIC_SELQIRO_V2_HOSTED_PREVIEW: 'v1', SELQIRO_V2_HOSTED_PROJECT_REF: REF,
    SELQIRO_V2_HOSTED_INSTANCE_ID: INSTANCE, SELQIRO_V2_HOSTED_REGION: 'eu-central-1', NEXT_PUBLIC_SUPABASE_URL: API,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: jwt('anon'), SUPABASE_SERVICE_ROLE_KEY: jwt('service_role'),
    SELQIRO_V2_S3_ACCESS_KEY_ID: 'synthetic-access', SELQIRO_V2_S3_SECRET_ACCESS_KEY: 'synthetic-secret'}, now);
}
function prepareInput() {return {...actor, requestKey: REQUEST,
  listing: {basics: {title: 'Synthetic item', description: 'Latency fixture', condition: 'used'}, price,
    category_path: ['electronics', 'computers'], location: {country: 'Eesti', city: 'Paide', latitude: null, longitude: null},
    attributes: {}, details: {}, language: 'et'}, images: [],
  terms: {version: 1, transaction_kind: 'sale', rental_period: null}, locationCommand: {action: 'keep'}};}
function harness(options = {}) {
  const c = config(); assert.ok(c);
  const calls = [], failures = [], scheduled = [], settled = [], control = new AbortController();
  const statusPayload = {schema_version: 3, snapshot: null, receipt: null, intent_closed: false};
  const fetcher = async (url, init) => {
    const parsed = new URL(url), name = parsed.pathname.split('/').pop();
    const call = {name, method: init.method, headers: new Headers(init.headers), signal: init.signal,
      body: init.body ? JSON.parse(init.body) : null};
    calls.push(call);
    try {assert.equal(parsed.origin, API);} catch (error) {failures.push(error.message); throw error;}
    if (parsed.pathname === '/auth/v1/user') return json({id: options.authDenied ? IDENTITY : USER});
    if (name === 'get_selqiro_hosted_preview_readiness_v1') return json({schema_version: 1, scope: 'hosted-preview-v1',
      storage_contract: 'supabase-s3-session-v1', cleanup_mode: 'held', project_ref: REF,
      release_id: 'listing-publication-hosted-preview-v1', instance_id: INSTANCE, enabled: true,
      actor_user_id: USER, actor_allowed: true});
    if (name === 'get_my_listing_publication_confirmation_v1') return options.recoveryReceipt
      ? json({receipt: options.recoveryReceipt}) : json({confirmation});
    if (name === 'publish_my_listing_v1') {
      if (options.publishThrow) throw Error('synthetic private transport failure');
      if (options.publishStatus) return json({private: 'untrusted failure'}, options.publishStatus);
      return json(options.publishReceipt ?? {...receipt(), replayed: options.replayed ?? false});
    }
    if (name === 'delete_my_published_listing_v1') return json(receipt('deleting'));
    if (name === 'get_my_managed_listing_v2') return json({receipt: options.freshReceipt ?? receipt('deleted'), activity: null, images: []});
    if (name === 'get_my_offer_location_binding_v1') return json({found: false, location: null});
    if (name === 'prepare_my_listing_publication_with_terms_v1') {
      if (options.prepareThrow) throw Error('synthetic unknown prepare');
      if (options.capacity) return json({code: '54000', message: 'publication_retained_bytes_limit'}, 409);
      return json({synthetic: 'prepared'});
    }
    if (name === 'get_my_listing_publication_journey_with_terms_v1') return json(statusPayload);
    if (name === 'cancel_my_listing_publication_journey_with_terms_v1') return json({schema_version: 3,
      snapshot: {attempt_id: ATTEMPT}, receipt: null, intent_closed: true});
    if (name === 'claim_listing_account_source_cleanup_v1' || name === 'claim_listing_account_terminal_cleanup_v1') {
      if (options.cleanupClaim) return options.cleanupClaim(call);
      return json(null);
    }
    failures.push('Unexpected request: ' + parsed.pathname); throw Error(failures.at(-1));
  };
  const images = {prepare: async () => {throw Error('No image preparation allowed');},
    verify: async () => {throw Error('No image verification allowed');},
    settle: async (token, cmd, signal) => {
      settled.push({token, cmd, signal});
      if (options.settleThrow) throw Error('synthetic pending cleanup');
      return {kind: 'settled', attemptId: ATTEMPT, filesRemaining: 0};
    }};
  const after = options.withoutAfter ? undefined : task => {
    if (options.scheduleThrow) throw Error('synthetic scheduler unavailable');
    scheduled.push(task);
  };
  const handler = createJourneyRequestHandler(c, images, fetcher, after);
  const invoke = async (action = 'publish', body) => {
    body ??= action === 'prepare-with-terms' ? prepareInput() : action === 'remove' ? {...actor, listingId: '900001'}
      : ['status', 'cancel'].includes(action) ? {...actor, requestKey: REQUEST}
      : {...actor, attemptId: ATTEMPT, requestKey: REQUEST, expectedPrice: price};
    const response = await handler(new Request(APP + '/api/v2/publication/' + action, {
      method: 'POST', headers: {origin: APP, host: new URL(APP).host, authorization: 'Bearer ' + TOKEN,
        'content-type': 'application/json'}, body: JSON.stringify(body), signal: control.signal,
    }), action);
    assert.deepEqual(failures, []); return response;
  };
  return {c, calls, scheduled, settled, control, statusPayload, invoke, failures};
}
function metrics(response, expected) {
  const header = response.headers.get('server-timing');
  assert.ok(header && header.length < 512);
  assert.match(header, /^[a-z_]+;dur=\d+\.\d(?:, [a-z_]+;dur=\d+\.\d)*$/);
  assert.deepEqual(header.split(', ').map(value => value.split(';')[0]), expected);
  for (const secret of [USER, IDENTITY, ATTEMPT, REQUEST, TOKEN, API]) assert.equal(header.includes(secret), false);
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
}

test('confirmed hosted publication returns its exact receipt before any cleanup work starts', async () => {
  const h = harness({settleThrow: true}), response = await h.invoke();
  assert.equal(response.status, 200); assert.deepEqual(await response.json(), {...receipt(), replayed: false});
  assert.equal(h.scheduled.length, 1); assert.equal(h.settled.length, 0);
  assert.equal(h.calls.some(call => /cleanup|get_my_managed_listing/.test(call.name)), false);
  assert.equal(h.calls.filter(call => call.name === 'publish_my_listing_v1').length, 1);
  metrics(response, ['gate', 'publish_rpc', 'total']);
});
test('framework-retained cleanup uses a fresh bounded lifetime after the browser request is aborted', async () => {
  let release, entered;
  const waiting = new Promise(resolve => {release = resolve;});
  const claimed = new Promise(resolve => {entered = resolve;});
  const h = harness({cleanupClaim: async call => {
    if (call.name === 'claim_listing_account_source_cleanup_v1') {entered(); await waiting;}
    return json(null);
  }});
  const response = await h.invoke(), body = await response.json();
  assert.deepEqual(body, {...receipt(), replayed: false}); h.control.abort();
  const background = h.scheduled[0](); await claimed;
  const claim = h.calls.find(call => call.name === 'claim_listing_account_source_cleanup_v1');
  assert.equal(claim.signal.aborted, false);
  assert.deepEqual(claim.body, {p_expected_user_id: USER, p_expected_identity_id: IDENTITY});
  assert.equal(claim.headers.get('authorization'), 'Bearer ' + h.c.serviceKey);
  release(); await background;
  assert.deepEqual(h.failures, []); assert.equal(h.settled.length, 0);
  assert.equal(h.calls.filter(call => call.name === 'publish_my_listing_v1').length, 1);
  assert.equal(h.calls.filter(call => call.name === 'claim_listing_account_source_cleanup_v1').length, 1);
  assert.equal(h.calls.filter(call => call.name === 'claim_listing_account_terminal_cleanup_v1').length, 1);
  assert.deepEqual(body, {...receipt(), replayed: false}, 'Cleanup cannot rewrite the already returned receipt');
});
test('a scheduler failure keeps confirmed publication and its durable cleanup count without foreground fallback', async () => {
  const h = harness({scheduleThrow: true}), response = await h.invoke();
  assert.equal(response.status, 200); assert.deepEqual(await response.json(), {...receipt(), replayed: false});
  assert.equal(h.scheduled.length, 0); assert.equal(h.settled.length, 0);
  assert.equal(h.calls.some(call => /cleanup|get_my_managed_listing/.test(call.name)), false);
});
test('an uncertain background cleanup claim cannot repeat publication or advance to terminal cleanup', async () => {
  const h = harness({cleanupClaim: async () => {throw Error('synthetic lost cleanup response');}});
  const response = await h.invoke(); await h.scheduled[0]();
  assert.equal(response.status, 200); assert.deepEqual(await response.json(), {...receipt(), replayed: false});
  assert.equal(h.calls.filter(call => call.name === 'publish_my_listing_v1').length, 1);
  assert.equal(h.calls.filter(call => call.name === 'claim_listing_account_source_cleanup_v1').length, 1);
  assert.equal(h.calls.some(call => call.name === 'claim_listing_account_terminal_cleanup_v1'), false);
  assert.deepEqual(h.failures, []);
});
test('replayed publication keeps replay evidence and a recovered confirmed receipt requires no publication write', async () => {
  const replay = harness({replayed: true}), replayResponse = await replay.invoke();
  assert.deepEqual(await replayResponse.json(), {...receipt(), replayed: true}); assert.equal(replay.settled.length, 0);
  const recovery = harness({recoveryReceipt: receipt()}), recoveryResponse = await recovery.invoke();
  assert.deepEqual(await recoveryResponse.json(), receipt()); assert.equal(recovery.scheduled.length, 1);
  assert.equal(recovery.calls.some(call => call.name === 'publish_my_listing_v1'), false);
});
for (const [label, options] of [['lost publication response', {publishThrow: true}],
  ['publication rejection', {publishStatus: 409}],
  ['mismatched publication receipt', {publishReceipt: {...receipt(), attempt_id: id(90), replayed: false}}],
  ['denied actor', {authDenied: true}]]) test(label + ' cannot schedule cleanup or invent publication success', async () => {
  const h = harness(options), response = await h.invoke();
  assert.ok(response.status >= 400); assert.equal(h.scheduled.length, 0); assert.equal(h.settled.length, 0);
  assert.equal(h.calls.filter(call => call.name === 'publish_my_listing_v1').length, options.authDenied ? 0 : 1);
  assert.equal(h.calls.some(call => /cleanup|get_my_managed_listing/.test(call.name)), false);
});
test('removal still settles and refreshes the authoritative cleanup receipt', async () => {
  const h = harness(), response = await h.invoke('remove');
  assert.equal(response.status, 200); assert.deepEqual(await response.json(), receipt('deleted'));
  assert.equal(h.settled.length, 1); assert.equal(h.scheduled.length, 1);
  assert.equal(h.calls.filter(call => call.name === 'get_my_managed_listing_v2').length, 1);
  assert.equal(response.headers.get('server-timing'), null);
});
test('cancellation and a runtime without afterResponse retain their scoped settlement behavior', async () => {
  const cancelled = harness(), cancelResponse = await cancelled.invoke('cancel');
  assert.equal(cancelResponse.status, 200); assert.equal(cancelled.settled.length, 1); assert.equal(cancelled.scheduled.length, 0);
  const fallback = harness({withoutAfter: true, freshReceipt: receipt('published', 0)}), response = await fallback.invoke();
  assert.deepEqual(await response.json(), {...receipt('published', 0), replayed: false});
  assert.equal(fallback.settled.length, 1); assert.equal(fallback.scheduled.length, 0);
});
test('a recovered deleted receipt does not enter the published fast path or schedule new work', async () => {
  const h = harness({recoveryReceipt: receipt('deleted')}), response = await h.invoke();
  assert.deepEqual(await response.json(), receipt('deleted'));
  assert.equal(h.scheduled.length, 0); assert.equal(h.settled.length, 1);
  assert.equal(h.calls.some(call => call.name === 'publish_my_listing_v1'), false);
});
test('ordinary preparation exposes separate gated location and RPC durations without changing payload or calls', async () => {
  const h = harness(), response = await h.invoke('prepare-with-terms');
  assert.equal(response.status, 200); assert.deepEqual(await response.json(), {synthetic: 'prepared'});
  metrics(response, ['gate', 'location_prepare', 'prepare_rpc', 'total']);
  assert.deepEqual(h.calls.map(call => call.name), ['user', 'get_selqiro_hosted_preview_readiness_v1',
    'get_my_offer_location_binding_v1', 'prepare_my_listing_publication_with_terms_v1']);
  assert.equal(h.scheduled.length, 0); assert.equal(h.settled.length, 0);
});
test('only a definite capacity refusal times one bounded cleanup pass and preserves the refusal', async () => {
  const h = harness({capacity: true}), response = await h.invoke('prepare-with-terms'), body = await response.json();
  assert.equal(response.status, 409); assert.equal(body.error, 'owner_contract');
  assert.equal(body.message, 'publication_retained_bytes_limit'); assert.ok(body.cleanupReport);
  metrics(response, ['gate', 'location_prepare', 'prepare_rpc', 'capacity_cleanup', 'total']);
  assert.equal(h.calls.filter(call => call.name === 'prepare_my_listing_publication_with_terms_v1').length, 1);
  assert.equal(h.calls.filter(call => call.name === 'claim_listing_account_source_cleanup_v1').length, 1);
});
test('an unknown preparation result records timing without retries or cleanup', async () => {
  const h = harness({prepareThrow: true}), response = await h.invoke('prepare-with-terms');
  assert.equal(response.status, 503); assert.deepEqual(await response.json(), {error: 'outcome_unknown'});
  metrics(response, ['gate', 'location_prepare', 'prepare_rpc', 'total']);
  assert.equal(h.calls.filter(call => call.name === 'prepare_my_listing_publication_with_terms_v1').length, 1);
  assert.equal(h.calls.some(call => /cleanup/.test(call.name)), false);
});
test('status remains one read with safe timing and no cleanup or publication write', async () => {
  const h = harness(), response = await h.invoke('status');
  assert.equal(response.status, 200); assert.deepEqual(await response.json(), h.statusPayload);
  metrics(response, ['gate', 'status_rpc', 'total']);
  assert.deepEqual(h.calls.map(call => call.name), ['user', 'get_selqiro_hosted_preview_readiness_v1',
    'get_my_listing_publication_journey_with_terms_v1']);
  assert.equal(h.scheduled.length, 0); assert.equal(h.settled.length, 0);
});
