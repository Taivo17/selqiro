'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {loader, deferred} = require('../helpers/jobs-public-loader.cjs');
const load = loader();
const {AdvertisingDraftSession} = load('src/features/advertising-draft/model/draftSession.ts');
const {EMPTY_ADVERTISING_DRAFT_FIELDS: empty, parseAdvertisingDraftFields: parse,
  serializeAdvertisingDraftFields: serialize} = load('src/features/advertising-draft/model/creative.ts');
const id = value => `12345678-1234-4234-8234-${String(value).padStart(12, '0')}`;
const photo = (n = 1, type = 'image/png') => ({id: id(n), name: 'private-image.png', type,
  lastModified: 123, bytes: new Blob(['image-fixture'], {type})});
const data = (headline = 'Saved text') => ({draftId: id(1), contentRevision: id(2),
  fields: serialize({...empty, headline}), photos: [photo(3)]});
const record = (draft = data(), revision = id(4)) => ({revision, savedAt: 12345, draft});

function memory(initial = null) {
  let current = initial, serial = 100, reads = 0;
  const writes = [];
  const store = {
    read: async () => {reads++; return structuredClone(current);},
    compareAndWrite: async (expected, draft) => {
      writes.push({expected, draft});
      if (expected !== (current?.revision ?? null)) throw new Error('editable_draft_conflict');
      current = {revision: id(++serial), savedAt: 10000 + serial, draft: structuredClone(draft)};
      return structuredClone(current);
    },
  };
  return {store, writes, get record() {return current;}, get reads() {return reads;}};
}
function session(store, canAct = () => true) {
  let serial = 1000;
  return new AdvertisingDraftSession({store, canAct, uuid: () => id(++serial)});
}
function cleared(state) {
  assert.deepEqual(state.fields, empty); assert.equal(state.photo, null);
  assert.equal(state.mobilePhoto, null);
  assert.equal(state.savedAt, null); assert.equal(state.dirty, false);
}

test('only explicit save writes; incomplete private content and one photo restore in a new session', async () => {
  const db = memory(), first = session(db.store);
  assert.equal(first.getState().phase, 'loading');
  await first.load(); assert.equal(first.getState().phase, 'ready');
  await first.save(); assert.equal(db.writes.length, 0);
  first.change('headline', 'Pooleli reklaam'); first.change('destinationUrl', 'https://pooleli');
  first.setPhoto(photo()); assert.equal(db.writes.length, 0);
  await first.save();
  assert.equal(db.writes.length, 1); assert.equal(first.getState().dirty, false);
  assert.equal(first.getState().savedAt, db.record.savedAt);
  assert.equal(parse(db.record.draft.fields).headline, 'Pooleli reklaam');
  assert.deepEqual(Object.keys(db.record.draft).sort(), ['contentRevision', 'draftId', 'fields', 'photos']);
  first.dispose(); cleared(first.getState());
  const restored = session(db.store); await restored.load();
  assert.equal(restored.getState().fields.destinationUrl, 'https://pooleli');
  assert.equal(await restored.getState().photo.bytes.text(), 'image-fixture');
  assert.equal(restored.getState().dirty, false);
  assert.ok(Object.isFrozen(restored.getState())); assert.ok(Object.isFrozen(restored.getState().fields));
});

test('a pending save keeps its snapshot while newer text/photo edits remain dirty for the next save', async () => {
  const db = memory(), waiting = deferred(); let firstWrite = true;
  const store = {...db.store, compareAndWrite: async (expected, draft) => {
    const result = await db.store.compareAndWrite(expected, draft);
    if (firstWrite) {firstWrite = false; await waiting.promise;} return result;
  }};
  const editor = session(store); await editor.load();
  editor.change('headline', 'Before'); editor.setPhoto(photo(1));
  const pending = editor.save();
  assert.equal(editor.getState().phase, 'saving');
  editor.change('headline', 'After'); editor.setPhoto(photo(2));
  await editor.save(); await editor.discard(); await editor.load();
  assert.equal(db.writes.length, 1); assert.equal(db.reads, 1);
  const firstBinding = {...db.record.draft};
  waiting.resolve(); await pending;
  assert.equal(editor.getState().fields.headline, 'After'); assert.equal(editor.getState().photo.id, id(2));
  assert.equal(editor.getState().dirty, true); assert.equal(parse(db.record.draft.fields).headline, 'Before');
  await editor.save();
  assert.equal(editor.getState().dirty, false); assert.equal(parse(db.record.draft.fields).headline, 'After');
  assert.equal(db.record.draft.draftId, firstBinding.draftId);
  assert.notEqual(db.record.draft.contentRevision, firstBinding.contentRevision);
  assert.equal(db.writes[1].expected, id(101));
});

