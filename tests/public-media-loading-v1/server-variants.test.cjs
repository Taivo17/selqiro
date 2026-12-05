'use strict';
// New fixed-variant boundaries with real Sharp bytes and synthetic HTTP only.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), ts = require('typescript'), sharp = require('sharp');
const { createHash } = require('node:crypto');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: { target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
}).outputText, filename);
const { parsePublicMediaVariant, makeFixedMediaVariant, createMediaVariantWorkQueue,
  PUBLIC_MEDIA_VARIANTS } = require('../../src/server/listing-publication/web/fixedMediaVariant.ts');
const { createPublicMediaVariantCache, PUBLIC_MEDIA_VARIANT_CACHE_LIMITS,
  publicMediaVariantCache } = require('../../src/server/listing-publication/web/publicMediaVariantCache.ts');
const { createVerifiedWebByteCache } = require('../../src/server/listing-publication/web/verifiedWebByteCache.ts');
const { createManagedMediaHandler } = require('../../src/server/listing-publication/final/serveListingMedia.ts');
const { publicMediaRoute } = require('../../src/server/listing-publication/final/publicMediaRoute.ts');
const A = '11000000-0000-4000-8000-000000000001', SLOT = '12000000-0000-4000-8000-000000000002';
const U = '13000000-0000-4000-8000-000000000003', I = '14000000-0000-4000-8000-000000000004';
const INSTANCE = '15000000-0000-4000-8000-000000000005';
const REF = 'vyjletlmwoiwxsnsunlm', API = `https://${REF}.supabase.co`, APP = 'https://selqiro.vercel.app';
const config = { projectOrigin: API, serviceKey: 'synthetic-server-key' };
const digest = value => createHash('sha256').update(value).digest('hex');
const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };
const tick = async () => { await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); };
let source, binding;
test.before(async () => {
  const width = 1280, height = 960, raw = Buffer.alloc(width * height * 3);
  let noise = 17;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    noise = (noise * 1664525 + 1013904223) >>> 0;
    const offset = (y * width + x) * 3, grain = noise >>> 28;
    raw[offset] = (x + grain) % 256; raw[offset + 1] = (y + grain) % 256; raw[offset + 2] = ((x + y) / 2 + grain) % 256;
  }
  source = await sharp(raw, { raw: { width, height, channels: 3 } }).webp({ quality: 90 }).toBuffer();
  binding = { schema_version: 1, attempt_id: A, ordinal: 0, bucket_id: 'listing-publication-private',
    object_path: `v1/${A}/${SLOT}/web-v1.webp`, sha256: digest(source), bytes: source.length };
});
const identity = (patch = {}) => ({ projectOrigin: API, kind: 'service', audience: 'public', bucket: binding.bucket_id,
  path: binding.object_path, sha256: binding.sha256, bytes: binding.bytes, ...patch });

test('only canonical or one fixed variant is accepted; malformed queries fail before any RPC', async () => {
  const base = `${APP}/api/v2/service-media/${A}/0`;
  assert.equal(parsePublicMediaVariant(base), undefined);
  for (const variant of ['thumbnail', 'card']) assert.equal(parsePublicMediaVariant(`${base}?variant=${variant}`), variant);
  let calls = 0;
  for (const query of ['?variant=', '?variant=original', '?variant=THUMBNAIL', '?variant=thumbnail&variant=card',
    '?variant=card&width=100', '?width=256', '?variant=thumbnail&url=https%3A%2F%2Fexample.com', '?variant=thumbnail%0A']) {
    assert.equal(parsePublicMediaVariant(base + query), null, query);
    const response = await publicMediaRoute('service', new Request(base + query),
      { params: Promise.resolve({ attemptId: A, ordinal: '0' }) }, async () => { calls++; throw new Error('unexpected network'); });
    assert.equal(response.status, 400, query); assert.match(response.headers.get('cache-control'), /private, no-store/);
    assert.equal((await response.arrayBuffer()).byteLength, 0);
  }
  assert.equal(calls, 0);
});

