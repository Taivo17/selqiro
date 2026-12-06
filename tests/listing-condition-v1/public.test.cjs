// Actual public models and React server rendering. No browser timing or live provider IO.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), Module = require('node:module');
const ts = require('typescript'), React = require('react');
const {renderToStaticMarkup} = require('react-dom/server');
const root = path.resolve(__dirname, '../..');
for (const extension of ['.ts', '.tsx']) require.extensions[extension] = (module, filename) => module._compile(
  ts.transpileModule(fs.readFileSync(filename, 'utf8'), {fileName: filename,
    compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true},
  }).outputText, filename);
const {getCatalogTranslation} = require('../../lib/i18n/useTranslation.ts');
let language = 'et';
const originalLoad = Module._load;
Module._load = function(spec, parent, ...args) {
  const resolved = spec.startsWith('@/') ? path.join(root, spec.slice(2))
    : spec.startsWith('.') ? path.resolve(path.dirname(parent.filename), spec) : spec;
  if (resolved.endsWith('/src/shared/i18n/V2LanguageProvider')) return {
    useV2Translation: catalog => ({language,
      t: (key, params) => getCatalogTranslation(language, catalog, key, params)}),
  };
  if (resolved.endsWith('/src/shared/supabase/browserClient')) throw Error('Public condition controls must not access the database');
  return originalLoad.call(this, spec.startsWith('@/') ? resolved : spec, parent, ...args);
};
const SearchFilters = require('../../src/features/public-listing-search/components/SearchFilters.tsx').default;
const search = require('../../src/entities/listing/model/publicSearch.ts');
const {buildDetailRows} = require('../../src/features/listing-detail/model/listingDetailRows.ts');
Module._load = originalLoad;
const PROPERTY = ['property_new', 'property_renovated', 'property_good', 'property_needs_refresh',
  'property_needs_renovation', 'property_unfinished'];
const ITEM = ['new', 'used', 'damaged'];
const input = extra => ({...search.EMPTY_PUBLIC_SEARCH, ...extra});
const render = value => renderToStaticMarkup(React.createElement(SearchFilters,
  {input: value, onChange() {}, onClose() {}, onClear() {}}));
const conditionSelect = html => html.match(/<select[^>]*>\s*<option value=""[^>]*>(?:Kõik seisukorrad|All conditions)<\/option>([\s\S]*?)<\/select>/)?.[0] ?? '';

test('public condition choices follow property, land and item categories', () => {
  assert.deepEqual(search.searchConditionOptions(input()), [...ITEM, ...PROPERTY]);
  for (const subcategory of ['', 'apartments', 'houses', 'commercial_property', 'garages', 'vacation_property']) {
    assert.deepEqual(search.searchConditionOptions(input({category: 'real_estate', subcategory})), PROPERTY);
  }
  assert.deepEqual(search.searchConditionOptions(input({category: 'real_estate', subcategory: 'land'})), []);
  assert.deepEqual(search.searchConditionOptions(input({category: 'horses'})), []);
  assert.deepEqual(search.searchConditionOptions(input({category: 'electronics', subcategory: 'phones'})), ITEM);
});

test('property condition URLs round-trip exact tokens and preserve existing legacy filters', () => {
  for (const condition of [...PROPERTY, ...ITEM]) {
    const original = input({category: 'real_estate', subcategory: 'apartments', condition,
      location: 'Paide', transactionKind: 'wanted', query: '2 rooms', offset: 24});
    const parsed = search.parsePublicSearch(new URL(search.publicSearchUrl(original), 'https://example.test').searchParams);
    assert.equal(parsed.error, null); assert.deepEqual(parsed.input, original);
    assert.equal(search.publicSearchKey(parsed.input), search.publicSearchKey(original));
  }
  assert.notEqual(search.parsePublicSearch(new URLSearchParams('condition=property_good&condition=used')).error, null);
  assert.notEqual(search.parsePublicSearch(new URLSearchParams('condition=property_unknown')).error, null);
});

