/* Actual source models with bounded synthetic storage/transport. No browser, DB or network. */
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const fields = require('../../src/features/listing-create/model/ordinaryListingFields.ts');
const {buildOrdinaryListingInput} = require('../../src/features/listing-create/model/ordinaryListingInput.ts');
const {ListingCreateDrafts} = require('../../src/features/listing-create/model/listingCreateDrafts.ts');
const preferences = require('../../src/features/listing-create/model/listingCurrencyPreference.ts');
const {OrdinaryPublicationSession} = require('../../src/features/listing-create/model/ordinaryPublicationSession.ts');
const prices = require('../../src/features/listing-edit/model/listingPriceDraft.ts');
const edits = require('../../src/features/listing-edit/model/listingEditDraft.ts');
const {listingEditRpcArguments} = require('../../src/entities/listing/model/listingEditCommand.ts');
const {LISTING_CURRENCIES} = require('../../src/shared/currency/listingCurrencies.generated.ts');

const id = n => `71000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const actor = {userId: id(1), identityId: id(2)}, REQUEST = id(3), ATTEMPT = id(4);
const copy = value => structuredClone(value);
const api = {actor: async () => actor, create: async () => assert.fail('No remote draft'), update: async () => assert.fail('No remote draft')};
const draft = (currency = 'USD') => ({...fields.createOrdinaryListingFieldState(),
  categoryPath: ['vehicles', 'cars', 'passenger_cars'], transactionKind: 'sale', condition: 'used',
  amountInput: '125', currencyInput: currency, country: 'Eesti', city: 'Paide'});
const input = state => buildOrdinaryListingInput(state, 'Test listing', 'Actual model test description');
const current = entry => entry.getSnapshot().value.ordinaryFields;
const transition = (entry, kind) => entry.change(entry.getSnapshot().generation, 'ordinaryFields', value => fields.selectOrdinaryTransactionKind(value, kind));
function storage() {
  const data = new Map();
  return {getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key)};
}
function choose(entry, currency, saved) {
  if (entry.chooseOrdinaryCurrency(entry.getSnapshot().generation, currency))
    preferences.rememberListingCurrency(entry.actor, currency, saved);
}
function initialize(entry, saved) {
  entry.prefillOrdinaryCurrency(entry.getSnapshot().generation, preferences.readListingCurrencyPreference(entry.actor, saved));
}
function snapshot(currency = 'USD', kind = 'fixed') {
  return {schema_version: 2, listing_id: '1001', identity_id: actor.identityId, content_type: 'listing',
    category_path: ['vehicles', 'cars', 'passenger_cars'], basics: {title: 'Stored listing', description: 'Stored description', condition: 'used'},
    price: {version: 1, kind, amount: kind === 'fixed' ? '125' : null, currency: kind === 'fixed' ? currency : null, revision: '1', legacy_text: null},
    terms: {version: 1, transaction_kind: kind === 'free' ? 'free_transfer' : 'sale', rental_period: null}, terms_revision: '2'};
}
const key = {...actor, listingId: '1001'};

test('every supported currency survives free-to-paid choices while the previous amount stays cleared', () => {
  for (const {code} of LISTING_CURRENCIES) {
    const original = draft(code), free = fields.selectOrdinaryTransactionKind(original, 'free_transfer');
    assert.deepEqual(input(free).price, {kind: 'free', amount: null, currency: null});
    for (const kind of ['sale', 'wanted', 'rent']) {
      let next = fields.selectOrdinaryTransactionKind(free, kind);
      assert.equal(next.currencyInput, code, `${code}: ${kind}`);
      assert.equal(next.amountInput, '');
      if (kind === 'rent') next = fields.selectOrdinaryRentalPeriod(next, 'day');
      const prepared = input({...next, amountInput: '10'});
      assert.deepEqual(prepared.price, {kind: 'fixed', amount: '10', currency: code});
      assert.equal(fields.buildOrdinaryListingTerms(next).rental_period, kind === 'rent' ? 'day' : null);
    }
    assert.equal(original.amountInput, '125'); assert.equal(original.currencyInput, code);
  }
});

test('currency survives several nonfixed choices and category changes without copying amount or location', () => {
  let state = fields.selectOrdinaryPriceKind(draft('KWD'), 'negotiable');
  assert.deepEqual(input(state).price, {kind: 'negotiable', amount: null, currency: null});
  state = fields.selectOrdinaryCategory(state, 1, 'trucks_commercial');
  state = fields.selectOrdinaryCategory(state, 2, 'trucks');
  state = fields.selectOrdinaryPriceKind(state, 'unspecified');
  assert.deepEqual(input(state).price, {kind: 'unspecified', amount: null, currency: null});
  state = fields.selectOrdinaryTransactionKind(state, 'free_transfer');
  state = fields.selectOrdinaryTransactionKind(state, 'rent');
  state = fields.selectOrdinaryRentalPeriod(state, 'week');
  assert.equal(state.currencyInput, 'KWD'); assert.equal(state.amountInput, '');
  assert.equal(state.country, 'Eesti'); assert.equal(state.city, 'Paide');
  assert.equal(fields.buildOrdinaryListingTerms(state).rental_period, 'week');
  assert.deepEqual(input({...state, amountInput: '1,234'}).price, {kind: 'fixed', amount: '1.234', currency: 'KWD'});
});

test('same draft keeps USD across free-to-rent even if the remembered next-draft choice changes', () => {
  const saved = storage(), entry = new ListingCreateDrafts(actor.userId, api).forActor(actor);
  choose(entry, 'USD', saved); transition(entry, 'free_transfer');
  preferences.rememberListingCurrency(actor, 'EUR', saved); initialize(entry, saved);
  transition(entry, 'rent');
  entry.change(0, 'ordinaryFields', value => fields.selectOrdinaryRentalPeriod(value, 'day'));
  initialize(entry, saved);
  assert.equal(current(entry).currencyInput, 'USD'); assert.equal(current(entry).amountInput, '');
  assert.equal(current(entry).rentalPeriod, 'day');
  assert.equal(preferences.readListingCurrencyPreference(actor, saved), 'EUR');
});

test('a later explicit choice or explicit empty choice replaces stale draft memory', () => {
  const saved = storage(), entry = new ListingCreateDrafts(actor.userId, api).forActor(actor);
  choose(entry, 'EUR', saved); transition(entry, 'free_transfer'); transition(entry, 'sale');
  choose(entry, 'JPY', saved); transition(entry, 'free_transfer'); transition(entry, 'wanted');
  assert.equal(current(entry).currencyInput, 'JPY');
  choose(entry, '', saved);
  assert.equal(preferences.readListingCurrencyPreference(actor, saved), '');
  transition(entry, 'free_transfer'); transition(entry, 'rent'); initialize(entry, saved);
  assert.equal(current(entry).currencyInput, ''); assert.equal(current(entry).retainedCurrencyInput, '');
  assert.equal(entry.chooseOrdinaryCurrency(0, ' EUR '), false);
  assert.equal(current(entry).currencyInput, '');
});

test('retained currency belongs to its exact account, identity and draft generation', () => {
  const saved = storage(), owner = new ListingCreateDrafts(actor.userId, api);
  const a = owner.forActor(actor), bActor = {...actor, identityId: id(5)}, b = owner.forActor(bActor);
  choose(a, 'CHF', saved); transition(a, 'free_transfer');
  initialize(b, saved); assert.equal(current(b).currencyInput, '');
  choose(b, 'SEK', saved); transition(b, 'free_transfer');
  transition(a, 'rent'); transition(b, 'sale');
  assert.equal(current(a).currencyInput, 'CHF'); assert.equal(current(b).currencyInput, 'SEK');
  assert.equal(owner.forActor(actor), a);
  const otherActor = {...actor, userId: id(6)};
  const other = new ListingCreateDrafts(otherActor.userId, api).forActor(otherActor);
  initialize(other, saved); transition(other, 'free_transfer'); transition(other, 'rent');
  assert.equal(current(other).currencyInput, '');
  assert.throws(() => owner.forActor(otherActor));
  a.captureSubmission()(REQUEST); a.finishOrdinary(REQUEST);
  assert.equal(current(a).retainedCurrencyInput, ''); assert.equal(current(a).currencyInput, '');
  preferences.rememberListingCurrency(actor, 'USD', saved); initialize(a, saved);
  assert.equal(current(a).currencyInput, 'USD'); assert.equal(current(a).amountInput, '');
  assert.equal(a.chooseOrdinaryCurrency(0, 'EUR'), false, 'late old-generation event');
});

test('disabled browser storage does not prevent same-draft retention or deliberate clearing', () => {
  const blocked = {getItem() {throw Error('disabled')}, setItem() {throw Error('quota')}, removeItem() {throw Error('disabled')}};
  const entry = new ListingCreateDrafts(actor.userId, api).forActor(actor);
  initialize(entry, blocked); choose(entry, 'USD', blocked);
  transition(entry, 'free_transfer'); transition(entry, 'rent'); assert.equal(current(entry).currencyInput, 'USD');
  choose(entry, '', blocked); transition(entry, 'free_transfer'); transition(entry, 'sale');
  assert.equal(current(entry).currencyInput, '');
});

test('older local states lacking optional memory remain safe and never infer a currency', () => {
  const active = draft('JPY'); delete active.retainedCurrencyInput;
  assert.equal(fields.selectOrdinaryTransactionKind(fields.selectOrdinaryTransactionKind(active, 'free_transfer'), 'rent').currencyInput, 'JPY');
  const hidden = {...active, transactionKind: 'free_transfer', priceKind: 'free', amountInput: '', currencyInput: ''};
  assert.equal(fields.selectOrdinaryTransactionKind(hidden, 'rent').currencyInput, '');
  const oldEdit = prices.buildListingPriceDraft({kind: 'unspecified', amount: null, currency: null});
  delete oldEdit.retainedCurrencyInput;
  assert.equal(prices.selectListingPriceKind(oldEdit, 'fixed').currencyInput, '');
  const oldActive = prices.buildListingPriceDraft({kind: 'fixed', amount: '10', currency: 'JPY'});
  delete oldActive.retainedCurrencyInput;
  assert.equal(prices.selectListingPriceKind(prices.selectListingPriceKind(oldActive, 'free'), 'fixed').currencyInput, 'JPY');
});

test('draft-only memory never enters the canonical listing input or weakens nonfixed validation', () => {
  const free = fields.selectOrdinaryTransactionKind(draft('USD'), 'free_transfer');
  const prepared = input(free);
  assert.deepEqual(Object.keys(prepared).sort(), ['attributes', 'basics', 'category_path', 'details', 'language', 'location', 'price']);
  assert.doesNotMatch(JSON.stringify(prepared), /retainedCurrencyInput|USD/);
  assert.throws(() => input({...free, currencyInput: 'USD'}), /price.nonfixed/);
  assert.throws(() => input({...free, amountInput: '125'}), /price.nonfixed/);
  const rent = fields.selectOrdinaryTransactionKind(free, 'rent');
  assert.throws(() => input({...rent, amountInput: '10', currencyInput: 'ZZZ'}), /price.currency/);
  assert.throws(() => fields.buildOrdinaryListingTerms(rent), /terms.rentalPeriod/);
  const invalidCategory = fields.selectOrdinaryCategory(fields.selectOrdinaryRentalPeriod(rent, 'day'), 0, 'home_garden');
  assert.throws(() => fields.buildOrdinaryListingTerms(invalidCategory), /terms.rentalCategory/);
});

test('edit transitions retain actual saved currency, clear amount, and preserve explicit empty choice', () => {
  for (const {code} of LISTING_CURRENCIES) {
    const baseline = snapshot(code), initial = edits.buildListingEditDraft(baseline);
    const free = edits.selectListingEditTransactionKind(initial, 'free_transfer');
    const rent = edits.selectListingEditTransactionKind(free, 'rent');
    assert.equal(rent.price.kind, 'unspecified'); assert.equal(rent.price.currencyInput, '');
    const fixed = prices.selectListingPriceKind(rent.price, 'fixed');
    assert.equal(fixed.currencyInput, code); assert.equal(fixed.amountInput, '');
    const next = {...rent, rentalPeriod: 'day', price: {...fixed, amountInput: '10'}};
    const command = edits.buildListingEditCommand(key, baseline, next);
    assert.deepEqual(command.priceChange, {kind: 'fixed', amount: '10', currency: code});
    assert.equal(command.termsChange.rental_period, 'day');
    const cleared = {...fixed, currencyInput: ''};
    assert.equal(prices.selectListingPriceKind(prices.selectListingPriceKind(cleared, 'negotiable'), 'fixed').currencyInput, '');
    assert.equal(initial.price.currencyInput, code); assert.equal(initial.price.amountInput, '125');
  }
});

test('edit draft memory is ignored by dirty checks and canonical server arguments', () => {
  const baseline = snapshot('USD'), initial = edits.buildListingEditDraft(baseline);
  const memoryOnly = {...initial, price: {...initial.price, retainedCurrencyInput: 'JPY'}};
  assert.equal(edits.listingEditDraftDirty(memoryOnly, initial), false);
  const title = edits.buildListingEditCommand(key, baseline, {...memoryOnly, title: 'Updated title'});
  assert.equal(Object.hasOwn(title, 'priceChange'), false);
  const free = edits.selectListingEditTransactionKind(initial, 'free_transfer');
  const command = edits.buildListingEditCommand(key, baseline, free);
  assert.deepEqual(command.priceChange, {kind: 'free', amount: null, currency: null});
  assert.doesNotMatch(JSON.stringify(listingEditRpcArguments(command)), /retainedCurrencyInput/);
  assert.throws(() => edits.buildListingEditCommand(key, baseline, {...free, price: {...free.price, currencyInput: 'USD'}}), /price.nonfixed/);
  const rent = {...edits.selectListingEditTransactionKind(free, 'rent'), rentalPeriod: 'day'};
  assert.throws(() => edits.buildListingEditCommand(key, {...baseline, category_path: ['home_garden']}, rent), /terms.rentalCategory/);
});

test('historic or unknown saved prices keep their existing validation and do not adopt an unrelated preference', () => {
  const historic = snapshot('BGN'), before = edits.buildListingEditDraft(historic);
  assert.equal(Object.hasOwn(edits.buildListingEditCommand(key, historic, {...before, title: 'Updated title'}), 'priceChange'), false);
  let price = prices.selectListingPriceKind(prices.selectListingPriceKind(before.price, 'negotiable'), 'fixed');
  assert.equal(price.currencyInput, 'BGN');
  assert.throws(() => prices.getListingPriceDraftChange({...price, amountInput: '126'}, before.price), /price.currency/);
  const legacy = prices.buildListingPriceDraft({kind: null, legacy_text: '125 old units'});
  assert.equal(prices.selectListingPriceKind(legacy, 'fixed').currencyInput, '');
  assert.deepEqual(prices.getListingPriceDraftChange({...legacy}, legacy), {changed: false});
  const nonfixed = prices.buildListingPriceDraft({kind: 'free', amount: null, currency: null});
  assert.equal(prices.selectListingPriceKind(nonfixed, 'fixed').currencyInput, '');
});

test('later draft transitions cannot mutate the submitted publication intent or copy local memory onto the wire', async () => {
  let unlock; const locked = new Promise(resolve => {unlock = resolve;});
  let journal = null; const requests = [];
  const entry = new ListingCreateDrafts(actor.userId, api).forActor(actor);
  entry.change(0, 'ordinaryFields', draft('USD'));
  const capturedInput = input(current(entry)), capturedTerms = fields.buildOrdinaryListingTerms(current(entry));
  const session = new OrdinaryPublicationSession({actor, projectOrigin: 'https://abcdefghijklmnopqrst.supabase.co',
    readJournal: () => journal, writeJournal: value => {journal = copy(value);}, clearJournal: () => {journal = null;},
    withLock: async work => {await locked; return work();}, uuid: () => REQUEST,
    digest: async () => assert.fail('No pictures'), putPart: async () => assert.fail('No pictures'),
    request: async (action, body) => {
      requests.push({action, body: copy(body)});
      if (action === 'prepare-with-terms') {
        assert.equal(entry.chooseOrdinaryCurrency(0, 'JPY'), false, 'submitted intent is locked');
        return {schema_version: 2, attempt_id: ATTEMPT, request_key: REQUEST, actor_user_id: actor.userId, identity_id: actor.identityId,
          state: 'open', created_at: '2026-12-05T17:00:00.000000Z', expires_at: '2026-12-12T17:00:00.000000Z',
          payload: {version: 1, ...copy(body.listing)}, terms: copy(body.terms), slots: []};
      }
      assert.equal(action, 'publish');
      return {schema_version: 1, attempt_id: ATTEMPT, request_key: REQUEST, actor_user_id: actor.userId, identity_id: actor.identityId,
        listing_id: '1001', state: 'published', published_at: '2026-12-05T17:00:00.000000Z',
        content_deleted: false, files_remaining: 0, replayed: false};
    }});
  const pending = session.start(capturedInput, [], capturedTerms, entry.captureSubmission());
  capturedInput.price.currency = 'JPY';
  transition(entry, 'free_transfer'); transition(entry, 'rent');
  unlock(); await pending;
  assert.equal(session.view.phase, 'published');
  assert.deepEqual(requests.map(call => call.action), ['prepare-with-terms', 'publish']);
  assert.deepEqual(requests[0].body.listing.price, {kind: 'fixed', amount: '125', currency: 'USD'});
  assert.equal(requests[0].body.terms.transaction_kind, 'sale');
  assert.doesNotMatch(JSON.stringify(requests), /retainedCurrencyInput/);
  assert.doesNotMatch(JSON.stringify(journal), /retainedCurrencyInput/);
  const newerDraft = entry.getSnapshot().value;
  assert.equal(entry.finishOrdinary(REQUEST), true);
  assert.equal(entry.getSnapshot().value, newerDraft, 'completion cannot erase a newer unsubmitted form');
  assert.equal(current(entry).currencyInput, 'USD'); assert.equal(current(entry).amountInput, '');
});
