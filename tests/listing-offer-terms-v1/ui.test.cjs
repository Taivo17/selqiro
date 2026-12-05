// Actual React DOM server rendering of shared/create controls. No browser layout, Auth or live services.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), Module = require('node:module'), ts = require('typescript');
const React = require('react'), {renderToStaticMarkup} = require('react-dom/server');
for (const extension of ['.ts', '.tsx']) require.extensions[extension] = (module, filename) => module._compile(
  ts.transpileModule(fs.readFileSync(filename, 'utf8'), {fileName: filename,
    compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true},
  }).outputText, filename);
const {getCatalogTranslation} = require('../../lib/i18n/useTranslation.ts');
let language = 'et';
const originalLoad = Module._load;
Module._load = function(spec, parent, ...args) {
  const resolved = spec.startsWith('.') ? path.resolve(path.dirname(parent.filename), spec) : spec;
  if (resolved.endsWith('/src/shared/supabase/browserClient')) return {supabaseBrowserClient:
    new Proxy({}, {get() {throw Error('SSR controls must not access Auth or the database');}})};
  if (resolved.endsWith('/src/shared/i18n/V2LanguageProvider')) return {useV2Translation: catalog =>
    ({language, t: (key, params) => getCatalogTranslation(language, catalog, key, params)})};
  if (resolved.endsWith('/src/shared/config/v2Integration')) return {v2IntegrationEnabled: () => true};
  return originalLoad.call(this, spec, parent, ...args);
};
const TermsFields = require('../../src/entities/listing/ui/ListingOfferTermsFields.tsx').default;
const PriceFields = require('../../src/features/listing-create/components/OrdinaryListingPriceFields.tsx').default;
const OrdinaryFields = require('../../src/features/listing-create/components/OrdinaryListingFields.tsx').default;
const {createOrdinaryListingFieldState, selectOrdinaryTransactionKind} = require('../../src/features/listing-create/model/ordinaryListingFields.ts');
Module._load = originalLoad;
const render = (component, props) => renderToStaticMarkup(React.createElement(component, props));
const pathAllowed = ['vehicles', 'trucks_commercial', 'trucks'];
const termsProps = extra => ({kind: '', rentalPeriod: '', priceKind: 'fixed', categoryPath: pathAllowed,
  onKindChange: () => {}, onRentalPeriodChange: () => {}, ...extra});
const fieldState = extra => ({...createOrdinaryListingFieldState(), categoryPath: pathAllowed, transactionKind: 'sale',
  condition: 'used', amountInput: '123,40', currencyInput: 'EUR', country: 'Eesti', city: 'Paide', ...extra});

test('create form renders an explicit empty transaction choice and all four supported types', () => {
  language = 'et'; const html = render(TermsFields, termsProps());
  assert.match(html, /<option value="" selected="">Vali tehingu liik<\/option>/);
  for (const kind of ['sale', 'wanted', 'free_transfer', 'rent']) assert.match(html, new RegExp(`<option value="${kind}">`));
  assert.equal((html.match(/<select /g) ?? []).length, 1);
});
test('rent is unavailable on an unsupported category while existing selected rent remains explicit', () => {
  const html = render(TermsFields, termsProps({kind: 'rent', rentalPeriod: 'day', categoryPath: ['home_garden']}));
  assert.match(html, /<option value="rent" disabled="" selected="">Rent<\/option>/);
  assert.match(html, /Selles kategoorias renti ei pakuta/);
  assert.match(html, /<option value="day" selected="">Päev<\/option>/);
});
test('fixed rental renders required-period wording and nonfixed rental keeps an optional period', () => {
  language = 'en'; const fixed = render(TermsFields, termsProps({kind: 'rent'}));
  assert.match(fixed, /Rental price period/); assert.match(fixed, /Choose a period/);
  for (const unit of ['hour', 'day', 'week', 'month', 'year']) assert.match(fixed, new RegExp(`<option value="${unit}">`));
  const optional = render(TermsFields, termsProps({kind: 'rent', priceKind: 'negotiable'}));
  assert.match(optional, /Rental period \(optional\)/); assert.match(optional, /<option value="" selected="">Not specified/);
});
test('edit props preserve unknown historical terms and disabled state without assigning a kind', () => {
  language = 'et'; const html = render(TermsFields, termsProps({allowUnknown: true, disabled: true}));
  assert.match(html, /<select[^>]*disabled=""/); assert.match(html, /<option value="" selected="">Määramata/);
  assert.match(html, /Sellel varasemal kuulutusel pole tehingu liiki määratud/);
  for (const kind of ['sale', 'wanted', 'free_transfer', 'rent']) assert.doesNotMatch(html, new RegExp(`<option value="${kind}" selected`));
});
test('free transfer hides amount/currency selectors and the ordinary price dropdown cannot choose free independently', () => {
  const free = selectOrdinaryTransactionKind(fieldState(), 'free_transfer');
  const html = render(PriceFields, {value: free, onChange: () => {}});
  assert.match(html, /Ese antakse üle tasuta/); assert.doesNotMatch(html, /<input|<select/);
  for (const kind of ['sale', 'wanted', 'rent']) {
    const priced = render(PriceFields, {value: fieldState({transactionKind: kind, rentalPeriod: kind === 'rent' ? 'day' : ''}), onChange: () => {}});
    assert.doesNotMatch(priced, /<option value="free"/); assert.match(priced, /ordinary-price-amount/);
  }
});
test('wanted form presents desired condition and budget using the same canonical price value', () => {
  language = 'et'; const html = render(OrdinaryFields, {value: fieldState({transactionKind: 'wanted'}),
    onChange: () => {}, title: 'Ostusoov', description: 'Soovin osta'});
  assert.match(html, /Soovitud seisukord/); assert.match(html, /Vali ostetava eseme soovitud seisukord/);
  assert.match(html, /Eelarve ja valuuta/); assert.match(html, /Eelarve summa/); assert.match(html, /Eelarve kuni 123.4 €/);
  assert.match(html, /<option value="fixed" selected="">Kindel eelarve<\/option>/);
  assert.match(html, /<option value="negotiable">Eelarve kokkuleppel<\/option>/);
  assert.match(html, /<option value="unspecified">Eelarvet ei lisa<\/option>/);
  assert.match(html, /value="123,40"/);
});
test('both language catalogs render exact rental units and labels without changing controlled selections', () => {
  for (const [locale, label] of [['et', 'Rendihinna periood'], ['en', 'Rental price period']]) {
    language = locale; const html = render(TermsFields, termsProps({kind: 'rent', rentalPeriod: 'month'}));
    assert.match(html, new RegExp(label)); assert.match(html, /<option value="month" selected="">/);
    assert.match(html, /<option value="rent" selected="">/);
  }
});
