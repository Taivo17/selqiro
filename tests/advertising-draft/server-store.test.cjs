'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {loader, deferred} = require('../helpers/jobs-public-loader.cjs');
const load = loader();
const {createServerAdvertisingDraftStore} = load('src/features/advertising-draft/model/serverDraftStore.ts');
const {createAdDraftTransport, advertisingPhotoHash} = load('src/features/advertising-draft/model/serverDraftTransport.ts');
const {AdvertisingDraftOwnerLease} = load('src/features/advertising-draft/model/ownerLease.ts');
const {AdvertisingDraftSession} = load('src/features/advertising-draft/model/draftSession.ts');
const {AdDraftError} = load('src/entities/advertising-draft/model/protocol.ts');
const {EMPTY_ADVERTISING_DRAFT_FIELDS: empty, serializeAdvertisingDraftFields: serialize} = load('src/features/advertising-draft/model/creative.ts');
const id = value => `12345678-1234-4234-8234-${String(value).padStart(12, '0')}`;
const bytes = new Blob(['normalized-image'], {type: 'image/webp'});
const local = () => ({id: id(8), name: 'Logo.png', type: 'image/png', lastModified: 123, bytes: new Blob(['source-image'], {type: 'image/png'})});
const data = (headline = 'Saved', photo = null, content = 7) => ({draftId: id(6), contentRevision: id(content), fields: serialize({...empty, headline}), photos: photo ? [photo] : []});
async function fixture(custom = {}) {
  const controller = new AbortController(), lease = new AdvertisingDraftOwnerLease();
  const actor = {expectedUserId: id(1), expectedIdentityId: id(2), accessToken: 'test-token', generation: 1, signal: controller.signal};
  const owner = lease.bind(actor), calls = [], descriptors = new Map(); let stored = null, serial = 100;
  const descriptor = {id: id(8), name: 'Logo.png', type: 'image/webp', lastModified: 123, byteLength: bytes.size, width: 100, height: 100, sha256: await advertisingPhotoHash(bytes)};
  function apply(command) {
    stored = {revision: command.nextRevision, savedAt: 123456, draft: command.draft ? {
      draftId: command.draft.draftId, contentRevision: command.draft.contentRevision, fields: command.draft.fields,
      photo: command.draft.photoId ? descriptors.get(command.draft.photoId) : null,
      mobilePhoto: command.draft.mobilePhotoId ? descriptors.get(command.draft.mobilePhotoId) : null,
    } : null};
    return stored;
  }
  const transport = {
    json: async (actualActor, action, input) => {
      assert.equal(actualActor, actor); assert.equal(input.expectedUserId, id(1)); assert.equal(input.expectedIdentityId, id(2));
      calls.push({action, input});
      if (custom[action]) return custom[action](input, {apply, get stored() {return stored;}, descriptor, descriptors});
      if (action === 'owner-read') return {record: stored};
      if (action === 'upload') {const uploaded = {...descriptor, id: input.photoId, name: input.name}; descriptors.set(input.photoId, uploaded); return {photo: uploaded};}
      if (action === 'verify-photo') return {photo: descriptors.get(input.photoId)};
      if (action === 'save') return input.expectedRevision === (stored?.revision ?? null)
        ? {outcome: 'applied', record: apply(input)} : {outcome: 'conflict', record: stored};
      throw new Error('unexpected action');
    },
    photo: async (...args) => {calls.push({action: 'owner-photo', args}); return bytes;},
  };
  const store = createServerAdvertisingDraftStore(owner, lease, {transport, uuid: () => id(++serial), preparePhoto: async blob => blob});
  return {store, lease, owner, actor, controller, calls, descriptor, descriptors, transport, get stored() {return stored;}, set stored(v) {stored = v;}};
}