test('real native thumbnails and cards retain aspect ratio, reduce bytes and strip metadata', async () => {
  for (const variant of ['thumbnail', 'card']) {
    const output = await makeFixedMediaVariant(source, variant), metadata = await sharp(output).metadata();
    assert.equal(metadata.format, 'webp'); assert.equal(metadata.width, PUBLIC_MEDIA_VARIANTS[variant].edge);
    assert.equal(metadata.height, PUBLIC_MEDIA_VARIANTS[variant].edge * 3 / 4);
    assert.ok(output.byteLength < source.length, `${variant}: ${output.byteLength} < ${source.length}`);
    assert.ok(output.byteLength <= PUBLIC_MEDIA_VARIANTS[variant].maxBytes);
    assert.equal(metadata.exif, undefined); assert.equal(metadata.icc, undefined); assert.equal(metadata.xmp, undefined);
  }
});

test('small and portrait WEB images are never enlarged or cropped', async () => {
  const small = await sharp({ create: { width: 48, height: 24, channels: 4, background: '#3478a688' } }).webp().toBuffer();
  const portrait = await sharp({ create: { width: 600, height: 1200, channels: 3, background: '#c4a684' } }).webp().toBuffer();
  for (const variant of ['thumbnail', 'card']) {
    const tiny = await sharp(await makeFixedMediaVariant(small, variant)).metadata();
    assert.deepEqual([tiny.width, tiny.height, tiny.hasAlpha], [48, 24, true]);
    const tall = await sharp(await makeFixedMediaVariant(portrait, variant)).metadata();
    assert.deepEqual([tall.width, tall.height], [PUBLIC_MEDIA_VARIANTS[variant].edge / 2, PUBLIC_MEDIA_VARIANTS[variant].edge]);
  }
});

test('unverified or non-WEB bytes never enter the derived cache', async () => {
  const cache = createPublicMediaVariantCache();
  await assert.rejects(cache.derive(identity(), 'thumbnail', Buffer.alloc(source.length)));
  await assert.rejects(cache.derive(identity(), 'thumbnail', source.subarray(1)));
  await assert.rejects(cache.derive(identity({ audience: 'owner' }), 'thumbnail', source));
  const png = await sharp({ create: { width: 40, height: 30, channels: 3, background: '#8241ba' } }).png().toBuffer();
  await assert.rejects(cache.derive(identity({ sha256: digest(png), bytes: png.length }), 'thumbnail', png));
  assert.deepEqual(cache.size(), { entries: 0, bytes: 0 });
});

test('derived cache detaches bytes and keys project, domain, path, digest, length and variant', async () => {
  const cache = createPublicMediaVariantCache(), input = Buffer.from(source);
  const pending = cache.derive(identity(), 'thumbnail', input); input.fill(0);
  const output = await pending, original = Buffer.from(output); output.fill(0);
  assert.deepEqual(Buffer.from(cache.get(identity(), 'thumbnail')), original);
  const read = cache.get(identity(), 'thumbnail'); read.fill(0);
  assert.deepEqual(Buffer.from(cache.get(identity(), 'thumbnail')), original);
  assert.equal(cache.get(identity(), 'card'), null);
  for (const patch of [{ projectOrigin: 'https://abcdefghijklmnopqrst.supabase.co' }, { kind: 'listing' }, { kind: 'horse_offer' },
    { audience: 'owner' }, { path: `v1/${A}/${I}/web-v1.webp` }, { sha256: 'ab'.repeat(32) }, { bytes: source.length + 1 }, { bucket: 'other' }]) {
    assert.equal(cache.get(identity(patch), 'thumbnail'), null, JSON.stringify(patch));
  }
  const one = async () => Response.json(null), two = async () => Response.json(null);
  assert.equal(publicMediaVariantCache(one), publicMediaVariantCache(one));
  assert.notEqual(publicMediaVariantCache(one), publicMediaVariantCache(two));
});

