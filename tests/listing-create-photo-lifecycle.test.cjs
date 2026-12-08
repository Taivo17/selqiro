'use strict';
const {test} = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {clientHookHarness} = require('./helpers/horse-publication-timing-hook-harness.cjs');
const {fixture, actor, id, hash, until, tick, deferred} = require('./helpers/ordinary-publication-timing-fixture.cjs');
const {OrdinaryPublicationSession} = require('../src/features/listing-create/model/ordinaryPublicationSession.ts');
const {PublicationPhotoPreparationLane} = require('../src/entities/listing/model/publicationPhotoPreparationLane.ts');
const {PublicationPhotoPreparationQueue} = require('../src/entities/listing/model/publicationPhotoPreparationQueue.ts');
const {createOrdinaryListingFieldState} = require('../src/features/listing-create/model/ordinaryListingFields.ts');
const settle = async () => {for (let i = 0; i < 4; i++) await tick();};

async function actorFixture(work, codec) {
  let currentActor = actor, signedOut = () => {}; const storage = new Map();
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage'), origin = process.env.NEXT_PUBLIC_SUPABASE_URL;
  Object.defineProperty(globalThis, 'localStorage', {configurable: true, value: {
    getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key),
  }});
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://abcdefghijklmnopqrst.supabase.co';
  const h = clientHookHarness({
    'src/shared/config/v2Integration.ts': {v2IntegrationEnabled: () => true, publicationUploadOrigin: () => undefined},
    'src/shared/supabase/browserClient.ts': {supabaseBrowserClient: {auth: {onAuthStateChange(fn) {
      signedOut = fn; return {data: {subscription: {unsubscribe() {}}}};
    }}}},
    'src/entities/listing/api/getListingActivityActor.ts': {getListingActivityActor: async () => currentActor},
    'src/entities/listing/api/publicationJourneyClient.ts': {publicationJourneyRequest() {assert.fail('no publication before click');}, putPublicationPart() {assert.fail('no upload before click');}},
    'src/features/v2-shell/model/identityEvents.ts': {identityChangePending: () => false, ACTIVE_IDENTITY_CHANGING_EVENT: 'changing',
      ACTIVE_IDENTITY_CHANGED_EVENT: 'changed', ACTIVE_IDENTITY_STORAGE_KEY: 'identity-version'},
    'src/entities/listing/model/listingPhotoPreparation.ts': {prepareListingPhoto: codec},
  });
  try {
    const {useOrdinaryPublication} = h.load('src/features/listing-create/model/useOrdinaryPublication.ts');
    h.mount(() => useOrdinaryPublication(actor.userId)); await h.flush(); assert.equal(h.current.contextReady, true);
    await work({h, storage, hook: useOrdinaryPublication, set actor(value) {currentActor = value;}, signedOut: () => signedOut('SIGNED_OUT', null)});
  } finally {
    h.close(); if (previous) Object.defineProperty(globalThis, 'localStorage', previous); else delete globalThis.localStorage;
    if (origin === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL; else process.env.NEXT_PUBLIC_SUPABASE_URL = origin;
  }
}

test('real create actor hook retains one local lane through identity replacement while retiring the old native result', async () => {
  const gate = deferred(), bytes = new Blob(['photo']), signals = []; let running = 0, peak = 0;
  await actorFixture(async f => {
    const old = f.h.current, oldSession = old.session.current; oldSession.warmPhotos([bytes]); assert.equal(signals.length, 1);
    f.h.event('changing'); assert.equal(signals[0].aborted, true);
    f.actor = {...actor, identityId: id(87)}; f.h.event('changed'); await f.h.flush();
    const current = f.h.current; assert.notEqual(current.session.current, oldSession);
    assert.equal(current.prepareLocalPhoto, old.prepareLocalPhoto); assert.equal(current.canAct(current.actor), true);
    current.session.current.warmPhotos([bytes]); await settle(); assert.equal(signals.length, 1);
    gate.resolve(); await until(() => signals.length === 2); await settle(); assert.equal(peak, 1);
    const stop = current.session.current.beginTiming('start', [bytes]); stop('refused');
    assert.equal(current.session.current.getTimingSnapshot().photoPreparation.atStart.ready, 1);
    assert.equal(oldSession.getTimingSnapshot(), null); assert.equal(f.storage.size, 0);
  }, async (bytes, signal) => {
    signals.push(signal); running++; peak = Math.max(peak, running);
    try {if (signals.length === 1) await gate.promise; return {bytes, recipe: 'original-v1'};} finally {running--;}
  });
});