test('authenticated explicit saves preserve the submitted snapshot and reuse one private image across text edits', async () => {
  const f = await fixture(), photo = {...local(), name: 'Lo\u0000go\u007f\u0085.png'};
  assert.equal(await f.store.read(), null);
  const first = await f.store.compareAndWrite(null, data('One', photo));
  const second = await f.store.compareAndWrite(first.revision, data('Two', photo, 9));
  assert.equal(f.calls.filter(call => call.action === 'upload').length, 1);
  assert.equal(f.calls.filter(call => call.action === 'save').length, 2);
  const request = f.calls.find(call => call.action === 'upload').input;
  assert.equal(request.name, 'Logo.png');
  assert.equal(request.sourceSha256, await advertisingPhotoHash(photo.bytes));
  assert.equal(request.sourceBytes, photo.bytes.size); assert.equal(atob(request.imageBase64), 'source-image');
  assert.equal(second.draft.fields, data('Two', photo, 9).fields);
  const restored = await f.store.read();
  assert.equal(restored.draft.photos[0].type, 'image/webp'); assert.equal(await restored.draft.photos[0].bytes.text(), 'normalized-image');
  assert.equal(f.calls.filter(call => call.action === 'owner-photo').length, 1);
});

test('a lost upload response is verified against the same source hash before the draft can be saved', async () => {
  const f = await fixture({upload: async (input, db) => {db.descriptors.set(input.photoId, db.descriptor); throw new Error('connection lost');}});
  await f.store.compareAndWrite(null, data('One', local()));
  assert.deepEqual(f.calls.map(call => call.action), ['upload', 'verify-photo', 'save']);
  assert.equal(f.calls[1].input.sourceSha256, f.calls[0].input.sourceSha256);
  assert.equal(f.calls[1].input.draftId, id(6));
});

test('a still-unknown upload is read again on deliberate retry without resending image bytes', async () => {
  const f = await fixture({upload: async () => {throw new Error('connection lost');}, 'verify-photo': async () => {throw new Error('not confirmed');}});
  const draft = data('One', local());
  await assert.rejects(f.store.compareAndWrite(null, draft));
  await assert.rejects(f.store.compareAndWrite(null, draft));
  assert.deepEqual(f.calls.map(call => call.action), ['upload', 'verify-photo', 'verify-photo']);
});

test('a lost save receipt confirms exactly its next revision by readback and does not send a second write', async () => {
  const f = await fixture({save: async (input, db) => {db.apply(input); throw new Error('connection lost');}});
  const draft = data('One'); const saved = await f.store.compareAndWrite(null, draft);
  assert.equal(saved.revision, f.calls[0].input.nextRevision);
  assert.deepEqual(f.calls.map(call => call.action), ['save', 'owner-read']);
  assert.equal(saved.draft.contentRevision, draft.contentRevision);
});

test('an unrelated readback revision cannot be mistaken for the lost save result', async () => {
  const f = await fixture({save: async (input, db) => {db.apply({...input, nextRevision: id(500)}); throw new Error('connection lost');}});
  await assert.rejects(f.store.compareAndWrite(null, data('One')), /advertising_draft_outcome_unknown/);
  assert.equal(f.calls.filter(call => call.action === 'save').length, 1);
});

test('a verified readback of a pending save retains newer local edits as dirty', async () => {
  const waiting = deferred();
  const f = await fixture({save: async (input, db) => {db.apply(input); await waiting.promise; throw new Error('lost receipt');}});
  let serial = 600;
  const editor = new AdvertisingDraftSession({store: f.store, canAct: () => f.lease.current(f.owner), uuid: () => id(++serial)});
  await editor.load(); editor.change('headline', 'Submitted'); const pending = editor.save();
  editor.change('headline', 'Newer unsaved'); waiting.resolve(); await pending;
  assert.equal(editor.getState().fields.headline, 'Newer unsaved'); assert.equal(editor.getState().dirty, true);
  assert.equal(editor.getState().error, null); assert.equal(JSON.parse(f.stored.draft.fields).fields.headline, 'Submitted');
});

