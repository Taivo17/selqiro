'use strict';
// Real public adapter and managed handler, real WebP bytes, synthetic transport.
// These tests prove origin policy; no local test simulates the Vercel edge cache.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), ts = require('typescript'), sharp = require('sharp');
const { createHash } = require('node:crypto');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: { target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
}).outputText, filename);
const { publicMediaRoute } = require('../../src/server/listing-publication/final/publicMediaRoute.ts');
const { createManagedMediaHandler } = require('../../src/server/listing-publication/final/serveListingMedia.ts');
const { makeFixedMediaVariant } = require('../../src/server/listing-publication/web/fixedMediaVariant.ts');

const A = '11000000-0000-4000-8000-000000000001', SLOT = '12000000-0000-4000-8000-000000000002';
const U = '13000000-0000-4000-8000-000000000003', I = '14000000-0000-4000-8000-000000000004';
const INSTANCE = '15000000-0000-4000-8000-000000000005';
const REF = 'vyjletlmwoiwxsnsunlm', API = `https://${REF}.supabase.co`, APP = 'https://selqiro.vercel.app';
const digest = value => createHash('sha256').update(value).digest('hex');
const domains = [['listing', 'listing'], ['horse_offer', 'horse'], ['service', 'service']];
const deferred = () => { let resolve; const promise = new Promise(done => { resolve = done; }); return { promise, resolve }; };
const jwt = role => [JSON.stringify({ alg: 'HS256', typ: 'JWT' }), JSON.stringify({ ref: REF, role,
  exp: Math.floor(Date.now() / 1000) + 3600 }), 'synthetic-signature'].map(value => Buffer.from(value).toString('base64url')).join('.');
const env = { NODE_ENV: 'production', VERCEL: '1', VERCEL_ENV: 'production', VERCEL_URL: 'synthetic-deployment.vercel.app',
  SELQIRO_V2_APP_ORIGIN: APP, SELQIRO_V2_HOSTED_PORTAL: 'v1', NEXT_PUBLIC_SELQIRO_V2_HOSTED_PORTAL: 'v1',
  SELQIRO_V2_HOSTED_PREVIEW: undefined, NEXT_PUBLIC_SELQIRO_V2_HOSTED_PREVIEW: undefined,
  SELQIRO_V2_LOCAL_INTEGRATION: undefined, NEXT_PUBLIC_SELQIRO_V2_LOCAL_INTEGRATION: undefined,
  SELQIRO_V2_HOSTED_PROJECT_REF: REF, SELQIRO_V2_HOSTED_INSTANCE_ID: INSTANCE, SELQIRO_V2_HOSTED_REGION: 'eu-central-1',
  NEXT_PUBLIC_SUPABASE_URL: API, NEXT_PUBLIC_SUPABASE_ANON_KEY: jwt('anon'), SUPABASE_SERVICE_ROLE_KEY: jwt('service_role'),
  SELQIRO_V2_S3_ACCESS_KEY_ID: 'synthetic-access', SELQIRO_V2_S3_SECRET_ACCESS_KEY: 'synthetic-secret' };
const before = Object.fromEntries(Object.keys(env).map(key => [key, process.env[key]]));
let source, binding, expected;
test.before(async () => {
  for (const [key, value] of Object.entries(env)) { if (value === undefined) delete process.env[key]; else process.env[key] = value; }
  source = await sharp({ create: { width: 1280, height: 960, channels: 3, background: '#3478a6' } }).webp({ quality: 90 }).toBuffer();
  binding = { schema_version: 1, attempt_id: A, ordinal: 0, bucket_id: 'listing-publication-private',
    object_path: `v1/${A}/${SLOT}/web-v1.webp`, sha256: digest(source), bytes: source.length };
  expected = { canonical: source, thumbnail: await makeFixedMediaVariant(source, 'thumbnail'), card: await makeFixedMediaVariant(source, 'card') };
});
test.after(() => {
  for (const [key, value] of Object.entries(before)) { if (value === undefined) delete process.env[key]; else process.env[key] = value; }
});
const marker = () => ({ schema_version: 1, scope: 'hosted-preview-v1', storage_contract: 'supabase-s3-session-v1',
  cleanup_mode: 'held', project_ref: REF, release_id: 'listing-publication-hosted-preview-v1', instance_id: INSTANCE,
  enabled: true, actor_user_id: null, actor_allowed: false });
