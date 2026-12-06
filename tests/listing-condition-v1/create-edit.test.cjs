/* Real create/edit models and React DOM server rendering. No browser, Auth, DB or network. */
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
const OrdinaryFields = require('../../src/features/listing-create/components/OrdinaryListingFields.tsx').default;
const EditCondition = require('../../src/features/listing-edit/components/ListingConditionSelect.tsx').default;
const fields = require('../../src/features/listing-create/model/ordinaryListingFields.ts');
const {buildOrdinaryListingInput} = require('../../src/features/listing-create/model/ordinaryListingInput.ts');
const edits = require('../../src/features/listing-edit/model/listingEditDraft.ts');
const {listingEditRpcArguments} = require('../../src/entities/listing/model/listingEditCommand.ts');
const {PROPERTY_CONDITIONS, listingConditionLabel} = require('../../src/entities/listing/model/listingCondition.ts');
Module._load = originalLoad;
const propertyPaths = ['apartments', 'houses', 'commercial_property', 'garages', 'vacation_property'].map(leaf => ['real_estate', leaf]);
const itemPath = ['vehicles', 'cars', 'passenger_cars'], landPath = ['real_estate', 'land'];
const id = n => `71000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const key = {userId: id(1), identityId: id(2), listingId: '1001'};
const draft = (categoryPath = propertyPaths[0], condition = 'property_good') => ({...fields.createOrdinaryListingFieldState(),
  categoryPath, condition, transactionKind: 'sale', amountInput: '125', currencyInput: 'USD', country: 'Eesti', city: 'Paide'});
const input = state => buildOrdinaryListingInput(state, 'Test listing', 'Actual category-specific condition');
const render = (component, props) => renderToStaticMarkup(React.createElement(component, props));
const createHtml = state => render(OrdinaryFields, {value: state, onChange: () => {}, title: 'Test listing', description: 'Test description'});
const conditionSelect = html => html.match(/<select[^>]*\bid="ordinary-condition"[^>]*>([\s\S]*?)<\/select>/)?.[1] ?? '';
const options = html => [...html.matchAll(/<option value="([^"]*)"/g)].map(match => match[1]);
function snapshot(categoryPath = propertyPaths[0], condition = 'property_good') {
  return {schema_version: 2, listing_id: key.listingId, identity_id: key.identityId, content_type: 'listing',
    category_path: categoryPath, basics: {title: 'Stored listing', description: 'Stored description', condition},
    price: {version: 1, kind: 'fixed', amount: '125', currency: 'USD', revision: '1', legacy_text: null},
    terms: {version: 1, transaction_kind: 'sale', rental_period: null}, terms_revision: '2'};
}
const editHtml = (categoryPath, condition, savedValue = condition, wanted = false) => render(EditCondition,
  {categoryPath, value: condition, savedValue, wanted, onChange: () => {}});

test('all building categories offer exactly six explicit property conditions', () => {
  language = 'et';
  for (const categoryPath of propertyPaths) {
    const html = createHtml(draft(categoryPath));
    assert.deepEqual(options(conditionSelect(html)), ['', ...PROPERTY_CONDITIONS]);
    assert.match(html, /Vali kinnisvara seisukord/);
    for (const value of PROPERTY_CONDITIONS) assert.ok(html.includes(listingConditionLabel(value, 'et')), value);
    assert.match(conditionSelect(html), /<option value="property_good" selected="">/);
  }
});

test('ordinary goods keep the same three condition choices, and land has no condition selector', () => {
  language = 'et';
  assert.deepEqual(options(conditionSelect(createHtml(draft(itemPath, 'used')))), ['', 'new', 'used', 'damaged']);
  for (const categoryPath of [[], ['real_estate'], ['vehicles', 'cars']])
    assert.equal(conditionSelect(createHtml(draft(categoryPath, ''))), '', 'no condition choices before a complete category');
  const html = createHtml(draft(landPath, ''));
  assert.equal(conditionSelect(html), ''); assert.doesNotMatch(html, /ordinary-condition-title/);
  assert.equal(input(draft(landPath, '')).basics.condition, null);
  assert.equal(input(draft(landPath, 'used')).basics.condition, null, 'a stale hidden input must not describe a new land listing');
});

test('new property values reach canonical input unchanged and incompatible fresh selections are rejected', () => {
  for (const categoryPath of propertyPaths) for (const condition of PROPERTY_CONDITIONS) {
    const prepared = input(draft(categoryPath, condition));
    assert.equal(prepared.basics.condition, condition); assert.deepEqual(prepared.category_path, categoryPath);
    assert.deepEqual(prepared.price, {kind: 'fixed', amount: '125', currency: 'USD'});
  }
  for (const condition of ['', 'new', 'used', 'damaged']) assert.throws(() => input(draft(propertyPaths[0], condition)), /input.conditionRequired/);
  for (const condition of PROPERTY_CONDITIONS) assert.throws(() => input(draft(itemPath, condition)), /input.conditionRequired/);
  assert.throws(() => input(draft(itemPath, '')), /input.conditionRequired/);
});

test('category transitions clear only an incompatible condition while preserving price, currency and location', () => {
  const item = {...draft(itemPath, 'used'), transactionKind: 'rent', rentalPeriod: 'day', detailValues: {power: '90 kW'}};
  const betweenItems = fields.selectOrdinaryCategory(item, 1, 'trucks_commercial');
  assert.equal(betweenItems.condition, 'used');
  const intoProperty = fields.selectOrdinaryCategory(fields.selectOrdinaryCategory(item, 0, 'real_estate'), 1, 'apartments');
  assert.equal(intoProperty.condition, '');
  const chosen = {...intoProperty, condition: 'property_renovated'};
  const betweenProperties = fields.selectOrdinaryCategory(chosen, 1, 'houses');
  assert.equal(betweenProperties.condition, 'property_renovated');
  const land = fields.selectOrdinaryCategory(betweenProperties, 1, 'land');
  assert.equal(land.condition, '');
  const backToItems = fields.selectOrdinaryCategory(betweenProperties, 0, 'vehicles');
  assert.equal(backToItems.condition, '');
  for (const changed of [betweenItems, intoProperty, betweenProperties, land, backToItems]) {
    for (const field of ['transactionKind', 'rentalPeriod', 'priceKind', 'amountInput', 'currencyInput', 'country', 'city'])
      assert.equal(changed[field], item[field], field);
    assert.deepEqual(changed.detailValues, {});
  }
  assert.equal(item.condition, 'used'); assert.equal(item.detailValues.power, '90 kW');
});

test('property condition, chosen currency and coarse location survive free-to-rent with a fresh amount', () => {
  const free = fields.selectOrdinaryTransactionKind(draft(propertyPaths[1], 'property_needs_refresh'), 'free_transfer');
  const moved = fields.selectOrdinaryCategory(free, 1, 'apartments');
  const rent = fields.selectOrdinaryRentalPeriod(fields.selectOrdinaryTransactionKind(moved, 'rent'), 'month');
  assert.equal(rent.condition, 'property_needs_refresh'); assert.equal(rent.currencyInput, 'USD'); assert.equal(rent.amountInput, '');
  assert.equal(rent.city, 'Paide'); assert.equal(rent.country, 'Eesti');
  const prepared = input({...rent, amountInput: '500'});
  assert.equal(prepared.basics.condition, 'property_needs_refresh');
  assert.deepEqual(prepared.price, {kind: 'fixed', amount: '500', currency: 'USD'});
  assert.equal(fields.buildOrdinaryListingTerms(rent).rental_period, 'month');
});

test('wanted property labels describe the desired condition in both supported catalogs', () => {
  for (const [locale, heading, help] of [['et', 'Soovitud seisukord', 'Vali otsitava kinnisvara soovitud seisukord'],
    ['en', 'Desired condition', 'Choose the desired condition of the property you want to buy']]) {
    language = locale;
    const html = createHtml({...draft(), transactionKind: 'wanted'});
    assert.ok(html.includes(heading)); assert.ok(html.includes(help));
    assert.ok(editHtml(propertyPaths[0], 'property_good', 'property_good', true).includes(heading));
  }
});

test('owner editing displays each saved property condition and creates a basics-only command for a change', () => {
  language = 'et';
  for (const condition of PROPERTY_CONDITIONS) {
    const baseline = snapshot(propertyPaths[0], condition), edited = edits.buildListingEditDraft(baseline);
    const html = editHtml(baseline.category_path, edited.condition);
    assert.deepEqual(options(html), ['', ...PROPERTY_CONDITIONS]);
    assert.ok(html.includes(`<option value="${condition}" selected="">`));
    const command = edits.buildListingEditCommand(key, baseline, {...edited, condition: 'property_renovated'});
    assert.equal(command.basics.condition, 'property_renovated');
    assert.equal(Object.hasOwn(command, 'priceChange'), false);
    assert.equal(Object.hasOwn(listingEditRpcArguments(command), 'p_price_change'), false);
  }
});

test('an existing broad property condition remains an explicit current option without inventing property facts', () => {
  language = 'et';
  const baseline = snapshot(propertyPaths[0], 'used'), edited = edits.buildListingEditDraft(baseline);
  const html = editHtml(baseline.category_path, edited.condition);
  assert.deepEqual(options(html), ['', 'used', ...PROPERTY_CONDITIONS]);
  assert.match(html, /<option value="used" selected="">Kasutatud<\/option>/);
  const titleOnly = edits.buildListingEditCommand(key, baseline, {...edited, title: 'Changed title'});
  assert.equal(titleOnly.basics.condition, 'used'); assert.equal(Object.hasOwn(titleOnly, 'priceChange'), false);
  const chosen = {...edited, condition: 'property_needs_renovation'};
  assert.equal(edits.buildListingEditCommand(key, baseline, chosen).basics.condition, 'property_needs_renovation');
  const changedHtml = editHtml(baseline.category_path, chosen.condition, baseline.basics.condition);
  assert.ok(options(changedHtml).includes('used'), 'the saved broad value remains available to undo an unsaved choice');
  assert.throws(() => edits.buildListingEditCommand(key, baseline, {...edited, condition: 'damaged'}), /edit.invalid/);
  assert.throws(() => edits.buildListingEditCommand(key, baseline, {...edited, condition: ''}), /edit.invalid/);
});

test('editing land hides the condition control and preserves an existing value on unrelated edits', () => {
  for (const condition of [null, 'used']) {
    const baseline = snapshot(landPath, condition), edited = edits.buildListingEditDraft(baseline);
    assert.equal(editHtml(landPath, condition), '');
    assert.equal(edits.buildListingEditCommand(key, baseline, {...edited, title: 'Changed title'}).basics.condition, condition);
  }
  const baseline = snapshot(landPath, null), edited = edits.buildListingEditDraft(baseline);
  assert.throws(() => edits.buildListingEditCommand(key, baseline, {...edited, condition: 'property_good'}), /edit.invalid/);
  assert.throws(() => edits.buildListingEditCommand(key, baseline, {...edited, condition: 'used'}), /edit.invalid/);
});

test('owner category guards reject property conditions on goods even when the price is unchanged', () => {
  const baseline = snapshot(itemPath, 'used'), edited = edits.buildListingEditDraft(baseline);
  assert.throws(() => edits.buildListingEditCommand(key, baseline, {...edited, condition: 'property_good'}), /edit.invalid/);
  assert.deepEqual(options(editHtml(itemPath, 'used', 'property_good')), ['', 'new', 'used', 'damaged']);
  const changedBaseline = {...snapshot(propertyPaths[0], 'property_good'), category_path: itemPath};
  assert.throws(() => edits.buildListingEditCommand(key, changedBaseline, edits.buildListingEditDraft(changedBaseline)), /edit.invalid/);
});
