'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {harness, command, TOKEN, ATOMIC_RPC, id} = require('./helpers/multipart-web-finalization-fixture.cjs');
const mode = () => ({webFinalization: 'atomic-v1', sourceClaim: 'atomic-v1', webPartReceipt: 'acknowledged-v1'});
const pending = {kind: 'pending', attemptId: command.attemptId, slotId: command.slotId};
const attention = {...pending, kind: 'needs_attention'};
const count = (h, name) => h.calls.filter(call => call === name).length;
const completeClaims = h => h.payloads.filter(call => call.name === 'claim_listing_multipart_complete_v2' && call.body.p_kind === 'web');
const noWebCompletion = h => {
  assert.equal(count(h, 'storage:complete:web'), 0);
  assert.equal(count(h, 'storage:read:web'), 0);
  assert.equal(count(h, 'rpc:' + ATOMIC_RPC), 0);
};

test('fresh server WEB acknowledgement removes exactly one LIST and retains every RPC, complete and whole-object proof', async () => {
  const old = harness({mode: {...mode(), webPartReceipt: 'list-v1'}}), expected = await old.flow.verify(TOKEN, command);
  const h = harness({mode: mode()}), actual = await h.flow.verify(TOKEN, command);
  assert.deepEqual(actual, expected); assert.deepEqual(actual, {kind: 'ready', receipt: h.receipt});
  assert.deepEqual(h.calls, old.calls.filter(call => call !== 'storage:list:web'));
  assert.deepEqual(h.payloads, old.payloads); assert.equal(h.calls.length, old.calls.length - 1);
  for (const stage of ['storage:list:source', 'storage:complete:source', 'storage:read:source',
    'sanitize', 'storage:write:web', 'storage:complete:web', 'storage:read:web', 'rpc:' + ATOMIC_RPC]) assert.equal(count(h, stage), 1);
  assert.equal(count(h, 'storage:list:web'), 0);
});

test('only explicit immutable acknowledged mode consumes receipts; omitted and list modes retain LIST', async () => {
  const options = mode(), h = harness({mode: options}); options.webPartReceipt = 'list-v1';
  assert.equal((await h.flow.verify(TOKEN, command)).kind, 'ready'); assert.equal(count(h, 'storage:list:web'), 0);
  for (const value of ['unknown', true, null]) assert.throws(() => harness({mode: {...mode(), webPartReceipt: value}}), error => error.code === 'configuration');
  for (const webPartReceipt of [undefined, 'list-v1']) {
    const old = harness({mode: {...mode(), webPartReceipt}, webPut: () => undefined});
    assert.equal((await old.flow.verify(TOKEN, command)).kind, 'ready'); assert.equal(count(old, 'storage:list:web'), 1);
  }
});

test('quoted mixed-case provider ETag reaches the unchanged completion claim and provider command exactly', async () => {
  const tag = '"MiXeD-Part-ETag"'; let received;
  const h = harness({mode: mode(), webPartEtag: tag, complete: async session => {
    if (session.kind === 'web') received = session.part_etag;
    return 'synthetic-final-object-etag';
  }});
  assert.equal((await h.flow.verify(TOKEN, command)).kind, 'ready');
  assert.equal(completeClaims(h)[0].body.p_part_etag, tag); assert.equal(received, tag);
  assert.equal(h.sessions.web.part_etag, tag);
});

