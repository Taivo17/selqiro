// Actual retained ordinary publication and candidate owner edit SQL in a disposable
// PostgreSQL database. The fixture records exact accepted-source declarations.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {db, actors, asActor, asRole, withActorContext, call, place, listing, prepareSelection, prepare, publish,
 legacy, provenance, dependencies, applyDetails, readDetails, saveDetails} from './fixture.mjs';
const passed = [], record = name => {passed.push(name); console.log('PASS ' + name);};
let nativeConcurrency = false;
async function denied(operation, code, message) {await assert.rejects(operation, error => {
 assert.equal(error.code, code, error.message); if (message) assert.equal(error.message, message); return true;
});}
const carKeys = ['brand', 'model', 'year', 'generation', 'fuel', 'engine', 'power', 'gearbox', 'drivetrain',
 'mileage', 'vin', 'registration_number', 'body_type', 'doors', 'seats', 'color', 'inspection_valid_until'];
const clone = value => JSON.parse(JSON.stringify(value));
const row = async id => (await db.query('SELECT to_jsonb(l) value FROM public.listings l WHERE id=$1', [id])).rows[0].value;
const saved = async id => (await readDetails(id)).snapshot;
const binding = async id => (await db.query(`SELECT c.binding_id,c.request_key,c.location FROM offer_location_private.listing_locations l
 JOIN offer_location_private.command_locations c ON c.binding_id=l.binding_id WHERE l.listing_id=$1`, [id])).rows[0] ?? null;
const selectCount = async id => Number((await db.query('SELECT count(*) n FROM profile_location_private.selections WHERE selection_id=$1', [id])).rows[0].n);
const privateEvidence = async () => (await db.query(`SELECT jsonb_build_object(
 'attempts',(SELECT jsonb_agg(to_jsonb(a) ORDER BY a.id) FROM listing_publication_private.attempts a),
 'publications',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.attempt_id) FROM listing_publication_private.publications p),
 'attempt_locations',(SELECT jsonb_agg(to_jsonb(l) ORDER BY l.attempt_id) FROM offer_location_private.listing_attempt_locations l),
 'photos',(SELECT jsonb_agg(to_jsonb(i)) FROM public.listing_images i)) value`)).rows[0].value;
