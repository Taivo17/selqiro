// Actual creation/session source; synthetic transport only, no database or network.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const fields = require('../../src/features/listing-create/model/ordinaryListingFields.ts');
const {buildOrdinaryListingInput} = require('../../src/features/listing-create/model/ordinaryListingInput.ts');
const {OrdinaryPublicationSession} = require('../../src/features/listing-create/model/ordinaryPublicationSession.ts');
const {publicationSnapshot, publicationJourney} = require('../../src/entities/listing/model/publicationJourney.ts');
const {ordinaryListingPriceSummary} = require('../../src/features/listing-create/model/ordinaryListingPriceSummary.ts');
const id = n => `71000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const actor = {userId: id(1), identityId: id(2)}, REQUEST = id(3), ATTEMPT = id(4);
const STAMP = '2026-12-05T17:00:00.000000Z';
const sale = () => ({version: 1, transaction_kind: 'sale', rental_period: null});
const copy = value => structuredClone(value);
const deferred = () => {let resolve; const promise = new Promise(r => {resolve = r;}); return {promise, resolve};};
const draft = extra => ({...fields.createOrdinaryListingFieldState(),
  categoryPath: ['vehicles', 'trucks_commercial', 'trucks'], transactionKind: 'sale',
  condition: 'used', amountInput: '999999999999999999,999', currencyInput: 'KWD', country: 'Eesti', city: 'Paide',
  ...extra});
const listing = () => buildOrdinaryListingInput(draft(), 'Test listing', 'Exact saved description');
function snapshot(input, terms, state = 'open') {
  return {schema_version: 2, attempt_id: ATTEMPT, request_key: REQUEST, actor_user_id: actor.userId,
    identity_id: actor.identityId, state, created_at: STAMP, expires_at: '2026-12-12T17:00:00.000000Z',
    payload: state === 'open' ? {version: 1, ...copy(input)} : null, terms: copy(terms), slots: []};
}
function finalReceipt() {return {schema_version: 1, attempt_id: ATTEMPT, request_key: REQUEST,
  actor_user_id: actor.userId, identity_id: actor.identityId, listing_id: '9007199254740993',
  state: 'published', published_at: STAMP, content_deleted: false, files_remaining: 0};}
function fixture(options = {}) {
  const f = {journal: options.journal ? copy(options.journal) : null, requests: [], writes: [], clears: 0,
    snapshot: options.snapshot ? copy(options.snapshot) : null};
  const deps = {actor, projectOrigin: 'https://abcdefghijklmnopqrst.supabase.co',
    readJournal: () => f.journal === null ? null : copy(f.journal),
    writeJournal: value => {f.journal = copy(value); f.writes.push(copy(value));},
    clearJournal: () => {f.journal = null; f.clears++;}, withLock: options.withLock ?? (async work => work()),
    uuid: () => REQUEST, digest: async () => {throw Error('No photo digest expected');},
    putPart: async () => {throw Error('No image upload expected');},
    request: async (action, body) => {
      f.requests.push({action, body: copy(body)});
      if (options.request) {const result = await options.request(action, body, f); if (result !== undefined) return result;}
      if (action === 'prepare-with-terms') {f.snapshot = snapshot(body.listing, body.terms); return copy(f.snapshot);}
      if (action === 'status') return {schema_version: 3, snapshot: copy(f.snapshot), receipt: null, intent_closed: false};
      if (action === 'cancel') return {schema_version: 3, snapshot: {...copy(f.snapshot), state: 'cancelled', payload: null},
        receipt: null, intent_closed: true};
      if (action === 'publish') return {...finalReceipt(), replayed: false};
      throw Error('Unexpected request: ' + action);
    }};
  f.session = new OrdinaryPublicationSession(deps);
  return f;
}

test('new ordinary draft requires an explicit transaction choice without inferring sale or free', () => {
  const empty = fields.createOrdinaryListingFieldState();
  assert.equal(empty.transactionKind, ''); assert.equal(empty.rentalPeriod, '');
  assert.throws(() => fields.buildOrdinaryListingTerms(empty), /terms.required/);
  assert.throws(() => fields.buildOrdinaryListingTerms(draft({transactionKind: '', priceKind: 'free', amountInput: '', currencyInput: ''})), /terms.required/);
});
test('free transfer is canonical free and returning to another kind requires fresh amount but retains currency', () => {
  const before = draft(), free = fields.selectOrdinaryTransactionKind(before, 'free_transfer');
  assert.deepEqual(fields.buildOrdinaryListingTerms(free), {version: 1, transaction_kind: 'free_transfer', rental_period: null});
  assert.deepEqual(buildOrdinaryListingInput(free, 'Free item', 'Description').price, {kind: 'free', amount: null, currency: null});
  assert.equal(before.amountInput, '999999999999999999,999');
  for (const kind of ['sale', 'wanted', 'rent']) {
    const next = fields.selectOrdinaryTransactionKind(free, kind);
    assert.equal(next.priceKind, 'fixed'); assert.equal(next.amountInput, ''); assert.equal(next.currencyInput, 'KWD');
  }
  assert.throws(() => fields.selectOrdinaryPriceKind(before, 'free'), /terms.price/);
  assert.throws(() => fields.selectOrdinaryPriceKind(free, 'fixed'), /terms.price/);
});
test('rental period/category validation preserves unrelated form data and never silently switches kind', () => {
  let state = fields.selectOrdinaryTransactionKind(draft(), 'rent');
  assert.throws(() => fields.buildOrdinaryListingTerms(state), /terms.rentalPeriod/);
  state = fields.selectOrdinaryRentalPeriod(state, 'day');
  assert.equal(fields.buildOrdinaryListingTerms(state).rental_period, 'day');
  const changed = fields.selectOrdinaryCategory(state, 0, 'home_garden');
  assert.equal(changed.transactionKind, 'rent'); assert.equal(changed.rentalPeriod, 'day');
  assert.equal(changed.amountInput, state.amountInput);
  assert.throws(() => fields.buildOrdinaryListingTerms(changed), /terms.rentalCategory/);
  const wanted = fields.selectOrdinaryTransactionKind(state, 'wanted');
  assert.equal(wanted.rentalPeriod, ''); assert.equal(wanted.amountInput, state.amountInput);
  assert.throws(() => fields.selectOrdinaryRentalPeriod(wanted, 'month'), /terms.invalid/);
});
test('new terms are separate from exact canonical money and the original seven-key listing payload', () => {
  const state = draft({transactionKind: 'wanted'}), input = buildOrdinaryListingInput(state, 'Wanted item', 'Description');
  assert.deepEqual(Object.keys(input).sort(), ['attributes', 'basics', 'category_path', 'details', 'language', 'location', 'price']);
  assert.deepEqual(input.price, {kind: 'fixed', amount: '999999999999999999.999', currency: 'KWD'});
  assert.deepEqual(fields.buildOrdinaryListingTerms(state), {version: 1, transaction_kind: 'wanted', rental_period: null});
});
test('summary labels budget and rent without changing exact money or inventing historical terms', () => {
  const price = listing().price;
  assert.equal(ordinaryListingPriceSummary(price, {version: 1, transaction_kind: 'wanted', rental_period: null}, 'et'),
    'Eelarve kuni 999999999999999999.999 KWD');
  assert.match(ordinaryListingPriceSummary(price, {version: 1, transaction_kind: 'rent', rental_period: 'day'}, 'en'), /KWD \/ day$/);
  assert.equal(ordinaryListingPriceSummary(price, null, 'en'), '999999999999999999.999 KWD');
});
test('start captures terms, canonical payload and location before first lock await; double click shares one intent', async () => {
  const lock = deferred(), f = fixture({withLock: async work => {await lock.promise; return work();}});
  const input = listing(), terms = sale(), location = {action: 'keep'};
  const first = f.session.start(input, [], terms, undefined, location);
  assert.equal(first, f.session.start(listing(), [], sale()));
  input.basics.title = 'Mutated after click'; input.price.amount = '1';
  terms.transaction_kind = 'wanted'; location.action = 'clear';
  assert.equal(f.requests.length, 0); lock.resolve(); await first;
  assert.equal(f.session.view.phase, 'published');
  const prepared = f.requests.find(r => r.action === 'prepare-with-terms').body;
  assert.equal(prepared.listing.basics.title, 'Test listing'); assert.equal(prepared.listing.price.amount, '999999999999999999.999');
  assert.deepEqual(prepared.terms, sale()); assert.deepEqual(prepared.locationCommand, {action: 'keep'});
  assert.deepEqual(f.requests.map(r => r.action), ['prepare-with-terms', 'publish']);
  assert.equal(f.journal.version, 2); assert.equal(Object.hasOwn(f.journal, 'terms'), false);
  assert.equal(Object.hasOwn(f.journal, 'payload'), false);
});
test('missing/incompatible fresh terms cause no dispatch or journal writes', async () => {
  for (const terms of [null, undefined, {version: 1, transaction_kind: 'free_transfer', rental_period: null},
    {version: 1, transaction_kind: 'rent', rental_period: null}]) {
    const f = fixture(); await f.session.start(listing(), [], terms);
    assert.equal(f.session.view.phase, 'editing'); assert.deepEqual(f.requests, []); assert.deepEqual(f.writes, []);
  }
});
test('authoritative prepare terms mismatch retains one uncertain journal and never publishes', async () => {
  const f = fixture({request: action => action === 'prepare-with-terms'
    ? snapshot(listing(), {...sale(), transaction_kind: 'wanted'}) : undefined});
  await f.session.start(listing(), [], sale());
  assert.equal(f.session.view.phase, 'unknown'); assert.equal(f.journal.requestKey, REQUEST); assert.equal(f.clears, 0);
  assert.deepEqual(f.requests.map(r => r.action), ['prepare-with-terms']);
});
for (const version of [1, 2]) test(`stored v${version} journal resumes via current wrapper with unknown terms and unchanged immutable intent`, async () => {
  const journal = {version, requestKey: REQUEST, dispatched: [], ...(version === 2 ? {locationCommand: {action: 'keep'}} : {})};
  const input = listing(); input.price = {kind: 'free', amount: null, currency: null};
  const f = fixture({journal, snapshot: snapshot(input, null)}), original = JSON.stringify(journal);
  await f.session.inspect(); assert.equal(f.session.view.phase, 'resume'); assert.equal(f.session.view.snapshot.terms, null);
  await f.session.resume([]); assert.equal(f.session.view.phase, 'published');
  assert.equal(JSON.stringify(f.journal), original); assert.equal(f.writes.length, 0); assert.equal(f.clears, 0);
  assert.deepEqual(f.requests.map(r => r.action), ['status', 'status', 'publish']);
  assert.deepEqual(f.requests.at(-1).body.expectedPrice, input.price);
  assert.equal(f.session.view.receipt.schema_version, 1);
});
test('cancellation of a stored old attempt keeps unknown terms and durable journal', async () => {
  const journal = {version: 1, requestKey: REQUEST, dispatched: []};
  const f = fixture({journal, snapshot: snapshot(listing(), null)}); await f.session.cancel();
  assert.equal(f.session.view.phase, 'closed'); assert.equal(f.session.view.snapshot.terms, null);
  assert.deepEqual(f.journal, journal); assert.equal(f.clears, 0);
});
test('current snapshot/journey parser checks actor, exact schema, attached terms and coherent price/category', () => {
  const valid = snapshot(listing(), sale());
  assert.equal(publicationSnapshot(valid, actor, REQUEST).schema_version, 2);
  assert.equal(publicationJourney({schema_version: 3, snapshot: valid, receipt: null, intent_closed: false}, actor, REQUEST).snapshot.terms.transaction_kind, 'sale');
  for (const bad of [{...valid, schema_version: 1}, {...valid, terms: undefined}, {...valid, actor_user_id: id(90)},
    {...valid, terms: {...sale(), owner_id: id(90)}}, {...valid, terms: {...sale(), transaction_kind: 'free_transfer'}},
    {...valid, terms: {...sale(), transaction_kind: 'rent'}}, {...valid, leaked: true}]) {
    assert.throws(() => publicationSnapshot(bad, actor, REQUEST));
  }
  assert.throws(() => publicationJourney({snapshot: valid, receipt: null, intent_closed: false}, actor, REQUEST));
});
