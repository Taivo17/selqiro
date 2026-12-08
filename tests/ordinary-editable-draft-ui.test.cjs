'use strict';
// Actual JSX boundary/status with deterministic effects and event boundaries.
// This does not claim React DOM rendering, native IndexedDB or phone execution.
const {test} = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), ts = require('typescript');
const root = path.resolve(__dirname, '..');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS},
}).outputText, filename);
const {ListingCreateDrafts} = require('../src/features/listing-create/model/listingCreateDrafts.ts');
const {createEditableDraftStore} = require('../src/shared/drafts/editableDraftStore.ts');
const transactionalIndexedDB = require('./helpers/transactional-indexeddb.cjs');
const actor = {userId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1', identityId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2'};
const api = {actor: async () => actor, create: async () => {}, update: async () => {}};
const deferred = () => {let resolve; const promise = new Promise(r => {resolve = r;}); return {promise, resolve};};
const text = tree => typeof tree === 'string' ? tree : Array.isArray(tree) ? tree.map(text).join(' ') : tree && typeof tree === 'object' ? text(tree.props?.children) : '';
function harness() {
  const effects = [], pending = [], cache = new Map(), listeners = new Map(); let cursor = 0;
  const document = {visibilityState: 'visible', addEventListener: (key, fn) => listeners.set(key, fn), removeEventListener: key => listeners.delete(key)};
  const window = {addEventListener: (key, fn) => listeners.set(key, fn), removeEventListener: key => listeners.delete(key)};
  const react = {
    useSyncExternalStore: (_subscribe, snapshot) => snapshot(),
    useEffect(effect, deps) {const i = cursor++, old = effects[i]; if (!old || deps.some((d, n) => d !== old.deps[n])) pending.push(() => {
      old?.cleanup?.(); effects[i] = {effect, deps, cleanup: effect()};
    });},
  };
  const jsx = {jsx: (type, props) => ({type, props}), jsxs: (type, props) => ({type, props})};
  function load(name) {
    const file = path.resolve(root, name); if (cache.has(file)) return cache.get(file).exports;
    const module = {exports: {}}; cache.set(file, module);
    const output = ts.transpileModule(fs.readFileSync(file, 'utf8'), {fileName: file,
      compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX}}).outputText;
    const localRequire = spec => {
      if (spec === 'react') return react; if (spec === 'react/jsx-runtime') return jsx;
      if (spec.includes('V2LanguageProvider')) return {useV2Translation: catalog => ({t: key => catalog.et[key] ?? catalog.en[key]})};
      const base = path.resolve(path.dirname(file), spec); return load(base + (fs.existsSync(base+'.tsx') ? '.tsx' : '.ts'));
    };
    vm.runInNewContext(output, {module, exports: module.exports, require: localRequire, window, document}, {filename: file}); return module.exports;
  }
  return {document, listeners,
    render(name, props) {cursor = 0; const result = load('src/features/listing-create/components/'+name+'.tsx').default(props);
      pending.splice(0).forEach(run => run()); return result;},
    replay() {for (const item of effects) {item.cleanup?.(); item.cleanup = item.effect();}},
    close() {for (const item of effects) item.cleanup?.(); effects.length = 0;},
  };
}
function entry(db, wrap = store => store) {
  const storage = {getItem: () => null, setItem() {}};
  return new ListingCreateDrafts(actor.userId, api, {storage,
    store: (who, canAct) => wrap(createEditableDraftStore(who, {factory: db.factory, canAct}))}).forActor(actor);
}
test('the actual boundary gates editable/default children until restoration settles and survives effect replay', async () => {
  const db = transactionalIndexedDB(), gate = deferred(); let reads = 0;
  const draft = entry(db, store => ({...store, read: async () => {reads++; await gate.promise; return store.read();}}));
  const h = harness(), children = {type: 'editable-form-with-default-effects'};
  const first = h.render('LocalListingDraftBoundary', {entry: draft, children});
  assert.equal(first.type, 'p'); assert.equal(text(first), 'Taastame sinu mustandit…'); assert.notEqual(first, children);
  h.replay(); assert.equal(reads, 1); gate.resolve(); await draft.restoreLocalDraft();
  assert.equal(h.render('LocalListingDraftBoundary', {entry: draft, children}), children);
  h.close(); draft.close();
});
test('route leave flushes a pending text edit before its debounce; returning restores it', async () => {
  const db = transactionalIndexedDB(), draft = entry(db), h = harness();
  h.render('LocalListingDraftBoundary', {entry: draft, children: 'form'}); await draft.restoreLocalDraft();
  draft.change(draft.getSnapshot().generation, 'title', {value: 'Last edit before navigation', source: 'user'});
  assert.equal(draft.getSnapshot().localDraftState, 'saving'); h.close(); await draft.flushLocalDraft();
  assert.equal(h.listeners.size, 0); assert.equal(draft.getSnapshot().localDraftState, 'saved');
  const returned = entry(db); await returned.restoreLocalDraft(); assert.equal(returned.getSnapshot().value.title.value, 'Last edit before navigation');
  draft.close(); returned.close();
});
test('pagehide and hidden visibility flush locally while foreground visibility does not start work', async () => {
  const db = transactionalIndexedDB(), draft = entry(db), h = harness(); let calls = 0;
  const original = draft.flushLocalDraft; draft.flushLocalDraft = () => {calls++; return original();};
  h.render('LocalListingDraftBoundary', {entry: draft, children: 'form'}); await draft.restoreLocalDraft();
  h.listeners.get('visibilitychange')(); assert.equal(calls, 0); h.document.visibilityState = 'hidden'; h.listeners.get('visibilitychange')();
  h.listeners.get('pagehide')(); assert.equal(calls, 2); h.close(); assert.equal(calls, 3); draft.close();
});
test('saved, saving and unavailable copy is truthful and an unavailable read leaves an editable form', async () => {
  const db = transactionalIndexedDB(), draft = entry(db, store => ({...store, read: async () => {throw Error('Storage disabled');}})), h = harness();
  h.render('LocalListingDraftBoundary', {entry: draft, children: 'usable-form'}); await draft.restoreLocalDraft();
  assert.equal(h.render('LocalListingDraftBoundary', {entry: draft, children: 'usable-form'}), 'usable-form');
  const warning = h.render('LocalListingDraftStatus', {entry: draft});
  assert.match(text(warning), /Hoia leht avatuna/); assert.doesNotMatch(text(warning), /on salvestatud|server|MiB|requestKey/);
  const saved = h.render('LocalListingDraftStatus', {entry: {subscribe() {}, getSnapshot: () => ({localDraftState: 'saved'})}});
  assert.equal(text(saved).trim(), 'Mustand on salvestatud selle seadme brauserisse.');
  const saving = h.render('LocalListingDraftStatus', {entry: {subscribe() {}, getSnapshot: () => ({localDraftState: 'saving'})}});
  assert.match(text(saving), /Salvestame/); h.close(); draft.close();
});

