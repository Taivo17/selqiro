'use strict';
// Real ordinary action, input capture and session/transport with deterministic
// hooks/JSX; this does not assert browser painting, IndexedDB or phone execution.
const {test} = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), ts = require('typescript');
const root = path.resolve(__dirname, '..');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {fixture, actor, id, until, tick, deferred} = require('./helpers/ordinary-publication-timing-fixture.cjs');
const {OrdinaryPublicationTiming} = require('../src/entities/listing/model/ordinaryPublicationTiming.ts');
const {createOrdinaryListingFieldState} = require('../src/features/listing-create/model/ordinaryListingFields.ts');
const nodes = tree => Array.isArray(tree) ? tree.flatMap(nodes) : tree && typeof tree === 'object' ? [tree, ...nodes(tree.props?.children)] : [];
const text = tree => typeof tree === 'string' ? tree : Array.isArray(tree) ? tree.map(text).join(' ') : tree && typeof tree === 'object' ? text(tree.props?.children) : '';
const metric = (report, stage) => report.client.find(item => item.stage === stage);

function actionHarness(f, options = {}) {
  const policy = {policyKey: 'marketplace-general', policyDocumentId: id(90), policyVersion: '1', contentHash: 'a'.repeat(64),
    accepted: options.accepted ?? true, locale: 'et-EE', title: 'Reeglid', summary: '', bodyText: ''};
  const refs = [], state = []; let cursor = 0, refCursor = 0;
  const h = {allowed: true, calls: [], captures: 0, busy: [], policy};
  const react = {useState(initial) {const index = cursor++;
    if (!(index in state)) state[index] = index === 0 ? [policy] : index === 1 ? 'ready' : index === 3 ? !policy.accepted : initial;
    return [state[index], value => {state[index] = typeof value === 'function' ? value(state[index]) : value;}];},
    useRef(initial) {const index = refCursor++; return refs[index] ??= {current: initial};}, useEffect() {}};
  const filename = path.join(root, 'src/features/listing-create/components/OrdinaryPublicationAction.tsx'), module = {exports: {}};
  const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {fileName: filename,
    compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX}}).outputText;
  const localRequire = spec => {
    if (spec === 'react') return react;
    if (spec === 'react/jsx-runtime') return {jsx: (type, props) => ({type, props}), jsxs: (type, props) => ({type, props})};
    if (spec === 'next/link') return {default: 'a'};
    if (spec.includes('V2LanguageProvider')) return {useV2Translation: catalog => ({language: 'et', t: key => catalog.et[key] ?? catalog.en[key]})};
    if (spec.endsWith('/getMyRequiredPublicationPolicyStatus')) return {getMyRequiredPublicationPolicyStatus: async () => {
      h.calls.push('policies'); return options.readPolicies ? options.readPolicies(h) : [policy];}};
    if (spec.endsWith('/acceptPublicationPolicy')) return {acceptPublicationPolicy: async () => {
      h.calls.push('accept'); if (options.acceptPolicy) return options.acceptPolicy(h);
      assert.fail('Unexpected policy acceptance');}};
    if (spec.endsWith('/useOrdinaryPublication')) return {awaitPublicationReadiness: promise => promise};
    if (spec === './PublicationRecoveryDetails' || spec === './OrdinaryPublicationTimingDetails') return {default: () => null};
    assert.ok(spec.startsWith('.')); return require(path.resolve(path.dirname(filename), spec) + '.ts');
  };
  vm.runInThisContext('(function(module,exports,require){' + code + '\n})', {filename})(module, module.exports, localRequire);
  const controller = {enabled: true, actor, contextReady: true, contextError: null, canAct: () => h.allowed,
    get view() {return f.session.view;}, get timing() {return f.session.getTimingSnapshot();}, canDownloadTiming: () => h.allowed,
    epoch: {current: 1}, session: {current: f.session}};
  const fields = {...createOrdinaryListingFieldState(), categoryPath: ['electronics', 'computers'], condition: 'used', transactionKind: 'sale',
    amountInput: '20', currencyInput: 'EUR', country: 'Eesti', city: 'Paide'};
  const props = {controller, fields, title: 'Captured ordinary title', description: 'Original ordinary description', files: f.originals, onNew() {},
    onCaptureSubmission: () => {h.captures++; h.calls.push('capture'); if (options.capture) options.capture();
      return Object.assign(() => {}, {editorBinding: {draftId: id(91), contentRevision: id(92)}});},
    onSubmittingChange: busy => h.busy.push(busy), onFlushDraft: async () => {h.calls.push('draft'); await options.flush?.(h);}};
  h.props = props; h.controller = controller; h.state = state;
  h.render = () => {cursor = 0; refCursor = 0; return module.exports.default(props);};
  h.button = () => nodes(h.render()).find(node => node.type === 'button' && /Avalda kuulutus|Kontrolli ja jätka/.test(text(node)));
  return h;
}

