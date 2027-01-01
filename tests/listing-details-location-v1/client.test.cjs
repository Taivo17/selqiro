/* Actual TypeScript contracts and session. No live browser, account or provider IO. */
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ts = require('typescript');
const root = path.resolve(__dirname, '../..'), cache = new Map();
const clone = value => JSON.parse(JSON.stringify(value));
function load(relative) {
 const file = path.resolve(root, relative), name = path.relative(root, file).split(path.sep).join('/');
 assert(file.startsWith(root + path.sep));
 if (name === 'src/entities/listing/api/getListingActivityActor.ts') return {getListingActivityActor() {throw Error('Live actor forbidden');}};
 if (name === 'src/entities/listing/api/publicationJourneyClient.ts') return {publicationJourneyRequest() {throw Error('Live transport forbidden');}};
 if (name.endsWith('.json')) return {default: JSON.parse(fs.readFileSync(file, 'utf8'))};
 if (cache.has(file)) return cache.get(file).exports;
 const mod = {exports: {}}; cache.set(file, mod);
 const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {fileName: file,
  compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS}}).outputText;
 const localRequire = spec => {assert(spec.startsWith('.'), 'unexpected external dependency ' + spec);
  return load(path.resolve(path.dirname(file), spec) + (spec.endsWith('.json') ? '' : '.ts'));};
 vm.runInNewContext(code, {module: mod, exports: mod.exports, require: localRequire, AbortController, URLSearchParams,
  setTimeout, clearTimeout, TextEncoder, Intl, JSON, Object, Array, String, Number, Map, Set, Error, Promise}, {filename: file});
 return mod.exports;
}
const fields = load('src/entities/listing/model/listingDetailFields.ts');
const model = load('src/entities/listing/model/listingDetailsEdit.ts');
const draft = load('src/features/listing-edit/model/listingDetailsDraft.ts');
const location = load('src/entities/location/model/offerLocation.ts');
const {ListingDetailsSession} = load('src/features/listing-edit/model/listingDetailsSession.ts');
const {createListingDetailsApi} = load('src/entities/listing/api/listingDetailsEditClient.ts');
const {buildDetailRows} = load('src/features/listing-detail/model/listingDetailRows.ts');
const {CATEGORY_TREE} = load('lib/categories.ts');
const key = {userId: '11111111-1111-4111-8111-111111111111', identityId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', listingId: '1001'};
const requestKey = '22222222-2222-4222-8222-222222222222';
const category = ['vehicles', 'cars', 'passenger_cars'];
const carKeys = ['brand', 'model', 'year', 'generation', 'fuel', 'engine', 'power', 'gearbox', 'drivetrain',
 'mileage', 'vin', 'registration_number', 'body_type', 'doors', 'seats', 'color', 'inspection_valid_until'];
const point = name => ({country_code: 'EE', country_name: 'Eesti', place_name: name, region_name: 'Järva maakond',
 latitude: 58.886, longitude: 25.557, precision: 'locality', source: 'geoapify', source_id: 'synthetic-' + name, source_kind: 'city'});
function snapshot(extra = {}) {return {schema_version: 1, listing_id: key.listingId, identity_id: key.identityId,
 baseline: 'a'.repeat(64), category_path: category, fields: Object.fromEntries(carKeys.map(name => [name, name === 'mileage' ? '0' : name])),
 location: point('Esna'), country: 'Eesti', city: 'Esna', ...extra};}
const envelope = value => ({schema_version: 1, actor_id: key.userId, snapshot: value});
function command(extra = {}) {return model.bindListingDetailsCommand({key, requestKey, baseline: snapshot(), changes: {gearbox: 'automaat'},
 location: {action: 'keep'}, ...extra});}
function saved(cmd) {const wanted = cmd.location.action === 'keep' ? cmd.baseline.location : cmd.location.action === 'select' ? cmd.location.selection.location : null;
 return {...envelope({...clone(cmd.baseline), baseline: 'b'.repeat(64), fields: {...cmd.baseline.fields, ...cmd.changes}, location: wanted,
  country: cmd.location.action === 'keep' ? cmd.baseline.country : wanted?.country_name ?? null,
  city: cmd.location.action === 'keep' ? cmd.baseline.city : wanted?.place_name ?? null}), changed: true};}
const defer = () => {let resolve, reject; const promise = new Promise((a, b) => {resolve = a; reject = b;}); return {resolve, reject, promise};};

test('create/edit share all 17 car fields and all registry leaves match the retained SQL display registry', () => {
 assert.deepEqual(clone(fields.listingDetailFields(category).map(value => value.key)), carKeys);
 const {ordinaryDetailFields} = load('src/features/listing-create/model/ordinaryListingFields.ts');
 const sql = fs.readFileSync(path.join(root, 'supabase/releases/listing-publication-hosted-preview-v1/40_read_models_and_owner.sql'), 'utf8');
 const expected = new Map([...sql.matchAll(/WHEN ARRAY\[([^\]]+)\]::text\[\] THEN '([^']+)'::jsonb/g)]
  .map(match => [JSON.stringify([...match[1].matchAll(/'([^']+)'/g)].map(value => value[1])), JSON.parse(match[2]).map(value => value.key).filter(value => value !== 'condition')]));
 let checked = 0;
 function visit(nodes, parents = []) {for (const node of nodes) {const parts = [...parents, node.value];
  if (node.children?.length) visit(node.children, parts);
  else {const actual = clone(fields.listingDetailFields(parts).map(field => field.key));
   const retained = expected.get(JSON.stringify(parts)) ?? [];
   const ownerOnly = parts.join('/') === 'vehicles/aviation/aircraft_parts' ? ['certification_documents']
    : parts.join('/') === 'electronics/gaming' ? ['online_account_included'] : [];
   assert.deepEqual([...actual].sort(), [...retained, ...ownerOnly].sort(), parts.join('/'));
   assert.deepEqual(clone(ordinaryDetailFields(parts)), clone(fields.listingDetailFields(parts))); checked++;}
 }}
 visit(CATEGORY_TREE); assert(checked > 100);
 assert.equal(fields.listingDetailFields(['cars', 'passenger_cars']).length, 0);
 assert.equal(fields.listingDetailFields(['vehicles', 'cars']).length, 0);
});
test('expanded public details contain every field beyond the former twelve-row limit, including 0 and false', () => {
 const listing = {category: 'vehicles', subcategory: 'cars', condition: 'used', locationLabel: 'Esna · Eesti', sellerName: 'Owner',
  details: {...Object.fromEntries(carKeys.map(name => [name, name])), mileage: 0, seats: false, null_field: null, empty_field: ''}};
 const rows = clone(buildDetailRows(listing, 'et'));
 assert.equal(rows.length, 22); assert(rows.some(([label, value]) => value === 'inspection_valid_until'));
 assert(rows.some(([label, value]) => value === '0')); assert(rows.some(([label, value]) => value === 'Ei'));
 assert(!rows.some(([label]) => label === 'null field' || label === 'empty field'));
});
test('edit read retains all stored strings and restores listing Esna, never a profile Paide default', () => {
 const stored = snapshot(); stored.fields.gearbox = '  vana\n tekst  ';
 const parsed = model.parseListingDetailsRead(envelope(stored), key), form = draft.listingDetailsDraft(parsed);
 assert.deepEqual(clone(parsed), stored); assert.equal(form.location.placeQuery, 'Esna'); assert.equal(form.location.mode, 'keep');
 assert.equal(draft.listingDetailsDirty(parsed, form), false);
 assert.deepEqual(clone(draft.listingDetailsChanges(parsed, {...form, fields: {...form.fields, color: 'must'}})), {color: 'must'});
});
test('legacy location text remains visible and unchanged without invented coordinates or provider identity', () => {
 const stored = snapshot({location: null, country: 'Estonia', city: 'Vana asukoht'}), form = draft.listingDetailsDraft(stored);
 assert.equal(form.location.countryQuery, 'Estonia'); assert.equal(form.location.placeQuery, 'Vana asukoht');
 assert.equal(form.location.countryCode, null); assert.equal(form.location.savedLocation, null);
 assert.deepEqual(clone(draft.listingDetailsCommand(key, stored, {...form, fields: {...form.fields, color: 'must'}}, requestKey).location), {action: 'keep'});
});
for (const [name, change] of [['wrong actor', value => value.actor_id = requestKey], ['wrong listing', value => value.snapshot.listing_id = '1002'],
 ['wrong identity', value => value.snapshot.identity_id = requestKey], ['extra projected key', value => value.snapshot.fields.private = 'x'],
 ['missing projected key', value => delete value.snapshot.fields.vin], ['numeric projected value', value => value.snapshot.fields.mileage = 0],
 ['tampered point label', value => value.snapshot.city = 'Paide'], ['malformed hash', value => value.snapshot.baseline = 'a'.repeat(32)]]) {
 test('strict snapshot rejects ' + name, () => {const value = envelope(snapshot()); change(value); assert.throws(() => model.parseListingDetailsRead(value, key));});
}
test('unchanged oversized historical values are preserved while changed input has creation limits', () => {
 const stored = snapshot(); stored.fields.gearbox = 'x'.repeat(2000); stored.fields.mileage = '0'; stored.fields.seats = 'false';
 const form = draft.listingDetailsDraft(stored);
 const cmd = draft.listingDetailsCommand(key, stored, {...form, fields: {...form.fields, color: 'must'}}, requestKey);
 assert.deepEqual(clone(cmd.changes), {color: 'must'}); assert.equal(cmd.baseline.fields.gearbox.length, 2000);
 for (const changes of [{engine: 'x'.repeat(161)}, {color: 'x'.repeat(1001)}, {private: 'x'}, {color: '\0'}, {color: '\ud800'}])
  assert.throws(() => command({changes}), error => error.code === 'invalid');
 assert.equal(fields.validListingDetailText('😀'.repeat(1000), 'color'), true);
});
for (const [name, change] of [['field silently dropped', value => value.snapshot.fields.vin = ''],
 ['location silently changed', value => {value.snapshot.location = point('Paide'); value.snapshot.city = 'Paide';}],
 ['wrong actor', value => value.actor_id = requestKey], ['unchanged hash for changed save', value => value.snapshot.baseline = 'a'.repeat(64)]]) {
 test('save acknowledgement rejects ' + name, () => {const cmd = command(), result = saved(cmd); change(result);
  assert.throws(() => model.parseListingDetailsSaved(result, cmd));});
}
test('clear and verified select acknowledgements match the exact chosen point', () => {
 for (const next of [{action: 'clear'}, {action: 'select', selection: {location: point('Paide'), proof: 'synthetic.proof', expires_at: 1999999999}}]) {
  const cmd = command({location: next}); assert.deepEqual(clone(model.parseListingDetailsSaved(saved(cmd), cmd)), clone(saved(cmd).snapshot));
 }
});
function sessionFixture(options = {}) {
 const calls = []; let stored = snapshot(), read = async () => stored, save = async command => saved(command).snapshot;
 const session = new ListingDetailsSession(key, {read: (...args) => {calls.push(['read', ...args]); return read(...args);},
  save: (...args) => {calls.push(['save', ...args]); return save(...args);}}, () => requestKey);
 session.setContext(key);
 return {session, calls, set read(value) {read = value;}, set save(value) {save = value;}, set stored(value) {stored = value;}};
}
const changeColor = (session, color = 'must') => {const form = session.getSnapshot().draft; session.change({...form, fields: {...form.fields, color}});};
test('session has an immediate one-write gate and keeps the immutable mounted listing context', async () => {
 const f = sessionFixture(); await f.session.load(); changeColor(f.session); const pending = defer(); f.save = () => pending.promise;
 const first = f.session.save(), duplicate = f.session.save();
 assert.equal(f.calls.filter(call => call[0] === 'save').length, 1); assert.equal(f.session.canEdit(), false);
 const cmd = f.calls.find(call => call[0] === 'save')[1]; assert.deepEqual(clone(cmd.changes), {color: 'must'});
 pending.resolve(saved(cmd).snapshot); await Promise.all([first, duplicate]);
 assert.equal(f.session.getSnapshot().message, 'saved'); assert.equal(f.session.isDirty(), false);
});
for (const problem of ['unknown', 'conflict']) test(problem + ' write requires read-only review and explicit replacement, never automatic retry', async () => {
 const f = sessionFixture(); await f.session.load(); changeColor(f.session); f.save = async () => {throw new model.ListingDetailsError(problem);};
 await f.session.save(); assert.equal(f.session.getSnapshot().problem, problem); assert.equal(f.session.canSave(), false);
 f.stored = snapshot({baseline: 'c'.repeat(64), fields: {...snapshot().fields, color: 'server'}});
 await f.session.reviewSaved(); assert.equal(f.session.getSnapshot().draft.fields.color, 'must'); assert.equal(f.session.getSnapshot().reviewed.fields.color, 'server');
 await f.session.save(); assert.equal(f.calls.filter(call => call[0] === 'save').length, 1);
 f.session.useReviewed(); assert.equal(f.session.getSnapshot().draft.fields.color, 'server'); assert.equal(f.session.getSnapshot().problem, null);
 assert.equal(f.session.isDirty(), false);
});
test('unfinished place text blocks a save even when other details changed', async () => {
 const f = sessionFixture(); await f.session.load(); changeColor(f.session); const form = f.session.getSnapshot().draft;
 f.session.change({...form, location: location.changeOfferLocationPlace(form.location, 'Tall')});
 assert.equal(f.session.canSave(), false); await f.session.save(); assert.equal(f.calls.filter(call => call[0] === 'save').length, 0);
});
test('identity change erases local drafts and ignores a late write acknowledgement', async () => {
 const f = sessionFixture(); await f.session.load(); changeColor(f.session); const pending = defer(); f.save = () => pending.promise;
 const saving = f.session.save(), cmd = f.calls.find(call => call[0] === 'save')[1]; f.session.setContext({...key, identityId: requestKey});
 assert.equal(f.session.getSnapshot().draft, null); pending.resolve(saved(cmd).snapshot); await saving;
 assert.equal(f.session.getSnapshot().closed, true); assert.equal(f.session.getSnapshot().snapshot, null); assert.equal(f.session.getSnapshot().message, null);
});
test('API post-write actor lookup failure is unknown and does not report a proven rejected write', async () => {
 let actors = 0, writes = 0; const cmd = command();
 const api = createListingDetailsApi(async action => {assert.equal(action, 'owner-edit-details-save'); writes++; return saved(cmd);},
  async () => {if (actors++ === 0) return key; throw {code: '42501'};});
 await assert.rejects(api.save(cmd), error => error.code === 'unknown'); assert.equal(writes, 1);
});
test('API preflight actor mismatch sends no request; cancelled dispatched write remains unknown', async () => {
 let writes = 0; const blocked = createListingDetailsApi(async () => {writes++;}, async () => ({...key, identityId: requestKey}));
 await assert.rejects(blocked.save(command()), error => error.code === 'context'); assert.equal(writes, 0);
 const started = defer(), waiting = defer(); const api = createListingDetailsApi(async () => {writes++; started.resolve(); return waiting.promise;}, async () => key);
 const controller = new AbortController(), saving = api.save(command(), controller.signal); await started.promise; controller.abort();
 await assert.rejects(saving, error => error.code === 'unknown'); assert.equal(writes, 1); waiting.resolve(saved(command()));
});
