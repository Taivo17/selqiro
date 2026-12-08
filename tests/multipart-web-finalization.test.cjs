'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const {harness, command, TOKEN, ATOMIC_RPC, id} = require('./helpers/multipart-web-finalization-fixture.cjs');
const {createPublicationTiming} = require('../src/server/listing-publication/journey/publicationTiming.ts');
const atomicMode = () => ({webFinalization: 'atomic-v1'});
const pending = {kind: 'pending', attemptId: command.attemptId, slotId: command.slotId};
const count = (h, name) => h.calls.filter(call => call === name).length;
const noExtraWriters = h => {
  assert.equal(count(h, 'sanitize'), 1);
  assert.equal(count(h, 'storage:write:web'), 1);
  assert.equal(count(h, 'storage:complete:source'), 1);
  assert.equal(count(h, 'storage:complete:web'), 1);
  assert.equal(count(h, 'rpc:record_listing_multipart_verified_v2:web'), 0);
  assert.equal(count(h, 'rpc:record_listing_web_ready_v1'), 0);
};

test('atomic WEB finalization removes exactly one RPC and preserves bytes, receipt and all other operations', async () => {
  const legacy = harness(), plain = await legacy.flow.verify(TOKEN, command);
  assert.deepEqual(plain, {kind: 'ready', receipt: legacy.receipt});
  const h = harness({mode: atomicMode()}), timing = createPublicationTiming();
  assert.deepEqual(await h.flow.verify(TOKEN, command, undefined, timing.record), plain);
  assert.deepEqual(h.calls, legacy.calls.flatMap(call => call === 'rpc:record_listing_multipart_verified_v2:web' ? []
    : call === 'rpc:record_listing_web_ready_v1' ? ['rpc:' + ATOMIC_RPC] : [call]));
  assert.equal(h.calls.length, legacy.calls.length - 1);
  assert.equal(count(h, 'storage:read:source'), 1); assert.equal(count(h, 'storage:read:web'), 1);
  assert.equal(count(h, 'rpc:' + ATOMIC_RPC), 1); noExtraWriters(h);
  assert.deepEqual(h.payloads.find(call => call.name === ATOMIC_RPC).body, {
    p_expected_user_id: command.expectedUserId, p_expected_identity_id: command.expectedIdentityId,
    p_attempt_id: command.attemptId, p_slot_id: command.slotId, p_request_key: command.requestKey,
    p_job_id: h.binding.job_id, p_observed_sha256: h.sessions.web.expected_sha256, p_observed_bytes: h.webBytes.length,
  });
  // The label set stays fixed. Legacy web_read included the separate verified RPC;
  // atomic moves that record into web_finalize, so only totals are cross-version comparable.
  assert.deepEqual(timing.header().split(', ').map(metric => metric.split(';')[0]),
    ['image_auth', 'source_session', 'source_finalize', 'source_read', 'sanitize', 'web_session', 'web_write', 'web_finalize', 'web_read', 'total']);
});

test('atomic choice is fixed when the server factory is created and cannot fall back on a later config mutation', async () => {
  const mode = atomicMode(), h = harness({mode}); mode.webFinalization = 'separate-v1';
  assert.equal((await h.flow.verify(TOKEN, command)).kind, 'ready');
  assert.equal(count(h, 'rpc:' + ATOMIC_RPC), 1); noExtraWriters(h);
  assert.throws(() => harness({mode: {webFinalization: 'unsupported'}}), error => error.code === 'configuration');
});

test('SOURCE preparation still grants the same single part before any WEB finalization', async () => {
  const legacy = harness({partMissing: true}), h = harness({partMissing: true, mode: atomicMode()});
  assert.deepEqual(await h.flow.prepare(TOKEN, command), await legacy.flow.prepare(TOKEN, command));
  assert.deepEqual(h.calls, legacy.calls);
  assert.equal(count(h, 'sanitize'), 0); assert.equal(count(h, 'rpc:' + ATOMIC_RPC), 0);
});

test('WEB full-body hash, length and existence must be proved before the atomic RPC', async () => {
  for (const options of [
    {webBytes: bytes => {bytes[20] ^= 1; return bytes;}},
    {webBytes: bytes => bytes.subarray(0, bytes.length - 1)},
    {webRead: async () => new Response(null, {status: 404})},
  ]) {
    const h = harness({mode: atomicMode(), ...options});
    assert.deepEqual(await h.flow.verify(TOKEN, command), pending);
    assert.equal(count(h, 'storage:read:web'), 1); assert.equal(count(h, 'rpc:' + ATOMIC_RPC), 0);
    assert.notEqual(h.state.webState, 'ready'); noExtraWriters(h);
  }
});