test('conflicting tabs keep local edits and require explicit reload before any further write', async () => {
  const db = memory(record()), a = session(db.store), b = session(db.store);
  await Promise.all([a.load(), b.load()]);
  a.change('headline', 'Other tab'); b.change('headline', 'My unsaved edit');
  await a.save(); await b.save();
  assert.equal(b.getState().phase, 'blocked'); assert.equal(b.getState().error, 'conflict');
  assert.equal(b.getState().fields.headline, 'My unsaved edit'); assert.equal(b.getState().dirty, true);
  b.change('description', 'Kept locally'); await b.save(); await b.discard();
  assert.equal(db.writes.length, 2); assert.equal(b.getState().error, 'conflict');
  await b.load();
  assert.equal(b.getState().fields.headline, 'Other tab'); assert.equal(b.getState().error, null);
  b.change('headline', 'After reload'); await b.save();
  assert.equal(parse(db.record.draft.fields).headline, 'After reload');
});

test('discard writes a tombstone; a delayed pre-discard tab cannot resurrect the deleted draft', async () => {
  const db = memory(record()), a = session(db.store), stale = session(db.store);
  await Promise.all([a.load(), stale.load()]); stale.change('headline', 'Stale content');
  await a.discard(); cleared(a.getState()); assert.equal(a.getState().phase, 'ready');
  assert.equal(db.record.draft, null); assert.notEqual(db.record.revision, id(4));
  await stale.save(); assert.equal(stale.getState().error, 'conflict'); assert.equal(db.record.draft, null);
  const fresh = session(db.store); await fresh.load(); cleared(fresh.getState());
  fresh.change('headline', 'A new draft'); await fresh.save();
  assert.notEqual(db.record.draft.draftId, id(1)); assert.equal(db.writes[2].expected, id(101));
});

test('duplicate discard and edits while discarding do not race the explicit reset', async () => {
  const db = memory(record()), waiting = deferred();
  const store = {...db.store, compareAndWrite: async (expected, draft) => {
    await waiting.promise; return db.store.compareAndWrite(expected, draft);
  }};
  const editor = session(store); await editor.load(); const pending = editor.discard();
  editor.change('headline', 'Ignored while resetting'); editor.setPhoto(photo(9));
  await editor.discard(); await editor.save();
  assert.equal(editor.getState().fields.headline, 'Saved text');
  waiting.resolve(); await pending; assert.equal(db.writes.length, 1); cleared(editor.getState());
});

test('a failed load is blocked and retryable; no save or discard can overwrite unread data', async () => {
  const db = memory(record()); let fail = true;
  const editor = session({...db.store, read: async () => {if (fail) throw new Error('private storage detail'); return db.store.read();}});
  await editor.load(); assert.equal(editor.getState().error, 'loadFailed'); assert.equal(editor.getState().phase, 'blocked');
  editor.change('headline', 'Must not write'); await editor.save(); await editor.discard();
  assert.equal(db.writes.length, 0); cleared(editor.getState());
  fail = false; await editor.load(); assert.equal(editor.getState().fields.headline, 'Saved text');
});

test('save failure preserves unsaved fields/photo and a retry uses the unchanged base', async () => {
  const db = memory(record()); let fail = true;
  const editor = session({...db.store, compareAndWrite: async (...args) => {
    if (fail) throw new Error('private disk detail'); return db.store.compareAndWrite(...args);
  }});
  await editor.load(); editor.change('headline', 'Retry me'); editor.setPhoto(photo(9)); await editor.save();
  assert.equal(editor.getState().phase, 'ready'); assert.equal(editor.getState().error, 'saveFailed');
  assert.equal(editor.getState().dirty, true); assert.equal(editor.getState().savedAt, 12345);
  assert.equal(editor.getState().photo.id, id(9));
  fail = false; await editor.save(); assert.equal(editor.getState().error, null);
  assert.equal(db.writes[0].expected, id(4)); assert.equal(parse(db.record.draft.fields).headline, 'Retry me');
});

test('failed discard leaves the current content intact until a successful tombstone write', async () => {
  const db = memory(record()); let fail = true;
  const editor = session({...db.store, compareAndWrite: async (...args) => {
    if (fail) throw new Error('private disk detail'); return db.store.compareAndWrite(...args);
  }});
  await editor.load(); editor.change('description', 'Unsaved description'); await editor.discard();
  assert.equal(editor.getState().error, 'saveFailed'); assert.equal(editor.getState().fields.description, 'Unsaved description');
  assert.equal(editor.getState().photo.id, id(3)); assert.equal(editor.getState().dirty, true);
  fail = false; await editor.discard(); cleared(editor.getState()); assert.equal(db.record.draft, null);
});