test('ordinary actual click starts before capture and includes delayed draft and policy time while retaining original fields and bytes', async () => {
  const f = fixture(1), gate = deferred();
  const h = actionHarness(f, {flush: async () => {f.advance(25); await gate.promise;}, readPolicies: async h => {f.advance(35); return [h.policy];}});
  try {
    const button = h.button(); assert.equal(button.props.disabled, false);
    const work = button.props.onClick(); await button.props.onClick(); await until(() => f.encodes === 1);
    assert.equal(h.captures, 1); assert.deepEqual(h.calls, ['capture', 'draft']); assert.equal(f.calls.length, 0);
    h.props.title = 'Later private title'; h.props.fields.amountInput = '99'; h.props.files = [new File(['later'], 'later.jpg')];
    gate.resolve(); await work; const report = f.session.getTimingSnapshot();
    assert.equal(f.session.view.phase, 'published'); assert.equal(report.outcome, 'published');
    assert.deepEqual(report.photoPreparation.atStart, {selected: 1, ready: 0, working: 0, queued: 0, failed: 0, untracked: 1});
    assert.equal(report.photoPreparation.phases.find(item => item.stage === 'prepare').afterStartCount, 1);
    assert.ok(metric(report, 'draft_store').totalMs >= 25); assert.equal(metric(report, 'policy').totalMs, 35);
    assert.ok(report.totalMs >= 60); assert.equal(report.totalMs, f.clock); assert.equal(f.encodes, 1);
    assert.equal(f.calls[0].body.listing.basics.title, 'Captured ordinary title'); assert.equal(f.calls[0].body.listing.price.amount, '20');
    assert.equal(f.journal.editorBinding.draftId, id(91)); assert.deepEqual(h.busy, [true, false]);
  } finally {f.session.invalidate();}
});

test('ordinary actual click records warm photo readiness before policy wait without counting earlier work in elapsed time', async () => {
  const f = fixture(1); f.session.warmPhotos(f.originals); await until(() => f.encodes === 1); await tick();
  const before = f.clock, h = actionHarness(f, {readPolicies: async h => {f.advance(30); return [h.policy];}});
  try {
    await h.button().props.onClick(); const report = f.session.getTimingSnapshot();
    assert.equal(report.photoPreparation.atStart.ready, 1); assert.equal(report.totalMs, f.clock - before);
    const phase = report.photoPreparation.phases.find(item => item.stage === 'prepare');
    assert.equal(phase.beforeStartCount, 1); assert.equal(phase.afterStartCount, 0); assert.equal(phase.afterStartMs, 0); assert.equal(f.encodes, 1);
  } finally {f.session.invalidate();}
});

test('ordinary actual resumed click with changed policy produces a refused report and makes no resume request', async () => {
  const f = fixture(0), h = actionHarness(f, {readPolicies: async h => [{...h.policy, policyVersion: '2'}]});
  f.session.view = {...f.session.view, phase: 'resume'};
  try {
    await h.button().props.onClick(); const report = f.session.getTimingSnapshot();
    assert.equal(report.action, 'resume'); assert.equal(report.outcome, 'refused'); assert.equal(metric(report, 'policy').count, 1);
    assert.equal(f.calls.length, 0); assert.equal(f.journal, null); assert.equal(f.session.view.phase, 'resume'); assert.deepEqual(h.busy, [true, false]);
  } finally {f.session.invalidate();}
});

test('ordinary actual click aborts when context is suspended as the measured policy promise resolves', async () => {
  const f = fixture(0), h = actionHarness(f), measure = f.session.measureTiming.bind(f.session);
  f.session.measureTiming = (stage, work) => measure(stage, async () => {
    const value = await work(); if (stage === 'policy') queueMicrotask(() => {h.allowed = false;}); return value;
  });
  try {
    await h.button().props.onClick(); const report = f.session.getTimingSnapshot();
    assert.equal(report.outcome, 'aborted'); assert.equal(metric(report, 'policy').count, 1);
    assert.equal(f.calls.length, 0); assert.equal(f.journal, null); assert.deepEqual(h.busy, [true, false]);
  } finally {f.session.invalidate();}
});

test('ordinary actual lost policy acceptance stays unknown after reconciliation without automatic publication', async () => {
  const f = fixture(0); let accepted = false;
  const h = actionHarness(f, {accepted: false, readPolicies: async h => [{...h.policy, accepted}],
    acceptPolicy: async () => {accepted = true; f.advance(12); throw Error('reply lost');}});
  try {
    await h.button().props.onClick(); const report = f.session.getTimingSnapshot();
    assert.equal(report.outcome, 'unknown'); assert.equal(metric(report, 'policy').count, 2);
    assert.deepEqual(h.calls, ['capture', 'draft', 'policies', 'accept', 'policies']);
    assert.equal(f.calls.length, 0); assert.equal(f.journal, null); assert.equal(f.session.view.phase, 'editing');
    assert.equal(h.state[0][0].accepted, true); assert.deepEqual(h.busy, [true, false]);
  } finally {f.session.invalidate();}
});

