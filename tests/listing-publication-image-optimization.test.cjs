'use strict';
// Real ordinary handler and multipart flow; only authenticated provider/RPC edges are synthetic.
const test = require('node:test');
const assert = require('node:assert/strict');
const {harness: imageHarness, command, TOKEN, ATOMIC_RPC, SOURCE_ATOMIC_RPC} = require('./helpers/multipart-web-finalization-fixture.cjs');
const {createJourneyRequestHandler} = require('../src/server/listing-publication/journey/createJourneyHandler.ts');
const {hostedPreviewConfig} = require('../src/server/listing-publication/journey/hostedPreviewConfig.ts');
const REF = 'abcdefghijklmnopqrst', API = `https://${REF}.supabase.co`;
const APP = 'https://selqiro-ordinary-synthetic.vercel.app', INSTANCE = '76000000-0000-0000-0000-000000000006';
const mode = {webFinalization: 'atomic-v1', sourceClaim: 'atomic-v1', webPartReceipt: 'acknowledged-v1'};
const pending = {kind: 'pending', attemptId: command.attemptId, slotId: command.slotId};
function setup(options = {}) {
  const now = Date.now(), exp = Math.floor(now / 1000) + 3600;
  const jwt = role => [{alg: 'HS256', typ: 'JWT'}, {ref: REF, role, exp}, 'synthetic-signature']
    .map(value => Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)).toString('base64url')).join('.');
  const config = hostedPreviewConfig({NODE_ENV: 'production', VERCEL: '1', VERCEL_ENV: 'preview',
    VERCEL_URL: new URL(APP).host, SELQIRO_V2_HOSTED_PREVIEW: 'v1', NEXT_PUBLIC_SELQIRO_V2_HOSTED_PREVIEW: 'v1',
    SELQIRO_V2_HOSTED_PROJECT_REF: REF, SELQIRO_V2_HOSTED_REGION: 'eu-central-1',
    SELQIRO_V2_HOSTED_INSTANCE_ID: INSTANCE, NEXT_PUBLIC_SUPABASE_URL: API,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: jwt('anon'), SUPABASE_SERVICE_ROLE_KEY: jwt('service_role'),
    SELQIRO_V2_S3_ACCESS_KEY_ID: 'synthetic-access', SELQIRO_V2_S3_SECRET_ACCESS_KEY: 'synthetic-secret'}, now);
  assert.ok(config);
  const calls = [], image = imageHarness({mode, ...options.image});
  const fetcher = async (url, init) => {
    assert.equal(new URL(url).origin, API);
    const pathname = new URL(url).pathname; calls.push(pathname);
    if (pathname === '/auth/v1/user') return Response.json({id: options.deniedActor ? INSTANCE : command.expectedUserId});
    assert.equal(pathname, '/rest/v1/rpc/get_selqiro_hosted_preview_readiness_v1');
    return Response.json({schema_version: 1, scope: 'hosted-preview-v1', storage_contract: 'supabase-s3-session-v1',
      cleanup_mode: 'held', project_ref: REF, release_id: 'listing-publication-hosted-preview-v1', instance_id: INSTANCE,
      enabled: true, actor_user_id: command.expectedUserId, actor_allowed: true});
  };
  const handler = createJourneyRequestHandler(config, image.flow, fetcher);
  const invoke = (action = 'image-verify', body = command, origin = APP) => handler(new Request(APP + '/api/v2/publication/' + action, {
    method: 'POST', headers: {host: new URL(APP).host, origin, authorization: 'Bearer ' + TOKEN,
      'content-type': 'application/json'}, body: JSON.stringify(body),
  }), action);
  return {image, calls, invoke};
}
const count = (h, call) => h.image.calls.filter(value => value === call).length;
function timed(response) {
  const header = response.headers.get('server-timing');
  assert.ok(header && header.length <= 512);
  assert.match(header, /^[a-z_]+;dur=\d+\.\d(?:, [a-z_]+;dur=\d+\.\d)*$/);
  assert.ok(header.includes('gate;')); assert.ok(header.includes('total;'));
  for (const value of [...Object.values(command), TOKEN, API]) assert.ok(!header.includes(value));
}

