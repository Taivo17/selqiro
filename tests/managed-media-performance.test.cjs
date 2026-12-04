'use strict';
// Real media/readiness boundaries with synthetic network bytes; no live I/O.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), ts = require('typescript'), { createHash } = require('node:crypto');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: { target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
}).outputText, filename);
const { createVerifiedWebByteCache, verifiedWebByteCache, VERIFIED_WEB_CACHE_LIMITS } = require('../src/server/listing-publication/web/verifiedWebByteCache.ts');
const { createManagedMediaHandler } = require('../src/server/listing-publication/final/serveListingMedia.ts');
const { createInFlightReadGroup } = require('../src/server/listing-publication/journey/inFlightRead.ts');
const { hostedPreviewConfig } = require('../src/server/listing-publication/journey/hostedPreviewConfig.ts');
const { assertHostedPreviewReadContract, assertHostedPreviewReady } = require('../src/server/listing-publication/journey/hostedPreviewReadiness.ts');
const { publicMediaRoute } = require('../src/server/listing-publication/final/publicMediaRoute.ts');
const A = '11000000-0000-4000-8000-000000000001', SLOT = '12000000-0000-4000-8000-000000000002';
const U = '13000000-0000-4000-8000-000000000003', I = '14000000-0000-4000-8000-000000000004';
const INSTANCE = '15000000-0000-4000-8000-000000000005';
const REF = 'vyjletlmwoiwxsnsunlm', API = `https://${REF}.supabase.co`, APP = 'https://selqiro.vercel.app';
const bytes = Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA', 'base64');
const hash = value => createHash('sha256').update(value).digest('hex');
const binding = { schema_version: 1, attempt_id: A, ordinal: 0, bucket_id: 'listing-publication-private',
  object_path: `v1/${A}/${SLOT}/web-v1.webp`, sha256: hash(bytes), bytes: bytes.length };
const identity = (patch = {}) => ({ projectOrigin: API, kind: 'service', audience: 'public', bucket: binding.bucket_id,
  path: binding.object_path, sha256: binding.sha256, bytes: binding.bytes, ...patch });
const config = { projectOrigin: API, serviceKey: 'synthetic-server-key' };
const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };
const tick = async () => { await Promise.resolve(); await Promise.resolve(); };

test('only length/hash-verified immutable bytes enter the private cache; both directions are copied', () => {
  const cache = createVerifiedWebByteCache();
  assert.equal(cache.verifyAndStore(identity(), Buffer.alloc(bytes.length)), false);
  assert.equal(cache.verifyAndStore(identity(), bytes.subarray(1)), false);
  assert.equal(cache.verifyAndStore(identity({ path: `v1/${A}/${SLOT}/source.upload` }), bytes), false);
  assert.equal(cache.verifyAndStore(identity({ path: binding.object_path + '\n' }), bytes), false);
  assert.deepEqual(cache.size(), { entries: 0, bytes: 0 });
  const source = Buffer.from(bytes);
  assert.equal(cache.verifyAndStore(identity(), source), true); source.fill(0);
  const first = cache.get(identity()); assert.deepEqual(Buffer.from(first), bytes); first.fill(0);
  assert.deepEqual(Buffer.from(cache.get(identity())), bytes);
  for (const patch of [{ projectOrigin: 'https://abcdefghijklmnopqrst.supabase.co' }, { kind: 'listing' },
    { kind: 'horse_offer' }, { audience: 'owner' }, { path: `v1/${A}/${I}/web-v1.webp` },
    { sha256: 'ab'.repeat(32) }, { bytes: bytes.length + 1 }, { bucket: 'other' }]) {
    assert.equal(cache.get(identity(patch)), null, JSON.stringify(patch));
  }
  const one = async () => Response.json(null), two = async () => Response.json(null);
  assert.equal(verifiedWebByteCache(one), verifiedWebByteCache(one));
  assert.notEqual(verifiedWebByteCache(one), verifiedWebByteCache(two));
});

