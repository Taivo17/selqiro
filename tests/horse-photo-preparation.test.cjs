'use strict';
// Real horse session/proof/transport state machine with controlled codecs and
// HTTP boundaries. These tests do not claim native browser or phone execution.
const {test} = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {HorsePublicationSession} = require('../src/entities/horse-offer/model/horsePublicationSession.ts');
const {fixture, id, hash, until, tick, deferred} = require('./helpers/horse-publication-timing-fixture.cjs');
const preparation = report => report.photoPreparation.phases.find(item => item.stage === 'prepare');
function localFixture(count = 1, overrides = {}) {
  const f = fixture(count); f.session.invalidate(); let selected = f.originals, hashes = 0, ids = 0;
  const deps = {...f.deps, digest: bytes => {hashes++; return f.deps.digest(bytes);}, uuid: () => {ids++; return f.deps.uuid();},
    canWarmPhoto: file => selected.includes(file), ...overrides};
  const session = new HorsePublicationSession(deps);
  return {f, deps, session, get hashes() {return hashes;}, get ids() {return ids;}, set selected(value) {selected = value;}};
}
const settle = async () => {for (let i = 0; i < 4; i++) await tick();};

test('horse ten-photo warm-up has no hashes, IDs, journal, acceptance or requests and consumes exactly those proven bytes', async () => {
  const h = localFixture(10), {f, session} = h;
  try {
    session.warmPhotos(f.originals); await until(() => f.encodes === 10); await settle();
    assert.equal(h.hashes, 0); assert.equal(h.ids, 0); assert.equal(f.journal, null); assert.deepEqual(f.calls, []);
    assert.equal(session.getSnapshot().phase, 'editing'); assert.equal(session.getTimingSnapshot(), null);
    const click = f.clock; await session.start(f.input); const report = session.getTimingSnapshot();
    assert.equal(session.getSnapshot().phase, 'published'); assert.ok(session.getSnapshot().confirmed);
    assert.equal(report.totalMs, f.clock - click); assert.equal(report.photoPreparation.atStart.ready, 10);
    assert.equal(preparation(report).count, 10); assert.equal(preparation(report).beforeStartCount, 10);
    assert.equal(preparation(report).afterStartCount, 0); assert.equal(preparation(report).afterStartMs, 0);
    assert.equal(f.encodes, 10); assert.equal(h.hashes, 20);
    for (let i = 0; i < 10; i++) {
      const proof = f.journal.preparation[i], uploaded = f.calls.filter(call => call.action === 'put')[i].body;
      assert.equal(proof.originalSha256, await hash(f.originals[i])); assert.equal(proof.uploadSha256, await hash(uploaded));
      assert.equal(proof.recipe, 'webp-2048-q90-v1'); assert.equal(proof.uploadBytes, uploaded.size);
      assert.equal(f.journal.command.gallery[i].sha256, proof.uploadSha256);
    }
    assert.equal(f.calls.filter(call => call.action === 'prepare').length, 1);
    assert.equal(f.calls.filter(call => call.action === 'publish').length, 1);
    assert.equal(f.calls.filter(call => call.action === 'owner-read').length, 1);
    assert.doesNotMatch(JSON.stringify(f.writes), /photoPreparation|beforeStartMs|afterStartMs|timing/);
  } finally {session.invalidate();}
});

test('horse click joins one in-flight preparation and splits its elapsed observation once across the click', async () => {
  const h = localFixture(), {f, session} = h, gate = deferred(); f.hooks.codec = () => gate.promise;
  try {
    session.warmPhotos(f.originals); f.advance(7); const click = f.clock;
    const first = session.start(f.input), second = session.start(f.input); assert.equal(first, second);
    await until(() => h.hashes === 1); f.advance(11); const finished = f.clock;
    gate.resolve(); await first; const report = session.getTimingSnapshot(), phase = preparation(report);
    assert.equal(f.encodes, 1); assert.equal(phase.count, 1); assert.equal(phase.beforeStartCount, 1);
    assert.equal(phase.afterStartCount, 0); assert.equal(phase.beforeStartMs, click);
    assert.equal(phase.afterStartMs, finished - click); assert.equal(report.photoPreparation.atStart.working, 1);
    assert.equal(report.outcome, 'published'); assert.equal(f.calls.filter(call => call.action === 'prepare').length, 1);
  } finally {gate.resolve(); session.invalidate();}
});

