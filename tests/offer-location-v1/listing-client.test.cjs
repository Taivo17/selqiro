// Focused ordinary-listing lifecycle cases; synthetic actors/RPCs, no provider IO.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS},
}).outputText, filename);
const {ListingCreateDrafts} = require('../../src/features/listing-create/model/listingCreateDrafts.ts');
const {OrdinaryPublicationSession} = require('../../src/features/listing-create/model/ordinaryPublicationSession.ts');
const {useOrdinaryListingCurrency} = require('../../src/features/listing-create/model/useOrdinaryListingCurrency.ts');
const React = require('react');
const {renderToStaticMarkup} = require('react-dom/server');
const {bindOrdinaryPublicationJournal, publicationImageJournal} = require('../../src/features/listing-create/model/ordinaryPublicationJournal.ts');
const {selectOfferLocation, clearOfferLocation} = require('../../src/entities/location/model/offerLocation.ts');
const {bindPrepareListingWithLocationCommand, isListingLocationExpiryResponse} = require('../../src/entities/listing/model/listingOfferLocationCommand.ts');
const USER = '71000000-0000-4000-8000-000000000001', A = '72000000-0000-4000-8000-000000000001';
const B = '72000000-0000-4000-8000-000000000002', ATTEMPT = '73000000-0000-4000-8000-000000000001';
const STAMP = '2026-11-30T12:00:00.000000Z', origin = 'https://abcdefghijklmnopqrst.supabase.co';
const actor = identityId => ({userId: USER, identityId});
const copy = value => structuredClone(value);
const deferred = () => {let resolve; const promise = new Promise(r => {resolve = r;}); return {promise, resolve};};
function selection(place = 'Paide', expires = Math.floor(Date.now() / 1000) + 1800) {
  return {location: {country_code: 'EE', country_name: 'Eesti', place_name: place, region_name: 'Järvamaa',
    latitude: place === 'Paide' ? 58.886 : 58.378, longitude: place === 'Paide' ? 25.557 : 26.729,
    precision: 'locality', source: 'geoapify', source_id: 'synthetic-' + place, source_kind: 'city'},
    proof: 'synthetic.' + place, expires_at: expires};
}
const command = value => ({action: 'select', selection: value});
function cache() {return new ListingCreateDrafts(USER, {actor: async () => actor(A),
  create: async () => {throw Error('horse must remain unused');}, update: async () => {throw Error('horse must remain unused');}});}
const change = (entry, draft) => entry.changeOrdinaryLocation(entry.getSnapshot().generation, draft);
const prefill = (entry, value) => entry.prefillOrdinaryLocation(entry.getSnapshot().generation, value);
function input(place = 'Paide') {return {
  basics: {title: 'Synthetic bicycle', description: 'Independent offering location', condition: 'used'},
  price: {kind: 'free', amount: null, currency: null}, category_path: ['electronics', 'computers'],
  location: {country: 'Eesti', city: place, latitude: null, longitude: null},
  attributes: {manufacturer: '', part_number: '', oem_number: '', vehicle_brand: '', vehicle_model: '', vehicle_year: '', engine: ''},
  details: {}, language: 'et',
};}
function harness(options = {}) {
  const h = {journal: null, writes: [], calls: [], pending: null, published: false, ids: 0};
  const receipt = () => ({schema_version: 1, attempt_id: ATTEMPT, request_key: h.pending.request_key,
    actor_user_id: USER, identity_id: A, listing_id: '5001', state: 'published', published_at: STAMP,
    content_deleted: false, files_remaining: 0});
  h.server = (action, body) => {
    if (action === 'prepare' || action === 'prepare-with-location') {
      h.pending = {schema_version: 1, attempt_id: ATTEMPT, request_key: body.requestKey,
        actor_user_id: USER, identity_id: A, state: 'open', created_at: STAMP,
        expires_at: '2026-12-01T12:00:00.000000Z', payload: {version: 1, ...copy(body.listing)}, slots: []};
      return copy(h.pending);
    }
    if (action === 'status') return {snapshot: h.pending && {...copy(h.pending),
      ...(h.published ? {state: 'published', payload: null} : {})}, receipt: h.published ? receipt() : null, intent_closed: false};
    if (action === 'publish') {h.published = true; return receipt();}
    throw Error('unexpected action ' + action);
  };
  h.deps = {actor: actor(A), projectOrigin: origin, readJournal: () => copy(h.journal),
    writeJournal: value => {h.journal = copy(value); h.writes.push(copy(value));},
    clearJournal: () => {h.journal = null;}, withLock: options.withLock ?? (async work => work()),
    request: async (action, body) => {h.calls.push({action, body: copy(body)});
      const value = options.request ? await options.request(action, body, h) : undefined;
      return value === undefined ? h.server(action, body) : value;},
    putPart: async () => {throw Error('no images in this fixture');},
    uuid: () => '74000000-0000-4000-8000-' + String(++h.ids).padStart(12, '0'),
    digest: async bytes => crypto.createHash('sha256').update(Buffer.from(await bytes.arrayBuffer())).digest('hex'),
  };
  h.session = () => new OrdinaryPublicationSession(h.deps);
  return h;
}
function currencyChoice(entry, session) {
  let choose;
  function CurrencyControl() {
    choose = useOrdinaryListingCurrency(entry, {contextReady: true, canAct: () => true, ownsForm: () => true,
      view: session.view, session: {current: session}}, true);
    return null;
  }
  renderToStaticMarkup(React.createElement(CurrencyControl));
  return choose;
}

