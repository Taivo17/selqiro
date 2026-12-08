// Independent transport coverage: the pinned AWS SDK signs real loopback HTTP
// requests and parses the response headers/XML. No hosted provider is contacted.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const crypto = require('node:crypto');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => {
  module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: {
    target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.CommonJS, esModuleInterop: true,
  }, fileName: filename }).outputText, filename);
};
const { createMultipartS3Transport, copyWebPartReceipt } =
  require('../src/server/listing-publication/multipart/s3Transport.ts');
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const UUID = n => `81000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const invalid = error => error?.code === 'invalid_response';
const xml = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');
function webSession(bytes = Buffer.from('synthetic server WEB bytes')) {
  return { schema_version: 2, session_id: UUID(1), object_id: UUID(2), kind: 'web',
    attempt_id: UUID(3), slot_id: UUID(4), request_key: UUID(5),
    bucket_id: 'listing-publication-private', object_path: `v1/${UUID(3)}/${UUID(4)}/web-v1.webp`,
    expected_bytes: bytes.length, expected_sha256: hash(bytes), state: 'open',
    upload_id: 'opaque+/=part café&question?', storage_version: UUID(6),
    part_key: UUID(7), part_sign_epoch: 1796731200,
    complete_key: null, part_etag: null, storage_object_id: null,
    completed: false, verified: false, problem: null };
}
function acknowledge(response, value = '"MiXeD-opaque-part-ETag"', status = 200) {
  response.statusCode = status;
  if (value !== undefined) response.setHeader('eTaG', value);
  response.setHeader('Content-Length', '0');
  response.end();
}
async function localTransport(t, responder) {
  const requests = [], serverErrors = [], sockets = new Set();
  const server = http.createServer((request, response) => {
    const body = [];
    request.on('data', chunk => body.push(chunk));
    request.on('error', () => {});
    request.on('end', () => {
      const observed = { method: request.method, url: new URL(request.url, 'http://127.0.0.1'),
        headers: { ...request.headers }, bytes: Buffer.concat(body) };
      requests.push(observed);
      Promise.resolve().then(() => responder(observed, response, request)).catch(error => {
        serverErrors.push(error); response.destroy();
      });
    });
  });
  server.on('connection', socket => {
    sockets.add(socket); socket.once('close', () => sockets.delete(socket));
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject); server.listen(0, '127.0.0.1', resolve);
  });
  t.after(async () => {
    for (const socket of sockets) socket.destroy();
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    assert.deepEqual(serverErrors, [], 'loopback provider responder succeeded');
  });
  const origin = `http://127.0.0.1:${server.address().port}`;
  return { requests, transport: createMultipartS3Transport({ projectOrigin: origin,
    publicKey: 'synthetic-public', serviceKey: 'synthetic-service', s3Endpoint: origin + '/storage/v1/s3',
    s3Region: 'local', s3TenantId: 'synthetic-tenant', s3AccessKeyId: 'synthetic-server-access',
    s3SecretAccessKey: 'synthetic-server-secret', integrationScope: 'disposable-v2' }) };
}

