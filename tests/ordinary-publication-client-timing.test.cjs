'use strict';
const {test} = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {OrdinaryPublicationTiming, timeOrdinaryPublicationTask} = require('../src/entities/listing/model/ordinaryPublicationTiming.ts');
const {ORDINARY_PUBLICATION_CLIENT_STAGES, parseOrdinaryPublicationTimingReport} = require('../src/entities/listing/model/ordinaryPublicationTimingReport.ts');
const {OrdinaryPublicationSession} = require('../src/features/listing-create/model/ordinaryPublicationSession.ts');
const {ordinaryPublicationTimingEffects} = require('../src/features/listing-create/model/ordinaryPublicationTimingEffects.ts');
const {ServicePublicationTiming} = require('../src/entities/service/model/servicePublicationTiming.ts');
const {fixture, actor, id, until, tick, deferred, clientBoundary} = require('./helpers/ordinary-publication-timing-fixture.cjs');
const metric = (report, stage, scope = 'client') => report[scope].find(item => item.stage === stage);
const clone = value => structuredClone(value);

test('ordinary timing names policy locally and bounds every allowed stage without changing service wire format', async () => {
  let clock = 0; const timing = new OrdinaryPublicationTiming(() => clock), finish = timing.begin('start');
  for (const stage of ORDINARY_PUBLICATION_CLIENT_STAGES) await timing.measure(stage, async () => {clock += 7;});
  finish('closed'); const report = timing.getSnapshot();
  assert.equal(report.format, 'selqiro-listing-publication-timing-v1'); assert.equal(report.outcome, 'closed');
  assert.deepEqual(report.client.map(item => item.stage).sort(), [...ORDINARY_PUBLICATION_CLIENT_STAGES].sort());
  assert.equal(metric(report, 'policy').totalMs, 7); assert.equal(metric(report, 'gallery'), undefined);
  assert.deepEqual(parseOrdinaryPublicationTimingReport(clone(report)), report);
  assert.ok(Object.isFrozen(report) && Object.isFrozen(report.client) && report.client.every(Object.isFrozen));
  const service = new ServicePublicationTiming(() => clock), stop = service.begin('start');
  await service.measure('gallery', async () => {clock++;}); stop('cancelled');
  assert.equal(service.getSnapshot().format, 'selqiro-service-publication-timing-v2');
  assert.equal(service.getSnapshot().outcome, 'cancelled'); assert.equal(metric(service.getSnapshot(), 'gallery').count, 1);
  const bounded = new OrdinaryPublicationTiming(() => clock), end = bounded.begin('start');
  for (let i = 0; i < 1030; i++) await bounded.measure('policy', async () => {clock += 1000;});
  end('unknown'); assert.equal(bounded.getSnapshot().totalMs, 600000); assert.equal(bounded.getSnapshot().limited, true);
  assert.equal(metric(bounded.getSnapshot(), 'policy').count, 1024);
});

test('ordinary strict projection rejects service-only stages and private or malformed fields without running accessors', async () => {
  const timing = new OrdinaryPublicationTiming(() => 5), finish = timing.begin('start');
  await timing.measure('policy', async () => {}); finish('refused'); const valid = clone(timing.getSnapshot()); let reads = 0;
  const bad = [
    {...valid, format: 'selqiro-service-publication-timing-v2'}, {...valid, outcome: 'cancelled'},
    {...valid, token: 'private'}, {...valid, photos: {...valid.photos, filename: 'private.jpg'}},
    {...valid, totalMs: Infinity}, {...valid, totalMs: -1}, {...valid, client: Array(1)},
    {...valid, client: [...valid.client, ...valid.client]},
    ...['gallery', 'photo_cache_write', 'photo_cache_read', 'private'].map(stage => ({...valid, client: [{...valid.client[0], stage}]})),
    ...[{count: 1025}, {timedCount: 2}, {maxMs: 1}, {extra: 'private'}, {stage: {toString() {reads++; return 'policy';}}}]
      .map(change => ({...valid, client: [{...valid.client[0], ...change}]})),
  ];
  for (const value of bad) assert.equal(parseOrdinaryPublicationTimingReport(value), null);
  for (const key of ['action', 'client']) {const value = clone(valid); Object.defineProperty(value, key, {get() {reads++; return valid[key];}});
    assert.equal(parseOrdinaryPublicationTimingReport(value), null);}
  const item = clone(valid.client[0]); Object.defineProperty(item, 'stage', {get() {reads++; return 'policy';}});
  assert.equal(parseOrdinaryPublicationTimingReport({...valid, client: [item]}), null);
  const array = clone(valid.client); Object.defineProperty(array, '0', {get() {reads++; return valid.client[0];}});
  assert.equal(parseOrdinaryPublicationTimingReport({...valid, client: array}), null);
  const hidden = clone(valid.client); Object.defineProperty(hidden, 'private', {value: 'secret'});
  assert.equal(parseOrdinaryPublicationTimingReport({...valid, client: hidden}), null);
  const symbols = clone(valid.client); symbols[Symbol('private')] = 'secret';
  assert.equal(parseOrdinaryPublicationTimingReport({...valid, client: symbols}), null);
  assert.equal(reads, 0);
});

