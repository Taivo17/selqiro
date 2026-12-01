// Reuse retained SQL declarations and roles, without running an earlier suite.
// Only Auth rows, account state and provider witnesses are synthetic test data.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import * as retained from '../../supabase/repairs/20261108_service_publication/tests/fixture.mjs';
export const {db,actors,asActor,asRole,withActorContext} = retained;
const root = retained.root;
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
export const provenance = [...retained.provenance];
function source(name) {
  const text = read(name); provenance.push({path: name, sha256: crypto.createHash('sha256').update(text).digest('hex')});
  return text;
}
export const call = async (user, name, args) => (await asActor(user,
  'SELECT public.' + name + '(' + args.map((_, i) => '$' + (i + 1)).join(',') + ') value', args)).rows[0].value;
export const service = async (name, args) => (await asRole('service_role',
  'SELECT public.' + name + '(' + args.map((_, i) => '$' + (i + 1)).join(',') + ') value', args)).rows[0].value;
export function place(name = 'Paide') {return {country_code: 'EE', country_name: 'Eesti', place_name: name,
  region_name: name === 'Paide' ? 'Järvamaa' : 'Tartumaa', latitude: name === 'Paide' ? 58.886 : 58.378,
  longitude: name === 'Paide' ? 25.557 : 26.729, precision: 'locality', source: 'geoapify',
  source_id: 'synthetic:' + name, source_kind: 'city'};}
export function listing(name = 'Paide') {return {
  basics: {title: 'Synthetic location listing', description: 'Retained ordinary publication with its own coarse place.', condition: 'used'},
  price: {kind: 'free', amount: null, currency: null}, category_path: ['electronics', 'computers'],
  location: {country: 'Eesti', city: name, latitude: null, longitude: null},
  attributes: {manufacturer: '', part_number: '', oem_number: '', vehicle_brand: '', vehicle_model: '', vehicle_year: '', engine: ''},
  details: {}, language: 'et',
};}
// The current ordinary allocator and immutable guards are shared with later
// horse/service publication. Import their full accepted chain and require the
// exact final bodies, rather than rolling those helpers back to November 6.
export const verifiedRetainedFunctions = [];
for (const [name, signature, file] of [
  ['listing_publication_private.allocate_managed_publication_attempt_v1', 'uuid,uuid,uuid,bytea,jsonb,jsonb',
    'supabase/repairs/20261108_upload_capacity/01_capacity.sql'],
  ['listing_publication_private.assert_ordinary_publication_v1', 'uuid',
    'supabase/repairs/20261108_horse_publication/04_media_bridge.sql'],
  ['listing_publication_private.protect_attempt', '',
    'supabase/repairs/20261108_service_publication/05_media_bridge.sql'],
  ['listing_publication_private.pending_upload_reserved_bytes_v1', 'uuid',
    'supabase/repairs/20261108_upload_capacity/01_capacity.sql'],
  ['listing_publication_private.upload_object_is_published_web_v1', 'uuid',
    'supabase/repairs/20261108_service_publication/05_media_bridge.sql'],
  ['listing_publication_private.assert_non_horse_attempt_v1', 'uuid',
    'supabase/repairs/20261108_service_publication/05_media_bridge.sql'],
  ['listing_publication_private.final_receipt', 'uuid',
    'supabase/repairs/20261106_published_photo_addition/modules/07_deletion_receipts.sql'],
]) {
  const declaration = retained.retainedFunction(source(file), name), delimiter = /\bas\s+(\$[a-z_0-9]*\$)/i.exec(declaration);
  const start = delimiter.index + delimiter[0].length, body = declaration.slice(start, declaration.indexOf(delimiter[1], start));
  const observed = (await db.query('SELECT prosrc FROM pg_proc WHERE oid=$1::regprocedure', [name + '(' + signature + ')'])).rows[0].prosrc;
  const observedHash = crypto.createHash('sha256').update(observed).digest('hex'), sourceHash = crypto.createHash('sha256').update(body).digest('hex');
  assert.equal(observedHash, sourceHash, name);
  verifiedRetainedFunctions.push({signature: name + '(' + signature + ')', source: file, body_sha256: observedHash});
}
// A real accepted legacy intent predates this extension; no helper invents it.
export const legacyRequest = crypto.randomUUID();
export const legacy = await call(actors.owner, 'prepare_my_listing_publication_v1',
  [actors.owner, actors.ownerIdentity, legacyRequest, listing(), []]);

const account = source('supabase/releases/account-state-foundation-v1/foundation.sql');
const profile = source('supabase/releases/profile-location-v1/changes.sql');
const functions = ['profile_location_private.require_account', 'profile_location_private.lock_owner',
  'public.prepare_profile_location_v1'];
await db.exec(`
 ALTER TABLE auth.users ADD COLUMN created_at timestamptz DEFAULT clock_timestamp(),
  ADD COLUMN deleted_at timestamptz,ADD COLUMN banned_until timestamptz;
 ${account.slice(0, account.indexOf('-- @FUNCTIONS@'))}
 INSERT INTO account_lifecycle_private.account_states(account_user_id) SELECT id FROM auth.users;
 ${profile.slice(0, profile.indexOf('CREATE FUNCTION profile_location_private.require_account'))}
 ${functions.map(name => retained.retainedFunction(profile, name)).join('\n')}
 REVOKE ALL ON ALL FUNCTIONS IN SCHEMA profile_location_private FROM PUBLIC,anon,authenticated,service_role;
 REVOKE ALL ON FUNCTION public.prepare_profile_location_v1(uuid,uuid,jsonb) FROM PUBLIC,anon,authenticated,service_role;
 GRANT EXECUTE ON FUNCTION public.prepare_profile_location_v1(uuid,uuid,jsonb) TO service_role;
`);
await db.exec(source('supabase/releases/offer-location-v1/01_common.sql'));
await db.exec(source('supabase/releases/offer-location-v1/02_listing.sql'));
export const prepareSelection = async (location = place(), user = actors.owner, identity = actors.ownerIdentity) =>
  service('prepare_profile_location_v1', [user, identity, location]);
export const prepare = async (request, command, input = listing(), user = actors.owner, identity = actors.ownerIdentity) =>
  call(user, 'prepare_my_listing_publication_with_location_v1', [user, identity, request, input, [], command]);
const confirmations = new Map();
export async function publish(snapshot) {
  if (!confirmations.has(snapshot.attempt_id)) {
    const confirmation = await call(snapshot.actor_user_id, 'get_my_listing_publication_confirmation_v1',
      [snapshot.actor_user_id, snapshot.identity_id, snapshot.attempt_id]);
    confirmations.set(snapshot.attempt_id, confirmation.confirmation.confirmation_sha256);
  }
  return call(snapshot.actor_user_id, 'publish_my_listing_v1',
    [snapshot.actor_user_id, snapshot.identity_id, snapshot.attempt_id, confirmations.get(snapshot.attempt_id)]);
}
