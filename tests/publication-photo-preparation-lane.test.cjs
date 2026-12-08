'use strict';
const {test} = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {PublicationPhotoPreparationLane} = require('../src/entities/listing/model/publicationPhotoPreparationLane.ts');
const {PublicationPhotoPreparationQueue} = require('../src/entities/listing/model/publicationPhotoPreparationQueue.ts');
const {HorsePublicationSession} = require('../src/entities/horse-offer/model/horsePublicationSession.ts');
const {OrdinaryPublicationSession} = require('../src/features/listing-create/model/ordinaryPublicationSession.ts');
const {preparePublicationFile, restorePublicationFile} = require('../src/entities/listing/model/publicationFilePreparation.ts');
const {horsePublicationTimingEffects} = require('../src/entities/horse-offer/model/horsePublicationTimingEffects.ts');
const {HorsePublicationTiming} = require('../src/entities/horse-offer/model/horsePublicationTiming.ts');
const {ordinaryPublicationTimingEffects} = require('../src/features/listing-create/model/ordinaryPublicationTimingEffects.ts');
const {OrdinaryPublicationTiming} = require('../src/entities/listing/model/ordinaryPublicationTiming.ts');
const {servicePublicationTimingEffects} = require('../src/entities/service/model/servicePublicationTimingEffects.ts');
const {ServicePublicationTiming} = require('../src/entities/service/model/servicePublicationTiming.ts');
const {fixture: horseFixture, hash, until, tick, deferred} = require('./helpers/horse-publication-timing-fixture.cjs');
const {fixture: ordinaryFixture} = require('./helpers/ordinary-publication-timing-fixture.cjs');
const context = () => ({signal: new AbortController().signal, checkContext() {}});
const settle = async () => {for (let i = 0; i < 4; i++) await tick();};

test('switching ordinary to horse during an uncancellable native call preserves max one codec and only publishes the horse bytes', async () => {
  const o = ordinaryFixture(2), h = horseFixture(1), gate = deferred(); o.session.invalidate(); h.session.invalidate();
  let running = 0, peak = 0, calls = 0, oldSignal;
  const lane = new PublicationPhotoPreparationLane(async (bytes, signal) => {
    calls++; running++; peak = Math.max(peak, running);
    try {if (calls === 1) {oldSignal = signal; await gate.promise;} return {bytes, recipe: 'original-v1'};}
    finally {running--;}
  });
  const ordinary = new OrdinaryPublicationSession({...o.deps, preparePhoto: lane.preparePhoto});
  const horse = new HorsePublicationSession({...h.deps, preparePhoto: lane.preparePhoto, canWarmPhoto: file => h.originals.includes(file)});
  try {
    ordinary.warmPhotos(o.originals); assert.equal(calls, 1);
    ordinary.pausePhotoPreparation(); horse.warmPhotos(h.originals); await settle();
    assert.equal(oldSignal.aborted, true); assert.equal(calls, 1); assert.equal(running, 1);
    assert.equal(o.calls.length, 0); assert.equal(h.calls.length, 0);
    gate.resolve(); await until(() => calls === 2); await settle(); await horse.start(h.input);
    assert.equal(peak, 1); assert.equal(calls, 2); assert.equal(horse.getSnapshot().phase, 'published');
    assert.equal(o.journal, null); assert.equal(o.calls.length, 0);
    assert.equal(h.journal.preparation[0].originalSha256, await hash(h.originals[0]));
    const stop = ordinary.beginTiming('start', o.originals); stop('refused');
    assert.equal(ordinary.getTimingSnapshot().photoPreparation.atStart.ready, 0, 'old native completion cannot become reusable');
  } finally {gate.resolve(); ordinary.invalidate(); horse.invalidate();}
});

