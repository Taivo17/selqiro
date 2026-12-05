// Run with --conditions=react-server. Actual application boundary, synthetic external responses only.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {hostedPreviewConfig} = require('../../src/server/listing-publication/journey/hostedPreviewConfig.ts');
const {createJourneyRequestHandler} = require('../../src/server/listing-publication/journey/createJourneyHandler.ts');
const {prepareListingWithTermsArgs} = require('../../src/server/listing-publication/journey/listingOfferTermsContract.ts');
const {createOfferLocationProofs} = require('../../src/server/offer-location/proof.ts');
const REF = 'abcdefghijklmnopqrst', API = `https://${REF}.supabase.co`, APP = 'https://terms-fixture.vercel.app';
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
  listing: {basics: {title: 'Synthetic item', description: 'Terms fixture', condition: 'used'},
    price: {kind: 'fixed', amount: '999999999999999999.999', currency: 'KWD'}, category_path: ['electronics', 'computers'],
    location: {country: 'Eesti', city: 'Paide', latitude: null, longitude: null}, attributes: {}, details: {}, language: 'et'},
  images: [], terms: {version: 1, transaction_kind: 'sale', rental_period: null},
  locationCommand: selection ? {action: 'select', selection} : {action: 'keep'}};}
const editInput = () => ({p_listing_id: '9007199254740993', p_expected_actor_id: USER, p_expected_identity_id: IDENTITY,
  p_expected_basics: {title: 'Old', description: 'Old text', condition: 'used'},
  p_basics: {title: 'New', description: 'New text', condition: 'used'}});
const quartet = () => ({p_terms_change: {version: 1, transaction_kind: 'wanted', rental_period: null},
  p_expected_terms_revision: '2', p_price_change: {kind: 'fixed', amount: '999999999999999999.999', currency: 'KWD'},
  p_expected_price_revision: '3'});
function fixture(options = {}) {
  const c = config(), calls = [], unexpected = []; assert(c);
  const selection = createOfferLocationProofs(c.serviceKey, API, APP,
    () => Date.now() - (options.expired ? 31 * 60000 : 0)).issue(point(), actor, 'listing');
  const fetcher = async (url, init) => {
    const name = new URL(url).pathname.split('/').pop(), body = init.body ? JSON.parse(init.body) : null;
    calls.push({name, body, headers: new Headers(init.headers)});
    if (url.endsWith('/auth/v1/user')) return json({id: USER});
    if (name === 'get_selqiro_hosted_preview_readiness_v1') return json({schema_version: 1, scope: 'hosted-preview-v1',
      storage_contract: 'supabase-s3-session-v1', cleanup_mode: 'held', project_ref: REF,
      release_id: 'listing-publication-hosted-preview-v1', instance_id: INSTANCE, enabled: true,
      actor_user_id: USER, actor_allowed: true});
    if (name === 'get_my_offer_location_binding_v1') {
      if (options.binding) await options.binding();
      return json({found: false, location: null});
    }
    if (name === 'prepare_profile_location_v1') return json({selection_id: TICKET});
    if (name === 'prepare_my_listing_publication_with_terms_v1') return options.prepare ? options.prepare() : json({synthetic: 'prepared'});
    if (name === 'save_my_listing_edit_with_terms_v1') return options.save ? options.save() : json({synthetic: 'saved'});
    if (name === 'get_my_listing_publication_journey_with_terms_v1' || name === 'cancel_my_listing_publication_journey_with_terms_v1')
      return json({schema_version: 3, snapshot: null, receipt: null, intent_closed: false});
    unexpected.push(name); throw Error('unexpected request ' + name);
  };
  const image = async () => {throw Error('Image IO forbidden');};
  const handler = createJourneyRequestHandler(c, {prepare: image, verify: image, settle: image}, fetcher);
  return {calls, config: c, selection, fetcher, async invoke(action = 'prepare-with-terms', payload = input(selection)) {
    const response = await handler(new Request(APP + '/api/v2/publication/' + action, {method: 'POST',
      headers: {origin: APP, host: new URL(APP).host, authorization: 'Bearer ' + token, 'content-type': 'application/json'},
      body: JSON.stringify(payload)}), action);
    assert.deepEqual(unexpected, []); return {status: response.status, body: await response.json()};
  }};
}

