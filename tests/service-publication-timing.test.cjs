// node --conditions=react-server --test tests/service-publication-timing.test.cjs
// Real handler/HTTP bounds and cleanup worker; synthetic fetch, no hosted calls.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {hostedPreviewConfig} = require('../src/server/listing-publication/journey/hostedPreviewConfig.ts');
const {createServicePublicationRequestHandler} = require('../src/server/service-publication/createServicePublicationHandler.ts');
const {timePublicationStage} = require('../src/server/listing-publication/journey/publicationTiming.ts');
const {PUBLICATION_TIMING_HEADER_STAGES, PUBLICATION_TIMING_MAX_HEADER_BYTES} = require('../src/entities/listing/model/publicationTimingContract.ts');

const REF = 'abcdefghijklmnopqrst', API = `https://${REF}.supabase.co`, APP = 'https://service-timing-fixture.vercel.app';
const id = n => `81000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const USER = id(1), IDENTITY = id(2), ATTEMPT = id(3), REQUEST = id(4), INSTANCE = id(5);
const SLOT = id(6), FILE = id(7), SERVICE = id(8), EVENT = id(9), POLICY = id(10);
const TOKEN = 'synthetic-private-token', HASH = 'ab'.repeat(32);
const PRIVATE = 'private provider error URL https://private.invalid/photo.jpg';
const actor = {expectedUserId: USER, expectedIdentityId: IDENTITY};
const image = {...actor, attemptId: ATTEMPT, slotId: SLOT, requestKey: FILE};
const scope = {...actor, attemptId: ATTEMPT, requestKey: REQUEST};
const receipt = state => ({schema_version: 1, content_type: 'service', state,
  actor_user_id: USER, identity_id: IDENTITY, request_key: REQUEST, attempt_id: ATTEMPT,
  service_id: SERVICE, edit_revision: '1', publication_event_id: state === 'published' ? EVENT : null, slots: []});
const prepareInput = () => ({...actor, requestKey: REQUEST, serviceId: null, expectedRevision: null,
  content: {serviceId: null, title: 'Synthetic service', description: 'Synthetic timing fixture',
    category: 'vehicle_machinery', subcategory: null, priceType: 'fixed', priceAmount: 25.5,
    currency: 'EUR', country: 'Eesti', city: 'Paide', location: null}, gallery: [],
  policySnapshot: [{documentId: POLICY, version: '1', contentHash: HASH, accepted: true}], location: {action: 'keep'}});
const json = (body, status = 200) => Response.json(body, {status});

function harness(options = {}) {
  const now = Date.now();
  const jwt = role => [{alg: 'HS256', typ: 'JWT'}, {ref: REF, role, exp: Math.floor(now / 1000) + 3600}, 'synthetic']
    .map(value => Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)).toString('base64url')).join('.');
  const config = hostedPreviewConfig({NODE_ENV: 'production', VERCEL: '1', VERCEL_ENV: 'preview', VERCEL_URL: new URL(APP).host,
    SELQIRO_V2_HOSTED_PREVIEW: 'v1', NEXT_PUBLIC_SELQIRO_V2_HOSTED_PREVIEW: 'v1', SELQIRO_V2_HOSTED_PROJECT_REF: REF,
    SELQIRO_V2_HOSTED_INSTANCE_ID: INSTANCE, SELQIRO_V2_HOSTED_REGION: 'eu-central-1', NEXT_PUBLIC_SUPABASE_URL: API,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: jwt('anon'), SUPABASE_SERVICE_ROLE_KEY: jwt('service_role'),
    SELQIRO_V2_S3_ACCESS_KEY_ID: 'synthetic-access', SELQIRO_V2_S3_SECRET_ACCESS_KEY: 'synthetic-secret'}, now);
  assert.ok(config);
  const calls = [], failures = [], scheduled = [], imageCalls = [], signal = new AbortController().signal;
  let signalForRequest;
  const binding = {schema_version: 1, content_type: 'service', actor_user_id: USER, identity_id: IDENTITY,
    attempt_id: ATTEMPT, slot_id: SLOT, client_file_id: FILE, expected_bytes: 123, expected_sha256: HASH};
  const fetcher = async (url, init) => {
    const parsed = new URL(url), name = parsed.pathname.split('/').pop();
    calls.push({name, body: init.body ? JSON.parse(init.body) : null});
    try {assert.equal(parsed.origin, API); assert.equal(init.redirect, 'error'); assert.equal(init.cache, 'no-store');}
    catch (error) {failures.push(error.message); throw error;}
    if (parsed.pathname === '/auth/v1/user') return json({id: options.authDenied ? IDENTITY : USER});
    if (name === 'get_selqiro_hosted_preview_readiness_v1') return json({schema_version: 1, scope: 'hosted-preview-v1',
      storage_contract: 'supabase-s3-session-v1', cleanup_mode: 'held', project_ref: REF,
      release_id: 'listing-publication-hosted-preview-v1', instance_id: INSTANCE, enabled: true,
      actor_user_id: USER, actor_allowed: true});
    if (name === 'get_my_service_publication_image_binding_v1') {
      if (options.bindingThrow) throw Error(PRIVATE);
      if (options.bindingRefused) return json({code: 'XX000', message: PRIVATE}, 500);
      return json(options.foreignBinding ? {...binding, identity_id: EVENT} : binding);
    }
    if (name === 'get_my_offer_location_binding_v1') {
      if (options.locationThrow) throw Error(PRIVATE);
      return json(options.invalidLocation ? {found: false, location: PRIVATE} : {found: false, location: null});
    }
    if (name === 'prepare_my_service_publication_with_location_v1') {
      if (options.prepareThrow) throw Error(PRIVATE);
      if (options.capacity) return json({code: '54000', message: 'publication_retained_bytes_limit'}, 409);
      return json(receipt('prepared'));
    }
    if (name === 'publish_my_service_v1') return json(receipt('published'));
    if (name === 'claim_listing_account_source_cleanup_v1' || name === 'claim_listing_account_terminal_cleanup_v1') return json(null);
    failures.push('Unexpected request: ' + parsed.pathname); throw Error(failures.at(-1));
  };
  const processImage = action => async (token, command, requestSignal, sink) => {
    imageCalls.push(action); calls.push({name: action + '_processor'});
    assert.equal(token, TOKEN); assert.deepEqual(command, image); assert.equal(requestSignal, signalForRequest);
    return timePublicationStage(sink, 'sanitize', async () => {
      if (options.processorThrow) throw Error(PRIVATE);
      return {kind: 'pending', attemptId: ATTEMPT, slotId: SLOT};
    });
  };
  const handler = createServicePublicationRequestHandler(config,
    {prepare: processImage('prepare'), verify: processImage('verify')}, fetcher, task => scheduled.push(task));
  const invoke = async action => {
    const body = action.startsWith('image-') ? image : action === 'prepare-with-location' ? prepareInput() : scope;
    const request = new Request(APP + '/api/v2/service-publication/' + action, {
      method: 'POST', headers: {origin: APP, host: new URL(APP).host, authorization: 'Bearer ' + TOKEN,
        'content-type': 'application/json'}, body: JSON.stringify(body), signal,
    });
    // Request creates a following signal, as in production. Keep the fixture's
    // image assertion bound to that actual signal rather than the parent one.
    signalForRequest = request.signal;
    const response = await handler(request, action); assert.deepEqual(failures, []); return response;
  };
  return {calls, scheduled, imageCalls, invoke};
}

function checkMetrics(response, expected) {
  const value = response.headers.get('server-timing');
  assert.ok(value && Buffer.byteLength(value, 'ascii') <= PUBLICATION_TIMING_MAX_HEADER_BYTES);
  const metrics = value.split(', ');
  assert.deepEqual(metrics.map(metric => metric.split(';')[0]), expected);
  assert.match(value, /^[a-z_]+;dur=\d+\.\d(?:, [a-z_]+;dur=\d+\.\d)*$/);
  assert.ok(expected.every(name => PUBLICATION_TIMING_HEADER_STAGES.includes(name)));
  for (const secret of [USER, IDENTITY, ATTEMPT, REQUEST, SLOT, FILE, TOKEN, API, PRIVATE, HASH]) assert.equal(value.includes(secret), false);
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
}

for (const action of ['image-prepare', 'image-verify']) test('service timing keeps ' + action + ' binding ahead of the same single processor call', async () => {
  const h = harness(), response = await h.invoke(action);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {kind: 'pending', attemptId: ATTEMPT, slotId: SLOT});
  assert.deepEqual(h.imageCalls, [action.slice(6)]);
  assert.deepEqual(h.calls.map(call => call.name), ['user', 'get_selqiro_hosted_preview_readiness_v1',
    'get_my_service_publication_image_binding_v1', action.slice(6) + '_processor']);
  assert.deepEqual(h.calls[2].body, {p_expected_user_id: USER, p_expected_identity_id: IDENTITY,
    p_attempt_id: ATTEMPT, p_slot_id: SLOT, p_client_file_id: FILE});
  checkMetrics(response, ['gate', 'sanitize', 'owner_rpc', 'total']); assert.equal(h.scheduled.length, 0);
});

test('service timing preserves binding refusal, malformed authority and unknown transport without processor or retry', async () => {
  for (const [options, status] of [[{bindingRefused: true}, 409], [{foreignBinding: true}, 503], [{bindingThrow: true}, 503]]) {
    const h = harness(options), response = await h.invoke('image-prepare');
    assert.equal(response.status, status); assert.deepEqual(await response.json(), {error: 'outcome_unknown'});
    assert.deepEqual(h.imageCalls, []); assert.equal(h.calls.length, 3); assert.equal(h.scheduled.length, 0);
    checkMetrics(response, ['gate', 'owner_rpc', 'total']);
  }
});

test('service timing preserves denied actor before binding and failed processor after binding', async () => {
  const denied = harness({authDenied: true}), deniedResponse = await denied.invoke('image-verify');
  assert.equal(deniedResponse.status, 403); assert.deepEqual(await deniedResponse.json(), {error: 'context_changed'});
  assert.deepEqual(denied.calls.map(call => call.name), ['user']); assert.deepEqual(denied.imageCalls, []);
  checkMetrics(deniedResponse, ['gate', 'total']);
  const failed = harness({processorThrow: true}), failedResponse = await failed.invoke('image-verify');
  assert.equal(failedResponse.status, 503); assert.deepEqual(await failedResponse.json(), {error: 'outcome_unknown'});
  assert.deepEqual(failed.imageCalls, ['verify']); assert.equal(failed.calls.length, 4);
  checkMetrics(failedResponse, ['gate', 'sanitize', 'owner_rpc', 'total']);
});

test('service timing separates location preparation while preserving command, actor gate and exact receipt', async () => {
  const h = harness(), response = await h.invoke('prepare-with-location');
  assert.equal(response.status, 200); assert.deepEqual(await response.json(), receipt('prepared'));
  assert.deepEqual(h.calls.map(call => call.name), ['user', 'get_selqiro_hosted_preview_readiness_v1',
    'get_my_offer_location_binding_v1', 'prepare_my_service_publication_with_location_v1']);
  assert.deepEqual(h.calls[2].body, {p_expected_user_id: USER, p_expected_identity_id: IDENTITY,
    p_offer_kind: 'service', p_request_key: REQUEST});
  assert.deepEqual(h.calls[3].body.p_location_command, {action: 'keep'});
  assert.deepEqual(h.calls[3].body.p_content, prepareInput().content);
  checkMetrics(response, ['gate', 'owner_rpc', 'location_prepare', 'total']);
  assert.equal(h.scheduled.length, 0);
});

test('service timing records failed location preparation without dispatching publication or cleanup', async () => {
  for (const options of [{locationThrow: true}, {invalidLocation: true}]) {
    const h = harness(options), response = await h.invoke('prepare-with-location');
    assert.equal(response.status, 503); assert.deepEqual(await response.json(), {error: 'outcome_unknown'});
    assert.deepEqual(h.calls.map(call => call.name), ['user', 'get_selqiro_hosted_preview_readiness_v1', 'get_my_offer_location_binding_v1']);
    checkMetrics(response, ['gate', 'location_prepare', 'total']); assert.equal(h.scheduled.length, 0);
  }
});

test('service timing observes the existing bounded capacity cleanup and retains its exact no-work refusal', async () => {
  const h = harness({capacity: true}), response = await h.invoke('prepare-with-location'), body = await response.json();
  assert.equal(response.status, 409); assert.equal(body.error, 'capacity');
  assert.equal(body.code, '54000'); assert.equal(body.message, 'publication_retained_bytes_limit');
  assert.ok(body.cleanupReport);
  assert.deepEqual(h.calls.map(call => call.name), ['user', 'get_selqiro_hosted_preview_readiness_v1',
    'get_my_offer_location_binding_v1', 'prepare_my_service_publication_with_location_v1', 'user',
    'claim_listing_account_source_cleanup_v1', 'claim_listing_account_terminal_cleanup_v1']);
  checkMetrics(response, ['gate', 'owner_rpc', 'location_prepare', 'capacity_cleanup', 'total']);
  assert.equal(h.scheduled.length, 0);
});

test('service timing cannot turn unknown preparation into cleanup, replay or an accepted result', async () => {
  const h = harness({prepareThrow: true}), response = await h.invoke('prepare-with-location');
  assert.equal(response.status, 503); assert.deepEqual(await response.json(), {error: 'outcome_unknown'});
  assert.equal(h.calls.filter(call => call.name === 'prepare_my_service_publication_with_location_v1').length, 1);
  assert.equal(h.calls.some(call => call.name.includes('cleanup')), false); assert.equal(h.scheduled.length, 0);
  checkMetrics(response, ['gate', 'owner_rpc', 'location_prepare', 'total']);
});

test('service timing retains immediate publication acknowledgement and deferred cleanup scheduling', async () => {
  const h = harness(), response = await h.invoke('publish');
  assert.equal(response.status, 200); assert.deepEqual(await response.json(), receipt('published'));
  assert.deepEqual(h.calls.map(call => call.name), ['user', 'get_selqiro_hosted_preview_readiness_v1', 'publish_my_service_v1']);
  assert.equal(h.scheduled.length, 1); checkMetrics(response, ['gate', 'owner_rpc', 'total']);
});
