'use strict';
const {test} = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), ts = require('typescript');
const root = path.resolve(__dirname, '..');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {createFixture, nodes} = require('./helpers/horse-publication-timing-create-fixture.cjs');
const {actor, id, deferred, until} = require('./helpers/horse-publication-timing-fixture.cjs');
const {HorsePublicationTiming} = require('../src/entities/horse-offer/model/horsePublicationTiming.ts');
const metric = (report, stage) => report.client.find(item => item.stage === stage);

test('horse actual create click reuses early local preparation and starts before submission capture', async () => {
  await createFixture(async h => {
    assert.equal(h.f.encodes, 1); assert.equal(h.hashes, 0); assert.equal(h.ids, 0); assert.equal(h.f.journal, null);
    h.f.advance(500); assert.equal(h.action().canSubmit, false); await h.action().onSubmit();
    assert.equal(h.captures, 0); assert.equal(h.action().session.getTimingSnapshot(), null); assert.equal(h.f.calls.length, 0);
    await h.accept(); assert.equal(h.action().canSubmit, true); const before = h.f.clock;
    const operation = h.action().onSubmit(); h.form.title.value = 'Changed after click'; await operation; await h.h.flush();
    const report = h.action().timing;
    assert.equal(report.outcome, 'published'); assert.equal(report.totalMs, h.f.clock - before); assert.ok(report.totalMs >= 25);
    assert.equal(h.captures, 1); assert.equal(h.f.journal.command.content.title, 'Private horse title');
    assert.deepEqual(report.photoPreparation.atStart, {selected: 1, ready: 1, working: 0, queued: 0, failed: 0, untracked: 0});
    const preparation = report.photoPreparation.phases.find(item => item.stage === 'prepare');
    assert.equal(preparation.beforeStartCount, 1); assert.equal(preparation.afterStartCount, 0);
    assert.equal(preparation.afterStartMs, 0); assert.equal(h.f.encodes, 1); assert.equal(h.hashes, 2);
    assert.equal(metric(report, 'policy'), undefined); assert.equal(metric(report, 'owner_read').count, 1);
    assert.equal(h.action().canDownloadTiming(), true); assert.equal(h.f.calls.filter(call => call.action === 'prepare').length, 1);
  }, {capture: f => f.advance(25)});
});

test('horse actual create capture failure finishes refused evidence and leaves the original form reusable', async () => {
  let reject = true;
  await createFixture(async h => {
    await h.accept(); await h.action().onSubmit(); await h.h.flush();
    const failed = h.action().timing; assert.equal(failed.outcome, 'refused'); assert.equal(failed.totalMs, 9);
    assert.equal(h.action().view.phase, 'editing'); assert.equal(h.action().localError, 'checkDetails');
    assert.equal(h.f.journal, null); assert.equal(h.f.calls.length, 0);
    reject = false; await h.action().onSubmit(); await h.h.flush();
    assert.equal(h.action().timing.outcome, 'published'); assert.equal(h.action().localError, ''); assert.equal(failed.outcome, 'refused');
  }, {count: 0, capture: f => {f.advance(9); if (reject) throw Error('capture failed');}});
});

test('horse actual create invalid details close timing without creating an immutable server intent', async () => {
  await createFixture(async h => {
    h.form.title.value = ''; await h.accept(); await h.action().onSubmit(); await h.h.flush();
    assert.equal(h.action().timing.outcome, 'refused'); assert.equal(h.action().view.phase, 'editing');
    assert.equal(h.f.journal, null); assert.equal(h.f.calls.length, 0);
  }, {count: 0});
});

test('horse actual create duplicate clicks join in-flight local preparation and preserve the first captured content', async () => {
  const gate = deferred();
  await createFixture(async h => {
    await h.accept();
    const first = h.action().onSubmit(), second = h.action().onSubmit(); assert.equal(first, second);
    h.form.title.value = 'Later private title'; gate.resolve(); await first; await h.h.flush();
    assert.equal(h.action().timing.outcome, 'published'); assert.equal(h.action().timing.photos.prepared, 1);
    assert.equal(h.f.journal.command.content.title, 'Private horse title'); assert.equal(h.f.calls.filter(call => call.action === 'prepare').length, 1);
  }, {beforeMount: ({f}) => {f.hooks.codec = () => gate.promise;}});
});

test('horse actual create reports an interrupted context after an awaited codec without sending a new intent', async () => {
  const gate = deferred();
  await createFixture(async h => {
    await h.accept();
    const session = h.action().session, work = h.action().onSubmit(); await until(() => h.f.encodes === 1);
    h.allowed = false; gate.resolve(); await work; assert.equal(session.getTimingSnapshot().outcome, 'aborted');
    await h.h.flush(); assert.equal(h.action().timing, null); assert.equal(h.action().canDownloadTiming(), false);
    assert.equal(h.f.journal, null); assert.equal(h.f.calls.length, 0);
  }, {beforeMount: ({f}) => {f.hooks.codec = () => gate.promise;}});
});

test('horse actual create does not relabel verified publication when a later consumer rejects the returned Promise', async () => {
  await createFixture(async h => {
    await h.accept(); const session = h.action().session, start = session.start.bind(session);
    session.start = async (...args) => {await start(...args); throw Error('consumer after verified owner read');};
    await assert.rejects(h.action().onSubmit(), /consumer after verified owner read/); await h.h.flush();
    assert.equal(h.action().view.phase, 'published'); assert.equal(h.action().timing.outcome, 'published'); assert.ok(h.action().view.confirmed);
    assert.equal(h.f.calls.filter(call => call.action === 'publish').length, 1);
  }, {count: 0});
});

