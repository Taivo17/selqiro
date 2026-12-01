// Real retained prepare/normalize/allocator/confirmation/publish and new triggers.
// No Storage IO is needed for these zero-image listing cases.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import {db,actors,asActor,asRole,withActorContext,call,place,listing,prepareSelection,prepare,publish,legacy,legacyRequest,provenance,verifiedRetainedFunctions} from './listing-fixture.mjs';
const passed = [];
const record = name => {passed.push(name); console.log('PASS ' + name);};
const count = async table => Number((await db.query('SELECT count(*) count FROM ' + table)).rows[0].count);
const binding = async request => call(actors.owner, 'get_my_offer_location_binding_v1',
  [actors.owner, actors.ownerIdentity, 'listing', request]);
async function denied(operation, code, message) {
  await assert.rejects(operation, error => {assert.equal(error.code, code, error.message);
    if (message) assert.equal(error.message, message); return true;});
}
try {
  assert.equal(await count('offer_location_private.command_locations'), 0);
  assert.equal(await count('offer_location_private.listing_attempt_locations'), 0);
  assert.equal(await count('offer_location_private.listing_locations'), 0);
  const legacyBefore = (await db.query('SELECT to_jsonb(a) value FROM listing_publication_private.attempts a WHERE id=$1', [legacy.attempt_id])).rows[0].value;
  record('installation_does_not_backfill_legacy_attempts_or_listings');

  const request = crypto.randomUUID(), ticket = await prepareSelection();
  const fresh = await prepare(request, {action: 'select', selection_id: ticket.selection_id});
  assert.equal(fresh.payload.version, 1); assert.equal(fresh.payload.location.latitude, null);
  assert(!Object.hasOwn(fresh.payload, 'locationCommand'));
  const fingerprints = (await db.query('SELECT encode(intent_sha256,\'hex\') value FROM listing_publication_private.attempts WHERE id=ANY($1::uuid[])',
    [[legacy.attempt_id, fresh.attempt_id]])).rows;
  assert.equal(fingerprints.length, 2); assert.equal(fingerprints[0].value, fingerprints[1].value);
  assert.deepEqual(await binding(request), {found: true, location: place()});
  assert.equal(await count('profile_location_private.selections'), 0);
  assert.equal(await count('offer_location_private.listing_locations'), 0);
  record('new_prepare_keeps_exact_v1_payload_fingerprint_and_binds_only_verified_coarse_location');

  const replay = await prepare(request, {action: 'replay'});
  assert.equal(replay.replayed, true); assert.equal(replay.attempt_id, fresh.attempt_id);
  assert.equal(await count('offer_location_private.command_locations'), 1);
  const changed = listing(); changed.basics.title = 'Changed immutable input';
  await denied(() => prepare(request, {action: 'replay'}, changed), '22023', 'publication_request_conflict');
  const otherPoint = await prepareSelection(place('Tartu'));
  await denied(() => prepare(request, {action: 'select', selection_id: otherPoint.selection_id}, listing('Tartu')),
    '40001', 'PROFILE_EDITOR_CONFLICT');
  assert.deepEqual((await binding(request)).location, place());
  record('replay_uses_bound_point_after_ticket_consumption_and_rejects_content_or_location_changes');

  await denied(() => prepare(legacyRequest, {action: 'select', selection_id: otherPoint.selection_id}),
    '22023', 'OFFER_LOCATION_LEGACY_REQUEST');
  assert.deepEqual((await db.query('SELECT to_jsonb(a) value FROM listing_publication_private.attempts a WHERE id=$1', [legacy.attempt_id])).rows[0].value,
    legacyBefore);
  assert.equal((await binding(legacyRequest)).found, false);
  record('legacy_request_cannot_receive_retroactive_location_or_changed_snapshot');

  const wrong = crypto.randomUUID(), beforeAttempts = await count('listing_publication_private.attempts');
  await denied(() => prepare(wrong, {action: 'select', selection_id: otherPoint.selection_id}),
    '22023', 'OFFER_LOCATION_CONTENT_MISMATCH');
  await denied(() => prepare(crypto.randomUUID(), {action: 'select', location: place()}),
    '22023', 'PROFILE_EDITOR_INVALID_INPUT');
  const rawKey = crypto.randomUUID(), rawTicket = await prepareSelection();
  const rawInput = listing(); rawInput.location.latitude = '58.886123'; rawInput.location.longitude = '25.557123';
  await denied(() => prepare(rawKey, {action: 'select', selection_id: rawTicket.selection_id}, rawInput),
    '22023', 'publication_form_scope_invalid');
  assert.equal((await binding(rawKey)).found, false);
  assert.equal(Number((await db.query('SELECT count(*) n FROM profile_location_private.selections WHERE selection_id=$1', [rawTicket.selection_id])).rows[0].n), 1);
  assert.equal(await count('listing_publication_private.attempts'), beforeAttempts);
  assert.equal((await binding(wrong)).found, false);
  const foreign = await prepareSelection(place(), actors.peer, actors.peerIdentity);
  await denied(() => prepare(crypto.randomUUID(), {action: 'select', selection_id: foreign.selection_id}),
    '42501', 'PROFILE_EDITOR_FORBIDDEN');
  record('mismatched_country_city_raw_coordinates_and_foreign_tickets_fail_before_new_attempt');

  const stale = await prepareSelection(), expiredKey = crypto.randomUUID();
  await db.query("UPDATE profile_location_private.selections SET created_at=statement_timestamp()-interval '30 minutes',expires_at=statement_timestamp()-interval '15 minutes' WHERE selection_id=$1", [stale.selection_id]);
  await denied(() => prepare(expiredKey, {action: 'select', selection_id: stale.selection_id}),
    '22023', 'LOCATION_SELECTION_EXPIRED');
  assert.equal((await binding(expiredKey)).found, false);
  assert.equal(await count('listing_publication_private.attempts'), beforeAttempts);
  record('expired_first_selection_rolls_back_without_attempt_or_binding');

  const deniedKey = crypto.randomUUID(), current = await prepareSelection();
  const badInput = listing(); badInput.language = 'en';
  await denied(() => prepare(deniedKey, {action: 'select', selection_id: current.selection_id}, badInput),
    '22023', 'publication_form_scope_invalid');
  assert.equal((await binding(deniedKey)).found, false);
  assert.equal(Number((await db.query('SELECT count(*) n FROM profile_location_private.selections WHERE selection_id=$1', [current.selection_id])).rows[0].n), 1);
  record('accepted_delegate_failure_rolls_back_new_binding_and_preserves_owned_ticket');

  const published = await publish(fresh);
  assert.equal(published.state, 'published');
  const persisted = (await db.query(`SELECT c.location,l.country,l.city,l.listing_lat,l.listing_lng,b.binding_id
    FROM public.listings l JOIN offer_location_private.listing_locations b ON b.listing_id=l.id
    JOIN offer_location_private.command_locations c ON c.binding_id=b.binding_id WHERE l.id=$1`, [published.listing_id])).rows[0];
  assert.deepEqual(persisted.location, place()); assert.equal(persisted.country, 'Eesti'); assert.equal(persisted.city, 'Paide');
  assert.equal(persisted.listing_lat, null); assert.equal(persisted.listing_lng, null);
  const attemptBinding = (await db.query('SELECT binding_id FROM offer_location_private.listing_attempt_locations WHERE attempt_id=$1', [fresh.attempt_id])).rows[0];
  assert.equal(persisted.binding_id, attemptBinding.binding_id);
  assert.equal((await publish(fresh)).replayed, true);
  assert.equal(await count('offer_location_private.listing_locations'), 1);
  record('real_retained_final_writer_atomically_attaches_same_pointer_once_without_extra_role_grants');

  const legacyPublished = await publish(legacy);
  assert.equal(legacyPublished.state, 'published');
  assert.equal(await count('offer_location_private.listing_locations'), 1);
  record('real_legacy_publication_remains_unchanged_and_receives_no_location_pointer');

  await db.query('INSERT INTO public.identity_profiles(identity_id,display_name,country,city) VALUES($1,$2,$3,$4) ON CONFLICT(identity_id) DO UPDATE SET country=EXCLUDED.country,city=EXCLUDED.city',
    [actors.ownerIdentity, 'Synthetic owner', 'Eesti', 'Tartu']);
  await db.query('INSERT INTO profile_location_private.profile_locations(identity_id,location) VALUES($1,$2)', [actors.ownerIdentity, place('Tartu')]);
  assert.deepEqual((await binding(request)).location, place());
  assert.equal((await db.query('SELECT city FROM public.listings WHERE id=$1', [published.listing_id])).rows[0].city, 'Paide');
  await withActorContext(actors.owner, () => db.query('UPDATE public.listings SET description=$2 WHERE id=$1', [published.listing_id, 'Unrelated description change']));
  assert.equal(await count('offer_location_private.listing_locations'), 1);
  await withActorContext(actors.owner, () => db.query('UPDATE public.listings SET city=$2 WHERE id=$1', [published.listing_id, 'Different legacy text']));
  assert.equal(await count('offer_location_private.listing_locations'), 0);
  assert.deepEqual((await binding(request)).location, place());
  record('later_profile_or_content_changes_do_not_move_point_but_legacy_place_edit_invalidates_pointer');

  for (const role of ['anon', 'authenticated', 'service_role']) {
    for (const relation of ['command_locations', 'listing_attempt_locations', 'listing_locations'])
      await denied(() => asRole(role, 'SELECT * FROM offer_location_private.' + relation), '42501');
    const grants = (await db.query(`SELECT has_function_privilege($1,p.oid,'EXECUTE') allowed FROM pg_proc p
      JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='offer_location_private'`, [role])).rows;
    assert(grants.every(row => !row.allowed));
  }
  for (const role of ['anon', 'service_role']) await denied(() => asRole(role,
    'SELECT public.prepare_my_listing_publication_with_location_v1($1,$2,$3,$4,$5,$6)',
    [actors.owner, actors.ownerIdentity, crypto.randomUUID(), listing(), [], {action: 'clear'}]), '42501');
  await denied(() => asActor(actors.peer, 'SELECT public.prepare_my_listing_publication_with_location_v1($1,$2,$3,$4,$5,$6)',
    [actors.owner, actors.ownerIdentity, crypto.randomUUID(), listing(), [], {action: 'clear'}]), '42501', 'PROFILE_EDITOR_AUTH_CHANGED');
  await db.query('UPDATE public.profiles SET active_identity_id=$2 WHERE id=$1', [actors.owner, actors.otherIdentity]);
  await denied(() => prepare(crypto.randomUUID(), {action: 'clear'}), '42501', 'PROFILE_EDITOR_ACTOR_CHANGED');
  await db.query('UPDATE public.profiles SET active_identity_id=$2 WHERE id=$1', [actors.owner, actors.ownerIdentity]);
  await db.query("UPDATE auth.users SET banned_until=clock_timestamp()+interval '1 hour' WHERE id=$1", [actors.owner]);
  await denied(() => prepare(crypto.randomUUID(), {action: 'clear'}), '42501', 'PROFILE_EDITOR_FORBIDDEN');
  await db.query('UPDATE auth.users SET banned_until=NULL WHERE id=$1', [actors.owner]);
  record('private_relations_helpers_roles_identity_and_account_availability_are_enforced');

  const report = {suite: 'offer-location-listing-sql', passed: passed.length, cases: passed,
    postgres: (await db.query('SHOW server_version')).rows[0].server_version,
    evidence_boundary: 'Actual accepted retained SQL chain plus candidate listing location adapter in isolated native PostgreSQL; no hosted database or provider access.',
    retained_sources: provenance, verified_retained_functions: verifiedRetainedFunctions,
    harness: ['listing-fixture.mjs', 'listing-sql.test.mjs'].map(name => ({path: 'tests/offer-location-v1/' + name,
      sha256: crypto.createHash('sha256').update(fs.readFileSync(new URL(name, import.meta.url))).digest('hex')})),
    provider_io: false, native_concurrency: false};
  if (process.env.SELQIRO_OFFER_LISTING_OUTPUT) fs.writeFileSync(process.env.SELQIRO_OFFER_LISTING_OUTPUT, JSON.stringify(report, null, 2) + '\n', {flag: 'wx'});
  console.log(JSON.stringify(report));
} finally {await db.close();}
