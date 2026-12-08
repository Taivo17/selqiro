'use strict';
const {test} = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {HorsePublicationTiming, timeHorsePublicationTask} = require('../src/entities/horse-offer/model/horsePublicationTiming.ts');
const {HORSE_PUBLICATION_CLIENT_STAGES, parseHorsePublicationTimingReport} = require('../src/entities/horse-offer/model/horsePublicationTimingReport.ts');
const {HorsePublicationSession} = require('../src/entities/horse-offer/model/horsePublicationSession.ts');
const {horsePublicationTimingEffects} = require('../src/entities/horse-offer/model/horsePublicationTimingEffects.ts');
const {ServicePublicationTiming} = require('../src/entities/service/model/servicePublicationTiming.ts');
const {fixture, actor, until, tick, deferred, clientBoundary} = require('./helpers/horse-publication-timing-fixture.cjs');
const metric = (report, stage, scope = 'client') => report[scope].find(item => item.stage === stage);
const clone = value => structuredClone(value);

test('horse timing names journal and owner-read locally and bounds every allowed stage without changing service wire format', async () => {
  let clock = 0; const timing = new HorsePublicationTiming(() => clock), finish = timing.begin('start');
  for (const stage of HORSE_PUBLICATION_CLIENT_STAGES) await timing.measure(stage, async () => {clock += 7;});
  finish('closed'); const report = timing.getSnapshot();
  assert.equal(report.format, 'selqiro-horse-publication-timing-v1'); assert.equal(report.outcome, 'closed');
  assert.deepEqual(report.client.map(item => item.stage).sort(), [...HORSE_PUBLICATION_CLIENT_STAGES].sort());
  assert.equal(metric(report, 'owner_read').totalMs, 7); assert.equal(metric(report, 'journal_store').totalMs, 7);
  assert.deepEqual(parseHorsePublicationTimingReport(clone(report)), report);
  assert.ok(Object.isFrozen(report) && Object.isFrozen(report.client) && report.client.every(Object.isFrozen));
  const service = new ServicePublicationTiming(() => clock), stop = service.begin('start');
  await service.measure('gallery', async () => {clock++;}); stop('cancelled');
  assert.equal(service.getSnapshot().format, 'selqiro-service-publication-timing-v2');
  assert.equal(service.getSnapshot().outcome, 'cancelled'); assert.equal(metric(service.getSnapshot(), 'gallery').count, 1);
  const bounded = new HorsePublicationTiming(() => clock), end = bounded.begin('start');
  for (let i = 0; i < 1030; i++) bounded.measureSync('journal_store', () => {clock += 1000;});
  end('unknown'); assert.equal(bounded.getSnapshot().totalMs, 600000); assert.equal(bounded.getSnapshot().limited, true);
  assert.equal(metric(bounded.getSnapshot(), 'journal_store').count, 1024);
});

test('horse strict report rejects internal aliases, policy, private fields and accessors without evaluating them', async () => {
  const timing = new HorsePublicationTiming(() => 5), finish = timing.begin('start');
  await timing.measure('owner_read', async () => {}); finish('refused'); const valid = clone(timing.getSnapshot()); let reads = 0;
  const bad = [
    {...valid, format: 'selqiro-listing-publication-timing-v1'}, {...valid, outcome: 'cancelled'},
    {...valid, account: 'private'}, {...valid, photos: {...valid.photos, filename: 'private.jpg'}},
    {...valid, totalMs: Infinity}, {...valid, totalMs: -1}, {...valid, client: Array(1)},
    {...valid, client: [...valid.client, ...valid.client]},
    ...['gallery', 'draft_store', 'policy', 'photo_cache_write', 'photo_cache_read', 'private'].map(stage => ({...valid, client: [{...valid.client[0], stage}]})),
    ...[{count: 1025}, {timedCount: 2}, {maxMs: 1}, {extra: 'private'}, {stage: {toString() {reads++; return 'owner_read';}}}]
      .map(change => ({...valid, client: [{...valid.client[0], ...change}]})),
  ];
  for (const value of bad) assert.equal(parseHorsePublicationTimingReport(value), null);
  for (const key of ['action', 'client']) {const value = clone(valid); Object.defineProperty(value, key, {get() {reads++; return valid[key];}});
    assert.equal(parseHorsePublicationTimingReport(value), null);}
  const item = clone(valid.client[0]); Object.defineProperty(item, 'stage', {get() {reads++; return 'owner_read';}});
  assert.equal(parseHorsePublicationTimingReport({...valid, client: [item]}), null);
  const array = clone(valid.client); Object.defineProperty(array, '0', {get() {reads++; return valid.client[0];}});
  assert.equal(parseHorsePublicationTimingReport({...valid, client: array}), null);
  const hidden = clone(valid.client); Object.defineProperty(hidden, 'private', {value: 'secret'});
  assert.equal(parseHorsePublicationTimingReport({...valid, client: hidden}), null);
  const symbols = clone(valid.client); symbols[Symbol('private')] = 'secret';
  assert.equal(parseHorsePublicationTimingReport({...valid, client: symbols}), null); assert.equal(reads, 0);
});