test('horse actual create passes the current user independently of retained entry actor and revokes stale handler reports before effects', async () => {
  await createFixture(async h => {
    await h.accept(); const oldSubmit = h.action().onSubmit; await oldSubmit(); await h.h.flush();
    const old = h.action(), report = old.timing, download = old.canDownloadTiming;
    assert.equal(download(), true); assert.equal(report.outcome, 'published');
    h.renderBeforeEffects({userId: id(99)});
    const current = h.action(); assert.equal(h.props.entry.actor.userId, actor.userId, 'entry deliberately still owns the former actor');
    assert.equal(current.session, old.session); assert.equal(current.timing, null);
    assert.equal(current.canDownloadTiming(), false); assert.equal(download(), false);
    const mutations = h.f.calls.filter(call => ['prepare', 'publish', 'put'].includes(call.action)).length;
    await oldSubmit(); assert.equal(old.session.getTimingSnapshot(), report, 'old render cannot begin replacement diagnostics');
    assert.equal(download(), false); assert.equal(h.f.calls.filter(call => ['prepare', 'publish', 'put'].includes(call.action)).length, mutations);
  }, {count: 0});
});

function detailsLoader() {
  const runtime = require('./publication-followup-v1/client-render-runtime.cjs'), cache = new Map(); let language = 'en';
  function load(file) {
    file = path.resolve(root, file);
    if (file === path.join(root, 'src/shared/i18n/V2LanguageProvider.tsx')) return {useV2Translation: catalog => ({language, t: (key, params = {}) =>
      Object.entries(params).reduce((value, [name, replacement]) => value.replaceAll('{' + name + '}', String(replacement)), catalog[language][key])})};
    if (file === path.join(root, 'src/features/horse-offer-edit/components/OwnerHorseOfferEditFields.tsx')) return {default: () => null};
    if (cache.has(file)) return cache.get(file).exports;
    const module = {exports: {}}; cache.set(file, module);
    const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {fileName: file,
      compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX}}).outputText;
    const local = name => {
      if (name === 'react') return runtime.React; if (name === 'react/jsx-runtime') return runtime.jsxRuntime;
      if (name === 'next/link') return {default: 'a'};
      assert.ok(name.startsWith('.')); const base = path.resolve(path.dirname(file), name);
      return load(fs.existsSync(base + '.ts') ? base + '.ts' : base + '.tsx');
    };
    vm.runInThisContext('(function(module,exports,require){' + code + '\n})', {filename: file})(module, module.exports, local);
    return module.exports;
  }
  const Details = load('src/features/horse-publication/components/HorsePublicationTimingDetails.tsx').default;
  const Action = load('src/features/horse-publication/components/HorsePublicationAction.tsx').default;
  return {Details, set language(value) {language = value;},
    render: props => runtime.renderToStaticMarkup(runtime.React.createElement(Details, props)),
    action: props => runtime.renderToStaticMarkup(runtime.React.createElement(Action, props))};
}

test('horse timing UI shows real preparation and owner readback in both languages and exports only the strict horse report', async () => {
  let clock = 0; const timing = new HorsePublicationTiming(() => clock), finish = timing.begin('start');
  timing.capturePhotoPreparation({atStart: {selected: 1, ready: 0, working: 0, queued: 0, failed: 0, untracked: 1}, traces: [], limited: false});
  timing.measureSync('journal_store', () => {clock = 5;}); await timing.measure('owner_read', async () => {clock = 1250;}); finish('unknown');
  const h = detailsLoader(), report = timing.getSnapshot();
  for (const language of ['en', 'et']) {
    h.language = language; const html = h.render({report, canDownload: () => true});
    assert.match(html, /data-horse-timing-details="true"/); assert.match(html, /download="selqiro-hobuse-ajakulu.json"/);
    assert.match(html, language === 'en' ? /Checking the saved horse listing/ : /Salvestatud hobusekuulutuse kontroll/);
    assert.match(html, language === 'en' ? /Saving recovery data/ : /Taasteandmete salvestamine/);
    assert.match(html, language === 'en' ? /Not yet prepared: 1/ : /Veel ette valmistamata: 1/);
    assert.match(html, language === 'en' ? /Earlier photo preparation, form filling and accepting the terms are excluded/ : /Varasem piltide ettevalmistus, vormi täitmine ja tingimustega nõustumine ei kuulu kogukestusse/);
    const exported = JSON.parse(decodeURIComponent(html.match(/href="data:application\/json;charset=utf-8,([^"]+)"/)[1]));
    assert.deepEqual(exported, report); assert.equal(h.render({report: {...report, content: 'private'}}), '');
  }
  for (const canDownload of [undefined, () => false, () => {throw Error('actor changed');}]) {
    const tree = h.Details({report, canDownload}), link = nodes(tree).find(node => node.props?.download);
    let prevented = false; link.props.onClick({preventDefault() {prevented = true;}}); assert.equal(prevented, true);
  }
  const link = nodes(h.Details({report, canDownload: () => true})).find(node => node.props?.download);
  link.props.onClick({preventDefault() {assert.fail('Current report download blocked');}});
});

test('horse report appears only on non-busy create actions and leaves owner edit UI and final handoff unchanged', () => {
  const timing = new HorsePublicationTiming(() => 0), finish = timing.begin('start'); finish('refused');
  const h = detailsLoader(), props = {session: null, view: {phase: 'editing', message: '', result: null, confirmed: null, currentImage: null, intent: null},
    canSubmit: true, onSubmit() {}, timing: timing.getSnapshot(), canDownloadTiming: () => true};
  assert.match(h.action(props), /data-horse-timing-details="true"/);
  assert.doesNotMatch(h.action({...props, ownerEdit: true}), /data-horse-timing-details/);
  assert.doesNotMatch(h.action({...props, view: {...props.view, phase: 'busy'}}), /data-horse-timing-details/);
});
