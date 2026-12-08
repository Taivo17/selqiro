'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {harness, command, TOKEN, ATOMIC_RPC, SOURCE_ATOMIC_RPC, id} = require('./helpers/multipart-web-finalization-fixture.cjs');
const {createPublicationTiming} = require('../src/server/listing-publication/journey/publicationTiming.ts');
const mode = () => ({webFinalization: 'atomic-v1', sourceClaim: 'atomic-v1'});
const pending = {kind: 'pending', attemptId: command.attemptId, slotId: command.slotId};
const count = (h, name) => h.calls.filter(call => call === name).length;
const noSplitSourceWrites = h => {
  assert.equal(count(h, 'rpc:record_listing_multipart_verified_v2:source'), 0);
  assert.equal(count(h, 'rpc:claim_listing_web_image_v1'), 0);
};
const noImageWrites = h => {
  assert.equal(count(h, 'sanitize'), 0); assert.equal(count(h, 'storage:write:web'), 0);
  assert.equal(count(h, 'storage:complete:web'), 0); assert.equal(count(h, 'rpc:' + ATOMIC_RPC), 0);
};
const onceImageWrites = h => {
  assert.equal(count(h, 'sanitize'), 1); assert.equal(count(h, 'storage:write:web'), 1);
  assert.equal(count(h, 'storage:complete:source'), 1); assert.equal(count(h, 'storage:complete:web'), 1);
  assert.equal(count(h, 'rpc:' + ATOMIC_RPC), 1);
};

test('atomic SOURCE verification and claim remove one RPC while retaining whole-object reads and the exact ready receipt', async () => {
  const legacy = harness({mode: {webFinalization: 'atomic-v1'}}), expected = await legacy.flow.verify(TOKEN, command);
  const h = harness({mode: mode()}), timing = createPublicationTiming();
  assert.deepEqual(await h.flow.verify(TOKEN, command, undefined, timing.record), expected);
  assert.deepEqual(expected, {kind: 'ready', receipt: h.receipt});
  assert.deepEqual(h.calls, legacy.calls.flatMap(call => call === 'rpc:record_listing_multipart_verified_v2:source' ? []
    : call === 'rpc:claim_listing_web_image_v1' ? ['rpc:' + SOURCE_ATOMIC_RPC] : [call]));
  assert.equal(h.calls.length, legacy.calls.length - 1); noSplitSourceWrites(h); onceImageWrites(h);
  assert.equal(count(h, 'storage:read:source'), 1); assert.equal(count(h, 'storage:read:web'), 1);
  assert.ok(h.calls.indexOf('storage:read:source') < h.calls.indexOf('rpc:' + SOURCE_ATOMIC_RPC));
  assert.ok(h.calls.indexOf('rpc:' + SOURCE_ATOMIC_RPC) < h.calls.indexOf('sanitize'));
  assert.deepEqual(h.payloads.find(call => call.name === SOURCE_ATOMIC_RPC).body, {
    p_expected_user_id: command.expectedUserId, p_expected_identity_id: command.expectedIdentityId,
    p_attempt_id: command.attemptId, p_slot_id: command.slotId, p_request_key: command.requestKey,
    p_observed_sha256: h.sessions.source.expected_sha256, p_observed_bytes: h.sourceBytes.length,
  });
  // The download remains source_read; its verified record is now nested in the
  // combined web_session call. Stage labels and cumulative semantics stay fixed.
  assert.deepEqual(timing.header().split(', ').map(metric => metric.split(';')[0]),
    ['image_auth', 'source_session', 'source_finalize', 'source_read', 'sanitize', 'web_session', 'web_write', 'web_finalize', 'web_read', 'total']);
});

