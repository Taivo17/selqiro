// Run with --conditions=react-server. The real route and HMAC proof code use
// synthetic HTTP responses; no provider credentials or accounts are contacted.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
 fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {hostedPreviewConfig} = require('../../src/server/listing-publication/journey/hostedPreviewConfig.ts');
const {createJourneyRequestHandler} = require('../../src/server/listing-publication/journey/createJourneyHandler.ts');
const {createOfferLocationProofs} = require('../../src/server/offer-location/proof.ts');
const REF = 'abcdefghijklmnopqrst', API = `https://${REF}.supabase.co`, APP = 'https://edit-fixture.vercel.app';
const id = n => `71000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const USER = id(1), IDENTITY = id(2), REQUEST = id(3), INSTANCE = id(4), TICKET = id(5);
const actor = {userId: USER, identityId: IDENTITY}, token = 'synthetic-user-token';
const point = () => ({country_code: 'EE', country_name: 'Eesti', place_name: 'Esna', region_name: 'Järvamaa',
 latitude: 58.886, longitude: 25.557, precision: 'locality', source: 'geoapify', source_id: 'synthetic-esna', source_kind: 'city'});
const json = (body, status = 200) => Response.json(body, {status});
function config() {
 const now = Date.now(), jwt = role => [{alg: 'HS256', typ: 'JWT'}, {ref: REF, role, exp: Math.floor(now / 1000) + 3600}, 'synthetic']
  .map(value => Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)).toString('base64url')).join('.');
 return hostedPreviewConfig({NODE_ENV: 'production', VERCEL: '1', VERCEL_ENV: 'preview', VERCEL_URL: new URL(APP).host,
  SELQIRO_V2_HOSTED_PREVIEW: 'v1', NEXT_PUBLIC_SELQIRO_V2_HOSTED_PREVIEW: 'v1', SELQIRO_V2_HOSTED_PROJECT_REF: REF,
  SELQIRO_V2_HOSTED_INSTANCE_ID: INSTANCE, SELQIRO_V2_HOSTED_REGION: 'eu-central-1', NEXT_PUBLIC_SUPABASE_URL: API,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: jwt('anon'), SUPABASE_SERVICE_ROLE_KEY: jwt('service_role'),
  SELQIRO_V2_S3_ACCESS_KEY_ID: 'synthetic-access', SELQIRO_V2_S3_SECRET_ACCESS_KEY: 'synthetic-secret'}, now);
}
function input(selection) {return {p_listing_id: '1001', p_expected_identity_id: IDENTITY, p_expected_actor_id: USER,
 p_request_key: REQUEST, p_expected_baseline: 'a'.repeat(64), p_detail_changes: {gearbox: 'automaat'},
 p_location_command: selection ? {action: 'select', selection} : {action: 'keep'}};}
function fixture(options = {}) {
 const c = config(), calls = [], unexpected = []; assert(c);
 const selection = createOfferLocationProofs(c.serviceKey, API, APP, () => Date.now() - (options.expired ? 31 * 60000 : 0))
  .issue(point(), options.actor ?? actor, options.kind ?? 'listing');
 const fetcher = async (url, init) => {
  const name = new URL(url).pathname.split('/').pop(), body = init.body ? JSON.parse(init.body) : null;
  calls.push({name, body, headers: new Headers(init.headers)});
  if (url.endsWith('/auth/v1/user')) return json({id: USER});
  if (name === 'get_selqiro_hosted_preview_readiness_v1') return json({schema_version: 1, scope: 'hosted-preview-v1',
   storage_contract: 'supabase-s3-session-v1', cleanup_mode: 'held', project_ref: REF, release_id: 'listing-publication-hosted-preview-v1',
   instance_id: INSTANCE, enabled: true, actor_user_id: USER, actor_allowed: true});
  if (name === 'get_my_offer_location_binding_v1') return json({found: false, location: null});
  if (name === 'prepare_profile_location_v1') return json({selection_id: TICKET});
  if (name === 'save_my_listing_details_v1') return options.save ? options.save() : json({synthetic: 'saved'});
  if (name === 'get_my_listing_details_v1') return json({synthetic: 'read'});
  unexpected.push(name); throw Error('unexpected request ' + name);
 };
 const noImages = async () => {throw Error('image IO forbidden');};
 const handler = createJourneyRequestHandler(c, {prepare: noImages, verify: noImages, settle: noImages}, fetcher);
 return {c, calls, selection, async invoke(payload = input(selection), action = 'owner-edit-details-save') {
  const response = await handler(new Request(APP + '/api/v2/publication/' + action, {method: 'POST',
   headers: {origin: APP, host: new URL(APP).host, authorization: 'Bearer ' + token, 'content-type': 'application/json'},
   body: JSON.stringify(payload)}), action);
  assert.deepEqual(unexpected, []); return {status: response.status, body: await response.json()};
 }};
}
test('owner edit sends only verified selection ticket plus exact listing/actor/full-row baseline/changed-field patch', async () => {
 const f = fixture(); assert.equal((await f.invoke()).status, 200);
 const prepared = f.calls.find(call => call.name === 'prepare_profile_location_v1');
 assert.deepEqual(prepared.body, {p_expected_user_id: USER, p_expected_identity_id: IDENTITY, p_location: point()});
 assert.equal(prepared.headers.get('authorization'), 'Bearer ' + f.c.serviceKey);
 const write = f.calls.find(call => call.name === 'save_my_listing_details_v1');
 assert.deepEqual(write.body, {...input(), p_location_command: {action: 'select', selection_id: TICKET}});
 assert.equal(write.headers.get('authorization'), 'Bearer ' + token); assert(!JSON.stringify(write.body).includes('latitude'));
 assert(!JSON.stringify(write.body).includes(f.selection.proof)); assert.equal(f.calls.filter(call => call.name === 'save_my_listing_details_v1').length, 1);
});
test('owner read uses only explicit listing identity and actor, with no mutable profile default', async () => {
 const f = fixture(); assert.equal((await f.invoke({p_listing_id: '1001', p_expected_identity_id: IDENTITY, p_expected_actor_id: USER}, 'owner-edit-details-read')).status, 200);
 assert(!f.calls.some(call => call.name.includes('location') || call.name.startsWith('prepare_')));
 assert.deepEqual(f.calls.find(call => call.name === 'get_my_listing_details_v1').body,
  {p_listing_id: '1001', p_expected_identity_id: IDENTITY, p_expected_actor_id: USER});
});
test('complete legal Unicode fields cross the former 64KiB response ceiling without truncation', async () => {
 const large = Object.fromEntries(Array.from({length: 21}, (_, index) => ['field' + index, '😀'.repeat(1000)]));
 const f = fixture({save: () => json({fields: large})});
 const result = await f.invoke(); assert.equal(result.status, 200); assert.deepEqual(result.body.fields, large);
});
for (const options of [{expired: true}, {actor: {userId: id(90), identityId: IDENTITY}}, {kind: 'service'}]) {
 test('expired or foreign actor/kind proof cannot prepare a ticket or dispatch a domain write ' + JSON.stringify(options), async () => {
  const f = fixture(options); assert.notEqual((await f.invoke()).status, 200);
  assert(!f.calls.some(call => call.name === 'prepare_profile_location_v1' || call.name === 'save_my_listing_details_v1'));
 });
}
for (const mutate of [body => body.p_location_command = {action: 'select', location: point()},
 body => body.p_location_command.selection.location.place_name = 'Tartu', body => body.p_detail_changes = {color: 'x'.repeat(1001)},
 body => body.p_expected_baseline = 'a'.repeat(32), body => body.p_listing_id = '1001\n', body => body.p_detail_changes = {color: '\ud800'}]) {
 test('malformed or tampered save is rejected before SQL mutation ' + mutate.toString(), async () => {
  const f = fixture(), payload = JSON.parse(JSON.stringify(input(f.selection))); mutate(payload);
  assert.notEqual((await f.invoke(payload)).status, 200); assert(!f.calls.some(call => call.name === 'save_my_listing_details_v1'));
 });
}
test('exact SQL expiry remains a definite known refusal, with no retry', async () => {
 const f = fixture({save: () => json({code: '22023', message: 'LOCATION_SELECTION_EXPIRED'}, 400)});
 assert.deepEqual(await f.invoke(), {status: 409, body: {error: 'owner_contract', code: '22023', message: 'listing_details_location_expired'}});
 assert.equal(f.calls.filter(call => call.name === 'save_my_listing_details_v1').length, 1);
});
test('full-row CAS conflict survives sanitized transport with no retry', async () => {
 const f = fixture({save: () => json({code: '40001', message: 'listing_details_conflict', details: 'private metadata'}, 400)});
 assert.deepEqual(await f.invoke(), {status: 409, body: {error: 'owner_contract', code: '40001', message: 'listing_details_conflict'}});
 assert.equal(f.calls.filter(call => call.name === 'save_my_listing_details_v1').length, 1);
});
test('lost or unrecognized post-dispatch reply remains unknown and never causes an automatic second save', async () => {
 for (const save of [() => {throw Error('lost reply');}, () => json({code: 'XX000', message: 'internal detail'}, 500)]) {
  const f = fixture({save}), result = await f.invoke(); assert.equal(result.status, 503);
  assert.equal(result.body.error, 'outcome_unknown'); assert.equal(f.calls.filter(call => call.name === 'save_my_listing_details_v1').length, 1);
 }
});