test('ordinary observation stays passive for thrown clocks, listeners, observer callbacks and unmapped gallery reads', async () => {
  const timing = new OrdinaryPublicationTiming(() => {throw Error('clock');}); timing.subscribe(() => {throw Error('listener');});
  const finish = timing.begin('start'); let reads = 0;
  const effects = ordinaryPublicationTimingEffects({request: async () => {reads++; return 'same value';}}, timing);
  assert.equal(await effects.request('owner-images-read', {}, new AbortController().signal), 'same value');
  await timing.measure('policy', async () => 'same'); finish('unknown');
  assert.equal(reads, 1); assert.equal(metric(timing.getSnapshot(), 'policy').timedCount, 0);
  assert.equal(timing.getSnapshot().client.length, 1, 'owner-gallery read cannot be aliased to policy');
  let calls = 0; const error = Error('original');
  await assert.rejects(timeOrdinaryPublicationTask({begin() {throw Error('observer');}}, 'policy', async () => {calls++; throw error;}), value => value === error);
  assert.equal(calls, 1);
});

test('ordinary completed reports and late observers are isolated between explicit segments', async () => {
  let clock = 0; const timing = new OrdinaryPublicationTiming(() => clock), firstEnd = timing.begin('start');
  const old = timing.observer(), endUpload = old.begin('upload'); clock = 10; firstEnd('unknown'); const first = timing.getSnapshot();
  const serialized = JSON.stringify(first), nextEnd = timing.begin('resume'); clock = 20;
  endUpload(); old.serverTiming('total;dur=2.0'); firstEnd('published'); nextEnd('published');
  assert.equal(JSON.stringify(first), serialized); assert.equal(timing.getSnapshot().totalMs, 10);
  assert.equal(metric(timing.getSnapshot(), 'upload'), undefined); assert.deepEqual(timing.getSnapshot().responses, {withServerTiming: 0, withoutServerTiming: 0});
  timing.invalidate(); assert.equal(timing.getSnapshot(), null); assert.equal(timing.isActive(), false);
});

test('real ordinary ten-photo publication measures exact auth, hash, PUT and confirmation calls without persisting diagnostics', async () => {
  const f = fixture(); f.session.subscribeTiming(() => {throw Error('listener');});
  try {
    f.session.warmPhotos(f.originals); await until(() => f.encodes === 10); await tick();
    assert.equal(f.session.getTimingSnapshot(), null); assert.equal(f.calls.length, 0);
    await f.session.start(f.input, f.originals, f.terms);
    assert.equal(f.session.view.phase, 'published'); const r = f.session.getTimingSnapshot();
    assert.equal(r.action, 'start'); assert.equal(r.outcome, 'published'); assert.equal(f.encodes, 10);
    assert.deepEqual(r.photoPreparation.atStart, {selected: 10, ready: 10, working: 0, queued: 0, failed: 0, untracked: 0});
    const prepare = r.photoPreparation.phases.find(item => item.stage === 'prepare');
    assert.equal(prepare.count, 10); assert.equal(prepare.beforeStartCount, 10); assert.equal(prepare.afterStartCount, 0); assert.equal(prepare.afterStartMs, 0);
    for (const stage of ['preparation', 'image_prepare', 'upload', 'image_verify']) assert.equal(metric(r, stage).count, 10, stage);
    assert.equal(metric(r, 'hash').count, 20); assert.equal(metric(r, 'auth').count, 22);
    assert.equal(metric(r, 'prepare').count, 1); assert.equal(metric(r, 'publish').count, 1);
    assert.equal(r.photos.prepared, 10); assert.equal(r.photos.uploaded, 10);
    assert.deepEqual(r.responses, {withServerTiming: 22, withoutServerTiming: 0}); assert.equal(metric(r, 'total', 'server').count, 22);
    assert.equal(f.calls.length, 32); assert.equal(f.calls.filter(call => call.action === 'put').length, 10);
    assert.equal(r.photos.inputBytes, f.originals.reduce((sum, file) => sum + file.size, 0));
    assert.equal(r.photos.preparedBytes, f.journal.preparation.reduce((sum, file) => sum + file.uploadBytes, 0));
    assert.doesNotMatch(JSON.stringify(r), /private|Paide|Eesti|94000000|https:|sha256|requestKey|fileName|access_token/);
    assert.doesNotMatch(JSON.stringify(f.writes), /timing|photoPreparation|totalMs|withServerTiming/);
    await f.session.inspect({automatic: true}); await f.session.inspect(); assert.equal(f.session.getTimingSnapshot(), r);
    await f.session.reset(); assert.equal(f.session.getTimingSnapshot(), null); assert.equal(f.session.view.phase, 'editing'); assert.equal(f.calls.length, 32);
  } finally {f.session.invalidate();}
});