test('atomic response must preserve the exact completed session and bind the exact ready receipt', async () => {
  const changes = [
    value => {value.session.verified = false;},
    value => {value.session.object_id = id(101);},
    value => {value.session.storage_version = id(102);},
    value => {value.session.session_id = id(103);},
    value => {value.session.request_key = id(104);},
    value => {value.receipt.job_id = id(105);},
    value => {value.receipt.web_sha256 = 'f'.repeat(64);},
    value => {value.receipt.width++;},
    value => {value.extra = 'not part of the receipt contract';},
  ];
  for (const change of changes) {
    const h = harness({mode: atomicMode(), atomic: ({sessions, receipt, commit}) => {
      commit(); const response = {session: {...sessions.web}, receipt: {...receipt}}; change(response); return Response.json(response);
    }});
    assert.deepEqual(await h.flow.verify(TOKEN, command), pending);
    assert.equal(count(h, 'rpc:' + ATOMIC_RPC), 1); noExtraWriters(h);
  }
});

test('a committed atomic write with a lost reply stays unknown and explicit same-key recovery returns its receipt without another write', async () => {
  const h = harness({mode: atomicMode(), atomic: ({commit}) => {commit(); throw Error('synthetic lost response');}});
  assert.deepEqual(await h.flow.verify(TOKEN, command), pending);
  assert.equal(count(h, 'rpc:' + ATOMIC_RPC), 1); noExtraWriters(h);
  assert.deepEqual(await h.flow.verify(TOKEN, command), {kind: 'ready', receipt: h.receipt});
  assert.equal(count(h, 'rpc:' + ATOMIC_RPC), 1); assert.equal(count(h, 'storage:read:web'), 1); noExtraWriters(h);
});

test('an uncommitted lost reply can only continue on explicit same-key recovery with fresh byte proof and no new PUT', async () => {
  const h = harness({mode: atomicMode(), atomic: ({state, sessions, receipt, commit}) => {
    if (state.atomicAttempts === 1) throw Error('synthetic uncommitted lost response');
    commit(); return Response.json({session: sessions.web, receipt});
  }});
  assert.deepEqual(await h.flow.verify(TOKEN, command), pending);
  assert.equal(h.sessions.web.verified, false); assert.equal(count(h, 'rpc:' + ATOMIC_RPC), 1);
  assert.deepEqual(await h.flow.verify(TOKEN, command), {kind: 'ready', receipt: h.receipt});
  assert.equal(count(h, 'rpc:' + ATOMIC_RPC), 2); assert.equal(count(h, 'storage:read:web'), 2); noExtraWriters(h);
  const writes = h.payloads.filter(call => call.name === ATOMIC_RPC); assert.deepEqual(writes[0].body, writes[1].body);
});

test('new server composition resumes an old deployment verified-but-not-ready WEB object without reprocessing or reupload', async () => {
  const h = harness({legacyReady: () => new Response(null, {status: 500})});
  assert.deepEqual(await h.flow.verify(TOKEN, command), pending);
  assert.equal(h.sessions.web.verified, true); assert.equal(h.state.webState, 'prepared');
  const before = h.calls.length, nextDeployment = h.createFlow(atomicMode());
  assert.deepEqual(await nextDeployment.verify(TOKEN, command), {kind: 'ready', receipt: h.receipt});
  assert.equal(count(h, 'sanitize'), 1); assert.equal(count(h, 'storage:write:web'), 1);
  assert.equal(count(h, 'storage:complete:web'), 1); assert.equal(count(h, 'storage:read:web'), 2);
  assert.equal(count(h, 'rpc:' + ATOMIC_RPC), 1);
  assert.ok(!h.calls.slice(before).includes('rpc:record_listing_multipart_verified_v2:web'));
  assert.ok(!h.calls.slice(before).includes('rpc:record_listing_web_ready_v1'));
});

test('a missing or rejected atomic RPC never causes legacy writes or automatic repeat', async () => {
  for (const status of [404, 409, 500]) {
    const h = harness({mode: atomicMode(), atomic: () => new Response(null, {status})});
    assert.deepEqual(await h.flow.verify(TOKEN, command), pending);
    assert.equal(count(h, 'rpc:' + ATOMIC_RPC), 1); noExtraWriters(h);
    assert.equal(h.sessions.web.verified, false); assert.equal(h.state.webState, 'prepared');
  }
});

