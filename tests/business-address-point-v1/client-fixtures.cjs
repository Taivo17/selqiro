'use strict';
const {loader, deferred} = require('../helpers/jobs-public-loader.cjs');
const load = loader(), domain = load('src/features/profile-editor-v2/model/profileLocation.ts');
const lookup = load('src/features/profile-editor-v2/model/businessAddressLookup.ts');
const {ProfileLocationSession, canFindBusinessAddress} = load('src/features/profile-editor-v2/model/profileLocationSession.ts');
const U = '11111111-1111-4111-8111-111111111111', I = '22222222-2222-4222-8222-222222222222';
const OTHER = '33333333-3333-4333-8333-333333333333', R = '44444444-4444-4444-8444-444444444444', NEXT = '55555555-5555-4555-8555-555555555555';
const actor = {userId: U, identityId: I}, address = 'Pärnu mnt 35 Paide';
const locality = extra => ({country_code: 'EE', country_name: 'Estonia', place_name: 'Paide', region_name: 'Järva maakond',
  latitude: 58.885, longitude: 25.558, precision: 'locality', source: 'geoapify', source_id: 'synthetic-paide', source_kind: 'city', ...extra});
const point = extra => ({country_code: 'EE', address_text: address, formatted_address: 'Pärnu maantee 35, Paide, Estonia',
  latitude: 58.882, longitude: 25.553, source: 'geoapify', source_id: 'synthetic-building', source_kind: 'building', ...extra});
const choice = extra => ({point: point(), proof: 'synthetic.address.proof', expires_at: 4102444800, ...extra});
const coarseChoice = extra => ({location: locality(), proof: 'synthetic.locality.proof', expires_at: 4102444800, ...extra});
const patch = extra => ({display_name: 'Näidisettevõte', bio: '', website_url: '', country: 'Estonia', city: 'Paide',
  address_text: address, location_visibility: 'exact', ...extra});
const snapshot = (extra = {}, location = locality(), addressPoint = null) => ({profile: {...patch(), user_id: U, identity_id: I,
  identity_type: 'business', revision: R, slug: 'naidis', ...extra}, location, address_point: addressPoint});
const context = extra => ({...actor, accessToken: 'synthetic.captured.user', signal: new AbortController().signal, ...extra});
const response = (value, status = 200) => new Response(JSON.stringify(value), {status, headers: {'content-type': 'application/json'}});
function fixture(options = {}) {
  let live = context(), saved = options.initial ?? snapshot(), confirmed = 0;
  const writes = [], reads = [], lookups = [];
  const client = {
    read: async ctx => {reads.push(ctx); return options.read ? options.read(ctx) : saved;},
    save: async (ctx, revision, save, type) => {
      writes.push({ctx, revision, save, type});
      if (options.save) return options.save(ctx, revision, save, type);
      saved = {profile: {...saved.profile, ...save.profile, revision: NEXT}, location: save.expectedLocation, address_point: save.expectedAddress};
      return saved;
    },
    suggestAddress: async (ctx, request) => {lookups.push({ctx, request});
      return options.suggestAddress ? options.suggestAddress(ctx, request) : [choice()];},
  };
  const session = new ProfileLocationSession({actor, initial: saved, client, context: () => live, confirmed: () => confirmed++});
  return {session, writes, reads, lookups, setContext: value => {live = value;}, setSaved: value => {saved = value;}, confirmed: () => confirmed};
}
async function selectAddress(f) {await f.session.findAddress('et'); f.session.previewAddress(choice().proof); f.session.selectAddress();}
module.exports = {loader, deferred, domain, lookup, canFindBusinessAddress, U, I, OTHER, R, NEXT, actor, address, locality, point, choice,
  coarseChoice, patch, snapshot, context, response, fixture, selectAddress};