test('rapid horse to ordinary to horse changes remove waiting aborted work without starting another native call', async () => {
  const first = new Blob(['first']), removed = new Blob(['removed']), current = new Blob(['current']);
  const gate = deferred(), decoded = []; let running = 0, peak = 0;
  const lane = new PublicationPhotoPreparationLane(async (bytes, signal) => {
    decoded.push(await bytes.text()); running++; peak = Math.max(peak, running);
    try {if (decoded.length === 1) await gate.promise; return {bytes, recipe: 'original-v1'};} finally {running--;}
  });
  const old = new PublicationPhotoPreparationQueue({digest: hash, preparePhoto: lane.preparePhoto});
  const waiting = new PublicationPhotoPreparationQueue({digest: hash, preparePhoto: lane.preparePhoto});
  const next = new PublicationPhotoPreparationQueue({digest: hash, preparePhoto: lane.preparePhoto});
  try {
    old.warm([first]); await until(() => decoded.length === 1); old.clear();
    waiting.warm([removed]); await settle(); waiting.clear(); next.warm([current]);
    await settle(); assert.deepEqual(decoded, ['first']); gate.resolve();
    await until(() => decoded.length === 2); await settle();
    assert.deepEqual(decoded, ['first', 'current']); assert.equal(peak, 1);
    assert.equal(old.inspect([first]).atStart.ready, 0); assert.equal(waiting.inspect([removed]).atStart.ready, 0);
    assert.equal(next.inspect([current]).atStart.ready, 1);
  } finally {gate.resolve(); old.clear(); waiting.clear(); next.clear();}
});

test('lane rejects cancelled waiters immediately, passes the original observer, and advances after native failure', async () => {
  const gate = deferred(), a = new AbortController(), b = new AbortController(), c = new AbortController(), observer = {begin() {}};
  let calls = 0;
  const lane = new PublicationPhotoPreparationLane(async (bytes, signal, received) => {
    calls++; assert.equal(received, observer);
    if (calls === 1) {await gate.promise; throw Error('native decoder failed');}
    assert.equal(signal, c.signal); return {bytes, recipe: 'original-v1'};
  });
  const first = lane.preparePhoto(new Blob(['a']), a.signal, observer), pending = lane.preparePhoto(new Blob(['b']), b.signal, observer);
  const firstResult = assert.rejects(first, /native decoder failed/), pendingResult = assert.rejects(pending, /context_changed/);
  b.abort(); await pendingResult; assert.equal(calls, 1);
  const third = lane.preparePhoto(new Blob(['c']), c.signal, observer); gate.resolve(); await firstResult;
  assert.equal(await (await third).bytes.text(), 'c'); assert.equal(calls, 2);
  const already = new AbortController(); already.abort();
  await assert.rejects(lane.preparePhoto(new Blob(['unused']), already.signal), /context_changed/); assert.equal(calls, 2);
});

test('waiting queue work rechecks permission at native dispatch even when effect cleanup has not aborted its signal', async () => {
  const gate = deferred(), blocker = new AbortController(); let allowed = true, nativeStarts = 0, hashes = 0;
  const lane = new PublicationPhotoPreparationLane(async bytes => {
    nativeStarts++; if (nativeStarts === 1) await gate.promise; return {bytes, recipe: 'original-v1'};
  });
  const first = lane.preparePhoto(new Blob(['previous mode']), blocker.signal), selected = new Blob(['new selection']);
  const q = new PublicationPhotoPreparationQueue({digest: bytes => {hashes++; return hash(bytes);}, preparePhoto: lane.preparePhoto}, undefined, () => allowed);
  try {
    q.warm([selected]); await settle(); assert.equal(nativeStarts, 1);
    allowed = false; gate.resolve(); await first; await q.waitForIdle(context());
    assert.equal(nativeStarts, 1, 'revoked waiting work must never enter the physical codec');
    assert.equal(hashes, 0); assert.equal(q.inspect([selected]).atStart.ready, 0);
  } finally {gate.resolve(); q.clear();}
});

test('horse, ordinary and service recovery timing wrappers preserve fresh context checks through a waiting local lane', async () => {
  const original = new Blob(['original'.repeat(100)]), web = new Blob(['web']);
  const prepared = await preparePublicationFile(original, '95000000-0000-4000-8000-000000000001',
    {digest: hash, preparePhoto: async () => ({bytes: web, recipe: 'webp-2048-q90-v1'})}, context());
  for (const [factory, Timing, name] of [
    [horsePublicationTimingEffects, HorsePublicationTiming, 'preparePhoto'],
    [ordinaryPublicationTimingEffects, OrdinaryPublicationTiming, 'prepareRecoveryPhoto'],
    [servicePublicationTimingEffects, ServicePublicationTiming, 'prepareRecoveryPhoto'],
  ]) {
    const gate = deferred(); let allowed = true, nativeStarts = 0, hashes = 0;
    const lane = new PublicationPhotoPreparationLane(async () => {
      nativeStarts++; if (nativeStarts === 1) await gate.promise; return {bytes: web, recipe: 'webp-2048-q90-v1'};
    });
    const first = lane.preparePhoto(original, new AbortController().signal);
    const deps = {digest: async bytes => {hashes++; return hash(bytes);}, preparePhoto: lane.preparePhoto};
    const effects = factory(deps, new Timing(() => 0)), ctx = {signal: new AbortController().signal,
      checkContext() {if (!allowed) throw Error('context_changed');}};
    const work = restorePublicationFile(original, prepared.preparation, {...deps, preparePhoto: effects[name]}, ctx);
    const rejected = assert.rejects(work, /context_changed/);
    await until(() => hashes === 1); await settle(); assert.equal(nativeStarts, 1);
    allowed = false; gate.resolve(); await first; await rejected;
    assert.equal(nativeStarts, 1, 'recovery may not bypass a permission revoked while it waited for the lane');
  }
});

