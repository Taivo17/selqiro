'use strict';
const {test} = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {clientHookHarness} = require('./helpers/horse-publication-timing-hook-harness.cjs');
const {fixture, actor, id, deferred, until} = require('./helpers/horse-publication-timing-fixture.cjs');

async function hookFixture(work) {
  const f = fixture(0), saved = new Map(), props = {actor, offerId: null, active: true, currentUserId: actor.userId}; let allowed = true;
  const previous = Object.fromEntries(['localStorage', 'navigator'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const origin = process.env.NEXT_PUBLIC_SUPABASE_URL;
  Object.defineProperty(globalThis, 'localStorage', {configurable: true, value: {
    getItem: key => saved.get(key) ?? null, setItem: (key, value) => {saved.set(key, value); f.deps.writeJournal(JSON.parse(value));},
    removeItem: key => {saved.delete(key); f.deps.clearJournal();},
  }});
  Object.defineProperty(globalThis, 'navigator', {configurable: true, value: {locks: {request: async (_key, _options, callback) => callback({})}}});
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://abcdefghijklmnopqrst.supabase.co';
  const h = clientHookHarness({
    'src/entities/horse-offer/api/horsePublicationClient.ts': f.clients.horse,
    'src/entities/listing/api/publicationJourneyClient.ts': f.clients.parts,
    'src/entities/listing/model/listingPhotoPreparation.ts': {prepareListingPhoto: f.deps.preparePhoto},
    'src/shared/config/v2Integration.ts': {publicationUploadOrigin: () => undefined},
  });
  try {
    const {useHorsePublication, horsePublicationStorageKey} = h.load('src/features/horse-publication/model/useHorsePublication.ts');
    const render = value => useHorsePublication(value.actor, value.offerId, value.active, () => allowed, value.currentUserId);
    h.mount(() => render(props)); await h.flush();
    await work({f, h, props, set allowed(value) {allowed = value;}, storageKey: horsePublicationStorageKey(actor, null),
      renderBeforeEffects: changes => h.renderWithoutEffects(() => render({...props, ...changes}))});
  } finally {
    h.close(); f.session.invalidate(); assert.equal(h.listenerCount('storage'), 0); assert.equal(h.listenerCount('beforeunload'), 0);
    for (const [key, descriptor] of Object.entries(previous)) {if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];}
    if (origin === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL; else process.env.NEXT_PUBLIC_SUPABASE_URL = origin;
  }
}

test('horse actual hook exposes only explicit publication evidence and keeps storage inspections outside completed reports', async () => {
  await hookFixture(async h => {
    assert.equal(h.h.current.timing, null); assert.equal(h.h.current.canDownloadTiming(), false); assert.equal(h.f.calls.length, 0);
    await h.h.current.session.start(h.f.input); await h.h.flush();
    const report = h.h.current.timing, download = h.h.current.canDownloadTiming;
    assert.equal(report.outcome, 'published'); assert.equal(download(), true);
    h.h.event('storage', {key: h.storageKey}); await h.h.flush();
    assert.equal(h.h.current.timing, report); assert.equal(download(), true);
    assert.equal(h.f.calls.filter(call => call.action === 'publish').length, 1);
    h.allowed = false; assert.equal(download(), false); h.allowed = true; assert.equal(download(), true);
    await h.h.current.session.reset(); await h.h.flush();
    assert.equal(h.h.current.timing, null); assert.equal(download(), false);
  });
});

for (const [label, changes] of [
  ['actor user', {actor: {userId: id(90), identityId: actor.identityId}, currentUserId: id(90)}],
  ['identity', {actor: {...actor, identityId: id(91)}}],
  ['offer', {offerId: id(92)}],
  ['active state', {active: false}],
  ['current user with retained actor', {currentUserId: id(93)}],
]) test('horse actual hook revokes ' + label + ' reports and captured downloads before effect cleanup', async () => {
  await hookFixture(async h => {
    await h.h.current.session.start(h.f.input); await h.h.flush(); const previous = h.h.current;
    const report = previous.timing, session = previous.session, download = previous.canDownloadTiming; assert.equal(download(), true);
    const next = h.renderBeforeEffects(changes);
    assert.equal(next.session, session, 'old controller is deliberately retained before effect cleanup');
    assert.equal(session.getTimingSnapshot(), report); assert.equal(next.timing, null); assert.equal(next.canDownloadTiming(), false); assert.equal(download(), false);
    assert.equal(h.f.calls.length, 3, 'scope projection must not add requests');
  });
});

test('horse actual hook unmount aborts a pending owner read and cannot publish late timing or retained download handles', async () => {
  await hookFixture(async h => {
    const gate = deferred(); h.f.hooks['owner-read'] = () => gate.promise;
    const session = h.h.current.session, work = session.start(h.f.input);
    await until(() => h.f.calls.some(call => call.action === 'owner-read')); h.h.close(); gate.resolve(); await work;
    assert.equal(session.getTimingSnapshot(), null); assert.equal(h.h.current.canDownloadTiming(), false);
    assert.equal(session.getSnapshot().confirmed, null); assert.equal(h.f.calls.filter(call => call.action === 'publish').length, 1);
  });
});