test('server CAS conflict and tombstones cannot silently overwrite a changed account draft', async () => {
  const f = await fixture(); const initial = await f.store.compareAndWrite(null, data('One'));
  const removed = await f.store.compareAndWrite(initial.revision, null);
  assert.equal(removed.draft, null);
  await assert.rejects(f.store.compareAndWrite(initial.revision, data('Stale')), /editable_draft_conflict/);
  assert.equal(f.stored.draft, null);
});

test('a concurrent save before image reservation blocks the editor with its edits and image intact until explicit reload', async () => {
  const f = await fixture({upload: async (input, db) => {
    assert.notEqual(input.expectedRevision, db.stored.revision);
    throw new AdDraftError('conflict');
  }});
  await f.store.compareAndWrite(null, data('Original'));
  let serial = 900;
  const editor = new AdvertisingDraftSession({store: f.store, canAct: () => f.lease.current(f.owner), uuid: () => id(++serial)});
  await editor.load(); editor.change('headline', 'My unsaved edit'); editor.setPhoto(local());
  const selected = editor.getState().photo;
  f.stored = {...f.stored, revision: id(950), draft: {...f.stored.draft, fields: data('Other tab').fields}};
  const before = f.calls.length;
  await editor.save();
  assert.deepEqual(f.calls.slice(before).map(call => call.action), ['upload']);
  assert.equal(f.descriptors.size, 0);
  assert.equal(editor.getState().phase, 'blocked'); assert.equal(editor.getState().error, 'conflict');
  assert.equal(editor.getState().fields.headline, 'My unsaved edit'); assert.equal(editor.getState().dirty, true);
  assert.equal(editor.getState().photo.bytes, selected.bytes); assert.equal(editor.getState().photo.id, selected.id);
  await editor.save(); await editor.retryPhotoSave();
  assert.deepEqual(f.calls.slice(before).map(call => call.action), ['upload']);
  assert.equal(JSON.parse(f.stored.draft.fields).fields.headline, 'Other tab');
  await editor.load();
  assert.equal(editor.getState().phase, 'ready'); assert.equal(editor.getState().error, null);
  assert.equal(editor.getState().fields.headline, 'Other tab'); assert.equal(editor.getState().dirty, false);
});

test('an owner change rejects delayed private reads and blocks any following write', async () => {
  const waiting = deferred(); const f = await fixture({'owner-read': async () => waiting.promise});
  const reading = f.store.read(); f.lease.revoke(); waiting.resolve({record: null});
  await assert.rejects(reading, /context_changed/);
  await assert.rejects(f.store.compareAndWrite(null, data('Wrong owner')), /context_changed/);
  assert.equal(f.calls.length, 1);
});

test('binary private photo responses require the exact byte count and canonical content hash', async () => {
  const f = await fixture();
  let body = bytes, contentType = 'image/webp', captures = [];
  const transport = createAdDraftTransport(async (url, init) => {captures.push({url, init}); return new Response(body, {headers: {'content-type': contentType}});}, 'https://selqiro.example');
  const result = await transport.photo(f.actor, id(5), f.descriptor);
  assert.equal(await result.text(), 'normalized-image');
  assert.equal(captures[0].init.credentials, 'omit'); assert.equal(captures[0].init.redirect, 'error');
  assert.equal(captures[0].init.headers.authorization, 'Bearer test-token');
  body = new Blob(['normalized-imagX'], {type: 'image/webp'});
  await assert.rejects(transport.photo(f.actor, id(5), f.descriptor), /unavailable/);
  body = new Blob(['longer-than-expected-image'], {type: 'image/webp'});
  await assert.rejects(transport.photo(f.actor, id(5), f.descriptor), /unavailable/);
  body = bytes; contentType = 'text/html';
  await assert.rejects(transport.photo(f.actor, id(5), f.descriptor), /unavailable/);
});