test('derived cache has bounded bytes/entries, LRU eviction and non-sliding expiry', async () => {
  let time = 0;
  const cache = createPublicMediaVariantCache({ maxEntries: 2, maxBytes: 1024 * 1024, ttlMs: 10, now: () => time });
  const second = identity({ path: `v1/${A}/${I}/web-v1.webp` }), third = identity({ path: `v1/${A}/${U}/web-v1.webp` });
  const bytes = await cache.derive(identity(), 'thumbnail', source);
  await cache.derive(second, 'thumbnail', source);
  time = 4; assert.ok(cache.get(identity(), 'thumbnail'));
  await cache.derive(third, 'thumbnail', source);
  assert.equal(cache.get(second, 'thumbnail'), null);
  assert.deepEqual(cache.size(), { entries: 2, bytes: bytes.length * 2 });
  time = 10; assert.equal(cache.get(identity(), 'thumbnail'), null, 'Hits do not postpone expiry');
  time = 14; assert.deepEqual(cache.size(), { entries: 0, bytes: 0 });
  const tiny = createPublicMediaVariantCache({ maxBytes: bytes.length - 1 });
  assert.equal((await tiny.derive(identity(), 'thumbnail', source)).length, bytes.length);
  assert.deepEqual(tiny.size(), { entries: 0, bytes: 0 });
  for (const options of [{ maxEntries: 129 }, { maxBytes: PUBLIC_MEDIA_VARIANT_CACHE_LIMITS.bytes + 1 }, { ttlMs: 120001 }, { ttlMs: 0 }]) {
    assert.throws(() => createPublicMediaVariantCache(options));
  }
});

test('native work queue bounds active/waiting work and removes aborted queued work', async () => {
  const queue = createMediaVariantWorkQueue({ active: 1, pending: 1 });
  const gate = deferred(), controller = new AbortController(); let ran = 0;
  const first = queue.run(async () => { ran++; await gate.promise; return 'first'; });
  await tick(); assert.deepEqual(queue.size(), { active: 1, pending: 0 });
  const waiting = queue.run(async () => { ran++; }, controller.signal);
  const rejected = assert.rejects(waiting, /aborted/);
  assert.deepEqual(queue.size(), { active: 1, pending: 1 });
  await assert.rejects(queue.run(async () => { ran++; }), /busy/);
  controller.abort(); await rejected;
  assert.deepEqual(queue.size(), { active: 1, pending: 0 });
  gate.resolve(); assert.equal(await first, 'first'); assert.equal(ran, 1);
  assert.deepEqual(queue.size(), { active: 0, pending: 0 });
});

test('aborting active native work keeps its permit until settlement; waiting work has a deadline', async () => {
  const queue = createMediaVariantWorkQueue({ active: 1, pending: 1, waitMs: 20 });
  const gate = deferred(), controller = new AbortController(); let ran = 0;
  const first = queue.run(async () => { ran++; await gate.promise; return 'old'; }, controller.signal);
  const rejected = assert.rejects(first, /aborted/); await tick(); controller.abort();
  assert.deepEqual(queue.size(), { active: 1, pending: 0 });
  await assert.rejects(queue.run(async () => { ran++; }), /wait_expired/);
  assert.deepEqual(queue.size(), { active: 1, pending: 0 });
  gate.resolve(); await rejected; assert.equal(ran, 1);
  assert.deepEqual(queue.size(), { active: 0, pending: 0 });
  assert.equal(await queue.run(async () => 'new'), 'new');
});

function fixture(variant, variantStore = createPublicMediaVariantCache()) {
  const calls = [], failures = [], cache = createVerifiedWebByteCache();
  let mode = 'ok', reads = 0;
  const fetcher = async (url, init) => {
    calls.push(url); assert.equal(init.cache, 'no-store'); assert.equal(init.redirect, 'error');
    if (url.includes('/rest/v1/rpc/')) {
      reads++;
      if (mode === 'absent' || mode === 'revoked' && reads % 2 === 0) return Response.json(null);
      if (mode === 'changed' && reads % 2 === 0) return Response.json({ ...binding, sha256: 'ab'.repeat(32) });
      return Response.json(binding);
    }
    return new Response(mode === 'bad-hash' ? Buffer.alloc(source.length) : source, { headers: { 'content-type': 'image/webp' } });
  };
  return { calls, failures, cache, variants: variantStore, mode(value) { mode = value; reads = 0; },
    handler(kind = 'service', owner, requestedVariant = variant) {
      return createManagedMediaHandler(kind, config, fetcher, owner, event => failures.push(event),
        { cache, variants: variantStore, variant: requestedVariant });
    } };
}