function fixture(initialMode = 'ok', onObject) {
  const calls = [], failures = [];
  let mode = initialMode, bindingReads = 0;
  const fetcher = async (url, init) => {
    calls.push({ url, init }); assert.equal(init.cache, 'no-store'); assert.equal(init.redirect, 'error');
    if (url.endsWith('get_selqiro_hosted_preview_readiness_v1')) {
      return mode === 'readiness' ? Response.json({ code: 'P0001' }, { status: 503 }) : Response.json(marker());
    }
    if (url.includes('/rest/v1/rpc/')) {
      bindingReads++;
      if (mode === 'binding-error') return Response.json({ code: 'P0001' }, { status: 503 });
      if (mode === 'absent' || mode === 'withdrawn' && bindingReads % 2 === 0) return Response.json(null);
      if (mode === 'changed' && bindingReads % 2 === 0) return Response.json({ ...binding, sha256: 'ab'.repeat(32) });
      return Response.json(binding);
    }
    assert.ok(url.includes('/storage/v1/object/authenticated/'));
    if (onObject) await onObject();
    if (mode === 'object-error') return Response.json({ error: 'synthetic' }, { status: 503 });
    return new Response(mode === 'integrity' ? Buffer.alloc(source.length) : source, { headers: { 'content-type': 'image/webp' } });
  };
  return { calls, failures, fetcher, mode(value) { mode = value; },
    request(kind = 'service', variant, extraHeaders = {}, params = { attemptId: A, ordinal: '0' }) {
      const path = domains.find(([name]) => name === kind)[1];
      const query = variant === undefined ? '' : `?variant=${variant}`;
      return publicMediaRoute(kind, new Request(`${APP}/api/v2/${path}-media/${A}/0${query}`,
        { headers: { host: new URL(APP).host, ...extraHeaders } }), { params: Promise.resolve(params) }, fetcher, event => failures.push(event));
    } };
}
function shared(response) {
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'image/webp');
  assert.equal(response.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
  assert.equal(response.headers.get('vercel-cdn-cache-control'), 'public, max-age=300, must-revalidate');
  assert.equal(response.headers.get('cdn-cache-control'), null);
  assert.equal(response.headers.get('set-cookie'), null);
  assert.equal(response.headers.get('vary'), null);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('cross-origin-resource-policy'), 'same-origin');
}
function privateResponse(response, status) {
  assert.equal(response.status, status);
  assert.match(response.headers.get('cache-control'), /^private, no-store(?:, max-age=0)?$/);
  assert.equal(response.headers.get('vercel-cdn-cache-control'), null);
  assert.equal(response.headers.get('cdn-cache-control'), null);
}

test('public adapters share only verified WebP success for five minutes without changing any media bytes', async () => {
  for (const [kind] of domains) {
    const f = fixture();
    for (const variant of [undefined, 'thumbnail', 'card']) {
      const response = await f.request(kind, variant);
      shared(response);
      assert.deepEqual(Buffer.from(await response.arrayBuffer()), Buffer.from(expected[variant ?? 'canonical']));
    }
    assert.equal(f.calls.filter(call => call.url.endsWith('get_selqiro_hosted_preview_readiness_v1')).length, 3);
    assert.equal(f.calls.filter(call => /get_public_.+_media_binding_v1$/.test(call.url)).length, 6);
    assert.equal(f.calls.filter(call => call.url.includes('/storage/')).length, 1);
  }
});