test('SOURCE mode is captured at construction; omission preserves old writes and invalid values cannot select them', async () => {
  const options = mode(), h = harness({mode: options}); options.sourceClaim = 'separate-v1';
  assert.equal((await h.flow.verify(TOKEN, command)).kind, 'ready'); noSplitSourceWrites(h);
  assert.equal(count(h, 'rpc:' + SOURCE_ATOMIC_RPC), 1);
  for (const sourceClaim of ['unsupported', null, false]) {
    assert.throws(() => harness({mode: {...mode(), sourceClaim}}), error => error.code === 'configuration');
  }
  const legacy = harness(); assert.equal((await legacy.flow.verify(TOKEN, command)).kind, 'ready');
  assert.equal(count(legacy, 'rpc:' + SOURCE_ATOMIC_RPC), 0);
  assert.equal(count(legacy, 'rpc:record_listing_multipart_verified_v2:source'), 1);
  assert.equal(count(legacy, 'rpc:claim_listing_web_image_v1'), 1);
});

test('pre-upload SOURCE grants and incomplete SOURCE states never acquire a WEB claim', async () => {
  const legacy = harness({partMissing: true}), h = harness({partMissing: true, mode: mode()});
  assert.deepEqual(await h.flow.prepare(TOKEN, command), await legacy.flow.prepare(TOKEN, command));
  assert.deepEqual(h.calls, legacy.calls); assert.equal(count(h, 'rpc:' + SOURCE_ATOMIC_RPC), 0);
  const missing = harness({partMissing: true, mode: mode()});
  assert.deepEqual(await missing.flow.verify(TOKEN, command), pending); noImageWrites(missing);
  assert.equal(count(missing, 'rpc:' + SOURCE_ATOMIC_RPC), 0);
  const attention = harness({mode: mode()}); attention.sessions.source.problem = 'source_mismatch';
  assert.deepEqual(await attention.flow.verify(TOKEN, command), {...pending, kind: 'needs_attention'});
  assert.equal(count(attention, 'rpc:' + SOURCE_ATOMIC_RPC), 0); noImageWrites(attention);
});

test('SOURCE hash, byte count and existence must be proved before combined verification and claim', async () => {
  for (const options of [
    {sourceBytes: bytes => {bytes[0] ^= 1; return bytes;}},
    {sourceBytes: bytes => bytes.subarray(0, bytes.length - 1)},
    {sourceRead: async () => new Response(null, {status: 404})},
  ]) {
    const h = harness({mode: mode(), ...options});
    assert.deepEqual(await h.flow.verify(TOKEN, command), pending);
    assert.equal(count(h, 'storage:read:source'), 1); assert.equal(count(h, 'rpc:' + SOURCE_ATOMIC_RPC), 0);
    assert.equal(h.state.webState, 'unclaimed'); noSplitSourceWrites(h); noImageWrites(h);
  }
});

test('combined reply must retain the exact completed SOURCE session and a valid immutable WEB claim', async () => {
  const changes = [
    value => {value.session.verified = false;},
    value => {value.session.object_id = id(101);},
    value => {value.session.storage_version = id(102);},
    value => {value.session.storage_object_id = id(103);},
    value => {value.session.session_id = id(104);},
    value => {value.session.request_key = id(105);},
    value => {value.session.part_etag = 'changed-etag';},
    value => {value.session.problem = 'source_mismatch';},
    value => {value.session.extra = false;},
    value => {value.claim.binding.source_object_id = id(106);},
    value => {value.claim.binding.source_sha256 = 'f'.repeat(64);},
    value => {value.claim.binding.source_bytes++;},
    value => {value.claim.binding.attempt_id = id(107);},
    value => {value.claim.binding.request_key = id(108);},
    value => {value.claim.process_allowed = 'true';},
    value => {value.claim.claim_id = null;},
    value => {value.claim.state = 'unsupported';},
    value => {value.claim.intent = {};},
    value => {value.claim.receipt = {};},
    value => {value.claim.extra = false;},
    value => {value.claim = null;},
    value => {value.extra = 'not part of contract';},
  ];
  for (const change of changes) {
    const h = harness({mode: mode(), sourceAtomic: ({commit}) => {
      const response = structuredClone(commit()); change(response); return Response.json(response);
    }});
    assert.deepEqual(await h.flow.verify(TOKEN, command), pending);
    assert.equal(count(h, 'rpc:' + SOURCE_ATOMIC_RPC), 1); noSplitSourceWrites(h); noImageWrites(h);
  }
});

