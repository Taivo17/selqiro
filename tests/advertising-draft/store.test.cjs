'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {loader} = require('../helpers/jobs-public-loader.cjs');
const transactionalIndexedDB = require('../helpers/transactional-indexeddb.cjs');
const load = loader();
const {createEditableDraftStore} = load('src/shared/drafts/editableDraftStore.ts');
const {AdvertisingDraftSession} = load('src/features/advertising-draft/model/draftSession.ts');
const id = n => `87654321-4321-4321-8321-${String(n).padStart(12, '0')}`;
const actor = {userId: id(1), identityId: id(2)};

// Name-aware transaction boundary, not a claim of native browser execution.
function fixture() {
  const databases = new Map(); let serial = 10;
  const factory = {open(name, version) {
    assert.equal(version, 1);
    if (!databases.has(name)) databases.set(name, transactionalIndexedDB());
    return databases.get(name).factory.open();
  }};
  const uuid = () => id(++serial);
  const store = (namespace, who = actor) => createEditableDraftStore(who, {namespace, factory, uuid, canAct: () => true});
  const session = (who = actor) => new AdvertisingDraftSession({store: store('advertising-create', who), canAct: () => true, uuid});
  const data = fields => ({draftId: uuid(), contentRevision: uuid(), fields: JSON.stringify({fields}), photos: []});
  return {databases, store, session, data};
}

test('advertising writes cannot introduce unknown records or quota failures into already-open listing/service/job databases', async () => {
  const f = fixture();
  for (const namespace of ['ordinary', 'service-create', 'job-create'])
    await f.store(namespace).compareAndWrite(null, f.data(namespace));
  const ad = f.session(); await ad.load(); ad.change('headline', 'Private advertisement'); await ad.save();
  assert.equal(f.databases.size, 2);
  const legacy = f.databases.get('selqiro-editable-drafts-v1');
  const advertising = f.databases.get('selqiro-advertising-drafts-v1');
  assert.equal(legacy.records.size, 3); assert.equal(advertising.records.size, 1);
  assert.ok([...legacy.records.keys()].every(key => !key.startsWith('advertising-create/')));
  advertising.quota = true;
  ad.change('headline', 'Not committed'); await ad.save();
  assert.equal(ad.getState().error, 'saveFailed'); assert.equal(ad.getState().dirty, true);
  const ordinary = f.store('ordinary'), saved = await ordinary.read();
  await ordinary.compareAndWrite(saved.revision, f.data('Still writable'));
  assert.equal(JSON.parse((await ordinary.read()).draft.fields).fields, 'Still writable');
  ad.dispose();
});

test('advertising sessions use real store revisions across tabs and isolate user and legacy identity', async () => {
  const f = fixture(), a = f.session(); await a.load(); a.change('headline', 'Original'); await a.save();
  const b = f.session(); await b.load();
  const identity = f.session({...actor, identityId: id(3)}), account = f.session({...actor, userId: id(4)});
  await Promise.all([identity.load(), account.load()]);
  assert.equal(identity.getState().fields.headline, ''); assert.equal(account.getState().fields.headline, '');
  a.change('headline', 'Winning tab'); b.change('headline', 'Local unsaved text');
  await a.save(); await b.save();
  assert.equal(b.getState().error, 'conflict'); assert.equal(b.getState().fields.headline, 'Local unsaved text');
  await b.load(); assert.equal(b.getState().fields.headline, 'Winning tab');
  await a.discard(); b.change('headline', 'Delayed resurrection'); await b.save();
  assert.equal(b.getState().error, 'conflict');
  const empty = f.session(); await empty.load(); assert.equal(empty.getState().fields.headline, '');
  [a, b, identity, account, empty].forEach(session => session.dispose());
});
