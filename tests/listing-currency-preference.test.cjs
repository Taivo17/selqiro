/* Real draft/preference models, synthetic browser storage. No network or DB. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS},
}).outputText, filename);
const {ListingCreateDrafts} = require('../src/features/listing-create/model/listingCreateDrafts.ts');
const {readListingCurrencyPreference: read, rememberListingCurrency: remember} = require('../src/features/listing-create/model/listingCurrencyPreference.ts');
const {selectOrdinaryTransactionKind} = require('../src/features/listing-create/model/ordinaryListingFields.ts');
const USER = '71000000-0000-4000-8000-000000000001';
const OTHER = '71000000-0000-4000-8000-000000000002';
const PROFILE = '72000000-0000-4000-8000-000000000001';
const PROFILE_B = '72000000-0000-4000-8000-000000000002';
const actor = {userId: USER, identityId: PROFILE};
const request = '74000000-0000-4000-8000-000000000001';
const api = {actor: async () => actor, create: async () => assert.fail('no publication'), update: async () => assert.fail('no edit')};
function storage() {
  const data = new Map();
  return {data, getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key)};
}
function entry(a = actor) {return new ListingCreateDrafts(a.userId, api).forActor(a);}
const fields = e => e.getSnapshot().value.ordinaryFields;
function choose(e, currency, s) {
  if (e.chooseOrdinaryCurrency(e.getSnapshot().generation, currency)) remember(e.actor, currency, s);
}
function initial(e, s) {e.prefillOrdinaryCurrency(e.getSnapshot().generation, read(e.actor, s));}

test('an explicit EUR choice defaults the next new listing; USD replaces it until another choice', () => {
  const s = storage(), a = entry();
  initial(a, s); assert.equal(fields(a).currencyInput, '');
  choose(a, 'EUR', s);
  const b = entry(); initial(b, s); assert.equal(fields(b).currencyInput, 'EUR');
  choose(b, 'USD', s);
  const c = entry(); initial(c, s); assert.equal(fields(c).currencyInput, 'USD');
  initial(a, s); assert.equal(fields(a).currencyInput, 'EUR', 'existing draft remains its own value');
});
test('a completed publication resets the draft, then reuses the currency without the previous amount', () => {
  const s = storage(), e = entry(); initial(e, s); choose(e, 'KWD', s);
  e.change(0, 'ordinaryFields', current => ({...current, amountInput: '12.125'}));
  e.captureSubmission()(request); assert.equal(e.finishOrdinary(request), true);
  initial(e, s); assert.equal(fields(e).currencyInput, 'KWD'); assert.equal(fields(e).amountInput, '');
});
test('switching a listing to free clears its own currency but retains the next-listing preference', () => {
  const s = storage(), a = entry(); initial(a, s); choose(a, 'JPY', s);
  a.change(0, 'ordinaryFields', current => selectOrdinaryTransactionKind(current, 'free_transfer'));
  initial(a, s); assert.equal(fields(a).currencyInput, ''); assert.equal(fields(a).priceKind, 'free');
  const b = entry(); initial(b, s); assert.equal(fields(b).currencyInput, 'JPY');
});
test('explicit empty choice clears the preference, and a repeated effect never fills it back', () => {
  const s = storage(), a = entry(); remember(actor, 'EUR', s); initial(a, s);
  choose(a, '', s); initial(a, s); assert.equal(fields(a).currencyInput, ''); assert.equal(read(actor, s), '');
  const b = entry(); initial(b, s); assert.equal(fields(b).currencyInput, '');
});
test('accounts and active profiles sharing a browser have independent remembered currency', () => {
  const s = storage(); remember(actor, 'EUR', s);
  assert.equal(read({userId: OTHER, identityId: PROFILE}, s), '');
  assert.equal(read({userId: USER, identityId: PROFILE_B}, s), '');
  remember({userId: USER, identityId: PROFILE_B}, 'SEK', s); assert.equal(read(actor, s), 'EUR');
});
test('a restored draft value and a deliberate edit before initialization win over a preference', () => {
  const s = storage(); remember(actor, 'EUR', s);
  const e = entry(); e.change(0, 'ordinaryFields', current => ({...current, currencyInput: 'USD'}));
  initial(e, s); assert.equal(fields(e).currencyInput, 'USD'); assert.equal(read(actor, s), 'EUR');
  const f = entry(); choose(f, '', s); remember(actor, 'KWD', s); initial(f, s);
  assert.equal(fields(f).currencyInput, '');
});
test('an immutable submitted draft never adopts defaults or handles a currency event', () => {
  const e = entry(), s = storage(); remember(actor, 'EUR', s);
  e.captureSubmission()(request); const before = e.getSnapshot().value;
  initial(e, s); choose(e, 'USD', s);
  assert.equal(e.getSnapshot().value, before); assert.equal(read(actor, s), 'EUR');
});
test('late callbacks from a previous generation or closed account cannot change defaults', () => {
  const s = storage(), e = entry(); choose(e, 'EUR', s); e.captureSubmission()(request); e.finishOrdinary(request);
  assert.equal(e.chooseOrdinaryCurrency(0, 'USD'), false);
  e.prefillOrdinaryCurrency(0, 'USD'); assert.equal(fields(e).currencyInput, '');
  e.close(); assert.equal(e.chooseOrdinaryCurrency(1, 'USD'), false);
  assert.equal(read(actor, s), 'EUR');
});
test('invalid codes, corrupted stored values and invalid actors never become form defaults', () => {
  const s = storage(); assert.equal(remember(actor, 'ZZZ', s), false);
  remember(actor, 'EUR', s); const name = [...s.data.keys()][0];
  for (const bad of ['usd', ' USD ', '{"currency":"EUR"}', 'x'.repeat(10000)]) {
    s.data.set(name, bad); assert.equal(read(actor, s), '');
  }
  assert.equal(remember({...actor, userId: '../../foreign'}, 'EUR', s), false);
  const e = entry(); initial(e, s); assert.equal(fields(e).currencyInput, '');
});
test('disabled/quota-limited browser storage never prevents editing or publishing values', () => {
  const blocked = {getItem() {throw Error('disabled')}, setItem() {throw Error('quota')}, removeItem() {throw Error('disabled')}};
  const e = entry(); initial(e, blocked); choose(e, 'EUR', blocked);
  assert.equal(fields(e).currencyInput, 'EUR'); assert.equal(remember(actor, 'EUR', blocked), false);
  assert.equal(read(actor, null), ''); assert.equal(remember(actor, 'EUR', null), false);
});
test('profile/location/category changes do not replace the chosen currency', () => {
  const s = storage(), e = entry(); choose(e, 'CHF', s);
  e.change(0, 'ordinaryFields', current => ({...current, city: 'Esna', country: 'Eesti', categoryPath: ['vehicles', 'cars', 'passenger_cars']}));
  remember(actor, 'USD', s); initial(e, s); assert.equal(fields(e).currencyInput, 'CHF');
});
test('a publication completion cannot erase a newer unsent draft or adopt a different preference', () => {
  const s = storage(), e = entry(); choose(e, 'EUR', s); e.captureSubmission()(request);
  e.change(0, 'ordinaryFields', current => ({...current, currencyInput: 'JPY'}));
  e.finishOrdinary(request); initial(e, s); assert.equal(fields(e).currencyInput, 'JPY');
});