test('ordinary route preserves exact ready receipt with combined claims and authenticated full-byte proof', async () => {
  const h = setup(), response = await h.invoke();
  assert.equal(response.status, 200); assert.deepEqual(await response.json(), {kind: 'ready', receipt: h.image.receipt});
  timed(response); assert.equal(h.calls.length, 2);
  for (const call of ['storage:read:source', 'storage:read:web', 'sanitize', 'storage:write:web',
    'storage:complete:source', 'storage:complete:web', 'rpc:' + ATOMIC_RPC, 'rpc:' + SOURCE_ATOMIC_RPC]) assert.equal(count(h, call), 1);
  assert.equal(count(h, 'storage:list:source'), 1); assert.equal(count(h, 'storage:list:web'), 0);
  for (const call of ['rpc:record_listing_multipart_verified_v2:source', 'rpc:record_listing_multipart_verified_v2:web',
    'rpc:claim_listing_web_image_v1', 'rpc:record_listing_web_ready_v1']) assert.equal(count(h, call), 0);
});

test('ordinary preparation grants only its SOURCE part and leaves all WEB work unstarted', async () => {
  const h = setup({image: {partMissing: true}}), response = await h.invoke('image-prepare');
  assert.equal(response.status, 200); assert.equal((await response.json()).kind, 'part'); timed(response);
  assert.equal(count(h, 'storage:sign:source'), 1); assert.equal(count(h, 'sanitize'), 0);
  assert.equal(count(h, 'rpc:' + SOURCE_ATOMIC_RPC), 0); assert.equal(count(h, 'storage:write:web'), 0);
});

test('ordinary origin, actor and exact image command binding refuse before issuing storage authority', async () => {
  const origin = setup(), deniedOrigin = await origin.invoke('image-verify', command, 'https://other.invalid');
  assert.equal(deniedOrigin.status, 403); assert.equal(origin.calls.length, 0); assert.equal(origin.image.calls.length, 0);
  const actor = setup({deniedActor: true}), deniedActor = await actor.invoke();
  assert.equal(deniedActor.status, 403); assert.equal(actor.calls.length, 1); assert.equal(actor.image.calls.length, 0);
  const altered = setup(), deniedInput = await altered.invoke('image-verify', {...command, mode: 'unsafe-client-choice'});
  assert.equal(deniedInput.status, 409); assert.equal(altered.image.calls.length, 0);
});

test('ordinary same-key recovery after lost ready reply returns the receipt without duplicate image writes', async () => {
  const h = setup({image: {atomic: ({commit}) => {commit(); throw Error('synthetic committed response lost');}}});
  const first = await h.invoke(); assert.equal(first.status, 200); assert.deepEqual(await first.json(), pending); timed(first);
  const next = await h.invoke(); assert.deepEqual(await next.json(), {kind: 'ready', receipt: h.image.receipt}); timed(next);
  for (const call of ['sanitize', 'storage:write:web', 'storage:complete:web', 'storage:read:web', 'rpc:' + ATOMIC_RPC]) assert.equal(count(h, call), 1);
});

test('ordinary prepared recovery after uncommitted lost complete claim retains LIST and exact one WEB upload', async () => {
  let attempts = 0;
  const h = setup({image: {completeClaim: ({kind, commit}) => {
    if (kind === 'web' && ++attempts === 1) throw Error('synthetic claim response lost before commit');
    return Response.json(commit());
  }}});
  assert.deepEqual(await (await h.invoke()).json(), pending);
  assert.deepEqual(await (await h.invoke()).json(), {kind: 'ready', receipt: h.image.receipt});
  assert.equal(count(h, 'storage:list:web'), 1);
  for (const call of ['sanitize', 'storage:write:web', 'storage:complete:web']) assert.equal(count(h, call), 1);
});
