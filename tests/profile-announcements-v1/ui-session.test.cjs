'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {loader, deferred, language} = require('../helpers/jobs-public-loader.cjs');
const {React, renderToStaticMarkup} = require('../publication-followup-v1/client-render-runtime.cjs');
const load = loader();
const {AnnouncementEditorSession} = load('src/features/profile-announcements/model/announcementEditorSession.ts');
const {AnnouncementOwnerLease} = load('src/features/profile-announcements/model/ownerLease.ts');
const {AnnouncementError} = load('src/entities/profile-announcement/model/protocol.ts');
const U = '11111111-1111-4111-8111-111111111111', I = '22222222-2222-4222-8222-222222222222';
const P = '33333333-3333-4333-8333-333333333333', R = '44444444-4444-4444-8444-444444444444';
const stamp = '2026-12-12T10:00:00Z';
const file = () => new File([new Uint8Array([1, 2, 3])], 'test.png', {type: 'image/png'});
const postFor = (attempt, extra = {}) => ({id: attempt.announcementId, identityId: I, userId: U, revision: attempt.nextRevision,
  text: attempt.text.trim(), state: attempt.state, updatedAt: stamp, firstPublishedAt: attempt.state === 'published' ? stamp : null,
  photos: attempt.assetIds.map(id => ({id, width: 100, height: 75})), ...extra});

const PhotoStatus = loader({'src/shared/i18n/V2LanguageProvider.tsx': language('et')})
  ('src/features/profile-announcements/components/AnnouncementPhotoStatus.tsx').default;
const photoStatusHtml = (view, index = 0) => renderToStaticMarkup(React.createElement(PhotoStatus, {status: view.photos[index].status, phase: view.phase}));

function fixture(options = {}) {
  let serial = 5, saved = options.saved ?? null, actorAbort = new AbortController();
  let actor = {expectedUserId: U, expectedIdentityId: I, accessToken: 'captured.token', generation: 1, signal: actorAbort.signal};
  const lease = new AnnouncementOwnerLease(), owner = lease.bind(actor), calls = [];
  const client = {
    async read(who, id) {calls.push({kind: 'read', who, id}); return options.read ? options.read(who, id) : {userId: U, identityId: I, post: saved};},
    async save(who, attempt) {calls.push({kind: 'save', who, attempt});
      if (options.save) return options.save(who, attempt);
      saved = postFor(attempt, {firstPublishedAt: saved?.firstPublishedAt ?? (attempt.state === 'published' ? stamp : null)});
      return {userId: U, identityId: I, outcome: 'applied', post: saved};
    },
    async upload(who, input) {calls.push({kind: 'upload', who, input});return options.upload ? options.upload(who, input) : {assetId: input.assetId, status: 'ready', width: 100, height: 75};},
    async verify(who, id, assetId) {calls.push({kind: 'verify', who, id, assetId});return options.verify ? options.verify(who, id, assetId) : {assetId, status: 'ready', width: 100, height: 75};},
  };
  const session = new AnnouncementEditorSession({announcementId: options.existing ? P : undefined, getActor: lease.getActor,
    current: () => lease.current(owner), captureSelection: () => lease.captureSelection(owner), client,
    newId: () => String(serial++).padStart(8, '0') + '-5555-4555-8555-555555555555',
    preparePhoto: options.prepare ?? (async () => ({sourceSha256: 'a'.repeat(64), sourceBytes: 3, sourceMime: 'image/png', imageBase64: 'AQID'}))});
  const add = () => {assert.equal(session.openPicker(), true);session.selectFiles([file()]);};
  return {session, calls, add, lease, owner, setSaved(value) {saved = value;},
    suspend() {actorAbort.abort();lease.suspend();},
    resume() {actorAbort = new AbortController();actor = {...actor, generation: actor.generation + 1, accessToken: 'rotated.token', signal: actorAbort.signal};lease.bind(actor);},
    revoke() {actorAbort.abort();lease.revoke();}};
}