test('missing, malformed and differently bound fresh acknowledgements fail closed without LIST, completion or a second write', async () => {
  const changes = [
    () => undefined, () => null, () => ({}),
    r => ({...r, etag: ''}), r => ({...r, etag: 'a\nb'}), r => ({...r, etag: 'x'.repeat(257)}),
    r => ({...r, schema_version: 2}), r => ({...r, kind: 'source'}),
    ...['session_id', 'object_id', 'attempt_id', 'slot_id', 'request_key', 'storage_version', 'part_key']
      .map(key => r => ({...r, [key]: id(150)})),
    r => ({...r, bucket_id: 'another-bucket'}), r => ({...r, object_path: r.object_path + '-other'}),
    r => ({...r, upload_id: r.upload_id + '-other'}), r => ({...r, part_sign_epoch: r.part_sign_epoch + 1}),
    r => ({...r, part_number: 2}), r => ({...r, expected_bytes: r.expected_bytes + 1}),
    r => ({...r, expected_sha256: 'f'.repeat(64)}), r => ({...r, unexpected: true}),
  ];
  for (const change of changes) {
    const h = harness({mode: mode(), webPut: ({acknowledgement}) => change(acknowledgement)});
    assert.deepEqual(await h.flow.verify(TOKEN, command), attention);
    assert.equal(h.sessions.web.problem, 'part_outcome_unknown'); noWebCompletion(h);
    assert.equal(count(h, 'storage:write:web'), 1); assert.equal(count(h, 'storage:list:web'), 0);
    assert.equal(completeClaims(h).length, 0);
    assert.deepEqual(await h.flow.verify(TOKEN, command), attention);
    assert.equal(count(h, 'storage:write:web'), 1); assert.equal(count(h, 'storage:list:web'), 0);
  }
});

test('lost UploadPart response records an unknown outcome and never retries the part or assumes ready', async () => {
  const h = harness({mode: mode(), webPut: async () => {throw Error('synthetic acknowledged write with lost response');}});
  assert.deepEqual(await h.flow.verify(TOKEN, command), attention);
  assert.deepEqual(await h.flow.verify(TOKEN, command), attention);
  assert.equal(h.sessions.web.problem, 'part_outcome_unknown'); assert.equal(count(h, 'storage:write:web'), 1);
  assert.equal(count(h, 'storage:list:web'), 0); assert.equal(completeClaims(h).length, 0); noWebCompletion(h);
});

test('a denied fresh part claim uses LIST and never creates a local receipt or dispatches another part', async () => {
  const h = harness({mode: mode(), webPartAllowed: false});
  assert.equal((await h.flow.verify(TOKEN, command)).kind, 'ready');
  assert.equal(count(h, 'storage:write:web'), 0); assert.equal(count(h, 'storage:list:web'), 1);
  assert.equal(count(h, 'storage:complete:web'), 1); assert.equal(count(h, 'storage:read:web'), 1);
  const absent = harness({mode: mode(), webPartAllowed: false,
    listPart: session => session.kind === 'web' ? null : 'synthetic-etag'});
  assert.deepEqual(await absent.flow.verify(TOKEN, command), pending);
  assert.equal(count(absent, 'storage:write:web'), 0); noWebCompletion(absent);
});

test('an uncommitted lost complete claim recovers via fresh LIST, retaining the original single WEB dispatch', async () => {
  let claims = 0;
  const h = harness({mode: mode(), completeClaim: ({kind, commit}) => {
    if (kind === 'web' && ++claims === 1) throw Error('synthetic lost claim response before commit');
    return Response.json(commit());
  }});
  assert.deepEqual(await h.flow.verify(TOKEN, command), pending);
  assert.equal(count(h, 'storage:write:web'), 1); assert.equal(count(h, 'storage:list:web'), 0); noWebCompletion(h);
  assert.equal((await h.flow.verify(TOKEN, command)).kind, 'ready');
  assert.equal(count(h, 'storage:write:web'), 1); assert.equal(count(h, 'sanitize'), 1);
  assert.equal(count(h, 'storage:list:web'), 1); assert.equal(count(h, 'storage:complete:web'), 1);
  assert.equal(count(h, 'storage:read:source'), 2); assert.equal(count(h, 'storage:read:web'), 1);
});

test('a committed lost complete claim remains pending without taking over its once-only provider command', async () => {
  const h = harness({mode: mode(), completeClaim: ({kind, commit}) => {
    const value = commit(); if (kind === 'web') throw Error('synthetic committed claim response lost');
    return Response.json(value);
  }});
  assert.deepEqual(await h.flow.verify(TOKEN, command), pending); assert.equal(h.sessions.web.state, 'completing');
  assert.deepEqual(await h.flow.verify(TOKEN, command), pending);
  assert.equal(count(h, 'storage:write:web'), 1); assert.equal(count(h, 'storage:list:web'), 0);
  assert.equal(completeClaims(h).length, 1); noWebCompletion(h);
});