test('real create actor hook revokes captured canAct and ownsForm functions on a new-account render before effects', async () => {
  await actorFixture(async f => {
    const old = f.h.current, check = old.canAct, owns = old.ownsForm;
    assert.equal(check(actor), true); assert.equal(owns(actor), true);
    f.h.renderWithoutEffects(() => f.hook(id(99)));
    assert.equal(check(actor), false); assert.equal(owns(actor), false);
    assert.equal(f.h.current.canAct(actor), false); assert.equal(f.h.current.ownsForm(actor), false);
    assert.equal(f.storage.size, 0);
  }, async bytes => ({bytes, recipe: 'original-v1'}));
});

test('real ordinary action unmount retires warm-up before the horse controller can use the shared local lane', async () => {
  const f = fixture(1); f.session.invalidate(); const gate = deferred(); let calls = 0, signal;
  const lane = new PublicationPhotoPreparationLane(async (bytes, received) => {
    if (++calls === 1) {signal = received; await gate.promise;} return {bytes, recipe: 'original-v1'};
  });
  const session = new OrdinaryPublicationSession({...f.deps, preparePhoto: lane.preparePhoto});
  const h = clientHookHarness({
    'next/link': {default: 'a'},
    'src/shared/i18n/V2LanguageProvider.tsx': {useV2Translation: catalog => ({language: 'et', t: key => catalog.et[key] ?? catalog.en[key]})},
    'src/features/listing-create/model/useOrdinaryPublication.ts': {awaitPublicationReadiness: value => value},
    'src/entities/publication-policy/api/getMyRequiredPublicationPolicyStatus.ts': {getMyRequiredPublicationPolicyStatus: async () => [{policyKey: 'marketplace-general', accepted: true}]},
    'src/entities/publication-policy/api/acceptPublicationPolicy.ts': {acceptPublicationPolicy() {assert.fail('no automatic policy acceptance');}},
    'src/features/listing-create/components/PublicationRecoveryDetails.tsx': {default: 'Recovery'},
    'src/features/listing-create/components/OrdinaryPublicationTimingDetails.tsx': {default: 'Timing'},
  });
  const horse = new PublicationPhotoPreparationQueue({digest: hash, preparePhoto: lane.preparePhoto});
  try {
    const Action = h.load('src/features/listing-create/components/OrdinaryPublicationAction.tsx').default;
    const controller = {enabled: true, actor, contextReady: true, canAct: () => true, view: session.view,
      epoch: {current: 1}, session: {current: session}};
    const props = {controller, fields: createOrdinaryListingFieldState(), title: '', description: '', files: f.originals,
      onNew() {}, onCaptureSubmission() {assert.fail('no automatic capture');}, onSubmittingChange() {}};
    h.mount(() => Action(props)); await h.flush(); assert.equal(calls, 1); h.close(); assert.equal(signal.aborted, true);
    horse.warm(f.originals); await settle(); assert.equal(calls, 1); gate.resolve(); await until(() => calls === 2); await settle();
    assert.equal(horse.inspect(f.originals).atStart.ready, 1); assert.equal(f.journal, null); assert.equal(f.calls.length, 0);
    const stop = session.beginTiming('start', f.originals); stop('refused');
    assert.equal(session.getTimingSnapshot().photoPreparation.atStart.ready, 0);
  } finally {gate.resolve(); h.close(); horse.clear(); session.invalidate();}
});