test('one stable ID is checkpointed as draft before photos, then all ready photos are published together', async () => {
  const f = fixture();f.session.setText(' Värske info ');f.add();f.add();const id = f.session.getSnapshot().id;
  await f.session.save('published');
  assert.deepEqual(f.calls.map(call => call.kind), ['save', 'upload', 'upload', 'save']);
  const writes = f.calls.filter(call => call.kind === 'save');
  assert.equal(writes[0].attempt.state, 'draft');assert.equal(writes[0].attempt.expectedRevision, null);
  assert.deepEqual(writes[0].attempt.assetIds, []);assert.equal(writes[1].attempt.assetIds.length, 2);
  assert.equal(writes[1].attempt.expectedRevision, writes[0].attempt.nextRevision);
  assert.ok(f.calls.every(call => (call.attempt?.announcementId ?? call.input?.announcementId) === id));
  assert.equal(f.session.getSnapshot().post.state, 'published');assert.equal(f.session.getSnapshot().message, 'publishedSaved');
});

test('native picker selection waits through same-owner focus revalidation and is revoked by a real switch', () => {
  const f = fixture();assert.equal(f.session.openPicker(), true);f.suspend();f.session.selectFiles([file()]);
  assert.equal(f.session.getSnapshot().photos.length, 0);f.resume();f.session.settlePicker();
  assert.equal(f.session.getSnapshot().photos.length, 1);
  assert.equal(f.session.openPicker(), true);f.revoke();f.session.selectFiles([file()]);f.session.settlePicker();
  assert.equal(f.session.getSnapshot().photos.length, 1);
});

test('a same-owner focus refresh queued behind an old load resumes the new actor read instead of staying loading', async () => {
  const pending = deferred();let reads = 0;
  const stored = {id: P, userId: U, identityId: I, revision: R, text: 'Saved draft', state: 'draft', firstPublishedAt: null, updatedAt: stamp, photos: []};
  const f = fixture({existing: true, read: async () => ++reads === 1 ? pending.promise : {userId: U, identityId: I, post: stored}});
  const old = f.session.load();f.suspend();f.resume();await f.session.load();
  pending.resolve({userId: U, identityId: I, post: {...stored, text: 'Old response'}});await old;
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(reads, 2);assert.equal(f.session.getSnapshot().phase, 'editing');assert.equal(f.session.getSnapshot().text, 'Saved draft');
  assert.notEqual(f.calls[0].who.accessToken, f.calls[1].who.accessToken);
});

test('unknown draft save allows only reconciliation and preserves local photos without replaying the write', async () => {
  const f = fixture({save: async () => {throw new AnnouncementError('outcome_unknown');}});
  f.session.setText('Teade');f.add();await f.session.save('published');await f.session.save('published');
  assert.equal(f.calls.length, 1);assert.equal(f.session.getSnapshot().phase, 'uncertain');
  f.setSaved(postFor(f.calls[0].attempt));await f.session.check();
  assert.deepEqual(f.calls.map(call => call.kind), ['save', 'read']);
  assert.equal(f.session.getSnapshot().phase, 'editing');assert.equal(f.session.getSnapshot().photos.length, 1);
  assert.ok(f.session.getSnapshot().photos[0].file);
});

test('unknown photo upload is verified once and never uploaded again under that asset ID', async () => {
  const f = fixture({upload: async () => {throw new AnnouncementError('outcome_unknown');}});
  f.session.setText('Teade');f.add();await f.session.save('published');
  assert.equal(f.session.getSnapshot().phase, 'uncertain');await f.session.save('published');
  await f.session.check();assert.equal(f.session.getSnapshot().phase, 'editing');
  await f.session.save('published');
  assert.deepEqual(f.calls.map(call => call.kind), ['save', 'upload', 'verify', 'save']);
  assert.equal(f.calls[1].input.assetId, f.calls[2].assetId);
});