test('a refused once-only complete claim cannot be replaced by the local part receipt', async () => {
  const h = harness({mode: mode(), completeClaim: ({kind, commit}) => {
    const value = commit(); if (kind === 'web') value.complete_allowed = false; return Response.json(value);
  }});
  assert.deepEqual(await h.flow.verify(TOKEN, command), pending);
  assert.equal(completeClaims(h).length, 1); assert.equal(count(h, 'storage:write:web'), 1); noWebCompletion(h);
});

test('an unknown provider Complete outcome remains blocked and cannot be repaired by replaying the PUT receipt', async () => {
  const h = harness({mode: mode(), complete: async session => {
    if (session.kind === 'web') throw Error('synthetic complete acknowledgement lost'); return 'synthetic-etag';
  }});
  assert.deepEqual(await h.flow.verify(TOKEN, command), pending);
  assert.equal(h.sessions.web.problem, 'complete_outcome_unknown');
  assert.deepEqual(await h.flow.verify(TOKEN, command), attention);
  assert.equal(count(h, 'storage:write:web'), 1); assert.equal(count(h, 'storage:complete:web'), 1);
  assert.equal(count(h, 'storage:list:web'), 0); assert.equal(count(h, 'storage:read:web'), 0);
  assert.equal(count(h, 'rpc:' + ATOMIC_RPC), 0);
});

test('completion claim cannot rebind the fresh receipt to another upload, version, object, claim or byte intent', async () => {
  const changes = [
    s => ({...s, upload_id: 'other-upload'}), s => ({...s, storage_version: id(151)}),
    s => ({...s, object_id: id(152)}), s => ({...s, session_id: id(153)}),
    s => ({...s, part_key: id(154)}), s => ({...s, part_sign_epoch: s.part_sign_epoch + 1}),
    s => ({...s, expected_sha256: 'e'.repeat(64)}), s => ({...s, expected_bytes: s.expected_bytes + 1}),
    s => ({...s, part_etag: 'another-etag'}),
  ];
  for (const change of changes) {
    const h = harness({mode: mode(), completeClaim: ({kind, commit}) => {
      const value = commit(); if (kind === 'web') value.session = change(value.session); return Response.json(value);
    }});
    assert.deepEqual(await h.flow.verify(TOKEN, command), pending);
    assert.equal(count(h, 'storage:write:web'), 1); assert.equal(completeClaims(h).length, 1); noWebCompletion(h);
  }
});

test('completed-record mismatch cannot turn the acknowledged part into a different completed WEB object', async () => {
  for (const change of [s => ({...s, upload_id: 'other-upload'}), s => ({...s, storage_version: id(155)}),
    s => ({...s, part_etag: 'different-part-etag'})]) {
    const h = harness({mode: mode(), completedRecord: ({kind, commit}) => Response.json(kind === 'web' ? change(commit()) : commit())});
    assert.deepEqual(await h.flow.verify(TOKEN, command), pending);
    assert.equal(count(h, 'storage:complete:web'), 1); assert.equal(count(h, 'storage:read:web'), 0);
    assert.equal(count(h, 'rpc:' + ATOMIC_RPC), 0); assert.equal(h.sessions.web.problem, 'complete_outcome_unknown');
  }
});

test('full SOURCE and WEB length/hash/existence checks still gate ready after the LIST optimization', async () => {
  for (const options of [
    {sourceBytes: bytes => {bytes[0] ^= 1; return bytes;}},
    {webBytes: bytes => {bytes[0] ^= 1; return bytes;}},
    {webBytes: bytes => bytes.subarray(0, bytes.length - 1)},
    {webRead: () => new Response(null, {status: 404})},
  ]) {
    const h = harness({mode: mode(), ...options});
    assert.deepEqual(await h.flow.verify(TOKEN, command), pending);
    assert.equal(count(h, 'rpc:' + ATOMIC_RPC), 0); assert.equal(count(h, 'storage:list:web'), 0);
    if (options.sourceBytes) assert.equal(count(h, 'storage:write:web'), 0);
    else {assert.equal(count(h, 'storage:write:web'), 1); assert.equal(count(h, 'storage:read:web'), 1);}
  }
});