test('horse optional timing preserves synchronous journals and exact results when clocks, listeners or observers throw', async () => {
  const timing = new HorsePublicationTiming(() => {throw Error('clock');}); timing.subscribe(() => {throw Error('listener');});
  const finish = timing.begin('start'), order = [], original = Error('journal failed');
  const effects = horsePublicationTimingEffects({writeJournal: () => {order.push('persist'); throw original;},
    request: async () => 'same value'}, timing);
  assert.throws(() => effects.writeJournal({}), error => error === original); order.push('after');
  assert.deepEqual(order, ['persist', 'after']);
  assert.equal(await effects.request('owner-activity', {}, new AbortController().signal), 'same value'); finish('unknown');
  assert.equal(metric(timing.getSnapshot(), 'journal_store').timedCount, 0); assert.equal(timing.getSnapshot().client.length, 1);
  let calls = 0; const error = Error('original');
  await assert.rejects(timeHorsePublicationTask({begin() {throw Error('observer');}}, 'owner_read', async () => {calls++; throw error;}), value => value === error);
  assert.equal(calls, 1);
});

test('horse completed reports and late observers stay isolated between explicit segments', async () => {
  let clock = 0; const timing = new HorsePublicationTiming(() => clock), firstEnd = timing.begin('start');
  const old = timing.observer(), endUpload = old.begin('upload'); clock = 10; firstEnd('unknown'); const first = timing.getSnapshot();
  const serialized = JSON.stringify(first), nextEnd = timing.begin('resume'); clock = 20;
  endUpload(); old.serverTiming('total;dur=2.0'); firstEnd('published'); nextEnd('published');
  assert.equal(JSON.stringify(first), serialized); assert.equal(timing.getSnapshot().totalMs, 10);
  assert.equal(metric(timing.getSnapshot(), 'upload'), undefined); assert.deepEqual(timing.getSnapshot().responses, {withServerTiming: 0, withoutServerTiming: 0});
  timing.invalidate(); assert.equal(timing.getSnapshot(), null); assert.equal(timing.isActive(), false);
});