try {
 const input = listing(); input.basics.title = 'Mercedes retained owner edit fixture';
 input.category_path = ['vehicles', 'cars', 'passenger_cars'];
 input.attributes.engine = '3,0 v6';
 input.details = Object.fromEntries(carKeys.filter(key => key !== 'engine').map(key => [key, key === 'mileage' ? '0' : key]));
 const publicationKey = crypto.randomUUID(), selection = await prepareSelection();
 const prepared = await prepare(publicationKey, {action: 'select', selection_id: selection.selection_id}, input);
 const published = await publish(prepared), id = published.listing_id;
 const historical = await publish(legacy), historicalBefore = await row(historical.listing_id);
 await db.query('INSERT INTO public.identity_profiles(identity_id,display_name,country,city) VALUES($1,$2,$3,$4) ON CONFLICT(identity_id) DO UPDATE SET country=EXCLUDED.country,city=EXCLUDED.city',
  [actors.ownerIdentity, 'Synthetic owner', 'Eesti', 'Paide']);
 await db.query('INSERT INTO profile_location_private.profile_locations(identity_id,location) VALUES($1,$2)', [actors.ownerIdentity, place()]);
 const beforeInstall = await row(id), immutable = await privateEvidence(), originalBinding = await binding(id);
 await applyDetails();
 assert.deepEqual(await row(id), beforeInstall); assert.deepEqual(await row(historical.listing_id), historicalBefore);
 assert.deepEqual(await privateEvidence(), immutable);
 record('additive_install_preserves_existing_rows_photos_and_publication_evidence');

 let current = await saved(id);
 assert.equal(current.baseline.length, 64); assert.deepEqual(current.category_path, input.category_path);
 assert.deepEqual(Object.keys(current.fields).sort(), [...carKeys].sort());
 assert.equal(current.fields.engine, '3,0 v6'); assert.equal(current.fields.inspection_valid_until, 'inspection_valid_until');
 assert.deepEqual(current.location, place()); assert.equal(current.city, 'Paide');
 const publicDetails = (await db.query('SELECT public.public_listing_detail_values_v1(l) value FROM public.listings l WHERE id=$1', [id])).rows[0].value;
 assert.equal(publicDetails.fields.length, 17); assert(publicDetails.fields.some(value => value.key === 'inspection_valid_until'));
 for (const [parts, field] of [[['vehicles', 'aviation', 'aircraft_parts'], 'certification_documents'],
  [['electronics', 'gaming'], 'online_account_included']]) {
  const ownerRow = {id: 900001, identity_id: actors.ownerIdentity, category: parts[0], subcategory: parts[1],
   details: {...(parts[2] ? {detailCategory: parts[2]} : {}), [field]: 'owner value'}};
  const ownerProjection = (await db.query(`SELECT offer_location_private.listing_details_snapshot_v1(
   jsonb_populate_record(NULL::public.listings,$1::jsonb)) value`, [ownerRow])).rows[0].value;
  assert.equal(ownerProjection.fields[field], 'owner value');
  const edited = (await db.query(`SELECT public.public_listing_detail_values_v1(
   offer_location_private.apply_listing_detail_changes_v1(jsonb_populate_record(NULL::public.listings,$1::jsonb),$2::jsonb)) value`,
   [ownerRow, {[field]: 'changed owner value'}])).rows[0].value;
  assert(!edited.fields.some(value => value.key === field));
 }
 record('all_seventeen_created_car_fields_survive_storage_owner_read_and_public_projection');

 // Historical unknown JSON is deliberately seeded after genuine publication.
 // An owner patch must preserve it byte-for-value instead of serializing the form.
 await withActorContext(actors.owner, () => db.query(`UPDATE public.listings SET details=details||$2::jsonb WHERE id=$1`,
  [id, {retained_private_key: {nested: [0, false, null, 'unchanged']}, mileage: 0, seats: false, null_legacy: null}]));
 current = await saved(id); assert.equal(current.fields.mileage, '0'); assert.equal(current.fields.seats, 'false');
 const beforePatch = await row(id), changed = await saveDetails(id, current.baseline, {gearbox: 'automaat'});
 assert.equal(changed.changed, true); assert.equal(changed.snapshot.fields.gearbox, 'automaat');
 const afterPatch = await row(id);
 assert.deepEqual(afterPatch.details, {...beforePatch.details, gearbox: 'automaat'});
 for (const [key, value] of Object.entries(beforePatch)) if (!['details', 'search_text', 'updated_by_user_id', 'updated_at'].includes(key))
  assert.deepEqual(afterPatch[key], value, key + ' preserved');
 assert.deepEqual(await binding(id), originalBinding);
 record('single_detail_patch_preserves_unknown_nested_json_native_zero_false_null_prices_and_images');

 current = await saved(id);
 const noOp = await saveDetails(id, current.baseline, {mileage: '0', seats: 'false'});
 assert.equal(noOp.changed, false); assert.equal(noOp.snapshot.baseline, current.baseline);
 assert.equal((await row(id)).details.mileage, 0); assert.equal((await row(id)).details.seats, false);
 record('unchanged_scalar_projection_does_not_convert_zero_or_false_into_strings');

 await withActorContext(actors.owner, () => db.query('UPDATE public.listings SET engine=NULL,details=details||$2::jsonb WHERE id=$1', [id, {engine: 'legacy engine'}]));
 current = await saved(id); assert.equal(current.fields.engine, 'legacy engine');
 const clearedAttribute = await saveDetails(id, current.baseline, {engine: ''});
 assert.equal(clearedAttribute.snapshot.fields.engine, ''); assert.equal((await row(id)).engine, null);
 assert.equal(Object.hasOwn((await row(id)).details, 'engine'), false);
 record('edited_legacy_attribute_is_merged_and_clearing_does_not_resurrect_json_fallback');

 const frozen = await saved(id);
 await withActorContext(actors.owner, () => db.query('UPDATE public.listings SET details=details||$2::jsonb WHERE id=$1', [id, {unseen: 'concurrent'}]));
 await denied(() => saveDetails(id, frozen.baseline, {color: 'lost update'}), '40001', 'listing_details_conflict');
 assert.equal((await saved(id)).fields.color, 'color');
 current = await saved(id);
 await withActorContext(actors.owner, () => db.query('UPDATE public.listings SET title=$2,description=$3 WHERE id=$1', [id, 'Concurrent basics title', 'Concurrent description']));
 assert.equal((await saved(id)).baseline, current.baseline);
 await saveDetails(id, current.baseline, {color: 'must'});
 assert.equal((await row(id)).title, 'Concurrent basics title'); assert.equal((await row(id)).description, 'Concurrent description');
 record('full_raw_detail_cas_rejects_hidden_changes_but_preserves_concurrent_basic_edits');

 current = await saved(id); const esna = place('Esna'), newTicket = await prepareSelection(esna);
 const newKey = crypto.randomUUID(); const moved = await saveDetails(id, current.baseline, {vin: 'new-vin'},
  {action: 'select', selection_id: newTicket.selection_id}, actors.owner, actors.ownerIdentity, newKey);
 assert.deepEqual(moved.snapshot.location, esna); assert.equal(moved.snapshot.city, 'Esna'); assert.equal(moved.snapshot.fields.vin, 'new-vin');
 assert.equal((await row(id)).listing_lat, null); assert.equal((await row(id)).listing_lng, null); assert.equal(await selectCount(newTicket.selection_id), 0);
 assert.equal((await binding(id)).request_key, newKey); assert.notEqual((await binding(id)).binding_id, originalBinding.binding_id);
 assert.deepEqual((await db.query('SELECT location FROM offer_location_private.command_locations WHERE binding_id=$1', [originalBinding.binding_id])).rows[0].location, place());
 assert.deepEqual((await db.query('SELECT location FROM profile_location_private.profile_locations WHERE identity_id=$1', [actors.ownerIdentity])).rows[0].location, place());
 assert.equal((await db.query('SELECT city FROM public.identity_profiles WHERE identity_id=$1', [actors.ownerIdentity])).rows[0].city, 'Paide');
 assert.deepEqual(await privateEvidence(), immutable);
 record('verified_edit_moves_only_this_listing_with_new_binding_and_unchanged_profile_publication_receipt');

 current = await saved(id); const ticket = await prepareSelection(place('Tartu')), stable = await row(id), stableBinding = await binding(id);
 await denied(() => saveDetails(id, current.baseline, {unknown_key: 'no'}, {action: 'select', selection_id: ticket.selection_id}), '22023', 'listing_details_invalid');
 await denied(() => saveDetails(id, current.baseline, {color: 'no'}, {action: 'select', location: place('Tartu')}), '22023', 'PROFILE_EDITOR_INVALID_INPUT');
 assert.deepEqual(await row(id), stable); assert.deepEqual(await binding(id), stableBinding); assert.equal(await selectCount(ticket.selection_id), 1);
 const foreignTicket = await prepareSelection(place(), actors.peer, actors.peerIdentity);
 await denied(() => saveDetails(id, current.baseline, {color: 'no'}, {action: 'select', selection_id: foreignTicket.selection_id}), '42501', 'PROFILE_EDITOR_FORBIDDEN');
 const expired = await prepareSelection();
 await db.query("UPDATE profile_location_private.selections SET created_at=statement_timestamp()-interval '30 minutes',expires_at=statement_timestamp()-interval '15 minutes' WHERE selection_id=$1", [expired.selection_id]);
 await denied(() => saveDetails(id, current.baseline, {color: 'no'}, {action: 'select', selection_id: expired.selection_id}), '22023', 'LOCATION_SELECTION_EXPIRED');
 assert.deepEqual(await row(id), stable); assert.equal(await selectCount(expired.selection_id), 1);
 record('bad_patches_raw_coordinates_foreign_and_expired_tickets_leave_row_binding_and_ticket_atomic');

 await denied(() => saveDetails(id, current.baseline, {color: 'no'}, {action: 'keep'}, actors.owner, actors.ownerIdentity, publicationKey), '40001', 'listing_details_conflict');
 await denied(() => saveDetails(id, current.baseline, {color: 'no'}, {action: 'keep'}, actors.owner, actors.ownerIdentity, newKey), '40001', 'listing_details_conflict');
 assert.deepEqual(await row(id), stable);
 record('an_edit_cannot_reuse_or_rebind_publication_or_prior_location_request_keys');

 const cleared = await saveDetails(id, current.baseline, {}, {action: 'clear'});
 assert.equal(cleared.snapshot.location, null); assert.equal(cleared.snapshot.city, null); assert.equal(cleared.snapshot.country, null);
 assert.equal((await binding(id)).location, null); assert.equal((await row(id)).listing_lat, null);
 const legacySnapshot = await saved(historical.listing_id);
 assert.equal(legacySnapshot.location, null); assert.equal(legacySnapshot.city, historicalBefore.city);
 const legacyNoOp = await saveDetails(historical.listing_id, legacySnapshot.baseline);
 assert.equal(legacyNoOp.changed, false); assert.deepEqual(await row(historical.listing_id), historicalBefore);
 assert.equal(await binding(historical.listing_id), null);
 record('explicit_clear_removes_only_listing_point_and_untouched_legacy_text_is_never_backfilled');

 for (const role of ['anon', 'service_role']) for (const signature of [
  'public.get_my_listing_details_v1(text,uuid,uuid)', 'public.save_my_listing_details_v1(text,uuid,uuid,uuid,text,jsonb,jsonb)'])
  assert.equal((await db.query('SELECT has_function_privilege($1,$2,\'EXECUTE\') ok', [role, signature])).rows[0].ok, false);
 for (const role of ['anon', 'authenticated', 'service_role']) {
  const permissions = (await db.query(`SELECT has_function_privilege($1,p.oid,'EXECUTE') allowed FROM pg_proc p
   JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='offer_location_private'`, [role])).rows;
  assert(permissions.every(value => !value.allowed));
 }
 await denied(() => readDetails(id, actors.peer, actors.peerIdentity), '42501');
 await denied(() => readDetails(id, actors.owner, actors.otherIdentity), '42501');
 await db.query("UPDATE auth.users SET banned_until=clock_timestamp()+interval '1 hour' WHERE id=$1", [actors.owner]);
 await denied(() => readDetails(id), '42501');
 await db.query('UPDATE auth.users SET banned_until=NULL WHERE id=$1', [actors.owner]);
 await db.query('UPDATE public.profiles SET active_identity_id=$2 WHERE id=$1', [actors.owner, actors.otherIdentity]);
 await denied(() => readDetails(id), '42501');
 await db.query('UPDATE public.profiles SET active_identity_id=$2 WHERE id=$1', [actors.owner, actors.ownerIdentity]);
 assert.deepEqual(await privateEvidence(), immutable);
 record('owner_identity_account_and_private_helper_permissions_remain_enforced');

 // Two independent native connections really contend for the same listing.
 // Holding its row until both calls are waiting proves this is not a sequential
 // replay of the client-side baseline check. The account/profile lock order stays
 // inside the retained owner guard, and the second writer must reject stale CAS.
 if (process.env.SELQIRO_LISTING_DETAILS_TEST_PORT && process.env.SELQIRO_TEST_RUNTIME) {
  const require = createRequire(process.env.SELQIRO_TEST_RUNTIME + '/package.json'), {Client} = require('pg');
  const connections = [0, 1].map(() => new Client({host: '127.0.0.1', port: Number(process.env.SELQIRO_LISTING_DETAILS_TEST_PORT),
   user: 'postgres', database: 'selqiro_listing_details_fixture'}));
  await Promise.all(connections.map(async client => {await client.connect();
   await client.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [actors.owner]); await client.query('SET ROLE authenticated');}));
  try {
   current = await saved(id); await db.exec('BEGIN');
   await db.query('SELECT id FROM public.listings WHERE id=$1 FOR UPDATE', [id]);
   const attempts = connections.map((client, index) => client.query(`SELECT public.save_my_listing_details_v1($1,$2,$3,$4,$5,$6,$7) value`,
    [String(id), actors.ownerIdentity, actors.owner, crypto.randomUUID(), current.baseline, {color: 'concurrent-' + index}, {action: 'keep'}]));
   const outcomes = Promise.allSettled(attempts);
   let waiting = 0;
   for (let attempt = 0; attempt < 100 && waiting < 2; attempt++) {
    waiting = Number((await db.query(`SELECT count(*) n FROM pg_stat_activity WHERE pid<>pg_backend_pid()
     AND datname=current_database() AND query LIKE 'SELECT public.save_my_listing_details_v1%' AND wait_event_type='Lock'`)).rows[0].n);
    if (waiting < 2) await new Promise(resolve => setTimeout(resolve, 10));
   }
   await db.exec('COMMIT'); const result = await outcomes;
   assert.equal(waiting, 2, 'both independent writers must have contended for locks');
   assert.equal(result.filter(value => value.status === 'fulfilled').length, 1);
   const refusal = result.find(value => value.status === 'rejected').reason;
   assert.equal(refusal.code, '40001'); assert.equal(refusal.message, 'listing_details_conflict');
   const committed = result.find(value => value.status === 'fulfilled').value.rows[0].value;
   assert.equal((await saved(id)).fields.color, committed.snapshot.fields.color);
   assert.deepEqual(await privateEvidence(), immutable); nativeConcurrency = true;
   record('two_native_contending_writers_commit_exactly_one_full_baseline_and_reject_the_stale_other');
  } finally {await db.exec('ROLLBACK'); await Promise.all(connections.map(client => client.end()));}
 }

 const report = {suite: 'listing-details-location-native', passed: passed.length, cases: passed,
  postgres: (await db.query('SHOW server_version')).rows[0].server_version, dependencies,
  evidence_boundary: 'Actual accepted retained SQL and candidate owner edit functions in a disposable native PostgreSQL fixture; no live account or provider mutation.',
  retained_sources: provenance, provider_io: false, native_concurrency: nativeConcurrency};
 if (process.env.SELQIRO_LISTING_DETAILS_OUTPUT) fs.writeFileSync(process.env.SELQIRO_LISTING_DETAILS_OUTPUT, JSON.stringify(report, null, 2) + '\n');
 console.log(JSON.stringify({passed: passed.length, postgres: report.postgres}));
} finally {await db.close();}