test('pending uploads display progress only on the active photo while ready and queued photos retain their own labels', async () => {
  const first = deferred(), second = deferred(), entered = [deferred(), deferred()];
  let uploads = 0;
  const f = fixture({upload: (_who, input) => {
    const index = uploads++;entered[index].resolve(input);
    return index === 0 ? first.promise : second.promise;
  }});
  f.session.setText('Kahe pildiga teade');f.add();f.add();
  const saving = f.session.save('published'), firstInput = await entered[0].promise;
  let view = f.session.getSnapshot();
  assert.equal(view.phase, 'uploading');assert.equal(view.photos[0].status, 'unknown', 'retain the no-replay guard while awaiting a receipt');
  assert.match(photoStatusHtml(view), /Laadin pilti üles…/);assert.doesNotMatch(photoStatusHtml(view), /ei õnnestunud|Kontrollin pilti/);
  assert.match(photoStatusHtml(view, 1), /Uus pilt/);assert.doesNotMatch(photoStatusHtml(view, 1), /Laadin pilti|ei õnnestunud/);
  await f.session.save('published');assert.equal(uploads, 1);

  first.resolve({assetId: firstInput.assetId, status: 'ready', width: 100, height: 75});
  const secondInput = await entered[1].promise;view = f.session.getSnapshot();
  assert.match(photoStatusHtml(view), /Pilt on valmis/);assert.doesNotMatch(photoStatusHtml(view), /Laadin pilti|ei õnnestunud/);
  assert.match(photoStatusHtml(view, 1), /Laadin pilti üles…/);assert.doesNotMatch(photoStatusHtml(view, 1), /ei õnnestunud/);
  second.resolve({assetId: secondInput.assetId, status: 'ready', width: 100, height: 75});await saving;
  view = f.session.getSnapshot();assert.equal(view.phase, 'editing');assert.equal(view.post.state, 'published');
  assert.ok(view.photos.every(photo => photo.status === 'ready'));
  assert.deepEqual(f.calls.map(call => call.kind), ['save', 'upload', 'upload', 'save']);
});

test('a failed upload displays the warning, explicit verification displays progress, and a pending result keeps writes locked', async () => {
  const upload = deferred(), entered = deferred(), verification = deferred();let reads = 0;
  const f = fixture({upload: (_who, input) => {entered.resolve(input);return upload.promise;},
    verify: async (_who, _id, assetId) => ++reads === 1 ? verification.promise : {assetId, status: 'ready', width: 100, height: 75}});
  f.session.setText('Kontrollitav teade');f.add();const saving = f.session.save('published'), input = await entered.promise;
  upload.reject(new AnnouncementError('outcome_unknown'));await saving;
  let view = f.session.getSnapshot();assert.equal(view.phase, 'uncertain');
  assert.match(photoStatusHtml(view), /Pildi lisamise tulemust ei õnnestunud kinnitada/);
  await f.session.save('published');assert.equal(f.calls.filter(call => call.kind === 'upload').length, 1);

  const checking = f.session.check();view = f.session.getSnapshot();
  assert.equal(view.phase, 'checking');assert.match(photoStatusHtml(view), /Kontrollin pilti…/);
  assert.doesNotMatch(photoStatusHtml(view), /ei õnnestunud|Laadin pilti/);
  verification.resolve({assetId: input.assetId, status: 'reserved', width: null, height: null});await checking;
  view = f.session.getSnapshot();assert.equal(view.phase, 'uncertain');assert.equal(view.message, 'photoPending');
  assert.match(photoStatusHtml(view), /Pildi lisamise tulemust ei õnnestunud kinnitada/);
  await f.session.save('published');assert.equal(f.calls.filter(call => call.kind === 'save').length, 1);

  await f.session.check();assert.equal(f.session.getSnapshot().phase, 'editing');
  assert.match(photoStatusHtml(f.session.getSnapshot()), /Pilt on valmis/);
  await f.session.save('published');assert.equal(f.session.getSnapshot().post.state, 'published');
  assert.deepEqual(f.calls.map(call => call.kind), ['save', 'upload', 'verify', 'verify', 'save']);
});

test('an uncertain photo can be explicitly abandoned; a late private upload is not attached', async () => {
  const f = fixture({upload: async () => {throw new AnnouncementError('outcome_unknown');}});
  f.session.setText('Teade');f.add();await f.session.save('published');
  const id = f.session.getSnapshot().photos[0].id;f.session.removePhoto(id);
  assert.equal(f.session.getSnapshot().message, 'photoRemoved');await f.session.save('published');
  assert.equal(f.calls.filter(call => call.kind === 'upload').length, 1);
  assert.deepEqual(f.calls.filter(call => call.kind === 'save').at(-1).attempt.assetIds, []);
  assert.equal(f.session.getSnapshot().post.state, 'published');
});