test('private byte reuse has hard entry/byte caps, LRU eviction and a fixed non-sliding expiry', () => {
  let time = 0;
  const cache = createVerifiedWebByteCache({ maxEntries: 2, maxBytes: bytes.length * 2, ttlMs: 10, now: () => time });
  const second = identity({ path: `v1/${A}/${I}/web-v1.webp` }), third = identity({ path: `v1/${A}/${U}/web-v1.webp` });
  cache.verifyAndStore(identity(), bytes); cache.verifyAndStore(second, bytes);
  time = 4; assert.ok(cache.get(identity()));
  cache.verifyAndStore(third, bytes);
  assert.equal(cache.get(second), null); assert.ok(cache.get(identity())); assert.ok(cache.get(third));
  assert.deepEqual(cache.size(), { entries: 2, bytes: bytes.length * 2 });
  time = 10; assert.equal(cache.get(identity()), null, 'Hits do not postpone the original expiry');
  assert.deepEqual(cache.size(), { entries: 1, bytes: bytes.length });
  time = 14; assert.equal(cache.get(third), null); assert.deepEqual(cache.size(), { entries: 0, bytes: 0 });
  const tiny = createVerifiedWebByteCache({ maxBytes: bytes.length - 1 });
  assert.equal(tiny.verifyAndStore(identity(), bytes), true, 'Valid bytes remain usable when not retained');
  assert.deepEqual(tiny.size(), { entries: 0, bytes: 0 });
  time = 20; cache.verifyAndStore(identity(), bytes); time = 19;
  assert.equal(cache.get(identity()), null, 'A backwards clock clears retained entries');
  for (const bad of [{ maxBytes: VERIFIED_WEB_CACHE_LIMITS.bytes + 1 }, { maxEntries: 65 }, { ttlMs: 120001 }, { ttlMs: 0 }]) {
    assert.throws(() => createVerifiedWebByteCache(bad));
  }
});

function mediaFixture() {
  const calls = [], failures = [], cache = createVerifiedWebByteCache();
  let mode = 'ok', reads = 0;
  const fetcher = async (url, init) => {
    calls.push(url); assert.equal(init.cache, 'no-store'); assert.equal(init.redirect, 'error');
    if (url.includes('/rest/v1/rpc/')) {
      reads += 1;
      if (mode === 'absent' || mode === 'revoked' && reads % 2 === 0) return Response.json(null);
      if (mode === 'changed' && reads % 2 === 0) return Response.json({ ...binding, sha256: 'ab'.repeat(32) });
      return Response.json(binding);
    }
    return new Response(mode === 'bad-hash' ? Buffer.alloc(bytes.length) : bytes, { headers: { 'content-type': 'image/webp' } });
  };
  return { calls, failures, cache, fetcher, mode(value) { mode = value; reads = 0; },
    handler(kind = 'service', owner) { return createManagedMediaHandler(kind, config, fetcher, owner, event => failures.push(event), { cache }); } };
}

test('warm images skip Storage only; current binding and the post-read recheck remain mandatory', async () => {
  const f = mediaFixture(), handle = f.handler();
  const first = await handle(A, '0'); assert.equal(first.status, 200); assert.deepEqual(Buffer.from(await first.arrayBuffer()), bytes);
  assert.equal(f.calls.length, 3); assert.match(first.headers.get('server-timing'), /media_cache;desc="miss"/);
  const second = await handle(A, '0'); assert.equal(second.status, 200); assert.equal(f.calls.length, 5);
  assert.deepEqual(Buffer.from(await second.arrayBuffer()), bytes);
  assert.match(second.headers.get('server-timing'), /media_cache;desc="hit"/);
  assert.match(second.headers.get('cache-control'), /private, no-store/);
  assert.equal(f.calls.filter(url => url.includes('/storage/')).length, 1);
  for (const [mode, status, count] of [['absent', 404, 1], ['revoked', 404, 2], ['changed', 503, 2]]) {
    f.mode(mode); const before = f.calls.length;
    const response = await handle(A, '0'); assert.equal(response.status, status, mode);
    assert.equal((await response.arrayBuffer()).byteLength, 0, 'No cached bytes escape a denied/changed binding');
    assert.equal(f.calls.length - before, count);
  }
});