test('one profile default is copied into an ordinary draft; later profile changes cannot move it', () => {
  const entry = cache().forActor(actor(A));
  prefill(entry, selection()); const original = entry.getSnapshot().value;
  assert.equal(original.ordinaryFields.city, 'Paide');
  prefill(entry, selection('Tartu'));
  assert.equal(entry.getSnapshot().value, original);
  assert.equal(entry.getSnapshot().value.ordinaryFields.city, 'Paide');
});
test('manual point and intentional clear both win over a late profile default', () => {
  for (const clear of [false, true]) {
    const entry = cache().forActor(actor(A));
    const draft = entry.getSnapshot().value.ordinaryLocation;
    change(entry, clear ? clearOfferLocation(draft) : selectOfferLocation(draft, selection('Tartu')));
    prefill(entry, selection());
    assert.equal(entry.getSnapshot().value.ordinaryFields.city, clear ? '' : 'Tartu');
    assert.equal(entry.getSnapshot().value.ordinaryLocation.initialized, true);
  }
});
test('legacy manual text blocks prefill without inventing a confirmed point', () => {
  const entry = cache().forActor(actor(A));
  entry.change(0, 'ordinaryFields', fields => ({...fields, country: 'Soome', city: 'Helsingi'}));
  prefill(entry, selection());
  assert.equal(entry.getSnapshot().value.ordinaryFields.city, 'Helsingi');
  assert.equal(entry.getSnapshot().value.ordinaryLocation.savedLocation, null);
});
test('A -> B -> A retains separate location snapshots; horse EE/wanted fields remain unchanged', () => {
  const drafts = cache(), a = drafts.forActor(actor(A)), b = drafts.forActor(actor(B));
  const horse = copy(a.getSnapshot().value.horseOfferLocationFields);
  prefill(a, selection()); prefill(b, selection('Tartu'));
  assert.equal(drafts.forActor(actor(A)).getSnapshot().value.ordinaryFields.city, 'Paide');
  assert.equal(b.getSnapshot().value.ordinaryFields.city, 'Tartu');
  assert.deepEqual(a.getSnapshot().value.horseOfferLocationFields, horse);
});
test('resumed pending publication suppresses default, including after unrelated generation advances', () => {
  const entry = cache().forActor(actor(A));
  entry.suppressOrdinaryLocationPrefill(0); prefill(entry, selection());
  assert.equal(entry.getSnapshot().value.ordinaryFields.city, '');
  assert.equal(entry.finishOrdinary('older-unowned-request'), false);
  prefill(entry, selection()); assert.equal(entry.getSnapshot().value.ordinaryFields.city, '');
});
test('only owned fresh draft reset permits another profile default; stale response is ignored', () => {
  const entry = cache().forActor(actor(A)); prefill(entry, selection());
  entry.captureSubmission()('finished'); assert.equal(entry.finishOrdinary('finished'), true);
  assert.equal(entry.getSnapshot().value.ordinaryLocation.initialized, false);
  entry.prefillOrdinaryLocation(0, selection('Tartu'));
  assert.equal(entry.getSnapshot().value.ordinaryFields.city, '');
  prefill(entry, selection('Tartu')); assert.equal(entry.getSnapshot().value.ordinaryFields.city, 'Tartu');
});
test('finishing an older submission preserves newer manually chosen location despite generation increment', () => {
  const entry = cache().forActor(actor(A)); prefill(entry, selection());
  entry.captureSubmission()('finished');
  change(entry, selectOfferLocation(entry.getSnapshot().value.ordinaryLocation, selection('Tartu')));
  entry.finishOrdinary('finished'); prefill(entry, selection());
  assert.equal(entry.getSnapshot().value.ordinaryFields.city, 'Tartu');
});
test('new wire binder preserves legacy payload and freezes an independent location command', () => {
  const source = selection(), listing = input();
  const bound = bindPrepareListingWithLocationCommand({expectedUserId: USER, expectedIdentityId: A,
    requestKey: ATTEMPT, listing, images: [], locationCommand: command(source)});
  source.location.place_name = 'changed'; listing.location.city = 'changed';
  assert.equal(bound.legacy.p_input.location.city, 'Paide');
  assert.equal(bound.legacy.p_input.location.latitude, null);
  assert.equal(bound.locationCommand.selection.location.place_name, 'Paide');
  assert.equal(Object.hasOwn(bound.legacy.p_input, 'locationCommand'), false);
});
test('new command uses v2 journal while unchanged start still writes/dispatches v1', async () => {
  for (const withPoint of [false, true]) {
    const h = harness(), session = h.session();
    await session.start(input(), [], undefined, withPoint ? command(selection()) : undefined);
    assert.equal(session.view.phase, 'published');
    assert.equal(h.journal.version, withPoint ? 2 : 1);
    assert.equal(h.calls[0].action, withPoint ? 'prepare-with-location' : 'prepare');
    assert.equal(Object.hasOwn(h.calls[0].body.listing, 'locationCommand'), false);
  }
});
test('point and country/city are captured before the cross-tab lock', async () => {
  const lock = deferred(), h = harness({withLock: async work => {await lock.promise; return work();}});
  const source = selection(), listing = input(), session = h.session();
  const pending = session.start(listing, [], undefined, command(source));
  source.location.place_name = 'Tartu'; listing.location.city = 'Tartu'; lock.resolve(); await pending;
  assert.equal(h.calls[0].body.locationCommand.selection.location.place_name, 'Paide');
  assert.equal(h.calls[0].body.listing.location.city, 'Paide');
});
test('unknown preparation response retains exact v2 command and resumes original server snapshot', async () => {
  let lost = true;
  const h = harness({request: (action, body, state) => {
    if (action === 'prepare-with-location' && lost) {lost = false; state.server(action, body); throw Error('outcome_unknown');}
  }}), first = h.session();
  await first.start(input(), [], undefined, command(selection()));
  assert.equal(first.view.phase, 'unknown'); const journal = copy(h.journal);
  const restored = h.session(); await restored.inspect(); assert.equal(restored.view.phase, 'resume');
  await restored.resume([]); assert.equal(restored.view.phase, 'published');
  assert.deepEqual(h.journal, journal);
  assert.equal(h.calls.filter(c => c.action === 'prepare-with-location').length, 1);
  assert.equal(restored.view.snapshot.payload.location.city, 'Paide');
});
test('expired first selection is editable without a write and keeps the caller selection intact', async () => {
  const h = harness(), source = selection('Paide', 1), session = h.session();
  await session.start(input(), [], undefined, command(source));
  assert.equal(session.view.phase, 'editing'); assert.equal(session.view.message, 'locationSelectionExpired');
  assert.equal(h.calls.length, 0); assert.equal(h.writes.length, 0); assert.equal(source.location.place_name, 'Paide');
});
test('definite server expiry retires only v2 preparation; explicit new selection can submit once', async () => {
  let reject = true;
  const h = harness({request: action => {if (action === 'prepare-with-location' && reject) {reject = false; throw Error('offer_location_expired');}}});
  const session = h.session(); await session.start(input(), [], undefined, command(selection()));
  assert.equal(session.view.phase, 'editing'); assert.equal(h.journal.prepareRejected, 'offer_location_expired');
  const firstKey = h.journal.requestKey, restored = h.session(); await restored.inspect();
  assert.equal(restored.view.phase, 'editing'); assert.equal(h.calls.length, 1);
  const resumedDraft = cache().forActor(actor(A));
  prefill(resumedDraft, restored.rejectedLocationCommand().selection);
  prefill(resumedDraft, selection('Tartu'));
  assert.equal(resumedDraft.getSnapshot().value.ordinaryFields.city, 'Paide');
  await restored.start(input('Tartu'), [], undefined, command(selection('Tartu')));
  assert.equal(restored.view.phase, 'published'); assert.notEqual(h.journal.requestKey, firstKey);
  assert.equal(Object.hasOwn(h.journal, 'prepareRejected'), false);
});
test('known location rejection permits a new currency choice only for the exact submitted request', async () => {
  let reject = true;
  const h = harness({request: action => {if (action === 'prepare-with-location' && reject) {reject = false; throw Error('offer_location_expired');}}});
  const entry = cache().forActor(actor(A)), session = h.session();
  entry.change(0, 'ordinaryFields', fields => ({...fields, currencyInput: 'EUR', amountInput: '12'}));
  const listing = {...input(), price: {kind: 'fixed', amount: '12', currency: 'EUR'}};
  await session.start(listing, [], entry.captureSubmission(), command(selection()));
  assert.equal(session.view.phase, 'editing');
  const journal = copy(h.journal), key = entry.getSnapshot().submittedRequestKey;
  assert.equal(session.rejectedLocationRequestKey(), key);
  assert.equal(entry.chooseOrdinaryCurrency(0, 'USD'), false);
  assert.equal(entry.chooseOrdinaryCurrency(0, 'USD', B), false);
  currencyChoice(entry, session)('USD');
  assert.equal(entry.getSnapshot().value.ordinaryFields.currencyInput, 'USD');
  assert.equal(entry.getSnapshot().submittedRequestKey, key, 'manual choice retains submission evidence');
  assert.deepEqual(h.journal, journal, 'manual choice never clears or replaces the journal');
  assert.equal(h.calls[0].body.listing.price.currency, 'EUR', 'the rejected captured command stays immutable');
  const newer = cache().forActor(actor(A)); newer.captureSubmission()(B);
  currencyChoice(newer, session)('JPY');
  assert.equal(newer.getSnapshot().value.ordinaryFields.currencyInput, '', 'an older rejection cannot unlock another request');
  await session.start({...listing, price: {...listing.price, currency: 'USD'}}, [], entry.captureSubmission(), command(selection('Tartu')));
  assert.equal(session.view.phase, 'published'); assert.notEqual(h.journal.requestKey, key);
  assert.equal(h.pending.payload.price.currency, 'USD');
});
test('busy and unknown preparation keep currency blocked even through an older editing callback', async () => {
  const pending = deferred();
  const h = harness({request: async action => {
    if (action === 'prepare-with-location') {await pending.promise; throw Error('outcome_unknown');}
  }}), session = h.session(), entry = cache().forActor(actor(A));
  entry.change(0, 'ordinaryFields', fields => ({...fields, currencyInput: 'EUR'}));
  const choose = currencyChoice(entry, session);
  const work = session.start(input(), [], entry.captureSubmission(), command(selection()));
  assert.equal(session.view.phase, 'busy'); assert.equal(session.rejectedLocationRequestKey(), null);
  choose('USD'); assert.equal(entry.getSnapshot().value.ordinaryFields.currencyInput, 'EUR');
  pending.resolve(); await work;
  assert.equal(session.view.phase, 'unknown'); assert.equal(session.rejectedLocationRequestKey(), null);
  choose('JPY'); currencyChoice(entry, session)('USD');
  assert.equal(entry.getSnapshot().value.ordinaryFields.currencyInput, 'EUR');
  assert.equal(Object.hasOwn(h.journal, 'prepareRejected'), false);
});
test('currency recovery rejects malformed journal evidence and an invalidated session', () => {
  const h = harness(), session = h.session();
  const journal = {version: 2, requestKey: ATTEMPT, dispatched: [], locationCommand: command(selection()),
    prepareRejected: 'offer_location_expired'};
  h.journal = copy(journal); assert.equal(session.rejectedLocationRequestKey(), ATTEMPT);
  for (const invalid of [{...journal, dispatched: [A]}, {...journal, prepareRejected: 'outcome_unknown'},
    {...journal, unexpected: true}, {...journal, requestKey: 'invalid'}]) {
    h.journal = invalid; assert.equal(session.rejectedLocationRequestKey(), null);
  }
  h.journal = copy(journal); session.invalidate(); assert.equal(session.rejectedLocationRequestKey(), null);
});
test('expiry classification rejects uncertain/malformed replies and v1 never gains a location field', () => {
  assert(isListingLocationExpiryResponse({error: 'offer_location', code: 'offer_location_expired', prepared: false}));
  for (const value of [{error: 'offer_location_expired'}, {error: 'offer_location', code: 'offer_location_expired', prepared: true},
    {error: 'offer_location', code: 'offer_location_expired', prepared: false, detail: 'unexpected'}]) assert(!isListingLocationExpiryResponse(value));
  const journal = bindOrdinaryPublicationJournal({version: 2, requestKey: ATTEMPT, dispatched: [], locationCommand: command(selection())});
  assert.deepEqual(publicationImageJournal(journal), {version: 1, requestKey: ATTEMPT, dispatched: []});
  assert.throws(() => bindOrdinaryPublicationJournal({...journal, dispatched: [A], prepareRejected: 'offer_location_expired'}));
});