test('double click and a hard identity change cannot continue a late draft-save acknowledgement', async () => {
  const pending = deferred(), f = fixture({save: () => pending.promise});
  f.session.setText('Teade');f.add();const saving = f.session.save('published');await f.session.save('published');
  assert.equal(f.calls.length, 1);f.revoke();pending.resolve({outcome: 'applied', post: postFor(f.calls[0].attempt)});await saving;
  assert.equal(f.calls.length, 1);assert.equal(f.session.getSnapshot().post, null);
});

test('late prepared bytes from a revoked owner never dispatch an upload', async () => {
  const pending = deferred(), f = fixture({prepare: () => pending.promise});
  f.session.setText('Teade');f.add();const saving = f.session.save('published');
  await new Promise(resolve => setImmediate(resolve));f.revoke();pending.resolve({});await saving;
  assert.deepEqual(f.calls.map(call => call.kind), ['save']);
});

test('editing a public announcement preserves its first publication time and deletion detaches photos', async () => {
  const first = '2026-12-01T10:00:00Z';
  const f = fixture({existing: true, saved: {id: P, userId: U, identityId: I, revision: R, text: 'Old', state: 'published',
    firstPublishedAt: first, updatedAt: stamp, photos: [{id: '66666666-6666-4666-8666-666666666666', width: 100, height: 75}]}});
  await f.session.load();f.session.setText('Updated');await f.session.save('published');
  assert.equal(f.session.getSnapshot().post.firstPublishedAt, first);
  assert.equal(f.calls.filter(call => call.kind === 'save').length, 1);
  f.session.setText('');await f.session.save('removed');assert.deepEqual(f.calls.at(-1).attempt.assetIds, []);
  assert.equal(f.calls.at(-1).attempt.text, 'Updated');assert.equal(f.session.getSnapshot().phase, 'removed');
});

test('same text and state with a different revision do not acknowledge an uncertain write', async () => {
  const f = fixture({save: async (_who, attempt) => ({outcome: 'applied', post: postFor(attempt, {revision: R})})});
  f.session.setText('Teade');await f.session.save('published');
  assert.equal(f.session.getSnapshot().phase, 'uncertain');f.setSaved(postFor(f.calls[0].attempt, {revision: R}));await f.session.check();
  assert.equal(f.session.getSnapshot().message, 'conflict');assert.equal(f.calls.filter(call => call.kind === 'save').length, 1);
});

test('a concurrent saved version locks new writes until the owner explicitly chooses saved or local edits', async () => {
  for (const choice of ['saved', 'local']) {
    const f = fixture({save: async () => {throw new AnnouncementError('outcome_unknown');}});
    f.session.setText('My text');await f.session.save('draft');
    const other = postFor(f.calls[0].attempt, {revision: R, text: 'Saved elsewhere'});
    f.setSaved(other);await f.session.check();assert.equal(f.session.getSnapshot().phase, 'conflict');
    assert.equal(f.session.getSnapshot().text, 'My text');assert.equal(f.session.getSnapshot().post.text, 'Saved elsewhere');
    f.session.setText('An accidental edit');await f.session.save('published');assert.equal(f.calls.filter(call => call.kind === 'save').length, 1);
    f.session.resolveConflict(choice);assert.equal(f.session.getSnapshot().phase, 'editing');
    assert.equal(f.session.getSnapshot().text, choice === 'saved' ? 'Saved elsewhere' : 'My text');
    assert.equal(f.calls.filter(call => call.kind === 'save').length, 1, 'choosing a version never writes it automatically');
  }
});

test('a failed reconciliation keeps writes locked, while a reserved photo can be checked without reupload', async () => {
  const f = fixture({upload: async () => {throw new AnnouncementError('outcome_unknown');},
    verify: async (_who, _id, assetId) => ({assetId, status: 'reserved', width: null, height: null})});
  f.session.setText('Teade');f.add();await f.session.save('draft');await f.session.check();await f.session.save('published');
  assert.equal(f.session.getSnapshot().phase, 'uncertain');assert.equal(f.calls.filter(call => call.kind === 'upload').length, 1);
});