test('malformed stored content, incompatible images and invalid revisions fail closed without overwrite', async () => {
  const invalidRecords = [
    record({...data(), fields: '{'}), record({...data(), fields: JSON.stringify({version: 99, fields: empty})}),
    record({...data(), photos: [photo(1), photo(2), photo(3)]}), record({...data(), photos: [photo(1), photo(1)]}),
    record({...data(), photos: [photo(1, 'image/gif')]}),
    record({...data(), photos: [{...photo(), bytes: new Blob([],{type:'image/png'})}]}),
    record({...data(), photos: [{...photo(), type: 'image/jpeg'}]}),
    record({...data(), draftId: 'invalid'}), record(data(), 'invalid'), {...record(), savedAt: -1},
    {...record(), savedAt: Number.MAX_SAFE_INTEGER}, {...record(), savedAt: 8640000000000001},
  ];
  for (const invalidRecord of invalidRecords) {
    const db = memory(invalidRecord), editor = session(db.store); await editor.load();
    assert.equal(editor.getState().phase, 'blocked'); assert.equal(editor.getState().error, 'invalidDraft');
    cleared(editor.getState()); editor.change('headline', 'No overwrite'); await editor.save(); await editor.discard();
    assert.equal(db.writes.length, 0);
  }
});

test('revoked owner context cannot be revived by a delayed read or later true canAct', async () => {
  const waiting = deferred(); let allowed = true, reads = 0;
  const editor = session({read: () => {reads++; return waiting.promise;}, compareAndWrite: async () => {throw Error('must not write');}}, () => allowed);
  const pending = editor.load(); allowed = false; waiting.resolve(record()); await pending;
  assert.equal(editor.getState().phase, 'blocked'); cleared(editor.getState());
  allowed = true; await editor.load(); editor.change('headline', 'No resurrection'); await editor.save();
  assert.equal(reads, 1); cleared(editor.getState());
});

test('revocation while saving clears the visible draft and ignores the eventual old-owner result', async () => {
  const db = memory(record()), waiting = deferred(); let allowed = true;
  const editor = session({...db.store, compareAndWrite: async (...args) => {const result = await db.store.compareAndWrite(...args); await waiting.promise; return result;}}, () => allowed);
  await editor.load(); editor.change('headline', 'Old owner'); const pending = editor.save();
  allowed = false; cleared(editor.getState()); assert.equal(editor.getState().phase, 'blocked');
  waiting.resolve(); await pending; allowed = true; cleared(editor.getState()); assert.equal(editor.getState().error, null);
});

test('disposing during pending read/write clears fields and prevents late subscriber updates', async () => {
  for (const action of ['read', 'write']) {
    const db = memory(record()), waiting = deferred(); let notifications = 0;
    const store = action === 'read' ? {...db.store, read: () => waiting.promise}
      : {...db.store, compareAndWrite: async (...args) => {const result = await db.store.compareAndWrite(...args); await waiting.promise; return result;}};
    const editor = session(store); editor.subscribe(() => notifications++);
    let pending;
    if (action === 'read') pending = editor.load();
    else {await editor.load(); editor.change('headline', 'Pending'); pending = editor.save();}
    editor.dispose(); const before = notifications; waiting.resolve(record()); await pending;
    assert.equal(notifications, before); cleared(editor.getState()); assert.equal(editor.getState().phase, 'blocked');
  }
});

test('photo/input validation does not replace valid local data with a malformed value', async () => {
  const db = memory(), editor = session(db.store); await editor.load(); editor.change('headline', 'Keep me');
  for (const type of ['image/jpeg', 'image/png', 'image/webp']) {editor.setPhoto(photo(1, type)); assert.equal(editor.getState().photo.type, type);}
  editor.setPhoto(photo(2, 'image/gif')); assert.equal(editor.getState().error, 'invalidDraft');
  assert.equal(editor.getState().photo.type, 'image/webp');
  editor.change('headline', 'x'.repeat(81)); assert.equal(editor.getState().fields.headline, 'Keep me');
  editor.setPhoto(null); assert.equal(editor.getState().photo, null); await editor.save();
  assert.equal(db.record.draft.photos.length, 0); assert.equal(parse(db.record.draft.fields).headline, 'Keep me');
});