test('warm variant hits retain fresh binding and exact final recheck without Storage or conversion', async () => {
  const f = fixture('thumbnail'), serve = f.handler();
  const first = await serve(A, '0'); assert.equal(first.status, 200);
  assert.equal((await sharp(Buffer.from(await first.arrayBuffer())).metadata()).width, 256);
  assert.equal(f.calls.length, 3); assert.match(first.headers.get('server-timing'), /variant_cache;desc="miss"/);
  const second = await serve(A, '0'); assert.equal(second.status, 200);
  assert.equal(f.calls.length, 5); assert.match(second.headers.get('server-timing'), /variant_cache;desc="hit"/);
  assert.doesNotMatch(second.headers.get('server-timing'), /variant;dur=/);
  assert.match(second.headers.get('cache-control'), /private, no-store/);
  for (const [mode, status, count] of [['absent', 404, 1], ['revoked', 404, 2], ['changed', 503, 2]]) {
    f.mode(mode); const before = f.calls.length;
    const response = await serve(A, '0'); assert.equal(response.status, status, mode);
    assert.equal((await response.arrayBuffer()).byteLength, 0);
    assert.equal(f.calls.length - before, count);
  }
  assert.equal(f.calls.filter(url => url.includes('/storage/')).length, 1);
});

test('withdrawal while a native conversion is pending never returns derived bytes', async () => {
  const real = createPublicMediaVariantCache(), entered = deferred(), resume = deferred();
  const variants = { ...real, async derive(...args) { entered.resolve(); await resume.promise; return real.derive(...args); } };
  const f = fixture('card', variants), pending = f.handler()(A, '0');
  await entered.promise; f.mode('absent'); resume.resolve();
  const response = await pending;
  assert.equal(response.status, 404); assert.equal((await response.arrayBuffer()).byteLength, 0);
  assert.equal(real.size().entries, 1, 'Immutable bytes may be retained, but do not grant publication access');
  assert.equal(f.calls.filter(url => url.includes('/rest/v1/rpc/')).length, 2);
});

test('bad source integrity and aborted requests cannot seed or expose a variant', async () => {
  const f = fixture('thumbnail'), serve = f.handler();
  f.mode('bad-hash'); assert.equal((await serve(A, '0')).status, 503);
  assert.deepEqual(f.variants.size(), { entries: 0, bytes: 0 });
  f.mode('ok'); assert.equal((await serve(A, '0')).status, 200);
  const before = f.calls.length, controller = new AbortController(); controller.abort();
  const response = await serve(A, '0', controller.signal);
  assert.equal(response.status, 503); assert.equal((await response.arrayBuffer()).byteLength, 0);
  assert.equal(f.calls.length, before);
});

test('canonical public and owner reads still return the exact original bytes; owner variants are rejected', async () => {
  const f = fixture(undefined), owner = { userId: U, identityId: I, accessToken: 'synthetic-owner', publicKey: 'synthetic-public' };
  for (const audience of [undefined, owner]) {
    const response = await f.handler('service', audience)(A, '0');
    assert.equal(response.status, 200); assert.deepEqual(Buffer.from(await response.arrayBuffer()), source);
    assert.match(response.headers.get('server-timing'), /variant_cache;desc="unused"/);
  }
  const before = f.calls.length;
  assert.equal((await f.handler('service', owner, 'thumbnail')(A, '0')).status, 400);
  assert.equal(f.calls.length, before); assert.deepEqual(f.variants.size(), { entries: 0, bytes: 0 });
});