test('horse warmed reorder and primary selection preserve the clicked immutable content and byte order', async () => {
  const h = localFixture(2), {f, session} = h, gate = deferred();
  try {
    session.warmPhotos(f.originals); await until(() => f.encodes === 2); await settle();
    const [a, b] = f.originals, originalTitle = f.input.content.title;
    f.input.gallery = [{file: b, isPrimary: false}, {file: a, isPrimary: true}];
    h.deps.withLock = async work => {await gate.promise; return work();};
    const work = session.start(f.input);
    f.input.content.title = 'Later title'; f.input.gallery.reverse(); f.input.gallery[0] = {file: new Blob(['replacement']), isPrimary: false};
    gate.resolve(); await work;
    assert.equal(session.getSnapshot().phase, 'published'); assert.equal(f.encodes, 2);
    assert.equal(f.journal.command.content.title, originalTitle);
    assert.deepEqual(f.journal.command.gallery.map(image => image.isPrimary), [false, true]);
    assert.deepEqual(f.journal.preparation.map(image => image.originalSha256), [await hash(b), await hash(a)]);
    assert.deepEqual(session.getSnapshot().confirmed.detail.images.map(image => image.isPrimary), [false, true]);
  } finally {gate.resolve(); session.invalidate();}
});

test('horse removal and re-add during native work never consume an aborted result or run another codec in parallel', async () => {
  const h = localFixture(2), {f, session} = h, gate = deferred(); let firstSignal, running = 0, peak = 0;
  f.hooks.codec = async (_bytes, signal) => {running++; peak = Math.max(peak, running);
    if (f.encodes === 1) {firstSignal = signal; await gate.promise;} running--;};
  try {
    const [a, b] = f.originals; session.warmPhotos([a, b]); assert.equal(f.encodes, 1);
    h.selected = []; session.warmPhotos([]); assert.equal(firstSignal.aborted, true);
    h.selected = [a]; session.warmPhotos([a]); assert.equal(f.encodes, 1);
    gate.resolve(); await until(() => f.encodes === 2); await settle();
    await session.start({...f.input, gallery: [{file: a, isPrimary: true}]});
    assert.equal(session.getSnapshot().phase, 'published'); assert.equal(peak, 1); assert.equal(f.encodes, 2);
    assert.equal(f.journal.preparation[0].originalSha256, await hash(a));
    assert.equal(session.getTimingSnapshot().photoPreparation.atStart.ready, 1);
  } finally {gate.resolve(); session.invalidate();}
});

test('horse optional failure has no render/effect retry loop and an explicit click retries with a fresh proof', async () => {
  const h = localFixture(), {f, session} = h; f.hooks.codec = () => {throw Error('native decoder unavailable');};
  try {
    session.warmPhotos(f.originals); await settle();
    for (let i = 0; i < 5; i++) {session.warmPhotos(f.originals); await settle();}
    assert.equal(f.encodes, 1); assert.equal(h.hashes, 0); assert.equal(f.journal, null); assert.equal(f.calls.length, 0);
    delete f.hooks.codec; await session.start(f.input);
    assert.equal(session.getSnapshot().phase, 'published'); assert.equal(f.encodes, 2); assert.equal(h.hashes, 2);
    const report = session.getTimingSnapshot(); assert.equal(report.photoPreparation.atStart.failed, 1);
    assert.equal(preparation(report).count, 2); assert.equal(preparation(report).beforeStartCount, 1);
    assert.equal(preparation(report).afterStartCount, 1);
  } finally {session.invalidate();}
});

test('horse selection or permission revoked before cleanup cannot become ready or start the next queued decoder', async () => {
  for (const revoke of ['selection', 'context']) {
    const h = localFixture(2), {f, session} = h, gate = deferred(); f.hooks.codec = () => gate.promise;
    try {
      session.warmPhotos(f.originals); assert.equal(f.encodes, 1);
      if (revoke === 'selection') h.selected = []; else f.allowed = false;
      gate.resolve(); await settle();
      assert.equal(f.encodes, 1); assert.equal(h.hashes, 0); assert.equal(f.journal, null); assert.equal(f.calls.length, 0);
      const end = session.beginTiming('start', f.originals); end('refused');
      assert.equal(session.getTimingSnapshot().photoPreparation.atStart.ready, 0);
    } finally {gate.resolve(); session.invalidate();}
  }
});