test('a known metadata failure keeps the draft identity so the next explicit save reuses the already uploaded image', async () => {
  let first = true;
  const f = await fixture({save: async (input, db) => {
    if (first) {first = false; throw new AdDraftError('refused');}
    return {outcome: 'applied', record: db.apply(input)};
  }});
  let serial = 700;
  const editor = new AdvertisingDraftSession({store: f.store, canAct: () => f.lease.current(f.owner), uuid: () => id(++serial)});
  await editor.load(); editor.change('headline', 'Keep identity'); editor.setPhoto(local());
  await editor.save(); assert.equal(editor.getState().error, 'saveFailed');
  const firstWrite = f.calls.find(call => call.action === 'save').input;
  await editor.save();
  const writes = f.calls.filter(call => call.action === 'save');
  assert.equal(writes.length, 2); assert.equal(writes[1].input.draft.draftId, firstWrite.draft.draftId);
  assert.equal(writes[1].input.draft.photoId, firstWrite.draft.photoId);
  assert.equal(f.calls.filter(call => call.action === 'upload').length, 1);
  assert.equal(editor.getState().error, null); assert.equal(editor.getState().dirty, false);
});

test('a deliberate image retry uses a new upload ID while retaining the same draft and source image', async () => {
  let failedPhoto = null;
  const f = await fixture({upload: async (input, db) => {
    if (!failedPhoto) {failedPhoto = input.photoId; throw new AdDraftError('image_busy');}
    const descriptor = {...db.descriptor, id: input.photoId}; db.descriptors.set(input.photoId, descriptor); return {photo: descriptor};
  }, 'verify-photo': async () => {throw new AdDraftError('refused');}});
  let serial = 800;
  const editor = new AdvertisingDraftSession({store: f.store, canAct: () => f.lease.current(f.owner), uuid: () => id(++serial)});
  await editor.load(); editor.change('headline', 'Try image again'); editor.setPhoto(local());
  const presentation = {...empty.presentation, desktop: {...empty.presentation.desktop, mode: 'cover', focus_x: 99, zoom: 1400}};
  editor.change('presentation', presentation);
  const original = editor.getState().photo.bytes;
  await editor.save(); assert.equal(editor.getState().error, 'imageSaveFailed');
  await editor.retryPhotoSave();
  assert.equal(editor.getState().photo.bytes, original); assert.notEqual(editor.getState().photo.id, failedPhoto);
  const uploads = f.calls.filter(call => call.action === 'upload');
  assert.equal(uploads.length, 2); assert.equal(uploads[0].input.draftId, uploads[1].input.draftId);
  assert.notEqual(uploads[0].input.photoId, uploads[1].input.photoId);
  assert.deepEqual(editor.getState().fields.presentation, presentation);
  assert.deepEqual(JSON.parse(f.stored.draft.fields).presentation, presentation);
  assert.equal(editor.getState().error, null); assert.equal(editor.getState().dirty, false);
});

test('a lost receipt confirms the exact presentation and keeps newer layout edits dirty', async () => {
  const waiting = deferred();
  const f = await fixture({save: async (input, db) => {db.apply(input); await waiting.promise; throw new Error('lost receipt');}});
  let serial = 990;
  const editor = new AdvertisingDraftSession({store: f.store, canAct: () => f.lease.current(f.owner), uuid: () => id(++serial)});
  await editor.load();
  const before = {...empty.presentation, desktop: {...empty.presentation.desktop, mode: 'cover', focus_x: 150}};
  const after = {...before, mobile: {...empty.presentation.mobile, mode: 'cover', focus_y: 800, zoom: 1200}};
  editor.change('presentation', before); const pending = editor.save(); editor.change('presentation', after);
  waiting.resolve(); await pending;
  assert.equal(editor.getState().dirty, true); assert.equal(editor.getState().error, null);
  assert.deepEqual(editor.getState().fields.presentation, after);
  assert.deepEqual(JSON.parse(f.stored.draft.fields).presentation, before);
  assert.equal(f.calls.filter(call => call.action === 'save').length, 1);
});