function actionHarness() {
  // Start with an already reviewed accepted policy, as before a Publish click.
  // Hooks/JSX are controlled; the actual action and input builders execute.
  const policy = {policyKey: 'marketplace-general', policyDocumentId: 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
    policyVersion: '1', contentHash: 'a'.repeat(64), accepted: true, locale: 'et-EE', title: 'Reeglid', summary: '', bodyText: ''};
  const calls = [], refs = [], state = []; let cursor = 0, refCursor = 0;
  const react = {useState(initial) {const index = cursor++; if (!(index in state)) state[index] = index === 0 ? [policy] : index === 1 ? 'ready' : initial;
    return [state[index], value => {state[index] = typeof value === 'function' ? value(state[index]) : value;}];},
    useRef(initial) {const index = refCursor++; return refs[index] ??= {current: initial};}, useEffect() {}};
  const filename = path.join(root, 'src/features/listing-create/components/OrdinaryPublicationAction.tsx');
  const module = {exports: {}};
  const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {fileName: filename,
    compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX}}).outputText;
  const localRequire = spec => {
    if (spec === 'react') return react;
    if (spec === 'react/jsx-runtime') return {jsx: (type, props) => ({type, props}), jsxs: (type, props) => ({type, props})};
    if (spec === 'next/link') return {default: 'a'};
    if (spec.includes('V2LanguageProvider')) return {useV2Translation: catalog => ({language: 'et', t: key => catalog.et[key] ?? catalog.en[key]})};
    if (spec.endsWith('/getMyRequiredPublicationPolicyStatus')) return {getMyRequiredPublicationPolicyStatus: async () => {calls.push('policies'); return [policy];}};
    if (spec.endsWith('/acceptPublicationPolicy')) return {acceptPublicationPolicy: async () => assert.fail('Already accepted policy was written again')};
    if (spec.endsWith('/useOrdinaryPublication')) return {awaitPublicationReadiness: promise => promise};
    if (spec === './PublicationRecoveryDetails') return {default: () => null};
    if (spec === './OrdinaryPublicationTimingDetails') return {default: () => null};
    assert.ok(spec.startsWith('.')); return require(path.resolve(path.dirname(filename), spec)+'.ts');
  };
  vm.runInNewContext(code, {module, exports: module.exports, require: localRequire, console}, {filename});
  const {createOrdinaryListingFieldState} = require('../src/features/listing-create/model/ordinaryListingFields.ts');
  const fields = {...createOrdinaryListingFieldState(), categoryPath: ['electronics', 'computers'], condition: 'used', transactionKind: 'sale',
    amountInput: '20', currencyInput: 'EUR', country: 'Eesti', city: 'Paide'};
  const f = {calls, captureCount: 0, flushCount: 0, started: [], allowed: true, busy: []};
  const controller = {enabled: true, actor, contextReady: true, contextError: null, canAct: () => f.allowed,
    view: {phase: 'editing', message: '', snapshot: null, receipt: null}, epoch: {current: 1},
    session: {current: {warmPhotos() {}, capturePhotos: files => files.map(file => file.slice()),
      start: async (...args) => {calls.push('start'); f.started.push(args);}}}};
  const props = {controller, fields, title: 'Captured before local save', description: 'Original description',
    files: [new File(['original bytes'], 'original.jpg', {type: 'image/jpeg'})], onNew() {},
    onCaptureSubmission: () => {f.captureCount++; return Object.assign(() => {}, {editorBinding: {draftId: actor.userId, contentRevision: actor.identityId}});},
    onSubmittingChange: busy => f.busy.push(busy), onFlushDraft: async () => {f.flushCount++; calls.push('flush'); if (f.gate) await f.gate.promise;}};
  f.props = props; f.controller = controller;
  f.render = () => {cursor = 0; refCursor = 0; return module.exports.default(props);};
  const nodes = tree => Array.isArray(tree) ? tree.flatMap(nodes) : tree && typeof tree === 'object' ? [tree, ...nodes(tree.props?.children)] : [];
  f.button = () => nodes(f.render()).find(node => node.type === 'button' && text(node).trim() === 'Avalda kuulutus');
  return f;
}
const settle = async () => {for (let n = 0; n < 30; n++) await Promise.resolve();};
test('actual Publish action captures once, awaits local flush before policy/submit, then uses the captured fields and bytes', async () => {
  const f = actionHarness(); f.gate = deferred(); const button = f.button(); assert.equal(button.props.disabled, false);
  button.props.onClick(); button.props.onClick(); await settle();
  assert.deepEqual(f.calls, ['flush']); assert.equal(f.captureCount, 1); assert.equal(f.flushCount, 1);
  f.props.title = 'Later prop'; f.props.fields.amountInput = '99'; f.props.files = [new File(['later bytes'], 'later.jpg')];
  f.gate.resolve(); await settle(); assert.deepEqual(f.calls, ['flush', 'policies', 'start']);
  assert.equal(f.started[0][0].basics.title, 'Captured before local save'); assert.equal(f.started[0][0].price.amount, '20');
  assert.equal(await f.started[0][1][0].text(), 'original bytes'); assert.equal(f.started[0][3].editorBinding.draftId, actor.userId);
  assert.deepEqual(f.busy, [true, false]);
});
test('actual Publish action allows a settled unavailable local save, but retires a delayed click after identity changes', async () => {
  const usable = actionHarness(); usable.button().props.onClick(); await settle(); assert.equal(usable.started.length, 1);
  const moved = actionHarness(); moved.gate = deferred(); moved.button().props.onClick(); await settle();
  moved.allowed = false; moved.controller.epoch.current++; moved.gate.resolve(); await settle();
  assert.deepEqual(moved.calls, ['flush']); assert.equal(moved.started.length, 0); assert.deepEqual(moved.busy, [true, false]);
});