test('actor refusal and abort retain their boundaries; aborted readback dispatches no atomic write', async () => {
  const denied = harness({mode: atomicMode(), actorMismatch: true});
  await assert.rejects(denied.flow.verify(TOKEN, command), error => error.code === 'context_changed');
  assert.deepEqual(denied.calls, ['auth']);
  const controller = new AbortController();
  const h = harness({mode: atomicMode(), webRead: bytes => {controller.abort(); return new Response(bytes);}});
  assert.deepEqual(await h.flow.verify(TOKEN, command, controller.signal), pending);
  assert.equal(count(h, 'rpc:' + ATOMIC_RPC), 0); noExtraWriters(h);
  const refused = harness({mode: atomicMode(), atomic: () => new Response(null, {status: 403})});
  await assert.rejects(refused.flow.verify(TOKEN, command), error => error.code === 'unauthorized');
  assert.equal(count(refused, 'rpc:' + ATOMIC_RPC), 1); noExtraWriters(refused);
});

test('the existing process gate remains held until the atomic response is settled', async () => {
  let release, entered; const reached = new Promise(resolve => {entered = resolve;});
  const h = harness({mode: atomicMode(), atomic: async ({sessions, receipt, commit}) => {
    entered(); await new Promise(resolve => {release = resolve;}); commit(); return Response.json({session: sessions.web, receipt});
  }});
  const first = h.flow.verify(TOKEN, command); await reached;
  const before = h.calls.slice(); assert.deepEqual(await h.flow.verify(TOKEN, command), pending); assert.deepEqual(h.calls, before);
  release(); assert.deepEqual(await first, {kind: 'ready', receipt: h.receipt}); noExtraWriters(h);
});

test('a failed optional timing observer cannot change atomic dispatch or confirmed readiness', async () => {
  const h = harness({mode: atomicMode()}); let observations = 0;
  assert.deepEqual(await h.flow.verify(TOKEN, command, undefined, () => {observations++; throw Error('observer failure');}),
    {kind: 'ready', receipt: h.receipt});
  assert.ok(observations > 8); assert.equal(count(h, 'rpc:' + ATOMIC_RPC), 1); noExtraWriters(h);
});

function compiled(relative, overrides) {
  const filename = path.resolve(__dirname, '..', relative), mod = new Module(filename, module);
  mod.filename = filename; mod.paths = Module._nodeModulePaths(path.dirname(filename));
  const fallback = mod.require.bind(mod);
  mod.require = name => Object.hasOwn(overrides, name) ? overrides[name] : fallback(name);
  mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {fileName: filename,
    compilerOptions: {target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.CommonJS, esModuleInterop: true}}).outputText, filename);
  return mod.exports;
}

test('actual server composition opts in services and hosted ordinary and horse listings; local defaults stay separate', () => {
  for (const hosted of [false, true]) {
    const choices = [], config = {}, runtime = {publicationRuntimeConfig: () => config, isHostedPublicationRuntime: () => hosted};
    const native = {createRequire: () => () => ({sanitizeListingImage: () => {}})};
    const factory = (_config, _sanitize, _fetch, options) => {
      choices.push({web: options?.webFinalization ?? 'separate-v1', source: options?.sourceClaim ?? 'separate-v1',
        part: options?.webPartReceipt ?? 'list-v1'});
      return {prepare() {}, verify() {}, settle() {}};
    };
    const common = {'server-only': {}, 'next/server': {after() {}}};
    const shared = compiled('src/server/listing-publication/journey/components.ts', {...common,
      'node:module': native, './localIntegration': {localIntegrationConfig: () => config}, './integrationRuntime': runtime,
      './createJourneyHandler': {createJourneyRequestHandler: (_config, images) => images},
      '../multipart/multipartPublicationImages': {createMultipartPublicationImages: factory, createHostedMultipartPublicationImages: factory},
      '../final/settleHostedSourceOne': {createSettleHostedCleanupOne: () => () => {}},
    });
    for (const domain of ['service', 'horse']) {
      const title = domain[0].toUpperCase() + domain.slice(1);
      const component = compiled(`src/server/${domain}-publication/components.ts`, {...common,
        '../listing-publication/journey/integrationRuntime': runtime, '../listing-publication/journey/components': shared,
        [`./create${title}PublicationHandler`]: {[`create${title}PublicationRequestHandler`]: (_config, images) => images},
      });
      component[`${domain}PublicationHandler`]();
    }
    shared.publicationJourneyHandler(); shared.localJourneyHandler();
    const optimized = {web: 'atomic-v1', source: 'atomic-v1', part: 'acknowledged-v1'};
    const separate = {web: 'separate-v1', source: 'separate-v1', part: 'list-v1'};
    assert.deepEqual(choices, [optimized, hosted ? optimized : separate, hosted ? optimized : separate, separate]);
  }
});
