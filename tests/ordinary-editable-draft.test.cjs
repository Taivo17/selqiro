'use strict';
// Actual draft store/controller/journal/session modules, transactional IDB fixture.
const {test} = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), ts = require('typescript'), {createHash} = require('node:crypto');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS},
}).outputText, filename);
const {createEditableDraftStore, EDITABLE_DRAFT_LIMITS} = require('../src/shared/drafts/editableDraftStore.ts');
const {ListingCreateDrafts} = require('../src/features/listing-create/model/listingCreateDrafts.ts');
const {bindOrdinaryPublicationJournal} = require('../src/features/listing-create/model/ordinaryPublicationJournal.ts');
const {OrdinaryPublicationSession} = require('../src/features/listing-create/model/ordinaryPublicationSession.ts');
const transactionalIndexedDB = require('./helpers/transactional-indexeddb.cjs');
const id = n => 'aaaaaaaa-aaaa-4aaa-8aaa-' + String(n).padStart(12, '0');
const actor = {userId: id(1), identityId: id(2)}, request = id(3);
const deferred = () => {let resolve; const promise = new Promise(r => {resolve = r;}); return {promise, resolve};};
const tick = () => new Promise(resolve => setImmediate(resolve));
const hash = async file => createHash('sha256').update(Buffer.from(await file.arrayBuffer())).digest('hex');
function fixture() {
  const db = transactionalIndexedDB(), markers = new Map(); let number = 100;
  const uuid = () => id(++number), storage = {getItem: key => markers.get(key) ?? null, setItem: (key, value) => markers.set(key, value), removeItem: key => markers.delete(key)};
  const api = {actor: async () => actor, create: async () => {throw Error('unused');}, update: async () => {throw Error('unused');}};
  const persistence = {uuid, storage, store: (who, canAct) => createEditableDraftStore(who, {factory: db.factory, canAct, uuid})};
  return {db, markers, persistence, create: (who = actor, overrides = {}) => new ListingCreateDrafts(who.userId, api, {...persistence, ...overrides}).forActor(who)};
}
function set(entry, key, value) {entry.change(entry.getSnapshot().generation, key, value);}
function title(entry, value) {set(entry, 'title', {value, source: 'user'});}
function photos() {return Array.from({length: 10}, (_, n) => new File([new Uint8Array([0, 255, n]), 'original image '+n], `photo-${n}.jpg`, {type: 'image/jpeg', lastModified: 1700000000000 + n}));}
function publication() {
  const f = {journal: null, calls: [], refusal: false}; let uuid = 900;
  const terms = {version: 1, transaction_kind: 'sale', rental_period: null}, stamp = '2026-12-06T09:00:00.000000Z';
  f.input = {basics: {title: 'Stored listing', description: 'Its original fields survive reload.', condition: 'used'},
    price: {kind: 'fixed', amount: '20', currency: 'EUR'}, category_path: ['electronics', 'computers'],
    location: {country: 'Eesti', city: 'Paide', latitude: null, longitude: null},
    attributes: {manufacturer: '', part_number: '', oem_number: '', vehicle_brand: '', vehicle_model: '', vehicle_year: '', engine: ''}, details: {}, language: 'et'};
  const receipt = key => ({schema_version: 1, attempt_id: id(80), request_key: key, actor_user_id: actor.userId, identity_id: actor.identityId,
    listing_id: '9007199254740993', state: 'published', published_at: stamp, content_deleted: false, files_remaining: 0});
  const snapshot = (key, state) => ({schema_version: 2, attempt_id: id(80), request_key: key, actor_user_id: actor.userId, identity_id: actor.identityId,
    state, created_at: stamp, expires_at: '2026-12-13T09:00:00.000000Z', payload: state === 'open' ? {version: 1, ...f.input} : null, terms, slots: []});
  const deps = {actor, projectOrigin: 'https://abcdefghijklmnopqrst.supabase.co',
    readJournal: () => structuredClone(f.journal), writeJournal: j => {f.journal = structuredClone(j);}, clearJournal: () => {f.journal = null;},
    withLock: async work => work(), uuid: () => id(++uuid), digest: hash, putPart: async () => assert.fail('Unexpected upload'),
    request: async (action, body) => {
      f.calls.push({action, body: structuredClone(body)});
      assert.equal(Object.hasOwn(body, 'editorBinding'), false); assert.equal(Object.hasOwn(body, 'draftId'), false);
      if (action === 'prepare-with-terms') {if (f.refusal) throw {code: '54000', message: 'publication_retained_bytes_limit'}; return snapshot(body.requestKey, 'open');}
      if (action === 'publish') return {...receipt(body.requestKey), replayed: false};
      if (action === 'status') return {schema_version: 3, snapshot: snapshot(body.requestKey, 'published'), receipt: receipt(body.requestKey), intent_closed: false};
      assert.fail('Unexpected action '+action);
    }};
  return {...f, get journal() {return f.journal;}, set journal(value) {f.journal = value;},
    set refusal(value) {f.refusal = value;}, terms, open: () => new OrdinaryPublicationSession(deps)};
}
test('ten original Files and all editable fields survive controller reload with exact names, order and hashes', async () => {
  const f = fixture(), first = f.create(); await first.restoreLocalDraft();
  const originals = photos(); title(first, 'Kümne pildiga mustand'); set(first, 'description', {value: 'Säilib ka kirjeldus', source: 'user'});
  set(first, 'ordinaryFields', current => ({...current, categoryPath: ['vehicles', 'cars', 'passenger_cars'],
    transactionKind: 'rent', rentalPeriod: 'day', condition: 'used', amountInput: '35,50', currencyInput: 'EUR', retainedCurrencyInput: 'EUR',
    country: 'Eesti', city: 'Paide', detailValues: {brand: 'Test', model: '1'}}));
  set(first, 'files', originals); await first.flushLocalDraft();
  assert.equal(first.getSnapshot().localDraftState, 'saved'); const binding = first.captureSubmission().editorBinding;
  first.close(); const restored = f.create(); await restored.restoreLocalDraft();
  const before = restored.getSnapshot().value;
  assert.equal(before.title.value, 'Kümne pildiga mustand'); assert.equal(before.description.value, 'Säilib ka kirjeldus');
  assert.equal(before.ordinaryFields.currencyInput, 'EUR'); assert.equal(before.ordinaryFields.amountInput, '35,50');
  assert.equal(before.ordinaryFields.rentalPeriod, 'day'); assert.deepEqual(before.ordinaryFields.detailValues, {brand: 'Test', model: '1'});
  assert.equal(before.ordinaryLocation.placeQuery, 'Paide'); assert.equal(before.files.length, 10);
  for (let n = 0; n < 10; n++) {
    assert.ok(before.files[n] instanceof File); assert.equal(before.files[n].name, originals[n].name);
    assert.equal(before.files[n].lastModified, originals[n].lastModified); assert.equal(before.files[n].type, originals[n].type);
    assert.equal(await hash(before.files[n]), await hash(originals[n]));
  }
  assert.deepEqual(restored.captureSubmission().editorBinding, binding);
  restored.prefillOrdinaryCurrency(restored.getSnapshot().generation, 'USD'); restored.prefillOrdinaryLocation(restored.getSnapshot().generation, null);
  assert.equal(restored.getSnapshot().value.ordinaryFields.currencyInput, 'EUR'); assert.equal(restored.getSnapshot().value.ordinaryLocation.placeQuery, 'Paide');
  const ids = [...f.db.records.values()][0].draft.photos.map(photo => photo.id);
  set(restored, 'files', [...before.files].reverse()); await restored.flushLocalDraft();
  assert.deepEqual([...f.db.records.values()][0].draft.photos.map(photo => photo.id), ids.reverse()); restored.close();
});
test('user and identity scopes isolate complete drafts; a closed account cannot commit a queued write', async () => {
  const f = fixture(), a = f.create(), b = f.create({...actor, identityId: id(9)}), other = f.create({...actor, userId: id(8)});
  await Promise.all([a.restoreLocalDraft(), b.restoreLocalDraft(), other.restoreLocalDraft()]);
  title(a, 'A'); title(b, 'B'); await Promise.all([a.flushLocalDraft(), b.flushLocalDraft()]);
  assert.equal(other.getSnapshot().value.title.value, ''); title(other, 'Closed account'); other.close(); await other.flushLocalDraft();
  const reload = f.create({...actor, userId: id(8)}); await reload.restoreLocalDraft(); assert.equal(reload.getSnapshot().value.title.value, '');
  a.close(); b.close(); reload.close();
});
test('a late restore and a retry after unavailable storage never overwrite newly typed values', async () => {
  const f = fixture(), original = f.create(); await original.restoreLocalDraft(); title(original, 'Saved elsewhere'); await original.flushLocalDraft(); original.close();
  const gate = deferred(), delayed = f.create(actor, {store: (who, canAct) => {
    const store = f.persistence.store(who, canAct); return {...store, read: async () => {await gate.promise; return store.read();}};
  }});
  const loading = delayed.restoreLocalDraft(); title(delayed, 'Typed while reading'); gate.resolve(); await loading;
  assert.equal(delayed.getSnapshot().value.title.value, 'Typed while reading'); assert.equal(delayed.getSnapshot().localDraftState, 'conflict'); delayed.close();
  let fails = true;
  const failed = f.create(actor, {store: (who, canAct) => {const store = f.persistence.store(who, canAct);
    return {...store, read: async () => {if (fails) throw Error('unavailable'); return store.read();}};}});
  await failed.restoreLocalDraft(); title(failed, 'Typed after failure'); fails = false; await failed.retryLocalDraft();
  assert.equal(failed.getSnapshot().value.title.value, 'Typed after failure'); assert.equal(failed.getSnapshot().localDraftState, 'conflict'); failed.close();
});
test('CAS preserves the winning tab, retains the losing tab in memory and uniquely binds both content revisions', async () => {
  const f = fixture(), a = f.create(); await a.restoreLocalDraft(); title(a, 'Base'); await a.flushLocalDraft();
  const b = f.create(); await b.restoreLocalDraft(); title(a, 'Tab A'); title(b, 'Tab B');
  const boundA = a.captureSubmission().editorBinding, boundB = b.captureSubmission().editorBinding;
  assert.equal(boundA.draftId, boundB.draftId); assert.notEqual(boundA.contentRevision, boundB.contentRevision);
  await a.flushLocalDraft(); await b.flushLocalDraft(); assert.equal(b.getSnapshot().localDraftState, 'conflict');
  assert.equal(b.getSnapshot().value.title.value, 'Tab B');
  const loaded = f.create(); await loaded.restoreLocalDraft(); assert.equal(loaded.getSnapshot().value.title.value, 'Tab A');
  assert.equal(loaded.finishOrdinary(request, boundB), false); assert.equal(loaded.getSnapshot().value.title.value, 'Tab A');
  a.close(); b.close(); loaded.close();
});
test('a save acknowledged after reset cannot mark a new draft saved or overwrite its newer fields/photos', async () => {
  const f = fixture(), firstWrite = deferred(), secondWrite = deferred(); let calls = 0;
  const entry = f.create(actor, {store: (who, canAct) => {const store = f.persistence.store(who, canAct); return {...store,
    compareAndWrite: async (...args) => {calls++; await (calls === 1 ? firstWrite : secondWrite).promise; return store.compareAndWrite(...args);}};}});
  await entry.restoreLocalDraft(); title(entry, 'Published old'); set(entry, 'files', [photos()[0]]);
  const captured = entry.captureSubmission(); captured(request); const reset = entry.finishOrdinaryAndPersist(request, captured.editorBinding);
  title(entry, 'New unsent draft'); set(entry, 'files', [photos()[7]]);
  firstWrite.resolve(); for (let n = 0; n < 10 && calls < 2; n++) await tick();
  assert.equal(calls, 2); assert.equal(entry.getSnapshot().localDraftState, 'saving'); secondWrite.resolve(); await reset; await entry.flushLocalDraft();
  const loaded = f.create(); await loaded.restoreLocalDraft(); assert.equal(loaded.getSnapshot().value.title.value, 'New unsent draft');
  assert.equal(await hash(loaded.getSnapshot().value.files[0]), await hash(photos()[7])); entry.close(); loaded.close();
});
test('published draft reload is retired only by the exact journal binding; a fallback marker survives quota failure', async () => {
  const f = fixture(), first = f.create(); await first.restoreLocalDraft(); title(first, 'Published'); set(first, 'files', photos()); await first.flushLocalDraft();
  const binding = first.captureSubmission().editorBinding; first.close(); const restored = f.create(); await restored.restoreLocalDraft();
  f.db.quota = true; await restored.finishOrdinaryAndPersist(request, binding); assert.equal(restored.getSnapshot().value.title.value, '');
  assert.equal(restored.getSnapshot().localDraftState, 'unavailable'); restored.close(); f.db.quota = false;
  const after = f.create(); await after.restoreLocalDraft(); assert.equal(after.getSnapshot().value.title.value, ''); assert.equal(after.getSnapshot().value.files.length, 0);
  assert.equal([...f.db.records.values()][0].draft, null); after.close();
});
test('quota refusal is explicit, preserves editable fields/files, and retry atomically replaces the previous saved copy', async () => {
  const f = fixture(), entry = f.create(); await entry.restoreLocalDraft(); title(entry, 'Saved before'); await entry.flushLocalDraft();
  f.db.quota = true; title(entry, 'All new fields retained'); set(entry, 'files', photos()); await entry.flushLocalDraft();
  assert.equal(entry.getSnapshot().value.files.length, 10); assert.equal(entry.getSnapshot().localDraftState, 'unavailable');
  assert.equal(JSON.parse([...f.db.records.values()][0].draft.fields).title.value, 'Saved before');
  f.db.quota = false; await entry.retryLocalDraft(); assert.equal(entry.getSnapshot().localDraftState, 'saved');
  assert.equal(JSON.parse([...f.db.records.values()][0].draft.fields).title.value, 'All new fields retained'); entry.close();
});
test('no IndexedDB permits in-memory editing/submission, but never claims saved or replaces unknown cached data', async () => {
  const f = fixture(), entry = f.create(actor, {store: (who, canAct) => createEditableDraftStore(who, {canAct,
    factory: {open() {throw Error('SecurityError');}}})});
  await entry.restoreLocalDraft(); assert.equal(entry.getSnapshot().localDraftState, 'unavailable');
  title(entry, 'Memory only'); set(entry, 'files', photos()); await entry.flushLocalDraft();
  assert.equal(entry.getSnapshot().value.files.length, 10); assert.equal(entry.getSnapshot().localDraftState, 'unavailable');
  const capture = entry.captureSubmission(); capture(request); assert.equal(entry.getSnapshot().submittedRequestKey, request);
  await entry.finishOrdinaryAndPersist(request, capture.editorBinding); assert.equal(entry.getSnapshot().value.files.length, 0);
  assert.equal(entry.getSnapshot().localDraftState, 'unavailable'); entry.close();
});
test('bounded nonresponsive IndexedDB finishes restoration and ignores late opening after account close', async t => {
  t.mock.timers.enable({apis: ['setTimeout']}); const f = fixture(); f.db.blocked = true;
  const entry = f.create(), work = entry.restoreLocalDraft(); t.mock.timers.tick(5000); await work;
  assert.equal(entry.getSnapshot().localDraftState, 'unavailable'); entry.close();
  f.db.opening.result = {close() {f.db.closed++;}}; f.db.opening.onsuccess(); assert.equal(f.db.closed, 1);
});
test('size/count bounds and a clear tombstone refuse stale or excessive writes without evicting other drafts', async () => {
  const f = fixture(), store = f.persistence.store(actor, () => true);
  const draft = n => ({draftId: id(30+n), contentRevision: id(40+n), fields: '{}', photos: []});
  const first = await store.compareAndWrite(null, draft(1)); const cleared = await store.compareAndWrite(first.revision, null);
  assert.notEqual(cleared.revision, first.revision); await assert.rejects(store.compareAndWrite(first.revision, draft(2)), /editable_draft_conflict/);
  for (let n = 0; n < 7; n++) await f.persistence.store({...actor, identityId: id(50+n)}, () => true).compareAndWrite(null, draft(n));
  await assert.rejects(f.persistence.store({...actor, identityId: id(70)}, () => true).compareAndWrite(null, draft(9)), /editable_draft_unavailable/);
  assert.equal(f.db.records.size, EDITABLE_DRAFT_LIMITS.records);
  const big = new Blob([new Uint8Array(25 * 1024 * 1024)]);
  await assert.rejects(async () => store.compareAndWrite(cleared.revision, {...draft(2), photos: Array.from({length: 5}, (_, n) => ({id: id(80+n), name: 'large.jpg', type: 'image/jpeg', lastModified: 0, bytes: big}))}));
  assert.equal((await store.read()).draft, null);
});
test('optional editor bindings retain old v1/v2 journals and reject malformed bindings without weakening prepare markers', () => {
  const old = {version: 1, requestKey: request, dispatched: []}; assert.deepEqual(bindOrdinaryPublicationJournal(old), old);
  const v2 = {...old, version: 2, locationCommand: {action: 'keep'}}; assert.deepEqual(bindOrdinaryPublicationJournal(v2), v2);
  const editorBinding = {draftId: id(90), contentRevision: id(91)};
  assert.deepEqual(bindOrdinaryPublicationJournal({...v2, editorBinding}).editorBinding, editorBinding);
  assert.throws(() => bindOrdinaryPublicationJournal({...v2, editorBinding: {...editorBinding, authorization: true}}));
  assert.throws(() => bindOrdinaryPublicationJournal({...v2, editorBinding: {...editorBinding, contentRevision: 1}}));
});
test('known prepare capacity rejection restores all ten original photos and editable fields after reload', async () => {
  const f = fixture(), entry = f.create(), p = publication(); await entry.restoreLocalDraft();
  title(entry, 'Ten photos refused by temporary server capacity'); set(entry, 'files', photos()); await entry.flushLocalDraft();
  p.refusal = true; const first = p.open();
  await first.start(p.input, entry.getSnapshot().value.files, p.terms, entry.captureSubmission());
  assert.equal(first.view.phase, 'editing'); assert.equal(first.view.recovery.code, 'capacity_bytes');
  assert.equal(p.journal.prepareRejected, 'publication_retained_bytes_limit'); assert.equal(p.journal.preparation.length, 10);
  const binding = structuredClone(p.journal.editorBinding); first.invalidate(); entry.close();
  const returned = f.create(), returnedSession = p.open(); await returned.restoreLocalDraft(); await returnedSession.inspect({automatic: true});
  assert.equal(returnedSession.view.phase, 'editing'); assert.equal(returned.getSnapshot().value.files.length, 10);
  assert.equal(returned.getSnapshot().value.title.value, 'Ten photos refused by temporary server capacity');
  assert.deepEqual(returned.captureSubmission().editorBinding, binding);
  for (let n = 0; n < 10; n++) assert.equal(await hash(returned.getSnapshot().value.files[n]), p.journal.preparation[n].originalSha256);
  assert.deepEqual(p.calls.map(c => c.action), ['prepare-with-terms']); returned.close(); returnedSession.invalidate();
});
test('actual publication journal binds reset after reload, without sending editor data to the server or publishing twice', async () => {
  const f = fixture(), entry = f.create(), p = publication(); await entry.restoreLocalDraft(); title(entry, 'Stored listing'); await entry.flushLocalDraft();
  const first = p.open(); await first.start(p.input, [], p.terms, entry.captureSubmission());
  assert.equal(first.view.phase, 'published'); assert.deepEqual(p.journal.editorBinding, entry.captureSubmission().editorBinding);
  first.invalidate(); entry.close(); const returned = f.create(), session = p.open(); await returned.restoreLocalDraft(); await session.inspect({automatic: true});
  assert.equal(session.view.phase, 'published'); const key = p.journal.requestKey;
  assert.equal(await session.reset(returned.finishOrdinaryAndPersist), key); assert.equal(p.journal, null);
  const after = f.create(); await after.restoreLocalDraft(); assert.equal(after.getSnapshot().value.title.value, '');
  assert.deepEqual(p.calls.map(c => c.action), ['prepare-with-terms', 'publish']); returned.close(); after.close(); session.invalidate();
});
test('a late publication result can retire its journal without clearing a newer cached draft', async () => {
  const f = fixture(), entry = f.create(), p = publication(); await entry.restoreLocalDraft(); title(entry, 'Published revision'); await entry.flushLocalDraft();
  const captured = entry.captureSubmission(); const session = p.open(); await session.start(p.input, [], p.terms, captured);
  title(entry, 'New text after capture'); set(entry, 'files', [photos()[2]]); await entry.flushLocalDraft();
  await session.reset(entry.finishOrdinaryAndPersist); const restored = f.create(); await restored.restoreLocalDraft();
  assert.equal(restored.getSnapshot().value.title.value, 'New text after capture'); assert.equal(restored.getSnapshot().value.files.length, 1);
  entry.close(); restored.close(); session.invalidate();
});
test('expired location proof and a deliberately cleared currency survive reload without renewing or reseeding them', async () => {
  const f = fixture(), entry = f.create(); await entry.restoreLocalDraft();
  const {selectOfferLocation} = require('../src/entities/location/model/offerLocation.ts');
  const selection = {location: {country_code: 'EE', country_name: 'Eesti', place_name: 'Paide', region_name: 'Järvamaa',
    latitude: 58.88, longitude: 25.55, precision: 'locality', source: 'geoapify', source_id: 'fixture', source_kind: 'city'}, proof: 'original.proof', expires_at: 1700000000};
  entry.changeOrdinaryLocation(entry.getSnapshot().generation, selectOfferLocation(entry.getSnapshot().value.ordinaryLocation, selection));
  title(entry, 'Keep my choice'); entry.chooseOrdinaryCurrency(entry.getSnapshot().generation, ''); await entry.flushLocalDraft(); entry.close();
  const restored = f.create(); await restored.restoreLocalDraft(); restored.prefillOrdinaryCurrency(restored.getSnapshot().generation, 'EUR');
  assert.equal(restored.getSnapshot().value.ordinaryFields.currencyInput, '');
  assert.equal(restored.getSnapshot().value.ordinaryLocation.selection.expires_at, selection.expires_at);
  assert.equal(restored.getSnapshot().value.ordinaryLocation.selection.proof, selection.proof); restored.close();
});
test('a second reset during storage failure does not replace the first revision retirement marker', async () => {
  const f = fixture(), entry = f.create(); await entry.restoreLocalDraft(); title(entry, 'First published'); await entry.flushLocalDraft();
  const first = entry.captureSubmission(); first(request); f.db.quota = true; await entry.finishOrdinaryAndPersist(request, first.editorBinding);
  title(entry, 'Second published in memory'); const second = entry.captureSubmission(); second(id(99));
  await entry.finishOrdinaryAndPersist(id(99), second.editorBinding); assert.equal(f.markers.size, 2); entry.close(); f.db.quota = false;
  const restored = f.create(); await restored.restoreLocalDraft(); assert.equal(restored.getSnapshot().value.title.value, '');
  assert.equal([...f.db.records.values()][0].draft, null); restored.close();
});
test('a journal appearing during an awaited reset cannot be erased or covered by an editable form', async () => {
  const p = publication(), session = p.open(); await session.start(p.input, [], p.terms);
  p.journal = null; const gate = deferred(), reset = session.reset(async () => {await gate.promise;}); await tick();
  const newer = {version: 2, requestKey: id(990), dispatched: [], locationCommand: {action: 'keep'}};
  p.journal = newer; gate.resolve(); assert.equal(await reset, null);
  const {terminal, ...retained} = p.journal; assert.deepEqual(retained, newer);
  assert.equal(terminal.requestKey, newer.requestKey); assert.deepEqual(terminal.receipt, session.view.receipt);
  assert.equal(session.view.phase, 'published'); assert.equal(session.view.receipt.request_key, newer.requestKey); session.invalidate();
});
