'use strict';
// Actual horse handler, bounded HTTP reader, receipt validators and timing helper.
// Actor assertion, cleanup work, image IO and HTTP responses are synthetic. No SQL,
// hosted request, real image write or production authorization is exercised here.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), Module = require('node:module');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const timing = require('../src/server/listing-publication/journey/publicationTiming.ts');
const {PUBLICATION_TIMING_HEADER_STAGES} = require('../src/entities/listing/model/publicationTimingContract.ts');
const id = n => `96000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const USER = id(1), IDENTITY = id(2), KEY = id(3), ATTEMPT = id(4), OFFER = id(5), EVENT = id(6), SLOT = id(7), FILE = id(8);
const HASH = 'ab'.repeat(32), APP = 'https://horse-timing.invalid', API = 'https://abcdefghijklmnopqrst.supabase.co';
const actor = {expectedUserId: USER, expectedIdentityId: IDENTITY};
const command = {...actor, requestKey: KEY, attemptId: ATTEMPT};
const imageCommand = {...actor, attemptId: ATTEMPT, slotId: SLOT, requestKey: FILE};
const prepare = {...actor, requestKey: KEY, offerId: null, expectedRevision: null,
  content: {offerType: 'sale', title: 'Private horse title'}, gallery: [{clientFileId: FILE, byteLength: 123, sha256: HASH, isPrimary: true}],
  confirmations: {}, policySnapshot: [{accepted: true}, {accepted: true}]};
const prepareArgs = {p_expected_user_id: USER, p_expected_identity_id: IDENTITY, p_request_key: KEY,
  p_offer_id: null, p_expected_revision: null, p_content: prepare.content, p_gallery: prepare.gallery,
  p_confirmations: prepare.confirmations, p_policy_snapshot: prepare.policySnapshot};
const commandArgs = {p_expected_user_id: USER, p_expected_identity_id: IDENTITY, p_attempt_id: ATTEMPT, p_request_key: KEY};
const bindingArgs = {p_expected_user_id: USER, p_expected_identity_id: IDENTITY, p_attempt_id: ATTEMPT, p_slot_id: SLOT, p_client_file_id: FILE};
const binding = {schema_version: 1, content_type: 'horse_offer', actor_user_id: USER, identity_id: IDENTITY,
  attempt_id: ATTEMPT, slot_id: SLOT, client_file_id: FILE, expected_bytes: 123, expected_sha256: HASH};
const receipt = state => ({schema_version: 1, content_type: 'horse_offer', state,
  actor_user_id: USER, identity_id: IDENTITY, request_key: KEY, attempt_id: ATTEMPT, horse_offer_id: OFFER,
  edit_revision: '2', publication_event_id: state === 'published' ? EVENT : null,
  slots: [{slot_id: SLOT, client_file_id: FILE, ordinal: 0, expected_bytes: 123, expected_sha256: HASH}]});
const owner = {content_type: 'horse_offer', content_id: OFFER, offer_id: OFFER, identity_id: IDENTITY, edit_revision: '2', images: []};
const pending = {kind: 'pending', attemptId: ATTEMPT, slotId: SLOT};
const capacity = {code: '54000', message: 'publication_retained_bytes_limit'};
const config = {appOrigin: APP, projectOrigin: API, publicKey: 'public-key', serviceKey: 'private-service-key', runId: id(9)};

function compiledHandler(overrides) {
  const filename = path.resolve(__dirname, '../src/server/horse-publication/createHorsePublicationHandler.ts');
  const mod = new Module(filename, module); mod.filename = filename; mod.paths = Module._nodeModulePaths(path.dirname(filename));
  const fallback = mod.require.bind(mod);
  mod.require = name => Object.hasOwn(overrides, name) ? overrides[name] : fallback(name);
  mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {fileName: filename,
    compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, esModuleInterop: true}}).outputText, filename);
  return mod.exports.createHorsePublicationRequestHandler;
}
function request(body, changes = {}) {
  const method = changes.method ?? 'POST';
  return new Request(APP + '/api/v2/horse-publication/prepare', {method,
    headers: {host: new URL(APP).host, origin: APP, authorization: 'Bearer private-user-token',
      'content-type': 'application/json', ...changes.headers}, ...(method === 'POST' ? {body: JSON.stringify(body)} : {})});
}
function fixture(options = {}) {
  const events = [], calls = [], imageCalls = [], cleanupCalls = [], jobs = [];
  let ticks = 0;
  const clock = () => {if (options.fault === 'clock') throw new Error('private clock failure'); return ++ticks;};
  const observe = {
    createPublicationTiming: () => {
      const collector = timing.createPublicationTiming(clock);
      return {record: (stage, duration) => {
        if (options.fault === 'sink') throw new Error('private observer failure');
        collector.record(stage, duration);
      }, header: () => {if (options.fault === 'header') throw new Error('private header failure'); return collector.header();}};
    },
    timePublicationStage: (sink, stage, work) => timing.timePublicationStage(sink, stage, work, clock),
  };
  const createHandler = compiledHandler({
    'server-only': {},
    '../listing-publication/journey/publicationTiming': observe,
    '../listing-publication/journey/integrationRuntime': {
      isHostedPublicationRuntime: () => !!options.hosted,
      assertPublicationActor: async (_config, token, userId, signal) => {
        events.push('gate'); assert.equal(token, 'private-user-token'); assert.equal(userId, USER); assert.ok(signal instanceof AbortSignal);
        if (options.gateError) throw new Error(options.gateError);
      },
    },
    './settleHorseCleanup': {createHorseCleanupPass: () => async () => {events.push('after_cleanup');}},
    '../listing-publication/journey/completeAccountUpload': {createAccountUploadCompletion: () => async (token, input, signal) => {
      events.push('capacity_cleanup'); cleanupCalls.push({token, input, signal});
      if (options.cleanupError) throw options.cleanupError;
      return options.cleanupResult ?? 1;
    }},
  });
  const fetcher = async (url, init) => {
    assert.ok(url.startsWith(API + '/rest/v1/rpc/'));
    assert.equal(init.redirect, 'error'); assert.equal(init.cache, 'no-store'); assert.equal(init.method, 'POST');
    assert.equal(init.headers.get('authorization'), 'Bearer private-user-token');
    const name = url.split('/').at(-1), args = JSON.parse(init.body);
    events.push(name); calls.push({name, args, body: init.body, signal: init.signal});
    if (options.respond) return options.respond(name, args, calls.length);
    if (name === 'get_my_horse_publication_image_binding_v1') return Response.json(binding);
    if (name === 'get_my_horse_offer_publication_snapshot_v1') return Response.json(owner);
    return Response.json(receipt(name === 'publish_my_horse_offer_v1' ? 'published' : 'prepared'));
  };
  const image = action => async (token, input, signal, sink) => {
    events.push(action); imageCalls.push({token, input, signal}); assert.equal(typeof sink, 'function');
    await observe.timePublicationStage(sink, 'image_auth', async () => undefined);
    return observe.timePublicationStage(sink, 'source_session', async () => pending);
  };
  return {events, calls, imageCalls, cleanupCalls, jobs,
    handle: createHandler(config, {prepare: image('image-prepare'), verify: image('image-verify')}, fetcher, job => jobs.push(job))};
}
function labels(response) {
  const header = response.headers.get('Server-Timing'); assert.ok(header); assert.ok(header.length <= 512);
  for (const secret of [USER, IDENTITY, KEY, OFFER, 'Private', 'private-', API, APP, HASH]) assert.ok(!header.includes(secret));
  const values = header.split(', ').map(value => {
    const match = /^([a-z_]+);dur=([0-9]+\.[0-9])$/.exec(value); assert.ok(match, value);
    assert.ok(PUBLICATION_TIMING_HEADER_STAGES.includes(match[1])); assert.ok(Number(match[2]) <= 600000); return match[1];
  });
  assert.equal(new Set(values).size, values.length); return values;
}

test('horse timing identifies prepare status and publish while preserving bound RPC payloads and receipts', async () => {
  for (const [action, input, rpc, stage, expected, args] of [
    ['prepare', prepare, 'prepare_my_horse_publication_v1', 'prepare_rpc', receipt('prepared'), prepareArgs],
    ['status', command, 'get_my_horse_publication_attempt_v1', 'status_rpc', receipt('prepared'), commandArgs],
    ['publish', command, 'publish_my_horse_offer_v1', 'publish_rpc', receipt('published'), commandArgs],
    ['owner-read', {...actor, offerId: OFFER}, 'get_my_horse_offer_publication_snapshot_v1', 'owner_rpc', owner,
      {p_expected_user_id: USER, p_expected_identity_id: IDENTITY, p_offer_id: OFFER}],
  ]) {
    const h = fixture(), req = request(input), result = await h.handle(req, action);
    assert.equal(result.status, 200); assert.deepEqual(await result.json(), expected);
    assert.deepEqual(h.events, ['gate', rpc]); assert.equal(h.calls.length, 1); assert.deepEqual(h.calls[0].args, args);
    assert.deepEqual(labels(result), ['gate', stage, 'total']); assert.equal(h.imageCalls.length, 0);
    assert.equal(h.jobs.length, action === 'publish' ? 1 : 0); assert.equal(h.cleanupCalls.length, 0);
    assert.equal(result.headers.get('cache-control'), 'private, no-store');
  }
});

test('horse image timing includes the domain binding and forwards the sink after the exact binding check', async () => {
  for (const action of ['image-prepare', 'image-verify']) {
    const h = fixture(), req = request(imageCommand), result = await h.handle(req, action);
    assert.equal(result.status, 200); assert.deepEqual(await result.json(), pending);
    assert.deepEqual(h.events, ['gate', 'get_my_horse_publication_image_binding_v1', action]);
    assert.equal(h.calls.length, 1); assert.deepEqual(h.calls[0].args, bindingArgs);
    assert.equal(h.imageCalls.length, 1); assert.equal(h.imageCalls[0].token, 'private-user-token');
    assert.deepEqual(h.imageCalls[0].input, imageCommand); assert.equal(h.imageCalls[0].signal, req.signal);
    assert.deepEqual(labels(result), ['gate', 'image_auth', 'source_session', 'owner_rpc', 'total']);
    assert.equal(h.jobs.length, 0);
  }
});

test('horse timing cannot admit a foreign image binding or repeat an uncertain publication write', async () => {
  for (const bad of [{...binding, content_type: 'listing'}, {...binding, actor_user_id: FILE},
    {...binding, slot_id: KEY}, {...binding, client_file_id: KEY}]) {
    const h = fixture({respond: async () => Response.json(bad)});
    const result = await h.handle(request(imageCommand), 'image-verify');
    assert.equal(result.status, 503); assert.deepEqual(await result.json(), {error: 'outcome_unknown'});
    assert.equal(h.calls.length, 1); assert.equal(h.imageCalls.length, 0);
    assert.deepEqual(labels(result), ['gate', 'owner_rpc', 'total']);
  }
  const h = fixture({respond: async () => Response.json({code: 'XX000', message: 'private-database-detail'}, {status: 500})});
  const result = await h.handle(request(command), 'publish');
  assert.equal(result.status, 503); assert.deepEqual(await result.json(), {error: 'outcome_unknown'});
  assert.equal(h.calls.length, 1); assert.equal(h.jobs.length, 0);
  assert.deepEqual(labels(result), ['gate', 'publish_rpc', 'total']);
});

test('horse capacity timing preserves the existing cleanup scope and single known-safe retry', async () => {
  for (const mode of ['recovered', 'no-work', 'still-full', 'unknown']) {
    const h = fixture({hosted: true, cleanupResult: mode === 'no-work' ? 0 : 1,
      respond: async (_name, _args, count) => mode === 'unknown'
        ? Response.json({code: 'XX000', message: 'private-outcome'}, {status: 500})
        : count === 1 || mode === 'still-full' ? Response.json(capacity, {status: 400}) : Response.json(receipt('prepared'))});
    const req = request(prepare), result = await h.handle(req, 'prepare');
    assert.equal(result.status, mode === 'recovered' ? 200 : mode === 'unknown' ? 503 : 409);
    assert.deepEqual(await result.json(), mode === 'recovered' ? receipt('prepared')
      : mode === 'unknown' ? {error: 'outcome_unknown'} : {error: 'capacity', ...capacity});
    const retries = mode === 'recovered' || mode === 'still-full';
    assert.deepEqual(h.events, ['gate', 'prepare_my_horse_publication_v1',
      ...(mode === 'unknown' ? [] : ['capacity_cleanup']), ...(retries ? ['prepare_my_horse_publication_v1'] : [])]);
    assert.equal(h.calls.length, retries ? 2 : 1); for (const call of h.calls) assert.deepEqual(call.args, prepareArgs);
    if (retries) assert.equal(h.calls[0].body, h.calls[1].body);
    assert.equal(h.cleanupCalls.length, mode === 'unknown' ? 0 : 1);
    if (h.cleanupCalls.length) assert.deepEqual(h.cleanupCalls[0], {token: 'private-user-token', input: actor, signal: req.signal});
    assert.deepEqual(labels(result), ['gate', 'prepare_rpc', ...(mode === 'unknown' ? [] : ['capacity_cleanup']), 'total']);
  }
});

test('horse timing preserves early gate refusals without exposing timing or contacting publication services', async () => {
  for (const [action, input, changes, status] of [
    ['unknown', prepare, {}, 404], ['prepare', prepare, {method: 'GET'}, 405],
    ['prepare', prepare, {headers: {origin: 'https://foreign.invalid'}}, 403],
    ['prepare', prepare, {headers: {host: 'foreign.invalid'}}, 403],
    ['prepare', prepare, {headers: {authorization: ''}}, 401],
  ]) {
    const h = fixture(), result = await h.handle(request(input, changes), action);
    assert.equal(result.status, status); assert.equal(result.headers.get('Server-Timing'), null);
    assert.deepEqual(h.events, []); assert.equal(h.calls.length, 0);
  }
  const h = fixture({gateError: 'context_changed'}), result = await h.handle(request(prepare), 'prepare');
  assert.equal(result.status, 403); assert.deepEqual(await result.json(), {error: 'context_changed'});
  assert.deepEqual(h.events, ['gate']); assert.equal(h.calls.length, 0);
  assert.deepEqual(labels(result), ['gate', 'total']);
});

test('horse timing clock sink and header failures preserve original results and exactly one effect', async () => {
  for (const fault of ['clock', 'sink', 'header']) {
    for (const failure of [false, true]) {
      const h = fixture({fault, respond: async () => failure
        ? Response.json({code: 'XX000', message: 'private-failure'}, {status: 500}) : Response.json(receipt('published'))});
      const result = await h.handle(request(command), 'publish');
      assert.equal(result.status, failure ? 503 : 200);
      assert.deepEqual(await result.json(), failure ? {error: 'outcome_unknown'} : receipt('published'));
      assert.deepEqual(h.events, ['gate', 'publish_my_horse_offer_v1']); assert.equal(h.calls.length, 1);
      assert.equal(h.jobs.length, failure ? 0 : 1); assert.equal(h.cleanupCalls.length, 0);
    }
    const h = fixture({fault}), result = await h.handle(request(imageCommand), 'image-verify');
    assert.equal(result.status, 200); assert.deepEqual(await result.json(), pending);
    assert.equal(h.calls.length, 1); assert.equal(h.imageCalls.length, 1);
  }
});
