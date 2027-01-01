'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {loader, language, U, I, J} = require('../helpers/jobs-public-loader.cjs');
const {React, renderToStaticMarkup} = require('../publication-followup-v1/client-render-runtime.cjs');

const load = loader();
const {ListingDetailsSession} = load('src/features/listing-edit/model/listingDetailsSession.ts');
const {ListingDetailsError} = load('src/entities/listing/model/listingDetailsEdit.ts');
const {clearOfferLocation} = load('src/entities/location/model/offerLocation.ts');
const {listingDetailsMessages} = load('src/features/listing-edit/model/listingDetailsMessages.ts');
const key = {userId: U, identityId: I, listingId: '1001'};
const snapshot = {schema_version: 1, listing_id: key.listingId, identity_id: I,
  baseline: 'a'.repeat(64), category_path: ['general'], fields: {}, location: null, country: 'Eesti', city: 'Paide'};

function open(read, save = async () => assert.fail('Unexpected write')) {
  const session = new ListingDetailsSession(key, {read, save}, () => J);
  session.setContext(key);
  return session;
}

function render(session, lang) {
  const ui = loader({
    'src/shared/i18n/V2LanguageProvider.tsx': language(lang),
    'src/features/listing-edit/model/useListingDetails.ts': {
      useListingDetails: () => ({session, state: session.getSnapshot()}),
    },
    'src/shared/location/OfferLocationFields.tsx': {__esModule: true, default: () => null},
  });
  const Card = ui('src/features/listing-edit/components/ManagedListingDetailsCard.tsx').default;
  return renderToStaticMarkup(React.createElement(Card, {actor: key, listingId: key.listingId, blocked: false}));
}

test('initial read failure offers a retry without claiming a save or local edits in either language', async () => {
  let reads = 0;
  const session = open(async () => {
    if (++reads === 1) throw new Error('transport');
    return snapshot;
  });
  await session.load();
  assert.equal(session.canEdit(), false);
  assert.equal(session.canSave(), false);
  for (const lang of ['et', 'en']) {
    const html = render(session, lang);
    const messages = listingDetailsMessages[lang];
    assert.ok(!html.includes(messages.unknown));
    assert.ok(!html.includes(messages.readFailed));
    assert.ok(html.includes(messages.loadFailed));
    assert.ok(html.includes(messages.retry));
  }
  await session.load();
  assert.equal(reads, 2);
  assert.equal(session.canEdit(), true);
  assert.equal(session.getSnapshot().problem, null);
  assert.equal(session.getSnapshot().message, null);
});

test('access and availability errors remain specific on first read', async () => {
  for (const code of ['forbidden', 'context', 'unavailable']) {
    const session = open(async () => { throw new ListingDetailsError(code); });
    await session.load();
    assert.equal(session.getSnapshot().problem, code);
    assert.equal(session.getSnapshot().message, null);
    assert.equal(session.canEdit(), false);
  }
});

test('failed review after an uncertain write retains the draft and blocks another write', async () => {
  let reads = 0, writes = 0;
  const session = open(async () => {
    if (++reads === 2) throw new Error('review failed');
    return snapshot;
  }, async () => { writes++; throw new Error('no reply'); });
  await session.load();
  const draft = session.getSnapshot().draft;
  session.change({...draft, location: clearOfferLocation(draft.location)});
  assert.equal(session.canSave(), true);
  await session.save();
  assert.equal(writes, 1);
  await session.reviewSaved();
  assert.equal(session.getSnapshot().problem, 'unknown');
  assert.equal(session.getSnapshot().message, 'readFailed');
  assert.equal(session.getSnapshot().draft.location.mode, 'clear');
  await session.save();
  assert.equal(writes, 1);
  await session.reviewSaved();
  assert.equal(session.getSnapshot().reviewed, snapshot);
  assert.equal(session.canSave(), false);
  session.useReviewed();
  assert.equal(session.getSnapshot().problem, null);
  assert.equal(session.isDirty(), false);
});

const {parseListingDetailsRead, bindListingDetailsCommand, listingDetailsArguments, parseListingDetailsSaved} =
  load('src/entities/listing/model/listingDetailsEdit.ts');
const place = name => ({country_code: 'EE', country_name: 'Eesti', place_name: name, region_name: 'Järva maakond',
  latitude: 58.8, longitude: 25.5, precision: 'locality', source: 'geoapify', source_id: 'fixture-' + name, source_kind: 'city'});
const response = (path, changes = {}) => ({schema_version: 1, actor_id: U, snapshot: {
  ...snapshot, category_path: path, location: place('Paide'), ...changes,
}});

test('single-level category reads and saves the listing location with an empty SQL subcategory', () => {
  const raw = response(['general', '']);
  const baseline = parseListingDetailsRead(raw, key);
  assert.deepEqual([...baseline.category_path], ['general']);
  assert.deepEqual(raw.snapshot.category_path, ['general', '']);
  assert.equal(baseline.location.place_name, 'Paide');
  assert.equal(baseline.baseline, raw.snapshot.baseline);
  const city = 'Türi';
  const selection = {location: place(city), proof: 'fixture-proof', expires_at: 4102444800};
  const command = bindListingDetailsCommand({key, requestKey: J, baseline, changes: {}, location: {action: 'select', selection}});
  assert.equal(listingDetailsArguments(command).p_expected_baseline, raw.snapshot.baseline);
  const changes = {city, location: selection.location, baseline: 'b'.repeat(64)};
  const reply = path => ({...response(path, changes), changed: true});
  for (const path of [['general', ''], ['general']]) {
    const saved = parseListingDetailsSaved(reply(path), command);
    assert.deepEqual([...saved.category_path], ['general']);
    assert.equal(saved.location.place_name, city);
    assert.equal(saved.baseline, changes.baseline);
  }
  assert.throws(() => parseListingDetailsSaved(reply(['other']), command));
  assert.throws(() => parseListingDetailsSaved({...raw, changed: true}, command));
});

test('the empty subcategory exception cannot hide malformed paths, extra fields or a location mismatch', () => {
  for (const path of [['vehicles', ''], ['missing', ''], ['general', null], ['general', ' '],
    ['', ''], ['general', '', 'other'], ['vehicles', 'cars', ''], ['general', '', '', '']]) {
    assert.throws(() => parseListingDetailsRead(response(path), key));
  }
  for (const changes of [{fields: {extra: 'x'}}, {city: 'Türi'}, {identity_id: J}]) {
    assert.throws(() => parseListingDetailsRead(response(['general', ''], changes), key));
  }
});