test('one current prepare sends separately captured terms, unchanged exact money and verified location ticket', async () => {
  const f = fixture(), payload = input(f.selection), expectedInput = structuredClone(payload.listing);
  assert.equal((await f.invoke('prepare-with-terms', payload)).status, 200);
  const call = f.calls.find(c => c.name === 'prepare_my_listing_publication_with_terms_v1');
  assert.deepEqual(call.body.p_input, expectedInput); assert.deepEqual(call.body.p_terms, payload.terms);
  assert.deepEqual(call.body.p_location_command, {action: 'select', selection_id: TICKET});
  assert.equal(call.headers.get('authorization'), 'Bearer ' + token);
  assert.equal(JSON.stringify(call.body).includes(f.selection.proof), false);
  assert.equal(f.calls.filter(c => c.name === 'prepare_my_listing_publication_with_terms_v1').length, 1);
});
test('server terms and payload are captured before location lookup awaits', async () => {
  let release, started;
  const wait = new Promise(r => {release = r;}), entered = new Promise(r => {started = r;});
  const f = fixture({binding: async () => {started(); await wait;}}), payload = input();
  const pending = prepareListingWithTermsArgs(f.config, token, payload, new AbortController().signal, f.fetcher);
  await entered; payload.terms.transaction_kind = 'wanted'; payload.listing.price.amount = '1'; payload.locationCommand.action = 'clear';
  release(); const args = await pending;
  assert.equal(args.p_terms.transaction_kind, 'sale'); assert.equal(args.p_input.price.amount, '999999999999999999.999');
  assert.deepEqual(args.p_location_command, {action: 'keep'});
});
test('retired prepare actions cannot create a new untyped attempt', async () => {
  for (const action of ['prepare', 'prepare-with-location']) {
    const f = fixture(); assert.equal((await f.invoke(action, input())).status, 404); assert.deepEqual(f.calls, []);
  }
});
for (const [label, change] of [
  ['missing terms', p => {delete p.terms;}], ['null terms', p => {p.terms = null;}],
  ['extra term key', p => {p.terms.owner_id = USER;}], ['free mismatch', p => {p.terms.transaction_kind = 'free_transfer';}],
  ['rent period missing', p => {p.terms.transaction_kind = 'rent';}], ['missing location command', p => {delete p.locationCommand;}],
]) test('invalid fresh prepare is refused before location preparation: ' + label, async () => {
  const f = fixture(), payload = input(); change(payload);
  assert.equal((await f.invoke('prepare-with-terms', payload)).status, 409);
  assert.equal(f.calls.some(c => /offer_location|profile_location|prepare_my_listing/.test(c.name)), false);
});
test('location expiry retains its exact known no-preparation classification', async () => {
  const f = fixture({expired: true}), result = await f.invoke();
  assert.deepEqual(result, {status: 409, body: {error: 'offer_location', code: 'offer_location_expired', prepared: false}});
  assert.equal(f.calls.some(c => c.name.startsWith('prepare_')), false);
});
test('terms replay conflict is not retried or mislabeled as a known location rejection', async () => {
  const f = fixture({prepare: () => json({code: '40001', message: 'listing_terms_replay_conflict'}, 409)});
  const result = await f.invoke(); assert.equal(result.status, 409);
  assert.equal(Object.hasOwn(result.body, 'prepared'), false);
  assert.equal(f.calls.filter(c => c.name === 'prepare_my_listing_publication_with_terms_v1').length, 1);
});
test('status and cancellation use the current wrapper for all persisted intent versions', async () => {
  for (const [action, name] of [['status', 'get_my_listing_publication_journey_with_terms_v1'],
    ['cancel', 'cancel_my_listing_publication_journey_with_terms_v1']]) {
    const f = fixture(), payload = {expectedUserId: USER, expectedIdentityId: IDENTITY, requestKey: REQUEST};
    const result = await f.invoke(action, payload); assert.equal(result.status, 200); assert.equal(result.body.schema_version, 3);
    assert.deepEqual(f.calls.find(c => c.name === name).body,
      {p_expected_user_id: USER, p_expected_identity_id: IDENTITY, p_request_key: REQUEST});
  }
});
test('owner editing uses one terms-aware RPC with all or none of the terms/money quartet', async () => {
  for (const extra of [{}, quartet(), {...quartet(), p_terms_change: null, p_expected_terms_revision: '0'}]) {
    const f = fixture(), payload = {...editInput(), ...extra};
    assert.equal((await f.invoke('owner-edit-save', payload)).status, 200);
    assert.deepEqual(f.calls.find(c => c.name === 'save_my_listing_edit_with_terms_v1').body, payload);
  }
});
test('every partial terms/money quartet is refused before the owner write RPC', async () => {
  const all = quartet(), keys = Object.keys(all);
  for (let mask = 1; mask < 15; mask++) {
    const extra = Object.fromEntries(keys.filter((_, n) => mask & (1 << n)).map(k => [k, all[k]]));
    const f = fixture(); assert.equal((await f.invoke('owner-edit-save', {...editInput(), ...extra})).status, 409, String(mask));
    assert.equal(f.calls.some(c => c.name === 'save_my_listing_edit_with_terms_v1'), false);
  }
});
test('owner terms conflict survives transport as an exact CAS class', async () => {
  const f = fixture({save: () => json({code: '40001', message: 'listing_terms_conflict'}, 409)});
  assert.deepEqual(await f.invoke('owner-edit-save', {...editInput(), ...quartet()}),
    {status: 409, body: {error: 'owner_contract', code: '40001', message: 'listing_terms_conflict'}});
});