function environment() {
  const jwt = role => [JSON.stringify({ alg: 'HS256', typ: 'JWT' }), JSON.stringify({ ref: REF, role,
    exp: Math.floor(Date.now() / 1000) + 3600 }), 'synthetic-signature'].map(value => Buffer.from(value).toString('base64url')).join('.');
  return { NODE_ENV: 'production', VERCEL: '1', VERCEL_ENV: 'production', VERCEL_URL: 'synthetic-deployment.vercel.app',
    SELQIRO_V2_APP_ORIGIN: APP, SELQIRO_V2_HOSTED_PORTAL: 'v1', NEXT_PUBLIC_SELQIRO_V2_HOSTED_PORTAL: 'v1',
    SELQIRO_V2_HOSTED_PREVIEW: undefined, NEXT_PUBLIC_SELQIRO_V2_HOSTED_PREVIEW: undefined,
    SELQIRO_V2_LOCAL_INTEGRATION: undefined, NEXT_PUBLIC_SELQIRO_V2_LOCAL_INTEGRATION: undefined,
    SELQIRO_V2_HOSTED_PROJECT_REF: REF, SELQIRO_V2_HOSTED_INSTANCE_ID: INSTANCE, SELQIRO_V2_HOSTED_REGION: 'eu-central-1',
    NEXT_PUBLIC_SUPABASE_URL: API, NEXT_PUBLIC_SUPABASE_ANON_KEY: jwt('anon'), SUPABASE_SERVICE_ROLE_KEY: jwt('service_role'),
    SELQIRO_V2_S3_ACCESS_KEY_ID: 'synthetic-access', SELQIRO_V2_S3_SECRET_ACCESS_KEY: 'synthetic-secret' };
}
const marker = () => ({ schema_version: 1, scope: 'hosted-preview-v1', storage_contract: 'supabase-s3-session-v1',
  cleanup_mode: 'held', project_ref: REF, release_id: 'listing-publication-hosted-preview-v1', instance_id: INSTANCE,
  enabled: true, actor_user_id: null, actor_allowed: false });

test('all three public route adapters serve fixed variants and recheck readiness on every response', async () => {
  const env = environment(), before = Object.fromEntries(Object.keys(env).map(key => [key, process.env[key]]));
  try {
    for (const [key, value] of Object.entries(env)) { if (value === undefined) delete process.env[key]; else process.env[key] = value; }
    for (const [kind, path, rpc] of [['service', 'service', 'get_public_service_media_binding_v1'],
      ['listing', 'listing', 'get_public_listing_media_binding_v1'], ['horse_offer', 'horse', 'get_public_horse_media_binding_v1']]) {
      const calls = [], fetcher = async url => {
        calls.push(url);
        if (url.endsWith('get_selqiro_hosted_preview_readiness_v1')) return Response.json(marker());
        if (url.endsWith(rpc)) return Response.json(binding);
        assert.ok(url.includes('/storage/v1/object/authenticated/'));
        return new Response(source, { headers: { 'content-type': 'image/webp' } });
      };
      const request = new Request(`${APP}/api/v2/${path}-media/${A}/0?variant=card`, { headers: { host: new URL(APP).host } });
      for (let attempt = 0; attempt < 2; attempt++) {
        const response = await publicMediaRoute(kind, request, { params: Promise.resolve({ attemptId: A, ordinal: '0' }) }, fetcher);
        assert.equal(response.status, 200); assert.equal((await sharp(Buffer.from(await response.arrayBuffer())).metadata()).width, 768);
        assert.equal(response.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
        assert.equal(response.headers.get('vercel-cdn-cache-control'), 'public, max-age=300, must-revalidate');
        assert.match(response.headers.get('server-timing'), /readiness;dur=\d+/);
      }
      assert.equal(calls.filter(url => url.endsWith('get_selqiro_hosted_preview_readiness_v1')).length, 2);
      assert.equal(calls.filter(url => url.endsWith(rpc)).length, 4);
      assert.equal(calls.filter(url => url.includes('/storage/')).length, 1);
    }
  } finally {
    for (const [key, value] of Object.entries(before)) { if (value === undefined) delete process.env[key]; else process.env[key] = value; }
  }
});