test('ready replay retains the same receipt and never sanitizes or writes another image', async () => {
  const h = harness({mode: mode()}), first = await h.flow.verify(TOKEN, command);
  assert.deepEqual(first, {kind: 'ready', receipt: h.receipt});
  assert.deepEqual(await h.flow.verify(TOKEN, command), first);
  assert.equal(count(h, 'rpc:' + SOURCE_ATOMIC_RPC), 2); assert.equal(count(h, 'storage:read:source'), 2);
  assert.equal(count(h, 'storage:read:web'), 1); noSplitSourceWrites(h); onceImageWrites(h);
});

test('a committed SOURCE claim with a lost reply stays pending on same-key recovery without taking over processing', async () => {
  const h = harness({mode: mode(), sourceAtomic: ({state, commit}) => {
    const value = commit(); if (state.sourceAtomicAttempts === 1) throw Error('synthetic committed lost reply');
    assert.equal(value.claim.process_allowed, false); assert.equal(value.claim.claim_id, null); return Response.json(value);
  }});
  assert.deepEqual(await h.flow.verify(TOKEN, command), pending);
  assert.equal(h.sessions.source.verified, true); assert.equal(h.state.webState, 'processing');
  assert.deepEqual(await h.flow.verify(TOKEN, command), pending);
  assert.equal(count(h, 'rpc:' + SOURCE_ATOMIC_RPC), 2); assert.equal(count(h, 'storage:read:source'), 2);
  assert.equal(count(h, 'storage:complete:source'), 1); noSplitSourceWrites(h); noImageWrites(h);
  const writes = h.payloads.filter(call => call.name === SOURCE_ATOMIC_RPC); assert.deepEqual(writes[0].body, writes[1].body);
});

test('an uncommitted lost SOURCE reply resumes only on explicit same-key recovery after fresh byte proof', async () => {
  const h = harness({mode: mode(), sourceAtomic: ({state, commit}) => {
    if (state.sourceAtomicAttempts === 1) throw Error('synthetic uncommitted lost reply'); return Response.json(commit());
  }});
  assert.deepEqual(await h.flow.verify(TOKEN, command), pending); assert.equal(h.sessions.source.verified, false);
  assert.equal(h.state.webState, 'unclaimed'); noImageWrites(h);
  assert.deepEqual(await h.flow.verify(TOKEN, command), {kind: 'ready', receipt: h.receipt});
  assert.equal(count(h, 'storage:read:source'), 2); assert.equal(count(h, 'rpc:' + SOURCE_ATOMIC_RPC), 2);
  noSplitSourceWrites(h); onceImageWrites(h);
});

test('atomic SOURCE mode resumes existing verified and prepared states from old deployments', async () => {
  const verified = harness({legacyClaim: () => new Response(null, {status: 500})});
  assert.deepEqual(await verified.flow.verify(TOKEN, command), pending); assert.equal(verified.sessions.source.verified, true);
  const old = {...verified.sessions.source};
  assert.deepEqual(await verified.createFlow(mode()).verify(TOKEN, command), {kind: 'ready', receipt: verified.receipt});
  assert.deepEqual(verified.sessions.source, old); onceImageWrites(verified);
  const prepared = harness({legacyReady: () => new Response(null, {status: 500})});
  assert.deepEqual(await prepared.flow.verify(TOKEN, command), pending); assert.equal(prepared.state.webState, 'prepared');
  assert.deepEqual(await prepared.createFlow(mode()).verify(TOKEN, command), {kind: 'ready', receipt: prepared.receipt});
  assert.equal(count(prepared, 'sanitize'), 1); assert.equal(count(prepared, 'storage:write:web'), 1);
  assert.equal(count(prepared, 'storage:complete:web'), 1); assert.equal(count(prepared, 'rpc:' + SOURCE_ATOMIC_RPC), 1);
});

