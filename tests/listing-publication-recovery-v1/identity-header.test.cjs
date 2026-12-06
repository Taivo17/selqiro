'use strict';
// Actual header hook and JSX with deterministic scheduling and synthetic
// identity transport. These cases do not claim a browser or production check.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), ts = require('typescript');
const {hookHarness} = require('../discovery-scroll-v1/hook-harness.cjs');
const root = path.resolve(__dirname, '../..');
const uuid = n => `88000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const userA = uuid(1), userB = uuid(2);
const identity = (id = uuid(3)) => ({id, type: 'private', displayName: 'Synthetic identity', avatarUrl: null, slug: null});
const found = (id = uuid(3)) => ({identities: [identity(id)], activeIdentity: identity(id)});
const deferred = () => {let resolve, reject; const promise = new Promise((a, b) => {resolve = a; reject = b;}); return {promise, resolve, reject};};

function fixture(t) {
  t.mock.timers.enable({apis: ['setTimeout']});
  const f = {userId: userA, reads: [], mutations: [], beginCount: 0, finishCount: 0,
    read: async () => found(), switch: async () => {throw Error('synthetic switch failure');}};
  let pending = false;
  const h = hookHarness({
    'src/features/v2-shell/model/loadSwitcherIdentities.ts': {
      loadSwitcherIdentities: async userId => {f.reads.push(userId); return f.read(userId);}},
    'src/entities/identity/api/setActiveIdentity.ts': {
      setActiveIdentity: async command => {f.mutations.push(command); return f.switch(command);}},
    'src/features/v2-shell/model/identityEvents.ts': {
      ACTIVE_IDENTITY_CHANGED_EVENT: 'changed', ACTIVE_IDENTITY_CHANGING_EVENT: 'changing', ACTIVE_IDENTITY_STORAGE_KEY: 'identity',
      identityChangePending: () => pending, retireIdentityChangeForAccount: () => {},
      beginIdentityChange: () => {f.beginCount++; pending = true; return {};},
      finishIdentityChange: () => {f.finishCount++; pending = false;},
    },
  });
  const {useV2IdentitySwitcher} = h.load('src/features/v2-shell/model/useV2IdentitySwitcher.ts');
  f.h = h; f.mount = () => h.mount(() => useV2IdentitySwitcher({userId: f.userId}));
  t.after(() => h.close());
  return f;
}

test('a failed identity read stays distinct from an empty account and explicit retry performs reads only', async t => {
  const f = fixture(t); f.read = async () => {throw Error('private upstream details');};
  f.mount(); await f.h.flush();
  assert.equal(f.h.current.loading, false); assert.equal(f.h.current.errorKind, 'load');
  assert.equal(f.h.current.activeIdentity, null); assert.deepEqual(f.h.current.identities, []);
  const {renderUiMessage} = f.h.load('lib/i18n/interfaceMessage.ts');
  assert.equal(renderUiMessage('et', f.h.current.error), 'Identiteeti ei saanud kontrollida. Proovi uuesti.');
  assert.doesNotMatch(f.h.current.error, /private upstream/);
  f.read = async () => found(); f.h.current.retryIdentityCheck(); await f.h.flush();
  assert.equal(f.h.current.activeIdentity.id, uuid(3)); assert.equal(f.h.current.errorKind, null);
  assert.equal(f.h.current.error, null); assert.deepEqual(f.reads, [userA, userA]);
  assert.deepEqual(f.mutations, []); assert.equal(f.beginCount, 0); assert.equal(f.finishCount, 0);
});

test('an identity check stops after 15 seconds and its late success cannot replace the failure', async t => {
  const f = fixture(t), old = deferred(); f.read = () => old.promise; f.mount(); await f.h.flush();
  t.mock.timers.tick(14_999); await f.h.flush(); assert.equal(f.h.current.loading, true);
  t.mock.timers.tick(1); await f.h.flush();
  assert.equal(f.h.current.loading, false); assert.equal(f.h.current.errorKind, 'load');
  old.resolve(found()); await f.h.flush();
  assert.equal(f.h.current.activeIdentity, null); assert.equal(f.h.current.errorKind, 'load');
  f.read = async () => found(uuid(4)); f.h.current.retryIdentityCheck(); await f.h.flush();
  assert.equal(f.h.current.activeIdentity.id, uuid(4)); assert.equal(f.reads.length, 2);
  t.mock.timers.tick(15_000); await f.h.flush(); assert.equal(f.h.current.errorKind, null);
  assert.deepEqual(f.mutations, []);
});

test('a successful empty identity read remains distinguishable from a failed read without selecting an identity', async t => {
  const f = fixture(t); f.read = async () => ({identities: [], activeIdentity: null});
  f.mount(); await f.h.flush();
  assert.equal(f.h.current.loading, false); assert.equal(f.h.current.error, null);
  assert.equal(f.h.current.errorKind, null); assert.equal(f.h.current.activeIdentity, null);
  assert.deepEqual(f.h.current.identities, []); assert.deepEqual(f.mutations, []);
});

test('a real user-requested switch failure is classified separately from loading failure', async t => {
  const f = fixture(t); f.read = async () => ({identities: [identity(), identity(uuid(4))], activeIdentity: identity()});
  f.mount(); await f.h.flush();
  await assert.rejects(f.h.current.switchIdentity(uuid(4))); await f.h.flush();
  assert.equal(f.h.current.errorKind, 'switch'); assert.equal(f.h.current.loading, false);
  assert.equal(f.h.current.activeIdentity, null); assert.equal(f.h.current.identities.length, 2);
  const {renderUiMessage} = f.h.load('lib/i18n/interfaceMessage.ts');
  assert.equal(renderUiMessage('en', f.h.current.error), 'Could not switch identity.');
  assert.deepEqual(f.mutations, [{identityId: uuid(4), expectedUserId: userA}]);
  assert.equal(f.beginCount, 1); assert.equal(f.finishCount, 1);
});

test('older retry results and old-account responses never overwrite the current identity check', async t => {
  const f = fixture(t), first = deferred(), second = deferred();
  let reads = 0; f.read = () => ++reads === 1 ? first.promise : second.promise;
  f.mount(); await f.h.flush(); f.h.current.retryIdentityCheck(); await f.h.flush();
  first.resolve(found(uuid(5))); await f.h.flush(); assert.equal(f.h.current.loading, true);
  f.userId = userB; f.read = async () => found(uuid(6)); f.h.rerender(); await f.h.flush();
  assert.equal(f.h.current.activeIdentity.id, uuid(6));
  second.reject(Error('old account failure')); await f.h.flush();
  assert.equal(f.h.current.activeIdentity.id, uuid(6)); assert.equal(f.h.current.errorKind, null);
  assert.deepEqual(f.reads, [userA, userA, userB]); assert.deepEqual(f.mutations, []);
});

test('effect cleanup retires its outstanding identity read and deadline', async t => {
  const f = fixture(t), old = deferred(); f.read = () => old.promise; f.mount(); await f.h.flush();
  f.h.close(); t.mock.timers.tick(15_000); old.resolve(found()); await f.h.flush();
  assert.equal(f.h.current.activeIdentity, null); assert.equal(f.h.current.loading, true);
  assert.deepEqual(f.mutations, []); assert.equal(f.beginCount, 0);
});

function renderBadge(state, language = 'et') {
  const React = require('react'), jsxRuntime = require('react/jsx-runtime'), {renderToStaticMarkup} = require('react-dom/server');
  const buttons = [], cache = new Map();
  const react = {...React, useState: initial => React.useState(() => {
    const value = typeof initial === 'function' ? initial() : initial;
    return value && typeof value === 'object' && Object.hasOwn(value, 'context') && Object.hasOwn(value, 'open')
      ? {...value, open: true} : value;
  })};
  const jsx = Object.fromEntries(['jsx', 'jsxs'].map(name => [name, (type, props, key) => {
    if (type === 'button') buttons.push(props); return jsxRuntime[name](type, props, key);
  }]));
  const packages = {react, 'react/jsx-runtime': {...jsxRuntime, ...jsx},
    'next/navigation': {usePathname: () => '/v2/my-area'},
    'next/link': ({children, ...props}) => React.createElement('a', props, children)};
  function load(name) {
    let file = path.resolve(root, name);
    if (!fs.existsSync(file)) file += fs.existsSync(file + '.ts') ? '.ts' : '.tsx';
    const relative = path.relative(root, file).split(path.sep).join('/');
    if (relative === 'src/features/v2-shell/model/useV2IdentitySwitcher.ts') return {useV2IdentitySwitcher: () => state};
    if (relative === 'src/shared/i18n/V2LanguageProvider.tsx') return {useV2Translation: catalog => ({language,
      t: (key, params) => load('lib/i18n/useTranslation.ts').getCatalogTranslation(language, catalog, key, params)})};
    if (relative === 'src/shared/profile-media/ProfileAvatar.tsx') return () => React.createElement('span');
    if (cache.has(file)) return cache.get(file).exports;
    assert.ok(file.startsWith(root + path.sep));
    const module = {exports: {}}; cache.set(file, module);
    const local = spec => {
      if (Object.hasOwn(packages, spec)) return packages[spec];
      if (!spec.startsWith('.') && !spec.startsWith('@/')) return require(spec);
      return load(spec.startsWith('@/') ? spec.slice(2) : path.resolve(path.dirname(file), spec));
    };
    const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), {fileName: file,
      compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true}});
    vm.runInThisContext('(function(module,exports,require){' + compiled.outputText + '\n})', {filename: file})(module, module.exports, local);
    return module.exports;
  }
  const {uiMessage} = load('lib/i18n/interfaceMessage.ts');
  if (state.errorKind) state = {...state, error: uiMessage(state.errorKind === 'load'
    ? 'could_not_verify_the_identity_try_again' : 'could_not_switch_identity')};
  const Badge = load('src/features/v2-shell/components/V2IdentityBadge.tsx').default;
  return {html: renderToStaticMarkup(React.createElement(Badge, {userId: userA})), buttons};
}

test('header read errors do not claim missing identities or a switch failure, and Retry is wired read-only', () => {
  for (const language of ['et', 'en']) {
    let retries = 0, switches = 0;
    const state = {identities: [], activeIdentity: null, loading: false, switchingIdentityId: null,
      errorKind: 'load', error: null, retryIdentityCheck: () => {retries++;}, switchIdentity: () => {switches++;}};
    const {html, buttons} = renderBadge(state, language);
    assert.match(html, language === 'et' ? /Identiteedi kontroll ebaõnnestus/ : /Identity check failed/);
    assert.doesNotMatch(html, /Vali identiteet|Vali aktiivne identiteet|Choose identity|Choose active identity/);
    assert.doesNotMatch(html, /Identiteete ei leitud|No identities found|Kontol puudub aktiivne|This account has no active/);
    assert.doesNotMatch(html, /Identiteeti ei saanud vahetada|Could not switch identity/);
    const retry = buttons.find(button => button.children === (language === 'et' ? 'Kontrolli identiteeti uuesti' : 'Retry identity check'));
    assert.ok(retry); assert.equal(retry.disabled, false); retry.onClick();
    assert.equal(retries, 1); assert.equal(switches, 0);
  }
});

test('header keeps genuine empty-account and actual switch-failure presentations separate', () => {
  const base = {identities: [], activeIdentity: null, loading: false, switchingIdentityId: null,
    error: null, errorKind: null, retryIdentityCheck() {}, switchIdentity() {}};
  for (const language of ['et', 'en']) {
    const empty = renderBadge(base, language).html;
    assert.match(empty, language === 'et' ? /Identiteete ei leitud/ : /No identities found/);
    assert.doesNotMatch(empty, /Identiteedi kontroll ebaõnnestus|Identity check failed|Could not switch identity/);
    const failed = renderBadge({...base, identities: [identity()], errorKind: 'switch'}, language).html;
    assert.match(failed, language === 'et' ? /Identiteeti ei saanud vahetada/ : /Could not switch identity/);
    assert.doesNotMatch(failed, /Identiteedi kontroll ebaõnnestus|Identity check failed|No identities found|Identiteete ei leitud/);
  }
});