test('real horse ten-photo publication measures actual post-click preparation and required owner readback without persisting diagnostics', async () => {
  const f = fixture(); f.session.subscribeTiming(() => {throw Error('listener');});
  try {
    assert.equal(f.session.getTimingSnapshot(), null); assert.equal(f.encodes, 0);
    await f.session.start(f.input); const r = f.session.getTimingSnapshot();
    assert.equal(f.session.getSnapshot().phase, 'published'); assert.ok(f.session.getSnapshot().confirmed);
    assert.equal(r.action, 'start'); assert.equal(r.outcome, 'published'); assert.equal(f.encodes, 10);
    assert.deepEqual(r.photoPreparation.atStart, {selected: 10, ready: 0, working: 0, queued: 0, failed: 0, untracked: 10});
    const prepare = r.photoPreparation.phases.find(item => item.stage === 'prepare');
    assert.equal(prepare.count, 10); assert.equal(prepare.beforeStartCount, 0); assert.equal(prepare.afterStartCount, 10);
    // The local queue now continues its serial codec work while hashes for the
    // preceding photo settle; each observed duration includes that elapsed time.
    assert.ok(prepare.afterStartMs >= 100 && prepare.afterStartMs <= r.totalMs); assert.equal(prepare.beforeStartMs, 0);
    for (const stage of ['preparation', 'image_prepare', 'upload', 'image_verify']) assert.equal(metric(r, stage).count, 10, stage);
    assert.equal(metric(r, 'hash').count, 20); assert.equal(metric(r, 'auth').count, 23);
    assert.equal(metric(r, 'prepare').count, 1); assert.equal(metric(r, 'publish').count, 1); assert.equal(metric(r, 'owner_read').count, 1);
    assert.equal(metric(r, 'journal_store').count, f.writes.length); assert.equal(metric(r, 'policy'), undefined);
    assert.equal(r.photos.prepared, 10); assert.equal(r.photos.uploaded, 10); assert.equal(r.totalMs, f.clock);
    assert.deepEqual(r.responses, {withServerTiming: 23, withoutServerTiming: 0}); assert.equal(metric(r, 'total', 'server').count, 23);
    assert.equal(f.calls.length, 33); assert.equal(f.calls.filter(call => call.action === 'put').length, 10);
    assert.equal(r.photos.inputBytes, f.originals.reduce((sum, file) => sum + file.size, 0));
    assert.equal(r.photos.preparedBytes, f.journal.preparation.reduce((sum, file) => sum + file.uploadBytes, 0));
    assert.doesNotMatch(JSON.stringify(r), /Private|private|Paide|95000000|https:|sha256|requestKey|fileName|access_token/);
    assert.doesNotMatch(JSON.stringify(f.writes), /timing|photoPreparation|totalMs|withServerTiming/);
    await f.session.inspect(); assert.equal(f.session.getTimingSnapshot(), r);
    await f.session.reset(); assert.equal(f.session.getTimingSnapshot(), null); assert.equal(f.session.getSnapshot().phase, 'editing');
  } finally {f.session.invalidate();}
});

test('horse duplicate start and resume calls retain their original Promise and one immutable command', async () => {
  const f = fixture(1), gate = deferred(); f.hooks.codec = () => gate.promise;
  const first = f.session.start(f.input), second = f.session.start(f.input); assert.equal(first, second);
  f.input.content.title = 'Later private title'; gate.resolve(); await first;
  assert.equal(f.session.getSnapshot().phase, 'published'); assert.equal(f.session.getTimingSnapshot().photos.prepared, 1);
  assert.equal(f.calls.filter(call => call.action === 'prepare').length, 1); assert.equal(f.journal.command.content.title, 'Private horse title');
  const statusGate = deferred(); f.hooks.status = () => statusGate.promise;
  const one = f.session.resume(), two = f.session.resume(); assert.equal(one, two); statusGate.resolve(); await one;
  assert.equal(f.session.getTimingSnapshot().action, 'resume'); assert.equal(metric(f.session.getTimingSnapshot(), 'status').count, 1);
  f.session.invalidate();
});

test('horse runtime-invalid gallery retains the established resolved rejection boundary and dispatches no request', async () => {
  for (const gallery of [null, [null], [undefined], [{file: 'not bytes'}]]) {
    const f = fixture(0); let work;
    assert.doesNotThrow(() => {work = f.session.start({...f.input, gallery});}); await work;
    assert.equal(f.session.getSnapshot().message, 'checkImages'); assert.equal(f.session.getTimingSnapshot().outcome, 'refused');
    assert.equal(f.calls.length, 0); assert.equal(f.journal, null); f.session.invalidate();
  }
});