test('cancellation after acknowledged PUT prevents completion and later recovery still observes LIST', async () => {
  const controller = new AbortController(), h = harness({mode: mode()});
  const timing = stage => {if (stage === 'web_write') controller.abort();};
  assert.deepEqual(await h.flow.verify(TOKEN, command, controller.signal, timing), pending);
  assert.equal(completeClaims(h).length, 0); noWebCompletion(h);
  assert.equal((await h.flow.verify(TOKEN, command)).kind, 'ready');
  assert.equal(count(h, 'storage:list:web'), 1); assert.equal(count(h, 'storage:write:web'), 1);
});

test('live authorization rejection after PUT cannot use the receipt as completion authority', async () => {
  const h = harness({mode: mode(), completeClaim: ({kind, commit}) => kind === 'web'
    ? new Response(null, {status: 403}) : Response.json(commit())});
  await assert.rejects(h.flow.verify(TOKEN, command), error => error.code === 'unauthorized');
  assert.equal(count(h, 'storage:write:web'), 1); noWebCompletion(h);
});

test('mutable caller command, mode and transport result cannot relabel a captured receipt across awaits', async () => {
  let sharedReceipt, signalEntered, release;
  const entered = new Promise(resolve => {signalEntered = resolve;}), gate = new Promise(resolve => {release = resolve;});
  const options = mode(), input = {...command};
  const h = harness({mode: options, webPut: async ({session, acknowledgement}) => {
    assert.equal(Object.isFrozen(session), true);
    assert.throws(() => {session.upload_id = 'cannot-relabel';}, TypeError);
    sharedReceipt = {...acknowledgement}; signalEntered(); await gate; return sharedReceipt;
  }, completeClaim: ({kind, commit}) => {
    if (kind === 'web') {sharedReceipt.etag = 'changed-after-copy'; sharedReceipt.upload_id = 'changed-after-copy';}
    return Response.json(commit());
  }});
  const result = h.flow.verify(TOKEN, input); await entered;
  input.attemptId = id(159); input.expectedIdentityId = id(160); options.webPartReceipt = 'list-v1'; release();
  assert.equal((await result).kind, 'ready');
  assert.equal(count(h, 'storage:list:web'), 0); assert.equal(completeClaims(h)[0].body.p_part_etag, 'synthetic-etag');
  assert.equal(h.sessions.web.upload_id, 'synthetic-upload-web');
});

test('ready replay retains the same final receipt without another WEB PUT, LIST, complete or sanitizer', async () => {
  const h = harness({mode: mode()}), first = await h.flow.verify(TOKEN, command);
  assert.deepEqual(await h.flow.verify(TOKEN, command), first);
  assert.equal(count(h, 'storage:write:web'), 1); assert.equal(count(h, 'storage:list:web'), 0);
  assert.equal(count(h, 'sanitize'), 1); assert.equal(count(h, 'storage:complete:web'), 1);
  assert.equal(count(h, 'storage:read:web'), 1);
});

test('malformed final ready receipt is rejected even with an acknowledged part and verified WEB bytes', async () => {
  const h = harness({mode: mode(), atomic: ({sessions, receipt, commit}) => {
    commit(); return Response.json({session: sessions.web, receipt: {...receipt, web_bytes: receipt.web_bytes + 1}});
  }});
  assert.deepEqual(await h.flow.verify(TOKEN, command), pending);
  assert.equal(count(h, 'storage:read:web'), 1); assert.equal(count(h, 'rpc:' + ATOMIC_RPC), 1);
  assert.equal(count(h, 'storage:list:web'), 0);
});

test('the existing active-flow gate remains held during a WEB dispatch', async () => {
  let entered, release;
  const started = new Promise(resolve => {entered = resolve;}), gate = new Promise(resolve => {release = resolve;});
  const h = harness({mode: mode(), webPut: async ({acknowledgement}) => {entered(); await gate; return acknowledgement;}});
  const first = h.flow.verify(TOKEN, command); await started;
  assert.deepEqual(await h.flow.verify(TOKEN, command), pending); assert.equal(count(h, 'auth'), 1);
  release(); assert.equal((await first).kind, 'ready'); assert.equal(count(h, 'storage:write:web'), 1);
});
