// Run with node --conditions=react-server --test. All external responses synthetic.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {hostedPreviewConfig} = require('../../src/server/listing-publication/journey/hostedPreviewConfig.ts');
const {createJourneyRequestHandler} = require('../../src/server/listing-publication/journey/createJourneyHandler.ts');
const {createOfferLocationProofs} = require('../../src/server/offer-location/proof.ts');
const REF = 'abcdefghijklmnopqrst', API = `https://${REF}.supabase.co`, APP = 'https://location-fixture.vercel.app';
const id = n => `71000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const USER = id(1), IDENTITY = id(2), REQUEST = id(3), INSTANCE = id(4), TICKET = id(5);
const actor = {userId: USER, identityId: IDENTITY}, token = 'synthetic-user-token';
const point = () => ({country_code: 'EE', country_name: 'Eesti', place_name: 'Paide', region_name: 'Järvamaa',
  latitude: 58.886, longitude: 25.557, precision: 'locality', source: 'geoapify', source_id: 'synthetic-paide', source_kind: 'city'});
const json = (body, status = 200) => Response.json(body, {status});
function config() {
  const now = Date.now();
  const jwt = role => [{alg: 'HS256', typ: 'JWT'}, {ref: REF, role, exp: Math.floor(now / 1000) + 3600}, 'synthetic']
    .map(value => Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)).toString('base64url')).join('.');
  return hostedPreviewConfig({NODE_ENV: 'production', VERCEL: '1', VERCEL_ENV: 'preview', VERCEL_URL: new URL(APP).host,
    SELQIRO_V2_HOSTED_PREVIEW: 'v1', NEXT_PUBLIC_SELQIRO_V2_HOSTED_PREVIEW: 'v1', SELQIRO_V2_HOSTED_PROJECT_REF: REF,
    SELQIRO_V2_HOSTED_INSTANCE_ID: INSTANCE, SELQIRO_V2_HOSTED_REGION: 'eu-central-1', NEXT_PUBLIC_SUPABASE_URL: API,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: jwt('anon'), SUPABASE_SERVICE_ROLE_KEY: jwt('service_role'),
    SELQIRO_V2_S3_ACCESS_KEY_ID: 'synthetic-access', SELQIRO_V2_S3_SECRET_ACCESS_KEY: 'synthetic-secret'}, now);
}
function input(selection) {return {expectedUserId: USER, expectedIdentityId: IDENTITY, requestKey: REQUEST,
  listing: {basics: {title: 'Synthetic item', description: 'Coarse location fixture', condition: 'used'},
    price: {kind: 'free', amount: null, currency: null}, category_path: ['electronics', 'computers'],
    location: {country: 'Eesti', city: 'Paide', latitude: null, longitude: null}, attributes: {}, details: {}, language: 'et'},
  images: [], ...(selection === undefined ? {} : {locationCommand: {action: 'select', selection}})};}
function fixture(options = {}) {
  const configValue = config(), calls = [], unexpected = [];
  assert(configValue);
  const selection = createOfferLocationProofs(configValue.serviceKey, API, APP,
    () => Date.now() - (options.expired ? 31 * 60000 : 0)).issue(point(), actor, 'listing');
  const fetcher = async (url, init) => {
    const name = new URL(url).pathname.split('/').pop(), body = init.body ? JSON.parse(init.body) : null;
    calls.push({name, body, headers: new Headers(init.headers)});
    if (url.endsWith('/auth/v1/user')) return json({id: USER});
    if (name === 'get_selqiro_hosted_preview_readiness_v1') return json({schema_version: 1, scope: 'hosted-preview-v1',
      storage_contract: 'supabase-s3-session-v1', cleanup_mode: 'held', project_ref: REF,
      release_id: 'listing-publication-hosted-preview-v1', instance_id: INSTANCE, enabled: true,
      actor_user_id: USER, actor_allowed: true});
    if (name === 'get_my_offer_location_binding_v1') return json(options.bound ? {found: true, location: point()} : {found: false, location: null});
    if (name === 'prepare_profile_location_v1') return json({selection_id: TICKET});
    if (name === 'prepare_my_listing_publication_v1' || name === 'prepare_my_listing_publication_with_location_v1') {
      if (options.prepare) return options.prepare();
      return json({synthetic: 'prepared'});
    }
    unexpected.push(name); throw Error('unexpected request ' + name);
  };
  const image = async () => {throw Error('image IO forbidden');};
  const handler = createJourneyRequestHandler(configValue, {prepare: image, verify: image, settle: image}, fetcher);
  return {calls, config: configValue, selection, async invoke(action = 'prepare-with-location', payload = input(selection)) {
    const response = await handler(new Request(APP + '/api/v2/publication/' + action, {method: 'POST',
      headers: {origin: APP, host: new URL(APP).host, authorization: 'Bearer ' + token, 'content-type': 'application/json'},
      body: JSON.stringify(payload)}), action);
    assert.deepEqual(unexpected, []); return {status: response.status, body: await response.json()};
  }};
}
test('new prepare verifies coarse point, prepares owned ticket, and sends unchanged legacy input plus ticket only', async () => {
  const f = fixture(), result = await f.invoke(); assert.equal(result.status, 200);
  const read = f.calls.find(c => c.name === 'get_my_offer_location_binding_v1');
  assert.deepEqual(read.body, {p_expected_user_id: USER, p_expected_identity_id: IDENTITY, p_offer_kind: 'listing', p_request_key: REQUEST});
  const ticket = f.calls.find(c => c.name === 'prepare_profile_location_v1');
  assert.deepEqual(ticket.body.p_location, point()); assert.equal(ticket.headers.get('authorization'), 'Bearer ' + f.config.serviceKey);
  const call = f.calls.find(c => c.name === 'prepare_my_listing_publication_with_location_v1');
  assert.deepEqual(call.body.p_location_command, {action: 'select', selection_id: TICKET});
  assert.equal(call.body.p_input.location.latitude, null); assert.equal(call.headers.get('authorization'), 'Bearer ' + token);
  assert(!JSON.stringify(call.body).includes(f.selection.proof));
});
test('legacy prepare performs no location reads/ticket creation and retains exact v1 RPC', async () => {
  const f = fixture(), result = await f.invoke('prepare', input()); assert.equal(result.status, 200);
  assert(f.calls.some(c => c.name === 'prepare_my_listing_publication_v1'));
  assert(!f.calls.some(c => /offer_location|profile_location|with_location/.test(c.name)));
});
test('unbound expired proof is definite before domain dispatch and grants no publication intent', async () => {
  const f = fixture({expired: true}), result = await f.invoke();
  assert.equal(result.status, 409);
  assert.deepEqual(result.body, {error: 'offer_location', code: 'offer_location_expired', prepared: false});
  assert(!f.calls.some(c => c.name.startsWith('prepare_')));
});
test('bound same-point replay is accepted after proof expiry without new ticket or mutable profile read', async () => {
  const f = fixture({expired: true, bound: true}), result = await f.invoke(); assert.equal(result.status, 200);
  assert.deepEqual(f.calls.find(c => c.name === 'prepare_my_listing_publication_with_location_v1').body.p_location_command, {action: 'replay'});
  assert(!f.calls.some(c => c.name === 'prepare_profile_location_v1' || c.name === 'get_my_offer_location_default_v1'));
});
test('exact SQL selection expiry is the only domain refusal classified as no preparation', async () => {
  const known = fixture({prepare: () => json({code: '22023', message: 'LOCATION_SELECTION_EXPIRED'}, 400)});
  assert.deepEqual(await known.invoke(), {status: 409, body: {error: 'offer_location', code: 'offer_location_expired', prepared: false}});
  for (const prepare of [() => {throw Error('lost reply');},
    () => json({code: 'XX000', message: 'LOCATION_SELECTION_EXPIRED'}, 500),
    () => json({code: '22023', message: 'OFFER_LOCATION_CONTENT_MISMATCH'}, 400)]) {
    const f = fixture({prepare}), result = await f.invoke();
    assert.notEqual(result.status, 200); assert.equal(Object.hasOwn(result.body, 'prepared'), false);
    assert.equal(f.calls.filter(c => c.name === 'prepare_my_listing_publication_with_location_v1').length, 1);
  }
});
test('changed retained point and proof for another offer kind fail before ticket/domain preparation', async () => {
  const bound = fixture({bound: true}), payload = input(bound.selection);
  payload.locationCommand.selection = {...bound.selection, location: {...point(), place_name: 'Tartu'}};
  assert.notEqual((await bound.invoke('prepare-with-location', payload)).status, 200);
  assert(!bound.calls.some(c => c.name.startsWith('prepare_')));
  const other = fixture(), serviceSelection = createOfferLocationProofs(other.config.serviceKey, API, APP).issue(point(), actor, 'service');
  assert.notEqual((await other.invoke('prepare-with-location', input(serviceSelection))).status, 200);
  assert(!other.calls.some(c => c.name.startsWith('prepare_')));
});