test('service/listing/horse and public/owner requests do not borrow each other’s cache entries', async () => {
  const f = mediaFixture(), owner = { userId: U, identityId: I, accessToken: 'owner-token', publicKey: 'public-key' };
  for (const kind of ['service', 'listing', 'horse_offer']) for (const audience of [undefined, owner]) {
    const handler = f.handler(kind, audience), before = f.calls.filter(url => url.includes('/storage/')).length;
    assert.equal((await handler(A, '0')).status, 200);
    assert.equal(f.calls.filter(url => url.includes('/storage/')).length, before + 1);
    assert.equal((await handler(A, '0')).status, 200);
    assert.equal(f.calls.filter(url => url.includes('/storage/')).length, before + 1);
  }
  assert.equal(f.cache.size().entries, 6);
});

test('unverified bytes never seed future success and abort never serves warmed bytes', async () => {
  const f = mediaFixture(), handle = f.handler();
  f.mode('bad-hash'); assert.equal((await handle(A, '0')).status, 503); assert.equal(f.cache.size().entries, 0);
  f.mode('ok'); assert.equal((await handle(A, '0')).status, 200);
  const before = f.calls.length, controller = new AbortController(); controller.abort();
  const denied = await handle(A, '0', controller.signal);
  assert.equal(denied.status, 503); assert.equal((await denied.arrayBuffer()).byteLength, 0);
  assert.equal(f.calls.length, before);
  assert.equal(f.calls.filter(url => url.includes('/storage/')).length, 2);
});

test('bounded structured RPC diagnostics expose only finite SQLSTATE and transport fields, without retry', async () => {
  for (const code of ['55P03', 'PGRST003', '55P03 secret-path']) {
    const failures = []; let calls = 0;
    const handle = createManagedMediaHandler('service', config, async () => {
      calls += 1; return Response.json({ code, message: 'SECRET TOKEN /private/path', details: U }, { status: 500 });
    }, undefined, event => failures.push(event));
    const response = await handle(A, '0'); assert.equal(response.status, 503); assert.equal(calls, 1);
    assert.equal(response.headers.get('x-selqiro-media-stage'), 'binding_request');
    assert.equal(failures[0].databaseCode, code.includes(' ') ? undefined : code);
    assert.ok(Number.isInteger(failures[0].elapsedMs));
    const serialized = JSON.stringify(failures) + JSON.stringify([...response.headers]);
    for (const secret of ['SECRET', 'TOKEN', '/private/path', U, A, config.serviceKey]) assert.equal(serialized.includes(secret), false);
    assert.deepEqual(Object.keys(failures[0]).sort(), ['elapsedMs', 'stage', 'status', ...code.includes(' ') ? [] : ['databaseCode']].sort());
  }
  let calls = 0; const failures = [];
  const huge = createManagedMediaHandler('service', config, async () => {
    calls += 1; return Response.json({ code: '55P03', message: 'x'.repeat(5000) }, { status: 500 });
  }, undefined, event => failures.push(event));
  assert.equal((await huge(A, '0')).status, 503); assert.equal(calls, 1);
  assert.equal(failures[0].databaseCode, undefined); assert.equal(failures[0].transportCode, 'invalid_response');
});

test('overlapping readiness reads share work; cancelling one caller cannot cancel another', async () => {
  const read = createInFlightReadGroup(), work = [], operation = signal => {
    const job = deferred(); work.push({ ...job, signal }); return job.promise;
  };
  const one = new AbortController(), two = new AbortController();
  const first = read('same', operation, one.signal), second = read('same', operation, two.signal);
  await tick(); assert.equal(work.length, 1);
  one.abort(); await assert.rejects(first, /read_aborted/); assert.equal(work[0].signal.aborted, false);
  work[0].resolve(); await second;
  const later = read('same', operation); await tick(); assert.equal(work.length, 2, 'Completed success is not cached');
  work[1].resolve(); await later;
});

test('read groups bound retained keys/waiters, do not cache failures, and discard abandoned work', async () => {
  const read = createInFlightReadGroup(1, 2), work = [], operation = signal => {
    const job = deferred(); work.push({ ...job, signal }); return job.promise;
  };
  const requests = [read('a', operation), read('a', operation), read('a', operation), read('b', operation), read('b', operation)];
  await tick(); assert.equal(work.length, 4, 'Only the first two A callers share; overflows are not retained/queued');
  work.forEach(job => job.resolve()); await Promise.all(requests);
  const controller = new AbortController(), abandoned = read('a', operation, controller.signal);
  await tick(); const old = work[4]; controller.abort(); await assert.rejects(abandoned); assert.equal(old.signal.aborted, true);
  const fresh = read('a', operation); await tick(); assert.equal(work.length, 6);
  old.resolve(); await tick();
  const joined = read('a', operation); await tick(); assert.equal(work.length, 6, 'Late old completion cannot remove the new pending entry');
  work[5].reject(new Error('synthetic failure')); await Promise.all([assert.rejects(fresh), assert.rejects(joined)]);
  const retry = read('a', operation); await tick(); assert.equal(work.length, 7); work[6].resolve(); await retry;
  assert.throws(() => createInFlightReadGroup(9)); assert.throws(() => createInFlightReadGroup(1, 129));
});