test('horse existing journal disables warm-up; resumed exact-recipe recovery drains a previously active optional codec', async () => {
  const seed = fixture(1); seed.hooks['image-prepare'] = () => {throw Error('lost grant');};
  await seed.session.start(seed.input); assert.equal(seed.journal.dispatched.length, 0);
  const h = localFixture(), {f, session} = h, gate = deferred(); f.hooks.codec = () => f.encodes === 1 ? gate.promise : undefined;
  try {
    session.warmPhotos(f.originals); assert.equal(f.encodes, 1);
    f.journal = seed.journal; f.result = seed.result;
    session.warmPhotos([new Blob(['not the original'])]); assert.equal(f.encodes, 1);
    const work = session.resume(f.originals); await settle();
    assert.equal(f.encodes, 1); assert.equal(f.calls.length, 0, 'recovery waits for the old native work to finish');
    gate.resolve(); await work;
    assert.equal(session.getSnapshot().phase, 'published'); assert.equal(f.encodes, 2);
    assert.equal(f.journal.requestKey, seed.journal.requestKey);
    assert.deepEqual(f.journal.preparation, seed.journal.preparation);
    assert.equal(f.calls.filter(call => call.action === 'put').length, 1);
    assert.deepEqual(session.getTimingSnapshot().photoPreparation.atStart, null);
    assert.equal(preparation(session.getTimingSnapshot()).count, 1, 'recovery trace is not the abandoned warm trace');
  } finally {gate.resolve(); session.invalidate(); seed.session.invalidate();}
});

test('horse warmed publication with a lost PUT still recovers by verification only', async () => {
  const h = localFixture(), {f, session} = h;
  try {
    session.warmPhotos(f.originals); await settle(); f.hooks.put = () => {throw Error('lost reply');};
    await session.start(f.input); assert.equal(session.getSnapshot().phase, 'unknown'); assert.equal(f.journal.dispatched.length, 1);
    delete f.hooks.put; await session.resume(f.originals);
    assert.equal(session.getSnapshot().phase, 'published'); assert.equal(f.encodes, 1);
    assert.equal(f.calls.filter(call => call.action === 'put').length, 1);
    assert.equal(f.calls.filter(call => call.action === 'image-verify').length, 1);
    assert.equal(f.calls.filter(call => call.action === 'publish').length, 1);
    assert.equal(f.calls.filter(call => call.action === 'owner-read').length, 1);
  } finally {session.invalidate();}
});

test('horse owner edit keeps post-click preparation and rejects speculative local warm-up', async () => {
  const h = localFixture(1, {offerId: id(3)}), {f, session} = h;
  try {
    session.warmPhotos(f.originals); await settle(); assert.equal(f.encodes, 0); assert.equal(h.hashes, 0);
    await session.start({...f.input, content: {...f.input.content, offerId: id(3)}, expectedRevision: '1'});
    assert.equal(f.encodes, 1); assert.equal(session.getSnapshot().phase, 'published');
    assert.equal(session.getTimingSnapshot().photoPreparation.atStart.untracked, 1);
    assert.equal(preparation(session.getTimingSnapshot()).afterStartCount, 1);
  } finally {session.invalidate();}
});

test('horse invalid or sparse captured selection never creates an intent or an optional decode', async () => {
  const sparse = Array(1), decorated = Array(1); decorated.extra = {file: new Blob(['photo']), isPrimary: true};
  for (const gallery of [sparse, decorated, Array.from({length: 11}, () => ({file: new Blob(['photo']), isPrimary: false}))]) {
    const h = localFixture(0), {f, session} = h;
    try {
      await session.start({...f.input, gallery}); assert.equal(session.getSnapshot().message, 'checkImages');
      assert.equal(f.encodes, 0); assert.equal(h.hashes, 0); assert.equal(h.ids, 0); assert.equal(f.calls.length, 0); assert.equal(f.journal, null);
    } finally {session.invalidate();}
  }
});