test('ordinary optional work waiting behind horse rechecks current actor, mode and selection before native dispatch', async () => {
  for (const reason of ['actor', 'mode', 'selection']) {
    const f = ordinaryFixture(1); f.session.invalidate(); const gate = deferred(); let owner = true, selection = true, calls = 0;
    const lane = new PublicationPhotoPreparationLane(async bytes => {
      calls++; if (calls === 1) await gate.promise; return {bytes, recipe: 'original-v1'};
    });
    const prior = lane.preparePhoto(new Blob(['prior horse codec']), new AbortController().signal);
    const session = new OrdinaryPublicationSession({...f.deps, preparePhoto: lane.preparePhoto, canOwnForm: () => owner});
    try {
      session.warmPhotos(f.originals, () => selection); await settle(); assert.equal(calls, 1);
      if (reason === 'actor') owner = false; else selection = false;
      gate.resolve(); await prior; await settle(); assert.equal(calls, 1, reason);
      assert.equal(f.calls.length, 0); assert.equal(f.journal, null);
      const stop = session.beginTiming('start', f.originals); stop('refused');
      assert.equal(session.getTimingSnapshot().photoPreparation.atStart.ready, 0);
    } finally {gate.resolve(); session.invalidate();}
  }
});

test('ordinary explicit capture keeps immutable photos across draft/policy waits and changed visible selection', async () => {
  const f = ordinaryFixture(1); f.session.invalidate(); const gate = deferred(); let selected = true, calls = 0;
  const lane = new PublicationPhotoPreparationLane(async bytes => {
    calls++; if (calls === 1) await gate.promise; return {bytes, recipe: 'original-v1'};
  });
  const prior = lane.preparePhoto(new Blob(['prior horse codec']), new AbortController().signal);
  const session = new OrdinaryPublicationSession({...f.deps, preparePhoto: lane.preparePhoto, canOwnForm: () => true});
  try {
    session.warmPhotos(f.originals, () => selected); const clicked = session.capturePhotos(f.originals);
    selected = false; session.warmPhotos([new Blob(['changed visible file'])], () => false); session.pausePhotoPreparation();
    gate.resolve(); await prior; await until(() => calls === 2); await settle();
    assert.equal(f.calls.length, 0); assert.equal(f.journal, null);
    await session.start(f.input, clicked, f.terms); assert.equal(session.view.phase, 'published'); assert.equal(calls, 2);
    assert.equal(f.journal.preparation[0].originalSha256, await hash(f.originals[0]));
    assert.equal(f.calls.filter(call => call.action === 'prepare-with-terms').length, 1);
  } finally {gate.resolve(); session.releasePhotoCapture(); session.invalidate();}
});

test('ordinary explicit capture never overrides actor revocation and its refusal releases optional queued work', async () => {
  for (const reason of ['actor', 'refusal']) {
    const f = ordinaryFixture(1); f.session.invalidate(); const gate = deferred(); let owner = true, selected = true, calls = 0;
    const lane = new PublicationPhotoPreparationLane(async bytes => {
      calls++; if (calls === 1) await gate.promise; return {bytes, recipe: 'original-v1'};
    });
    const prior = lane.preparePhoto(new Blob(['prior horse codec']), new AbortController().signal);
    const session = new OrdinaryPublicationSession({...f.deps, preparePhoto: lane.preparePhoto, canOwnForm: () => owner});
    try {
      session.warmPhotos(f.originals, () => selected); session.capturePhotos(f.originals);
      if (reason === 'actor') owner = false;
      else {selected = false; session.releasePhotoCapture();}
      gate.resolve(); await prior; await settle(); assert.equal(calls, 1, reason);
      assert.equal(f.calls.length, 0); assert.equal(f.journal, null);
    } finally {gate.resolve(); session.invalidate();}
  }
});