test('two image roles upload once, reopen from private bytes, and explicit phone removal clears the role', async () => {
  const f = await fixture(), main = local(), mobile = {...local(), id: id(9), name: 'phone.png', bytes: new Blob(['phone-image'], {type: 'image/png'})};
  const draft = {...data('Two images', main), photos: [main, mobile]};
  const saved = await f.store.compareAndWrite(null, draft);
  assert.deepEqual(saved.draft.photos.map(photo => photo.id), [id(8), id(9)]);
  const save = f.calls.find(call => call.action === 'save').input;
  assert.equal(save.draft.photoId, id(8)); assert.equal(save.draft.mobilePhotoId, id(9));
  const restored = await f.store.read();
  assert.deepEqual(restored.draft.photos.map(photo => photo.id), [id(8), id(9)]);
  assert.deepEqual(f.calls.filter(call => call.action === 'owner-photo').map(call => call.args[2].id), [id(8), id(9)]);
  const shared = {...restored.draft, photos: [restored.draft.photos[0]], contentRevision: id(10)};
  const removed = await f.store.compareAndWrite(saved.revision, shared);
  assert.equal(removed.draft.photos.length, 1); assert.equal(f.stored.draft.mobilePhoto, null);
  assert.equal(f.calls.filter(call => call.action === 'save').at(-1).input.draft.mobilePhotoId, null);
  assert.equal(f.calls.filter(call => call.action === 'upload').length, 2);
});

test('a missing or wrong phone save receipt never acknowledges the requested two-image version', async () => {
  const f = await fixture({save: async (input, db) => {
    const record = db.apply(input); record.draft.mobilePhoto = null;
    return {outcome: 'applied', record};
  }});
  const draft = {...data('Two images'), photos: [local(), {...local(), id: id(9)}]};
  await assert.rejects(f.store.compareAndWrite(null, draft), /advertising_draft_outcome_unknown/);
  assert.equal(f.calls.filter(call => call.action === 'save').length, 1);
  assert.equal(f.calls.at(-1).action, 'owner-read');
});

test('failure of the phone upload leaves both local images and retries only the phone identity before saving', async () => {
  let rejected = false;
  const f = await fixture({upload: async (input, db) => {
    if (input.photoId === id(9)) {rejected = true; throw new AdDraftError('image_rejected');}
    const descriptor = {...db.descriptor, id: input.photoId, name: input.name};
    db.descriptors.set(input.photoId, descriptor); return {photo: descriptor};
  }});
  let serial = 500;
  const editor = new AdvertisingDraftSession({store: f.store, canAct: () => f.lease.current(f.owner), uuid: () => id(++serial)});
  await editor.load(); editor.setPhoto(local()); editor.setMobilePhoto({...local(), id: id(9), name: 'phone.png'});
  const fitting = {...empty.presentation, mobile: {...empty.presentation.mobile, mode: 'cover', zoom: 1400}};
  editor.change('presentation', fitting); const phoneBytes = editor.getState().mobilePhoto.bytes;
  await editor.save(); assert.equal(rejected, true); assert.equal(editor.getState().error, 'mobileImageSaveFailed');
  assert.equal(f.calls.filter(call => call.action === 'save').length, 0);
  assert.equal(editor.getState().photo.id, id(8)); assert.equal(editor.getState().mobilePhoto.id, id(9));
  await editor.retryPhotoSave();
  assert.equal(editor.getState().photo.id, id(8)); assert.notEqual(editor.getState().mobilePhoto.id, id(9));
  assert.equal(editor.getState().mobilePhoto.bytes, phoneBytes); assert.deepEqual(editor.getState().fields.presentation, fitting);
  assert.deepEqual(f.calls.filter(call => call.action === 'upload').map(call => call.input.photoId), [id(8), id(9), editor.getState().mobilePhoto.id]);
  assert.equal(editor.getState().error, null); assert.equal(editor.getState().dirty, false);
});

test('a phone image download failure fails the draft load rather than reinterpreting the main image as the selected phone image', async () => {
  const f = await fixture();
  await f.store.compareAndWrite(null, {...data('Saved'), photos: [local(), {...local(), id: id(9)}]});
  f.transport.photo = async (_actor, _revision, photo) => {if (photo.id === id(9)) throw new Error('unavailable'); return bytes;};
  await assert.rejects(f.store.read(), /unavailable/);
});