test('ordinary duplicate starts retain one Promise and one immutable captured command', async () => {
  const f = fixture(1), gate = deferred(); f.hooks.codec = () => gate.promise;
  const first = f.session.start(f.input, f.originals, f.terms), second = f.session.start(f.input, f.originals, f.terms);
  assert.equal(first, second); f.input.basics.title = 'Later private title'; gate.resolve(); await first;
  assert.equal(f.session.view.phase, 'published'); assert.equal(f.session.getTimingSnapshot().photos.prepared, 1);
  assert.equal(f.calls.filter(call => call.action === 'prepare-with-terms').length, 1);
  assert.equal(f.calls[0].body.listing.basics.title, 'Private ordinary title'); f.session.invalidate();
});

test('ordinary lost PUT keeps the dispatched journal and resume verifies once without resending bytes', async () => {
  const f = fixture(1); f.hooks.put = async () => {throw Error('lost reply');};
  try {
    await f.session.start(f.input, f.originals, f.terms); const first = f.session.getTimingSnapshot(), key = f.journal.requestKey;
    assert.equal(first.outcome, 'unknown'); assert.equal(first.photos.uploaded, 1); assert.equal(f.journal.dispatched.length, 1);
    delete f.hooks.put; await f.session.resume([]); const next = f.session.getTimingSnapshot();
    assert.equal(next.action, 'resume'); assert.equal(next.outcome, 'published'); assert.equal(next.photos.uploaded, 0);
    assert.equal(metric(next, 'upload'), undefined); assert.equal(metric(next, 'status').count, 1); assert.equal(metric(next, 'image_verify').count, 1);
    assert.deepEqual(next.photoPreparation, {scope: 'recovery', atStart: null, limited: false, phases: []});
    assert.equal(f.journal.requestKey, key); assert.equal(f.calls.filter(call => call.action === 'put').length, 1);
    assert.equal(f.calls.filter(call => call.action === 'publish').length, 1); assert.equal(first.outcome, 'unknown');
  } finally {f.session.invalidate();}
});

test('ordinary lost publish uses one existing status read and confirmed receipt stays final in timing', async () => {
  const f = fixture(1); f.hooks.publish = async () => {throw Error('lost publish reply');};
  try {
    await f.session.start(f.input, f.originals, f.terms); const report = f.session.getTimingSnapshot();
    assert.equal(f.session.view.phase, 'published'); assert.equal(report.outcome, 'published');
    assert.deepEqual(f.calls.map(call => call.action), ['prepare-with-terms', 'image-prepare', 'put', 'image-verify', 'publish', 'status']);
    assert.equal(metric(report, 'publish').count, 1); assert.equal(metric(report, 'status').count, 1);
    assert.deepEqual(report.responses, {withServerTiming: 4, withoutServerTiming: 1});
    await f.session.inspect(); assert.equal(f.session.getTimingSnapshot(), report); assert.equal(f.calls.length, 6);
  } finally {f.session.invalidate();}
});