function environment(instance = INSTANCE) {
  const jwt = role => [JSON.stringify({ alg: 'HS256', typ: 'JWT' }), JSON.stringify({ ref: REF, role,
    exp: Math.floor(Date.now() / 1000) + 3600 }), 'synthetic-signature'].map(value => Buffer.from(value).toString('base64url')).join('.');
  return { NODE_ENV: 'production', VERCEL: '1', VERCEL_ENV: 'production', VERCEL_URL: 'synthetic-deployment.vercel.app',
    SELQIRO_V2_APP_ORIGIN: APP, SELQIRO_V2_HOSTED_PORTAL: 'v1', NEXT_PUBLIC_SELQIRO_V2_HOSTED_PORTAL: 'v1',
    SELQIRO_V2_HOSTED_PREVIEW: undefined, NEXT_PUBLIC_SELQIRO_V2_HOSTED_PREVIEW: undefined,
    SELQIRO_V2_LOCAL_INTEGRATION: undefined, NEXT_PUBLIC_SELQIRO_V2_LOCAL_INTEGRATION: undefined,
    SELQIRO_V2_HOSTED_PROJECT_REF: REF, SELQIRO_V2_HOSTED_INSTANCE_ID: instance, SELQIRO_V2_HOSTED_REGION: 'eu-central-1',
    NEXT_PUBLIC_SUPABASE_URL: API, NEXT_PUBLIC_SUPABASE_ANON_KEY: jwt('anon'), SUPABASE_SERVICE_ROLE_KEY: jwt('service_role'),
    SELQIRO_V2_S3_ACCESS_KEY_ID: 'synthetic-access', SELQIRO_V2_S3_SECRET_ACCESS_KEY: 'synthetic-secret' };
}
const marker = (instance = INSTANCE) => ({ schema_version: 1, scope: 'hosted-preview-v1', storage_contract: 'supabase-s3-session-v1',
  cleanup_mode: 'held', project_ref: REF, release_id: 'listing-publication-hosted-preview-v1', instance_id: instance,
  enabled: true, actor_user_id: null, actor_allowed: false });

test('real readiness adapter coalesces public reads only and isolates release instance/credentials', async () => {
  const c = hostedPreviewConfig(environment()), other = hostedPreviewConfig(environment(SLOT)); assert.ok(c); assert.ok(other);
  const credentials = environment();
  credentials.SUPABASE_SERVICE_ROLE_KEY = credentials.SUPABASE_SERVICE_ROLE_KEY.split('.').slice(0, 2).concat(Buffer.from('different-signature').toString('base64url')).join('.');
  const differentCredentials = hostedPreviewConfig(credentials); assert.ok(differentCredentials);
  const calls = [], fetcher = async (url, init) => {
    const args = JSON.parse(init.body), job = deferred(); calls.push({ ...job, args });
    await job.promise; return Response.json(marker(args.p_expected_instance_id));
  };
  const a = assertHostedPreviewReadContract(c, undefined, fetcher), b = assertHostedPreviewReadContract(c, undefined, fetcher);
  const different = assertHostedPreviewReadContract(other, undefined, fetcher);
  const credentialRead = assertHostedPreviewReadContract(differentCredentials, undefined, fetcher);
  const write = assertHostedPreviewReady(c, null, undefined, fetcher);
  await tick(); assert.equal(calls.length, 4, 'Write readiness and different instance/credentials do not borrow a public read decision');
  calls.forEach(job => job.resolve()); await Promise.all([a, b, different, credentialRead, write]);
  const later = assertHostedPreviewReadContract(c, undefined, fetcher); await tick(); assert.equal(calls.length, 5);
  calls[4].resolve(); await later;
});