test('horse lost PUT keeps the dispatched journal and explicit resume verifies without resending bytes', async () => {
  const f = fixture(1); f.hooks.put = async () => {throw Error('lost reply');};
  try {
    await f.session.start(f.input); const first = f.session.getTimingSnapshot(), key = f.journal.requestKey;
    assert.equal(first.outcome, 'unknown'); assert.equal(first.photos.uploaded, 1); assert.equal(f.journal.dispatched.length, 1);
    delete f.hooks.put; await f.session.resume([]); const next = f.session.getTimingSnapshot();
    assert.equal(next.action, 'resume'); assert.equal(next.outcome, 'published'); assert.equal(next.photos.uploaded, 0);
    assert.equal(metric(next, 'upload'), undefined); assert.equal(metric(next, 'status').count, 1);
    assert.equal(metric(next, 'image_verify').count, 1); assert.equal(metric(next, 'owner_read').count, 1);
    assert.deepEqual(next.photoPreparation, {scope: 'recovery', atStart: null, limited: false, phases: []});
    assert.equal(f.journal.requestKey, key); assert.equal(f.calls.filter(call => call.action === 'put').length, 1);
    assert.equal(f.calls.filter(call => call.action === 'publish').length, 1); assert.equal(first.outcome, 'unknown');
  } finally {f.session.invalidate();}
});

test('horse lost publish stays unknown until existing explicit inspection and never mutates completed timing', async () => {
  const f = fixture(0); f.hooks.publish = async () => {throw Error('lost publish reply');};
  try {
    await f.session.start(f.input); const first = f.session.getTimingSnapshot(), serialized = JSON.stringify(first);
    assert.equal(f.session.getSnapshot().phase, 'unknown'); assert.equal(first.outcome, 'unknown');
    assert.deepEqual(f.calls.map(call => call.action), ['prepare', 'publish']);
    delete f.hooks.publish; await f.session.inspect(); assert.equal(f.session.getSnapshot().phase, 'published');
    assert.equal(f.session.getTimingSnapshot(), first); assert.equal(JSON.stringify(first), serialized);
    const restored = new HorsePublicationSession(f.deps); await restored.inspect();
    assert.equal(restored.getSnapshot().phase, 'published'); assert.equal(restored.getTimingSnapshot(), null); restored.invalidate();
    assert.equal(f.calls.filter(call => call.action === 'publish').length, 1);
  } finally {f.session.invalidate();}
});

test('horse timing cannot confirm a published receipt until the required owner content and gallery readback succeeds', async () => {
  const f = fixture(1); f.hooks['owner-read'] = async () => Response.json({...f.stored, images: [], image_url: null});
  try {
    await f.session.start(f.input); const first = f.session.getTimingSnapshot();
    assert.equal(f.result.state, 'published'); assert.equal(f.session.getSnapshot().confirmed, null);
    assert.equal(first.outcome, 'unknown'); assert.equal(metric(first, 'owner_read').count, 1);
    delete f.hooks['owner-read']; await f.session.resume(); const next = f.session.getTimingSnapshot();
    assert.equal(next.outcome, 'published'); assert.ok(f.session.getSnapshot().confirmed); assert.equal(next.photos.uploaded, 0);
    assert.equal(metric(next, 'owner_read').count, 1); assert.equal(f.calls.filter(call => call.action === 'publish').length, 1);
  } finally {f.session.invalidate();}
});

test('horse reloaded recovery observes only actual exact-recipe codec calls and preserves byte proof checks', async () => {
  const f = fixture(1); f.hooks['image-prepare'] = async () => {throw Error('offline');};
  await f.session.start(f.input); const first = f.session.getTimingSnapshot(), next = new HorsePublicationSession(f.deps);
  delete f.hooks['image-prepare']; await next.resume([new Blob(['wrong original'])]);
  assert.equal(next.getSnapshot().phase, 'needs_files'); assert.deepEqual(next.getTimingSnapshot().photoPreparation.phases, []);
  assert.equal(f.calls.filter(call => call.action === 'put').length, 0);
  await next.resume(f.originals); const report = next.getTimingSnapshot();
  assert.equal(report.outcome, 'published'); assert.equal(report.photoPreparation.scope, 'recovery'); assert.equal(report.photoPreparation.atStart, null);
  assert.equal(report.photoPreparation.phases.find(item => item.stage === 'prepare').count, 1);
  assert.equal(report.photos.prepared, 1); assert.equal(f.encodes, 2); assert.equal(first.action, 'start');
  f.session.invalidate(); next.invalidate();
});