test('WEB ACK real SDK: quoted mixed-case ETag survives PUT, LIST XML and Complete XML', { timeout: 10000 }, async t => {
  assert.equal(require('@aws-sdk/client-s3/package.json').version, '3.1070.0');
  const bytes = Buffer.from('synthetic immutable WEB payload'), session = webSession(bytes);
  let storedEtag;
  const { transport, requests } = await localTransport(t, (observed, response) => {
    assert.equal(observed.url.pathname, `/storage/v1/s3/${session.bucket_id}/${session.object_path}`);
    assert.equal(observed.url.searchParams.get('uploadId'), session.upload_id);
    assert.match(observed.headers.authorization, /^AWS4-HMAC-SHA256 Credential=synthetic-server-access\//);
    if (observed.method === 'PUT') {
      assert.deepEqual(observed.url.searchParams.getAll('partNumber'), ['1']);
      assert.equal(observed.headers['content-length'], String(bytes.length));
      assert.deepEqual(observed.bytes, bytes);
      storedEtag = `"MiXeD&${hash(observed.bytes).slice(0, 18).toUpperCase()}-opaque"`;
      acknowledge(response, storedEtag);
    } else if (observed.method === 'GET') {
      assert.equal(observed.url.searchParams.get('max-parts'), '2');
      response.setHeader('Content-Type', 'application/xml');
      response.end(`<ListPartsResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/">` +
        `<Bucket>${xml(session.bucket_id)}</Bucket><Key>${xml(session.object_path)}</Key>` +
        `<UploadId>${xml(session.upload_id)}</UploadId><IsTruncated>false</IsTruncated>` +
        `<Part><PartNumber>1</PartNumber><ETag>${xml(storedEtag)}</ETag></Part></ListPartsResult>`);
    } else {
      assert.equal(observed.method, 'POST');
      assert.ok(observed.bytes.toString().includes(`<ETag>${xml(storedEtag)}</ETag>`),
        'the exact acknowledged ETag reaches completion without unquoting or normalization');
      assert.ok(observed.bytes.toString().includes('<PartNumber>1</PartNumber>'));
      response.setHeader('Content-Type', 'application/xml');
      response.end(`<CompleteMultipartUploadResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/">` +
        `<Bucket>${xml(session.bucket_id)}</Bucket><Key>${xml(session.object_path)}</Key>` +
        `<ETag>${xml('"final-object-ETag"')}</ETag></CompleteMultipartUploadResult>`);
    }
  });
  const receipt = await transport.putWebPart(session, bytes);
  assert.equal(receipt.etag, storedEtag);
  assert.equal(receipt.etag, await transport.listOnePart(session),
    'the real SDK parses header and provider list representation identically');
  assert.ok(Object.isFrozen(receipt));
  assert.equal(receipt.part_number, 1);
  assert.equal(receipt.expected_sha256, hash(bytes));
  assert.deepEqual(copyWebPartReceipt(receipt, session), receipt);
  const completing = { ...session, state: 'completing', complete_key: UUID(8), part_etag: receipt.etag };
  assert.equal(await transport.complete(completing), '"final-object-ETag"');
  assert.deepEqual(requests.map(r => r.method), ['PUT', 'GET', 'POST']);
});

test('WEB ACK real SDK: unquoted opaque ETag remains unchanged', { timeout: 10000 }, async t => {
  const bytes = Buffer.from('opaque response'), session = webSession(bytes);
  const { transport, requests } = await localTransport(t, (_request, response) => acknowledge(response, 'AbCdE-Opaque-1'));
  assert.equal((await transport.putWebPart(session, bytes)).etag, 'AbCdE-Opaque-1');
  assert.equal(requests.length, 1);
});

for (const [label, value] of [['missing', undefined], ['empty', ''], ['control', '"bad\tETag"'], ['oversized', 'x'.repeat(257)]]) {
  test(`WEB ACK real SDK: ${label} ETag cannot become a receipt`, { timeout: 10000 }, async t => {
    const bytes = Buffer.from('malformed response'), session = webSession(bytes);
    const { transport, requests } = await localTransport(t, (_request, response) => {
      response.statusCode = 200;
      if (value !== undefined) response.setHeader('ETag', value);
      response.end();
    });
    await assert.rejects(transport.putWebPart(session, bytes), invalid);
    assert.equal(requests.length, 1, 'one write only; a bad ACK does not resend it');
  });
}

for (const status of [201, 202, 204, 403, 500, 503]) {
  test(`WEB ACK real SDK: HTTP ${status} refuses a receipt without retrying the write`, { timeout: 10000 }, async t => {
    const bytes = Buffer.from('non-success response'), session = webSession(bytes);
    const { transport, requests } = await localTransport(t, (_request, response) => acknowledge(response, '"apparently-valid"', status));
    await assert.rejects(transport.putWebPart(session, bytes), error => status < 300 ? invalid(error) : Boolean(error));
    assert.equal(requests.length, 1, 'maxAttempts:1 prevents automatic repeat UploadPart');
  });
}

test('WEB ACK real SDK: dropped response after receiving bytes has no invented receipt or retry', { timeout: 10000 }, async t => {
  const bytes = Buffer.from('write accepted but response lost'), session = webSession(bytes);
  const { transport, requests } = await localTransport(t, (observed, _response, request) => {
    assert.deepEqual(observed.bytes, bytes);
    request.socket.destroy();
  });
  await assert.rejects(transport.putWebPart(session, bytes));
  assert.equal(requests.length, 1);
  assert.equal(requests[0].method, 'PUT');
});

test('WEB ACK real SDK: cancellation before dispatch and while awaiting an ACK never supplies a receipt', { timeout: 10000 }, async t => {
  const bytes = Buffer.from('cancelled acknowledgement'), session = webSession(bytes);
  let received;
  const bodyReceived = new Promise(resolve => { received = resolve; });
  const { transport, requests } = await localTransport(t, (_observed, _response) => received());
  const before = new AbortController(); before.abort();
  await assert.rejects(transport.putWebPart(session, bytes, before.signal), error => error?.code === 'aborted');
  assert.equal(requests.length, 0);
  const during = new AbortController();
  const attempt = transport.putWebPart(session, bytes, during.signal);
  const rejected = assert.rejects(attempt, error => error?.name === 'AbortError' || error?.code === 'aborted');
  await bodyReceived;
  during.abort();
  await rejected;
  assert.equal(requests.length, 1);
});

test('WEB ACK real SDK: mutating caller session and buffer cannot relabel a dispatched receipt', { timeout: 10000 }, async t => {
  const bytes = Buffer.from('original bytes before asynchronous signing');
  const originalBytes = Buffer.from(bytes), session = webSession(bytes), originalSession = { ...session };
  const { transport, requests } = await localTransport(t, (_observed, response) => acknowledge(response));
  const pending = transport.putWebPart(session, bytes);
  bytes.fill(0x71);
  Object.assign(session, { session_id: UUID(91), object_id: UUID(92), attempt_id: UUID(93), slot_id: UUID(94),
    request_key: UUID(95), object_path: 'mutated/path', upload_id: 'mutated-upload', storage_version: UUID(96),
    part_key: UUID(97), part_sign_epoch: 1, expected_sha256: hash(bytes) });
  const receipt = await pending;
  assert.equal(requests.length, 1);
  assert.deepEqual(requests[0].bytes, originalBytes);
  assert.equal(requests[0].url.searchParams.get('uploadId'), originalSession.upload_id);
  assert.equal(requests[0].url.pathname, `/storage/v1/s3/${originalSession.bucket_id}/${originalSession.object_path}`);
  assert.deepEqual(copyWebPartReceipt(receipt, originalSession), receipt);
  assert.throws(() => copyWebPartReceipt(receipt, session), invalid);
  assert.equal(receipt.expected_sha256, hash(originalBytes));
  assert.throws(() => { receipt.etag = 'forged'; }, TypeError);
});

test('WEB ACK contract: every receipt binding is mandatory and immutable across copied responses', { timeout: 10000 }, async t => {
  const bytes = Buffer.from('strict receipt binding'), session = webSession(bytes);
  const { transport } = await localTransport(t, (_request, response) => acknowledge(response));
  const receipt = await transport.putWebPart(session, bytes);
  for (const key of Object.keys(receipt)) {
    const omitted = { ...receipt }; delete omitted[key];
    assert.throws(() => copyWebPartReceipt(omitted, session), invalid, `missing ${key}`);
    if (key !== 'etag') {
      const value = typeof receipt[key] === 'number' ? receipt[key] + 1 : 'other-' + receipt[key];
      assert.throws(() => copyWebPartReceipt({ ...receipt, [key]: value }, session), invalid, `different ${key}`);
    }
  }
  for (const bad of [null, [], { ...receipt, extra: true }, Object.assign(Object.create(null), receipt),
    Object.defineProperty({ ...receipt }, 'etag', { get() { throw new Error('must not call getter'); }, enumerable: true }),
    { ...receipt, [Symbol('hidden')]: true }]) {
    assert.throws(() => copyWebPartReceipt(bad, session), invalid);
  }
  for (const value of [undefined, null, '', '\n', '\x7f', 'bad\tETag', 'x'.repeat(257)]) {
    assert.throws(() => copyWebPartReceipt({ ...receipt, etag: value }, session), invalid);
  }
  const mutable = { ...receipt }, copied = copyWebPartReceipt(mutable, session);
  mutable.etag = 'changed-after-copy'; mutable.upload_id = 'foreign';
  assert.equal(copied.etag, receipt.etag);
  assert.equal(copied.upload_id, receipt.upload_id);
  assert.ok(Object.isFrozen(copied));
  assert.deepEqual(copyWebPartReceipt(receipt, { ...session, state: 'completing', complete_key: UUID(8), part_etag: receipt.etag }), receipt);
  assert.deepEqual(copyWebPartReceipt(receipt, { ...session, state: 'completed', complete_key: UUID(8),
    part_etag: receipt.etag, storage_object_id: UUID(9), completed: true }), receipt);
});

test('WEB ACK real SDK: wrong kind, incomplete grant and settled sessions fail before network', { timeout: 10000 }, async t => {
  const bytes = Buffer.from('pre-dispatch validation'), session = webSession(bytes);
  const { transport, requests } = await localTransport(t, (_request, response) => acknowledge(response));
  for (const changes of [{ kind: 'source' }, { state: 'creating' }, { state: 'completing' }, { state: 'completed' },
    { state: 'needs_attention' }, { completed: true }, { verified: true }, { problem: 'part_outcome_unknown' },
    { part_key: null }, { storage_version: null }, { upload_id: null }, { part_sign_epoch: null },
    { part_sign_epoch: 0 }, { expected_bytes: bytes.length + 1 }]) {
    await assert.rejects(transport.putWebPart({ ...session, ...changes }, bytes), invalid);
  }
  assert.equal(requests.length, 0);
});