test('missing or rejected combined RPC causes no split writes, automatic retry or sanitizer start', async () => {
  for (const status of [404, 409, 500]) {
    const h = harness({mode: mode(), sourceAtomic: () => new Response(null, {status})});
    assert.deepEqual(await h.flow.verify(TOKEN, command), pending);
    assert.equal(count(h, 'rpc:' + SOURCE_ATOMIC_RPC), 1); assert.equal(h.sessions.source.verified, false);
    assert.equal(h.state.webState, 'unclaimed'); noSplitSourceWrites(h); noImageWrites(h);
  }
  const denied = harness({mode: mode(), sourceAtomic: () => new Response(null, {status: 403})});
  await assert.rejects(denied.flow.verify(TOKEN, command), error => error.code === 'unauthorized');
  noSplitSourceWrites(denied); noImageWrites(denied);
});

test('failed or rejected native processing retains the claim and existing durable failure reason', async () => {
  for (const [code, reason] of [['image_processor_busy', 'image_processor_unavailable'], ['image_animation_unsupported', 'image_rejected']]) {
    const h = harness({mode: mode(), sanitize: () => {const e = new Error('synthetic native refusal'); e.name = 'PublicationImageError'; e.code = code; throw e;}});
    const result = {...pending, kind: 'needs_attention', reason};
    assert.deepEqual(await h.flow.verify(TOKEN, command), result); assert.equal(h.state.webState, 'processing');
    assert.deepEqual(await h.flow.verify(TOKEN, command), result);
    assert.equal(count(h, 'sanitize'), 1); assert.equal(count(h, 'storage:write:web'), 0);
    assert.equal(count(h, 'rpc:' + SOURCE_ATOMIC_RPC), 1); noSplitSourceWrites(h);
  }
});

test('actor refusal and aborted SOURCE read retain their boundary before combined dispatch', async () => {
  const denied = harness({mode: mode(), actorMismatch: true});
  await assert.rejects(denied.flow.verify(TOKEN, command), error => error.code === 'context_changed');
  assert.deepEqual(denied.calls, ['auth']);
  const controller = new AbortController();
  const h = harness({mode: mode(), sourceRead: bytes => {controller.abort(); return new Response(bytes);}});
  assert.deepEqual(await h.flow.verify(TOKEN, command, controller.signal), pending);
  assert.equal(count(h, 'rpc:' + SOURCE_ATOMIC_RPC), 0); noImageWrites(h); noSplitSourceWrites(h);
});

test('existing process gate remains held until combined response settles; no parallel pipeline is introduced', async () => {
  let release, entered; const reached = new Promise(resolve => {entered = resolve;});
  const h = harness({mode: mode(), sourceAtomic: async ({commit}) => {
    entered(); await new Promise(resolve => {release = resolve;}); return Response.json(commit());
  }});
  const first = h.flow.verify(TOKEN, command); await reached;
  const before = h.calls.slice(); assert.deepEqual(await h.flow.verify(TOKEN, command), pending); assert.deepEqual(h.calls, before);
  release(); assert.deepEqual(await first, {kind: 'ready', receipt: h.receipt}); onceImageWrites(h);
});

test('optional timing observer failure cannot alter combined claims or confirmed readiness', async () => {
  const h = harness({mode: mode()}); let observations = 0;
  assert.deepEqual(await h.flow.verify(TOKEN, command, undefined, () => {observations++; throw Error('synthetic observer');}),
    {kind: 'ready', receipt: h.receipt});
  assert.ok(observations > 8); assert.equal(count(h, 'rpc:' + SOURCE_ATOMIC_RPC), 1); noSplitSourceWrites(h); onceImageWrites(h);
});
