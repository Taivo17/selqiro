'use strict';
// Actual multipart flow and bounded HTTP parser; synthetic RPC/Storage/native edges.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(
  fs.readFileSync(filename, 'utf8'), {fileName: filename, compilerOptions: {
    target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.CommonJS, esModuleInterop: true,
  }}).outputText, filename);
const transports = require('../../src/server/listing-publication/multipart/s3Transport.ts');
const {createMultipartPublicationImages} = require('../../src/server/listing-publication/multipart/multipartPublicationImages.ts');
const {webHash} = require('../../src/server/listing-publication/web/webImageContract.ts');
const id = n => `71000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const command = Object.freeze({expectedUserId: id(1), expectedIdentityId: id(2), attemptId: id(3), slotId: id(4), requestKey: id(5)});
const ORIGIN = 'http://127.0.0.1:63111', TOKEN = 'synthetic-private-access-token';
const config = {projectOrigin: ORIGIN, publicKey: 'synthetic-public-key', serviceKey: 'synthetic-service-key',
  s3Endpoint: ORIGIN + '/storage/v1/s3', s3Region: 'local', s3TenantId: 'local-tenant',
  s3AccessKeyId: 'synthetic-access', s3SecretAccessKey: 'synthetic-secret', integrationScope: 'disposable-v2'};
const ATOMIC_RPC = 'record_listing_multipart_web_ready_v1';
const SOURCE_ATOMIC_RPC = 'record_listing_multipart_source_claim_v1';

function harness(options = {}) {
  const sourceBytes = Buffer.from('synthetic-private-source-bytes');
  const webBytes = Buffer.alloc(24); webBytes.write('RIFF'); webBytes.writeUInt32LE(16, 4); webBytes.write('WEBP', 8);
  const basePath = `v1/${command.attemptId}/${command.slotId}/`;
  const sessions = Object.fromEntries(['source', 'web'].map((kind, index) => [kind, {
    schema_version: 2, session_id: id(10 + index), object_id: id(20 + index), kind,
    attempt_id: command.attemptId, slot_id: command.slotId, request_key: command.requestKey,
    bucket_id: 'listing-publication-private', object_path: basePath + (kind === 'source' ? 'source.upload' : 'web-v1.webp'),
    expected_bytes: kind === 'source' ? sourceBytes.length : webBytes.length,
    expected_sha256: webHash(kind === 'source' ? sourceBytes : webBytes), state: 'open', upload_id: 'synthetic-upload-' + kind,
    storage_version: id(30 + index), part_key: id(40 + index), part_sign_epoch: Math.floor(Date.now() / 1000),
    complete_key: null, part_etag: null, storage_object_id: null, completed: false, verified: false, problem: null,
  }]));
  const binding = {schema_version: 1, actor_user_id: command.expectedUserId, identity_id: command.expectedIdentityId,
    attempt_id: command.attemptId, slot_id: command.slotId, job_id: id(50), request_key: command.requestKey,
    source_object_id: sessions.source.object_id, web_object_id: sessions.web.object_id,
    bucket_id: 'listing-publication-private', source_path: sessions.source.object_path, web_path: sessions.web.object_path,
    source_bytes: sourceBytes.length, source_sha256: webHash(sourceBytes)};
  const receipt = {schema_version: 1, receipt_id: id(60), job_id: binding.job_id, attempt_id: command.attemptId,
    slot_id: command.slotId, web_sha256: webHash(webBytes), web_bytes: webBytes.length, width: 2, height: 2,
    pipeline_version: 'listing-web-v1'};
  const state = {webState: 'unclaimed', intent: null, atomicAttempts: 0, sourceAtomicAttempts: 0};
  const calls = [], payloads = [];
  function finish(kind) {
    sessions[kind] = {...sessions[kind], state: 'completed', complete_key: id(kind === 'source' ? 70 : 71),
      part_etag: sessions[kind].part_etag ?? 'synthetic-etag', completed: true, storage_object_id: id(kind === 'source' ? 80 : 81)};
  }
  function claimSource() {
    const process = state.webState === 'unclaimed'; if (process) state.webState = 'processing';
    return {binding, state: state.webState, process_allowed: process, claim_id: process ? id(90) : null,
      process_before_epoch: Math.floor(Date.now() / 1000) + 120, intent: state.intent,
      receipt: state.webState === 'ready' ? receipt : null};
  }
  const s3 = {
    create: async () => {throw Error('Unexpected new multipart session');},
    listOnePart: async (session, signal) => {
      calls.push('storage:list:' + session.kind);
      return options.listPart ? options.listPart(session, signal) : options.partMissing ? null : 'synthetic-etag';
    },
    complete: async (session, signal) => {
      calls.push('storage:complete:' + session.kind);
      return options.complete ? options.complete(session, signal) : 'synthetic-etag';
    },
    putWebPart: async (session, bytes, signal) => {
      calls.push('storage:write:web'); assert.equal(session.kind, 'web'); assert.deepEqual(bytes, webBytes);
      const acknowledgement = Object.freeze({schema_version: 1, kind: 'web', session_id: session.session_id,
        object_id: session.object_id, attempt_id: session.attempt_id, slot_id: session.slot_id, request_key: session.request_key,
        bucket_id: session.bucket_id, object_path: session.object_path, upload_id: session.upload_id,
        storage_version: session.storage_version, part_key: session.part_key, part_sign_epoch: session.part_sign_epoch,
        part_number: 1, expected_bytes: session.expected_bytes, expected_sha256: session.expected_sha256,
        etag: options.webPartEtag ?? 'synthetic-etag'});
      return options.webPut ? options.webPut({session, bytes, signal, acknowledgement}) : acknowledgement;
    },
    presignSourcePart: async session => {
      calls.push('storage:sign:source'); return {url: ORIGIN + '/synthetic-signed-source',
        headers: {'content-type': 'application/octet-stream'}, expiresAt: 9999999999999,
        expectedBytes: session.expected_bytes, sha256: session.expected_sha256};
    },
    abort: async () => {throw Error('Unexpected cleanup');},
  };
  const fetcher = async (url, init) => {
    assert.equal(new URL(url).origin, ORIGIN);
    const pathname = new URL(url).pathname;
    if (pathname === '/auth/v1/user') {
      calls.push('auth'); assert.equal(init.headers.get('authorization'), 'Bearer ' + TOKEN);
      return Response.json({id: options.actorMismatch ? id(99) : command.expectedUserId});
    }
    assert.equal(init.headers.get('authorization'), 'Bearer ' + config.serviceKey);
    if (pathname.startsWith('/storage/v1/object/authenticated/')) {
      const kind = pathname.endsWith('/source.upload') ? 'source' : 'web'; calls.push('storage:read:' + kind);
      assert.equal(init.method, 'GET'); assert.equal(init.headers.get('range'), null);
      assert.equal(init.headers.get('accept-encoding'), 'identity'); assert.equal(init.cache, 'no-store');
      const originalBytes = kind === 'source' ? sourceBytes : webBytes;
      let bytes = Buffer.from(originalBytes);
      if (kind === 'source' && options.sourceBytes) bytes = options.sourceBytes(bytes);
      if (kind === 'source' && options.sourceRead) return options.sourceRead(bytes, init);
      if (kind === 'web' && options.webBytes) bytes = options.webBytes(bytes);
      if (kind === 'web' && options.webRead) return options.webRead(bytes, init);
      return new Response(bytes, {headers: {'content-length': String(bytes.length),
        'content-type': kind === 'source' ? 'application/octet-stream' : 'image/webp'}});
    }
    const name = pathname.split('/').at(-1), body = JSON.parse(init.body);
    calls.push('rpc:' + name + (body.p_kind ? ':' + body.p_kind : '')); payloads.push({name, body});
    const kind = body.p_kind;
    if (body.p_expected_user_id !== undefined) {
      assert.equal(body.p_expected_user_id, command.expectedUserId);
      assert.equal(body.p_expected_identity_id, command.expectedIdentityId);
      assert.equal(body.p_attempt_id, command.attemptId); assert.equal(body.p_slot_id, command.slotId);
    }
    if (body.p_request_key !== undefined) assert.equal(body.p_request_key, command.requestKey);
    if (name === 'get_listing_multipart_v2') return Response.json(sessions[kind]);
    if (name === 'reserve_listing_multipart_v2') return Response.json({session: sessions[kind], create_allowed: false, create_key: null});
    if (name === 'claim_listing_multipart_part_v2') return Response.json({session: sessions[kind],
      part_allowed: kind === 'web' && options.webPartAllowed !== undefined ? options.webPartAllowed : true});
    if (name === 'claim_listing_multipart_complete_v2') {
      const commit = () => {
        sessions[kind] = {...sessions[kind], state: 'completing', complete_key: id(kind === 'source' ? 70 : 71), part_etag: body.p_part_etag};
        return {session: sessions[kind], complete_allowed: true};
      };
      if (options.completeClaim) return options.completeClaim({body, kind, sessions, commit, signal: init.signal});
      return Response.json(commit());
    }
    if (name === 'record_listing_multipart_completed_v2') {
      const k = body.p_object_id === sessions.source.object_id ? 'source' : 'web';
      assert.equal(body.p_complete_key, sessions[k].complete_key);
      const commit = () => {finish(k); return sessions[k];};
      if (options.completedRecord) return options.completedRecord({body, kind: k, sessions, commit, signal: init.signal});
      return Response.json(commit());
    }
    if (name === 'record_listing_multipart_verified_v2') {
      assert.equal(body.p_observed_sha256, sessions[kind].expected_sha256);
      assert.equal(body.p_observed_bytes, sessions[kind].expected_bytes);
      sessions[kind] = {...sessions[kind], verified: true}; return Response.json(sessions[kind]);
    }
    if (name === 'claim_listing_web_image_v1') {
      if (options.legacyClaim) return options.legacyClaim();
      return Response.json(claimSource());
    }
    if (name === SOURCE_ATOMIC_RPC) {
      state.sourceAtomicAttempts++;
      assert.equal(body.p_observed_sha256, webHash(sourceBytes)); assert.equal(body.p_observed_bytes, sourceBytes.length);
      assert.equal(sessions.source.completed, true);
      const commit = () => {sessions.source = {...sessions.source, verified: true}; return {session: sessions.source, claim: claimSource()};};
      if (options.sourceAtomic) return options.sourceAtomic({body, state, sessions, binding, receipt, commit, signal: init.signal});
      return Response.json(commit());
    }
    if (name === 'prepare_listing_web_write_v1') {
      state.intent = body.p_intent; state.webState = 'prepared';
      return Response.json({binding, intent: state.intent, write_allowed: true, write_before_epoch: Math.floor(Date.now() / 1000) + 30});
    }
    if (name === 'record_listing_web_ready_v1') {
      if (options.legacyReady) return options.legacyReady();
      state.webState = 'ready'; return Response.json({receipt});
    }
    if (name === ATOMIC_RPC) {
      state.atomicAttempts++;
      assert.equal(body.p_job_id, binding.job_id); assert.equal(body.p_observed_sha256, webHash(webBytes));
      assert.equal(body.p_observed_bytes, webBytes.length); assert.equal(sessions.web.completed, true);
      const commit = () => {sessions.web = {...sessions.web, verified: true}; state.webState = 'ready';};
      if (options.atomic) return options.atomic({body, state, sessions, receipt, commit, signal: init.signal});
      commit(); return Response.json({session: sessions.web, receipt});
    }
    if (name === 'record_listing_multipart_problem_v2') {
      const k = body.p_object_id === sessions.source.object_id ? 'source' : 'web';
      sessions[k] = {...sessions[k], problem: body.p_problem}; return Response.json(sessions[k]);
    }
    throw Error('Unexpected synthetic RPC ' + name);
  };
  const sanitizer = async bytes => {
    calls.push('sanitize'); assert.deepEqual(bytes, sourceBytes);
    if (options.sanitize) return options.sanitize(bytes);
    return {buffer: webBytes, contentType: 'image/webp', byteLength: webBytes.length, width: 2, height: 2,
      sha256: webHash(webBytes), sourceSha256: webHash(sourceBytes), sourceByteLength: sourceBytes.length,
      sourceFormat: 'jpeg', pipelineVersion: 'listing-web-v1', engine: {sharp: '0.35.5', libvips: '8.18.2'}};
  };
  function createFlow(mode) {
    const original = transports.createMultipartS3Transport;
    try {
      transports.createMultipartS3Transport = () => s3;
      return createMultipartPublicationImages(config, sanitizer, fetcher, mode);
    } finally {transports.createMultipartS3Transport = original;}
  }
  return {flow: createFlow(options.mode), createFlow, calls, payloads, receipt, sessions, state, binding, sourceBytes, webBytes, finish};
}
module.exports = {harness, command, TOKEN, ATOMIC_RPC, SOURCE_ATOMIC_RPC, id};