test('ordinary automatic inspection never creates or mutates a completed publication timing segment', async () => {
  const f = fixture(0); f.hooks.publish = async () => {throw Error('lost reply');}; f.hooks.status = async () => {throw Error('offline');};
  try {
    await f.session.start(f.input, [], f.terms); const first = f.session.getTimingSnapshot(), serialized = JSON.stringify(first);
    assert.equal(first.outcome, 'unknown'); delete f.hooks.status; await f.session.inspect();
    assert.equal(f.session.view.phase, 'published'); assert.equal(f.session.getTimingSnapshot(), first); assert.equal(JSON.stringify(first), serialized);
    const restored = new OrdinaryPublicationSession(f.deps); await restored.inspect({automatic: true});
    assert.equal(restored.view.phase, 'published'); assert.equal(restored.getTimingSnapshot(), null); restored.invalidate();
    assert.equal(f.calls.filter(call => call.action === 'publish').length, 1);
  } finally {f.session.invalidate();}
});

test('ordinary late completion after actor invalidation cannot expose a report or overwrite replacement evidence', async () => {
  const f = fixture(1), gate = deferred(); f.hooks.put = () => gate.promise;
  const work = f.session.start(f.input, f.originals, f.terms); await until(() => f.calls.some(call => call.action === 'put'));
  f.session.invalidate(); assert.equal(f.session.getTimingSnapshot(), null);
  const replacement = new OrdinaryPublicationSession(f.deps); gate.resolve(); await work;
  assert.equal(f.session.getTimingSnapshot(), null); assert.equal(replacement.getTimingSnapshot(), null);
  delete f.hooks.put; await replacement.resume([]); assert.equal(replacement.getTimingSnapshot().outcome, 'published');
  assert.equal(f.calls.filter(call => call.action === 'put').length, 1); replacement.invalidate();
});

test('ordinary real browser transport tolerates observer exceptions and preserves the exact response and one dispatch', async () => {
  let calls = 0; const clients = clientBoundary(async (_url, init) => {calls++; assert.equal(JSON.parse(init.body).payload, 'private');
    return Response.json({exact: 'response'}, {headers: {'Server-Timing': 'total;dur=1.0'}});
  }, async () => ({data: {session: {user: {id: actor.userId}, access_token: 'private'}}, error: null}));
  const observer = {begin() {throw Error('observer');}, serverTiming() {throw Error('observer');}};
  assert.deepEqual(await clients.parts.publicationJourneyRequest(actor, 'prepare-with-terms', {payload: 'private'}, new AbortController().signal, observer), {exact: 'response'});
  assert.equal(calls, 1);
});

test('ordinary transport auth failure prevents HTTP and records no invented server response', async () => {
  const clients = clientBoundary(async () => assert.fail('Authentication failure dispatched HTTP'), async () => {throw Error('auth unavailable');});
  const timing = new OrdinaryPublicationTiming(() => 0), finish = timing.begin('start');
  await assert.rejects(clients.parts.publicationJourneyRequest(actor, 'prepare-with-terms', {}, new AbortController().signal, timing.observer()));
  finish('unknown'); assert.equal(metric(timing.getSnapshot(), 'auth').count, 1);
  assert.deepEqual(timing.getSnapshot().responses, {withServerTiming: 0, withoutServerTiming: 0});
});

test('ordinary HTTP timeout records missing timing once and ignores a late header within the active segment', async t => {
  t.mock.timers.enable({apis: ['setTimeout']}); const gate = deferred(); let calls = 0;
  const clients = clientBoundary(async () => {calls++; return gate.promise;},
    async () => ({data: {session: {user: {id: actor.userId}, access_token: 'private'}}, error: null}));
  const timing = new OrdinaryPublicationTiming(() => 0), finish = timing.begin('start');
  const work = clients.parts.publicationJourneyRequest(actor, 'prepare-with-terms', {}, new AbortController().signal, timing.observer());
  await until(() => calls === 1); t.mock.timers.tick(120000); await assert.rejects(work, /outcome_unknown/);
  gate.resolve(Response.json({ok: true}, {headers: {'Server-Timing': 'total;dur=99.0'}})); await tick(); finish('unknown');
  assert.deepEqual(timing.getSnapshot().responses, {withServerTiming: 0, withoutServerTiming: 1}); assert.deepEqual(timing.getSnapshot().server, []);
});