test('category transitions clear incompatible condition while unrelated changes keep the selected filter', () => {
  const property = input({category: 'real_estate', subcategory: 'apartments', condition: 'property_renovated',
    query: 'window', location: 'Tallinn', transactionKind: 'sale', offset: 48});
  const house = search.changePublicSearch(property, {subcategory: 'houses'});
  assert.equal(house.condition, 'property_renovated'); assert.equal(house.offset, 0);
  const land = search.changePublicSearch(property, {subcategory: 'land'});
  assert.equal(land.condition, '');
  for (const category of ['electronics', 'horses']) {
    const changed = search.changePublicSearch(property, {category, subcategory: '', detailCategory: ''});
    assert.equal(changed.condition, ''); assert.equal(changed.location, 'Tallinn'); assert.equal(changed.query, 'window');
  }
  assert.equal(search.changePublicSearch(property, {category: '', subcategory: ''}).condition, 'property_renovated');
  const legacy = input({category: 'real_estate', subcategory: 'apartments', condition: 'used'});
  assert.equal(search.changePublicSearch(legacy, {query: 'roof'}).condition, 'used');
  assert.equal(search.changePublicSearch(legacy, {subcategory: 'houses'}).condition, '');
});

test('property filter renders all six translated choices and exact current selection', () => {
  for (const [locale, label] of [['et', 'Renoveeritud'], ['en', 'Renovated']]) {
    language = locale;
    const html = render(input({category: 'real_estate', subcategory: 'apartments', condition: 'property_renovated'}));
    const select = conditionSelect(html); assert.notEqual(select, '');
    for (const value of PROPERTY) assert.match(select, new RegExp(`<option value="${value}"`));
    for (const value of ITEM) assert.doesNotMatch(select, new RegExp(`<option value="${value}"`));
    assert.match(select, new RegExp(`<option value="property_renovated" selected="">${label}</option>`));
  }
});

test('land hides a fresh condition filter but an older selected filter remains removable', () => {
  language = 'et';
  assert.equal(conditionSelect(render(input({category: 'real_estate', subcategory: 'land'}))), '');
  const old = conditionSelect(render(input({category: 'real_estate', subcategory: 'land', condition: 'used'})));
  assert.match(old, /<option value="used" selected="">Kasutatud<\/option>/);
  assert.match(old, /<option value="">Kõik seisukorrad<\/option>/);
  assert.doesNotMatch(old, /property_new|value="new"|value="damaged"/);
});

test('saved generic property filters stay explicit and wanted filtering is labelled as desired condition', () => {
  language = 'et';
  const html = render(input({category: 'real_estate', subcategory: 'houses', condition: 'used', transactionKind: 'wanted'}));
  assert.match(html, /Soovitud seisukord/);
  const select = conditionSelect(html);
  assert.match(select, /<option value="used" selected="">Kasutatud<\/option>/);
  assert.doesNotMatch(select, /<option value="new"|<option value="damaged"/);
  for (const value of PROPERTY) assert.match(select, new RegExp(`<option value="${value}"`));
});

test('public detail labels exact property condition and desired condition without changing legacy values', () => {
  const listing = {category: 'real_estate', subcategory: 'apartments', condition: 'property_needs_renovation',
    locationLabel: 'Tartu', sellerName: 'Owner', details: {}, terms: {version: 1, transaction_kind: 'wanted', rental_period: null}};
  assert.ok(buildDetailRows(listing, 'et').some(([key, value]) => key === 'Soovitud seisukord' && value === 'Vajab renoveerimist'));
  assert.ok(buildDetailRows({...listing, terms: null}, 'en').some(([key, value]) => key === 'Condition' && value === 'Needs renovation'));
  assert.ok(buildDetailRows({...listing, condition: 'used', terms: null}, 'et').some(([key, value]) => key === 'Seisukord' && value === 'Kasutatud'));
  assert.ok(!buildDetailRows({...listing, subcategory: 'land', condition: null}, 'et').some(([key]) => key === 'Soovitud seisukord'));
});