test('subscriptions are removable and no-context sessions neither read nor write', async () => {
  const db = memory(), editor = session(db.store); let changes = 0;
  const stop = editor.subscribe(() => changes++); await editor.load(); stop(); const before = changes;
  editor.change('headline', 'No callback'); await editor.save(); assert.equal(changes, before);
  const blocked = session(db.store, () => {throw new Error('unavailable owner');});
  await blocked.load(); await blocked.save(); await blocked.discard();
  assert.equal(db.reads, 1); assert.equal(db.writes.length, 1); cleared(blocked.getState());
});

test('explicit old-browser import keeps the server CAS base and writes only on Save', async () => {
  const db = memory(record(data('Server'), id(7))), editor = session(db.store);
  await editor.load(); editor.importDraft(record(data('Browser'), id(9)));
  assert.equal(editor.getState().fields.headline, 'Browser'); assert.equal(editor.getState().dirty, true);
  assert.notEqual(editor.getState().photo.id, id(3)); // A copied source gets its own private upload identity.
  assert.equal(db.writes.length, 0); assert.equal(parse(db.record.draft.fields).headline, 'Server');
  await editor.save(); assert.equal(db.writes[0].expected, id(7));
  assert.equal(parse(db.record.draft.fields).headline, 'Browser');
  editor.importDraft(record({...data(), fields: '{'}));
  assert.equal(editor.getState().fields.headline, 'Browser'); assert.equal(editor.getState().error, 'invalidDraft');
});

test('changing country or broadening the scope clears the former local center', async () => {
  const editor = session(memory().store); await editor.load();
  editor.change('countryCode', 'EE'); editor.change('scope', 'local'); editor.change('centerId', id(4));
  editor.change('countryCode', 'FI'); assert.equal(editor.getState().fields.centerId, '');
  assert.equal(editor.getState().fields.scope, 'local');
  editor.change('centerId', id(5)); editor.change('scope', 'country');
  assert.equal(editor.getState().fields.centerId, '');
});

test('an unconfirmed remote save remains blocked with local edits until explicit reload', async () => {
  const db = memory(record());
  const editor = session({...db.store, compareAndWrite: async () => {throw new Error('advertising_draft_outcome_unknown');}});
  await editor.load(); editor.change('headline', 'Keep my work'); await editor.save();
  assert.equal(editor.getState().phase, 'blocked'); assert.equal(editor.getState().error, 'outcomeUnknown');
  editor.change('description', 'Additional local work');
  assert.equal(editor.getState().error, 'outcomeUnknown'); assert.equal(editor.getState().fields.headline, 'Keep my work');
  await editor.save(); await editor.discard(); assert.equal(db.writes.length, 0);
  await editor.load(); assert.equal(editor.getState().phase, 'ready'); assert.equal(editor.getState().error, null);
});

test('banner fits survive explicit save and restoration and changing artwork resets both layouts', async () => {
  const db = memory(), editor = session(db.store); await editor.load(); editor.setPhoto(photo(1));
  const presentation = {...empty.presentation, desktop: {...empty.presentation.desktop, mode: 'cover', focus_x: 200, zoom: 1300},
    mobile: {...empty.presentation.mobile, mode: 'cover', focus_y: 900, zoom: 1600}};
  editor.change('presentation', presentation); assert.equal(editor.getState().dirty, true); await editor.save();
  const restored = session(db.store); await restored.load(); assert.deepEqual(restored.getState().fields.presentation, presentation);
  restored.setPhoto(photo(2));
  assert.deepEqual(restored.getState().fields.presentation, empty.presentation); assert.equal(restored.getState().dirty, true);
  assert.deepEqual(parse(db.record.draft.fields).presentation, presentation);
});

test('conflicts retain unsaved layout choices and explicit reload accepts the winning layout', async () => {
  const db = memory(record()), a = session(db.store), b = session(db.store); await Promise.all([a.load(), b.load()]);
  const first = {...empty.presentation, desktop: {...empty.presentation.desktop, mode: 'cover', focus_x: 123}};
  const second = {...empty.presentation, mobile: {...empty.presentation.mobile, mode: 'cover', focus_y: 987}};
  a.change('presentation', first); b.change('presentation', second); await a.save(); await b.save();
  assert.equal(b.getState().error, 'conflict'); assert.deepEqual(b.getState().fields.presentation, second);
  await b.load(); assert.deepEqual(b.getState().fields.presentation, first);
});