test('ordinary actual draft rejection finishes unknown evidence and preserves the existing policy reconciliation path', async () => {
  const f = fixture(0), h = actionHarness(f, {flush: async () => {f.advance(9); throw Error('draft callback unavailable');}});
  try {
    await h.button().props.onClick(); const report = f.session.getTimingSnapshot();
    assert.equal(report.outcome, 'unknown'); assert.equal(metric(report, 'draft_store').totalMs, 9);
    assert.deepEqual(h.calls, ['capture', 'draft', 'policies']); assert.equal(f.calls.length, 0); assert.equal(f.journal, null);
  } finally {f.session.invalidate();}
});

test('ordinary actual invalid input and throwing submission capture both close timing without draft or remote work', async () => {
  const invalid = fixture(0), h = actionHarness(invalid); h.props.title = '';
  try {
    await h.button().props.onClick(); assert.equal(invalid.session.getTimingSnapshot().outcome, 'refused');
    assert.deepEqual(h.calls, ['capture']); assert.equal(invalid.calls.length, 0);
  } finally {invalid.session.invalidate();}
  const captured = fixture(0), error = Error('original capture failure'), bad = actionHarness(captured, {capture: () => {throw error;}});
  try {
    await assert.rejects(bad.button().props.onClick(), value => value === error);
    assert.equal(captured.session.getTimingSnapshot().outcome, 'refused'); assert.deepEqual(bad.calls, ['capture']); assert.equal(captured.calls.length, 0);
  } finally {captured.session.invalidate();}
});

test('ordinary actual context change during draft wait retires the click and leaves no new publication intent', async () => {
  const f = fixture(0), gate = deferred(), h = actionHarness(f, {flush: () => gate.promise});
  try {
    const work = h.button().props.onClick(); h.allowed = false; h.controller.epoch.current++; gate.resolve(); await work;
    assert.equal(f.session.getTimingSnapshot().outcome, 'aborted'); assert.deepEqual(h.calls, ['capture', 'draft']); assert.equal(f.calls.length, 0);
  } finally {f.session.invalidate();}
});

test('ordinary actual action preserves a confirmed receipt if a later consumer error reaches its catch path', async () => {
  const f = fixture(0), h = actionHarness(f), start = f.session.start.bind(f.session);
  f.session.start = async (...args) => {await start(...args); throw Error('consumer after verified receipt');};
  try {
    await h.button().props.onClick(); assert.equal(f.session.view.phase, 'published'); assert.equal(f.session.getTimingSnapshot().outcome, 'published');
    assert.equal(f.calls.filter(call => call.action === 'publish').length, 1); assert.equal(f.journal.terminal.receipt.state, 'published');
  } finally {f.session.invalidate();}
});

function detailsLoader() {
  const runtime = require('./publication-followup-v1/client-render-runtime.cjs'), cache = new Map(); let language = 'en';
  function load(file) {
    file = path.resolve(root, file);
    if (file === path.join(root, 'src/shared/i18n/V2LanguageProvider.tsx')) return {useV2Translation: catalog => ({language, t: (key, params = {}) =>
      Object.entries(params).reduce((value, [name, replacement]) => value.replaceAll('{' + name + '}', String(replacement)), catalog[language][key])})};
    if (cache.has(file)) return cache.get(file).exports;
    const module = {exports: {}}; cache.set(file, module);
    const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {fileName: file,
      compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX}}).outputText;
    const local = name => {
      if (name === 'react') return runtime.React; if (name === 'react/jsx-runtime') return runtime.jsxRuntime;
      assert.ok(name.startsWith('.')); const base = path.resolve(path.dirname(file), name);
      return load(fs.existsSync(base + '.ts') ? base + '.ts' : base + '.tsx');
    };
    vm.runInThisContext('(function(module,exports,require){' + code + '\n})', {filename: file})(module, module.exports, local);
    return module.exports;
  }
  const Details = load('src/features/listing-create/components/OrdinaryPublicationTimingDetails.tsx').default;
  return {Details, set language(value) {language = value;}, render: props => runtime.renderToStaticMarkup(runtime.React.createElement(Details, props))};
}

test('ordinary timing UI displays honest policy and readiness evidence in both languages and exports only its strict numeric contract', async () => {
  let clock = 0; const timing = new OrdinaryPublicationTiming(() => clock), finish = timing.begin('start');
  timing.capturePhotoPreparation({atStart: {selected: 1, ready: 0, working: 0, queued: 0, failed: 0, untracked: 1}, traces: [], limited: false});
  await timing.measure('policy', async () => {clock = 1250;}); finish('refused');
  const h = detailsLoader(), report = timing.getSnapshot();
  for (const language of ['en', 'et']) {
    h.language = language; const html = h.render({report, canDownload: () => true});
    assert.match(html, /data-listing-timing-details="true"/); assert.match(html, /download="selqiro-kuulutuse-ajakulu.json"/);
    assert.match(html, language === 'en' ? /Checking and accepting publication terms/ : /Avaldamistingimuste kontroll ja nõustumine/);
    assert.match(html, language === 'en' ? /Ready: 0/ : /Valmis: 0/);
    assert.match(html, language === 'en' ? /local draft/ : /mustandi/);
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