test('public adapters preserve empty failures/no-store and emit safe stage plus Server-Timing', async () => {
  const env = environment(), before = Object.fromEntries(Object.keys(env).map(key => [key, process.env[key]]));
  try {
    for (const [key, value] of Object.entries(env)) { if (value === undefined) delete process.env[key]; else process.env[key] = value; }
    for (const kind of ['service', 'listing', 'horse_offer']) {
      const logs = [], urls = [], fetcher = async (url) => {
        urls.push(url);
        if (url.endsWith('get_selqiro_hosted_preview_readiness_v1')) return Response.json(marker());
        return Response.json({ code: '55P03', message: 'SECRET-TOKEN', hint: binding.object_path }, { status: 500 });
      };
      const request = new Request(`${APP}/api/v2/${kind}-media/${A}/0`, { headers: { host: new URL(APP).host } });
      const response = await publicMediaRoute(kind, request, { params: Promise.resolve({ attemptId: A, ordinal: '0' }) }, fetcher, event => logs.push(event));
      assert.equal(response.status, 503); assert.equal((await response.arrayBuffer()).byteLength, 0);
      assert.match(response.headers.get('cache-control'), /no-store/);
      assert.match(response.headers.get('server-timing'), /readiness;dur=\d+/);
      assert.match(response.headers.get('server-timing'), /binding;dur=\d+/);
      assert.equal(response.headers.get('x-selqiro-media-stage'), 'binding_request');
      assert.equal(logs.length, 1); assert.equal(logs[0].kind, kind); assert.equal(logs[0].databaseCode, '55P03');
      assert.equal(urls.length, 2, 'Failure is not automatically retried');
      const output = JSON.stringify(logs) + JSON.stringify([...response.headers]);
      for (const secret of ['SECRET-TOKEN', binding.object_path, A, API, env.SUPABASE_SERVICE_ROLE_KEY]) assert.equal(output.includes(secret), false);
      let unexpected = 0;
      const invalid = await publicMediaRoute(kind, request, { params: Promise.resolve({ attemptId: A, ordinal: '10' }) }, async () => { unexpected++; });
      assert.equal(invalid.status, 404); assert.equal(unexpected, 0);
      const newline = await publicMediaRoute(kind, request, { params: Promise.resolve({ attemptId: A, ordinal: '0\n' }) }, async () => { unexpected++; });
      assert.equal(newline.status, 404); assert.equal(unexpected, 0);
    }
    const request = new Request(`${APP}/api/v2/service-media/${A}/0`, { headers: { host: new URL(APP).host } });
    for (const [status, payload, expected] of [
      [429, { code: 'PGRST003', message: 'SECRET /private/path', hint: binding.object_path }, { status: 429, databaseCode: 'PGRST003' }],
      [500, { code: '55P03', message: 'SECRET /private/path' }, { status: 500, databaseCode: '55P03' }],
      [500, { code: '55P03 secret', message: 'SECRET /private/path' }, { status: 500 }],
      [503, { code: '55P03', message: 'x'.repeat(5000) }, { status: 503, transportCode: 'invalid_response' }],
    ]) {
      const logs = []; let calls = 0;
      const unavailable = await publicMediaRoute('service', request, { params: Promise.resolve({ attemptId: A, ordinal: '0' }) },
        async () => { calls++; return Response.json(payload, { status }); }, event => logs.push(event));
      assert.equal(unavailable.status, 503); assert.equal(unavailable.headers.get('x-selqiro-media-stage'), 'environment');
      assert.equal(calls, 1, 'Readiness failure is bounded and not retried');
      assert.deepEqual(logs.map(({ elapsedMs, ...value }) => { assert.ok(Number.isInteger(elapsedMs)); return value; }),
        [{ kind: 'service', stage: 'environment', ...expected }]);
      const output = JSON.stringify(logs) + JSON.stringify([...unavailable.headers]);
      for (const secret of ['SECRET', '/private/path', binding.object_path, A, API, env.SUPABASE_SERVICE_ROLE_KEY]) assert.equal(output.includes(secret), false);
    }
  } finally {
    for (const [key, value] of Object.entries(before)) { if (value === undefined) delete process.env[key]; else process.env[key] = value; }
  }
});