test('optional phone artwork saves and restores in its own role; removing it retains the main image', async () => {
  const db = memory(), editor = session(db.store); await editor.load();
  editor.setPhoto(photo(11)); editor.setMobilePhoto({...photo(12), name: 'phone.png', bytes: new Blob(['phone-artwork'], {type: 'image/png'})});
  assert.equal(editor.getSavedVersion(), null); assert.equal(db.writes.length, 0);
  await editor.save();
  assert.deepEqual(db.record.draft.photos.map(value => value.id), [id(11), id(12)]);
  const restored = session(db.store); await restored.load();
  assert.equal(restored.getState().photo.id, id(11)); assert.equal(restored.getState().mobilePhoto.id, id(12));
  assert.equal(await restored.getState().mobilePhoto.bytes.text(), 'phone-artwork');
  assert.ok(restored.getSavedVersion());
  restored.setMobilePhoto(null); assert.equal(restored.getSavedVersion(), null); await restored.save();
  const fallback = session(db.store); await fallback.load();
  assert.equal(fallback.getState().photo.id, id(11)); assert.equal(fallback.getState().mobilePhoto, null);
  assert.equal(db.record.draft.photos.length, 1);
});

test('each artwork replacement resets only affected fitting and format changes retain both images', async () => {
  const editor = session(memory().store); await editor.load(); editor.setPhoto(photo(1)); editor.setMobilePhoto(photo(2));
  const desktop = {...empty.presentation.desktop, mode: 'cover', focus_x: 100, zoom: 1500};
  const mobile = {...empty.presentation.mobile, mode: 'cover', focus_y: 800, zoom: 1300};
  editor.change('presentation', {...empty.presentation, desktop, mobile});
  editor.setPhoto(photo(3));
  assert.equal(editor.getState().mobilePhoto.id, id(2));
  assert.deepEqual(editor.getState().fields.presentation.desktop, empty.presentation.desktop);
  assert.deepEqual(editor.getState().fields.presentation.mobile, mobile);
  editor.change('presentation', {...empty.presentation, desktop, mobile}); editor.setMobilePhoto(photo(4));
  assert.equal(editor.getState().photo.id, id(3));
  assert.deepEqual(editor.getState().fields.presentation.desktop, desktop);
  assert.deepEqual(editor.getState().fields.presentation.mobile, empty.presentation.mobile);
  editor.change('presentation', {...editor.getState().fields.presentation, format: 'card'});
  assert.equal(editor.getState().mobilePhoto.id, id(4)); assert.equal(editor.getState().photo.id, id(3));
  editor.change('presentation', {...editor.getState().fields.presentation, format: 'banner'});
  editor.setPhoto(null);
  assert.equal(editor.getState().photo, null); assert.equal(editor.getState().mobilePhoto, null);
  assert.deepEqual(editor.getState().fields.presentation, empty.presentation);
});

test('a phone-only or duplicate-role image is rejected without replacing the current valid artwork', async () => {
  const editor = session(memory().store); await editor.load(); editor.setMobilePhoto(photo(2));
  assert.equal(editor.getState().error, 'invalidDraft'); assert.equal(editor.getState().mobilePhoto, null);
  editor.setPhoto(photo(1)); editor.setMobilePhoto(photo(2));
  editor.setMobilePhoto(photo(1));
  assert.equal(editor.getState().mobilePhoto.id, id(2)); assert.equal(editor.getState().error, 'invalidDraft');
  editor.setPhoto(photo(2)); assert.equal(editor.getState().photo.id, id(1));
});

test('a phone replacement during a pending save stays dirty and preserves both the submitted and current role bindings', async () => {
  const db = memory(), waiting = deferred(); let hold = true;
  const editor = session({...db.store, compareAndWrite: async (...args) => {
    const result = await db.store.compareAndWrite(...args); if (hold) await waiting.promise; return result;
  }});
  await editor.load(); editor.setPhoto(photo(1)); editor.setMobilePhoto(photo(2)); const pending = editor.save();
  editor.setMobilePhoto(photo(3)); waiting.resolve(); await pending;
  assert.deepEqual(db.record.draft.photos.map(value => value.id), [id(1), id(2)]);
  assert.equal(editor.getState().mobilePhoto.id, id(3)); assert.equal(editor.getState().dirty, true);
  assert.equal(editor.getSavedVersion(), null); hold = false; await editor.save();
  assert.deepEqual(db.record.draft.photos.map(value => value.id), [id(1), id(3)]);
  assert.equal(editor.getState().dirty, false);
});

test('revoking the owner clears both private artwork slots and prevents later phone selection', async () => {
  let allowed = true;
  const editor = session(memory().store, () => allowed); await editor.load();
  editor.setPhoto(photo(1)); editor.setMobilePhoto(photo(2)); allowed = false;
  cleared(editor.getState()); allowed = true; editor.setMobilePhoto(photo(3)); cleared(editor.getState());
});