test('horse late completion after invalidation cannot expose a report or overwrite replacement evidence', async () => {
  const f = fixture(1), gate = deferred(); f.hooks.put = () => gate.promise;
  const work = f.session.start(f.input); await until(() => f.calls.some(call => call.action === 'put'));
  f.session.invalidate(); assert.equal(f.session.getTimingSnapshot(), null);
  const replacement = new HorsePublicationSession(f.deps); gate.resolve(); await work;
  assert.equal(f.session.getTimingSnapshot(), null); assert.equal(replacement.getTimingSnapshot(), null);
  delete f.hooks.put; await replacement.resume([]); assert.equal(replacement.getTimingSnapshot().outcome, 'published');
  assert.equal(f.calls.filter(call => call.action === 'put').length, 1); replacement.invalidate();
});

test('horse real transport tolerates observer exceptions and preserves exact results and structured error classification', async () => {
  let calls = 0, status = 200; const clients = clientBoundary(async (_url, init) => {calls++;
    assert.equal(JSON.parse(init.body).payload, 'private'); return Response.json(status === 200 ? {exact: 'response'} : {error: 'policy_changed'},
      {status, headers: {'Server-Timing': 'total;dur=1.0'}});
  }, async () => ({data: {session: {user: {id: actor.userId}, access_token: 'private'}}, error: null}));
  const observer = {begin() {throw Error('observer');}, serverTiming() {throw Error('observer');}};
  assert.deepEqual(await clients.horse.horsePublicationRequest(actor, 'prepare', {payload: 'private'}, new AbortController().signal, observer), {exact: 'response'});
  status = 409; await assert.rejects(clients.horse.horsePublicationRequest(actor, 'prepare', {payload: 'private'}, new AbortController().signal, observer), /policies_changed/);
  assert.equal(calls, 2);
});

test('horse auth observation preserves the existing unbounded auth wait and dispatches no HTTP after abort', async t => {
  t.mock.timers.enable({apis: ['setTimeout']}); const gate = deferred(), abort = new AbortController(); let settled = false;
  const clients = clientBoundary(async () => assert.fail('Aborted auth dispatched HTTP'), () => gate.promise);
  const timing = new HorsePublicationTiming(() => 0), finish = timing.begin('start');
  const work = clients.horse.horsePublicationRequest(actor, 'status', {}, abort.signal, timing.observer());
  void work.then(() => {settled = true;}, () => {settled = true;}); t.mock.timers.tick(120001); await tick();
  assert.equal(settled, false); abort.abort();
  gate.resolve({data: {session: {user: {id: actor.userId}, access_token: 'private'}}, error: null});
  await assert.rejects(work, /context_changed/); finish('aborted');
  assert.equal(metric(timing.getSnapshot(), 'auth').count, 1); assert.deepEqual(timing.getSnapshot().responses, {withServerTiming: 0, withoutServerTiming: 0});
});

test('horse status keeps its existing HTTP deadline and records one missing header while ignoring late fetch completion', async t => {
  t.mock.timers.enable({apis: ['setTimeout']}); const gate = deferred(); let calls = 0, settled = false;
  const clients = clientBoundary(async () => {calls++; return gate.promise;},
    async () => ({data: {session: {user: {id: actor.userId}, access_token: 'private'}}, error: null}));
  const timing = new HorsePublicationTiming(() => 0), finish = timing.begin('start');
  const work = clients.horse.horsePublicationRequest(actor, 'status', {}, new AbortController().signal, timing.observer());
  void work.then(() => {settled = true;}, () => {settled = true;});
  await until(() => calls === 1); t.mock.timers.tick(119999); await tick(); assert.equal(settled, false);
  t.mock.timers.tick(1); await assert.rejects(work, /outcome_unknown/);
  gate.resolve(Response.json({ok: true}, {headers: {'Server-Timing': 'total;dur=99.0'}})); await tick(); finish('unknown');
  assert.deepEqual(timing.getSnapshot().responses, {withServerTiming: 0, withoutServerTiming: 1}); assert.deepEqual(timing.getSnapshot().server, []);
});