test('public adapter bytes and origin authorization are independent of viewer headers', async () => {
  const f = fixture();
  for (const headers of [{}, { cookie: 'viewer=synthetic-private', authorization: 'Bearer synthetic-viewer',
    'x-selqiro-user': U, 'x-selqiro-identity': I }]) {
    const response = await f.request('service', 'thumbnail', headers);
    shared(response); assert.deepEqual(Buffer.from(await response.arrayBuffer()), Buffer.from(expected.thumbnail));
  }
  for (const { url, init } of f.calls) {
    const headers = new Headers(init.headers);
    assert.equal(headers.get('cookie'), null);
    assert.equal(headers.get('authorization'), `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`);
    assert.equal(headers.get('x-selqiro-user'), null); assert.equal(headers.get('x-selqiro-identity'), null);
    if (url.endsWith('get_public_service_media_binding_v1')) {
      assert.deepEqual(JSON.parse(init.body), { p_attempt_id: A, p_ordinal: 0 });
    }
  }
  // Vercel independently declines shared caching for requests with Authorization.
});

test('invalid inputs, wrong hosts and missing configuration never acquire shared cache headers', async () => {
  const f = fixture();
  for (const [params, variant, headers, status] of [
    [{ attemptId: 'invalid', ordinal: '0' }, undefined, {}, 404],
    [{ attemptId: A, ordinal: '10' }, undefined, {}, 404],
    [{ attemptId: A, ordinal: '0' }, 'original', {}, 400],
    [{ attemptId: A, ordinal: '0' }, undefined, { host: 'untrusted.invalid' }, 403],
  ]) {
    const response = await f.request('service', variant, headers, params);
    privateResponse(response, status); assert.equal((await response.arrayBuffer()).byteLength, 0);
  }
  try {
    delete process.env.SELQIRO_V2_HOSTED_PORTAL; delete process.env.NEXT_PUBLIC_SELQIRO_V2_HOSTED_PORTAL;
    const response = await f.request(); privateResponse(response, 404);
    assert.equal((await response.arrayBuffer()).byteLength, 0);
  } finally {
    process.env.SELQIRO_V2_HOSTED_PORTAL = 'v1'; process.env.NEXT_PUBLIC_SELQIRO_V2_HOSTED_PORTAL = 'v1';
  }
  assert.equal(f.calls.length, 0);
});

test('readiness, authorization, byte integrity and binding-race failures remain empty and private', async () => {
  for (const [mode, status] of [['readiness', 503], ['absent', 404], ['binding-error', 503],
    ['object-error', 503], ['integrity', 503], ['withdrawn', 404], ['changed', 503]]) {
    const f = fixture(mode), response = await f.request('service', 'card');
    privateResponse(response, status); assert.equal((await response.arrayBuffer()).byteLength, 0, mode);
  }
  const entered = deferred(), resume = deferred();
  const f = fixture('ok', async () => { entered.resolve(); await resume.promise; });
  const pending = f.request('service', 'thumbnail');
  await entered.promise; f.mode('absent'); resume.resolve();
  const response = await pending;
  privateResponse(response, 404); assert.equal((await response.arrayBuffer()).byteLength, 0);
  assert.equal(f.calls.filter(call => call.url.endsWith('get_public_service_media_binding_v1')).length, 2);
});

test('managed owner and direct-handler responses remain private and byte-identical across domains', async () => {
  const owner = { userId: U, identityId: I, accessToken: 'synthetic-owner', publicKey: 'synthetic-public' };
  for (const [kind] of domains) {
    for (const audience of [undefined, owner]) {
      const f = fixture(), handler = createManagedMediaHandler(kind,
        { projectOrigin: API, serviceKey: env.SUPABASE_SERVICE_ROLE_KEY }, f.fetcher, audience);
      const response = await handler(A, '0');
      privateResponse(response, 200); assert.deepEqual(Buffer.from(await response.arrayBuffer()), source);
      if (audience) {
        const reads = f.calls.filter(call => call.url.includes('/rest/v1/rpc/'));
        assert.equal(reads.length, 2);
        for (const { url, init } of reads) {
          assert.match(url, /get_my_(?:listing|horse|service)_media_binding_v[12]$/);
          assert.equal(new Headers(init.headers).get('authorization'), 'Bearer synthetic-owner');
          assert.deepEqual(JSON.parse(init.body), { p_attempt_id: A, p_ordinal: 0,
            p_expected_user_id: U, p_expected_identity_id: I });
        }
      }
    }
  }
});
