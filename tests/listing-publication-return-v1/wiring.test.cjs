// Actual hook and session with deterministic effect scheduling, then actual JSX
// rendering. These tests do not claim a browser/React scheduling measurement.
const test = require('node:test'), assert = require('node:assert/strict');
const {hookHarness} = require('../discovery-scroll-v1/hook-harness.cjs');
const fs = require('node:fs'), path = require('node:path'), Module = require('node:module'), ts = require('typescript');
const uuid = n => `86000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const actor = {userId: uuid(1), identityId: uuid(2)}, requestKey = uuid(3), attempt = uuid(4);
const stamp = '2026-12-06T09:00:00.000000Z';
const receipt = {schema_version: 1, attempt_id: attempt, request_key: requestKey, actor_user_id: actor.userId,
  identity_id: actor.identityId, listing_id: '13', state: 'published', published_at: stamp, content_deleted: false, files_remaining: 0};
const journey = {schema_version: 3, intent_closed: false, receipt,
  snapshot: {schema_version: 2, attempt_id: attempt, request_key: requestKey, actor_user_id: actor.userId,
    identity_id: actor.identityId, state: 'published', created_at: stamp, expires_at: '2026-12-13T09:00:00.000000Z',
    payload: null, terms: {version: 1, transaction_kind: 'sale', rental_period: null}, slots: []}};

test('mount, leave and return use automatic read-only restoration; rerender does not start another check', async t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const saved = new Map([[`selqiro:v2:publication:1:${actor.userId}:${actor.identityId}`,
    JSON.stringify({version: 2, requestKey, dispatched: [], locationCommand: {action: 'keep'}})]]);
  const previous = Object.fromEntries(['localStorage', 'navigator'].map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  const previousOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL;
  let requests = 0, writes = 0, clears = 0;
  Object.defineProperty(globalThis, 'localStorage', {configurable: true, value: {
    getItem: key => saved.get(key) ?? null, setItem: (key, value) => {writes++; saved.set(key, value);}, removeItem: key => {clears++; saved.delete(key);}}});
  Object.defineProperty(globalThis, 'navigator', {configurable: true, value: {locks: {request: async (_key, _options, work) => work({})}}});
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://abcdefghijklmnopqrst.supabase.co';
  const overrides = {
    'src/entities/listing/model/listingRentalPolicy.json': require('../../src/entities/listing/model/listingRentalPolicy.json'),
    'src/entities/listing/model/listingPhotoPreparation.ts': {prepareListingPhoto: () => assert.fail('Restore prepared a photo')},
    'src/shared/config/v2Integration.ts': {v2IntegrationEnabled: () => true, publicationUploadOrigin: () => undefined},
    'src/shared/supabase/browserClient.ts': {supabaseBrowserClient: {auth: {
      onAuthStateChange: () => ({data: {subscription: {unsubscribe() {}}}})}}},
    'src/entities/listing/api/getListingActivityActor.ts': {getListingActivityActor: async () => ({...actor})},
    'src/entities/listing/api/publicationJourneyClient.ts': {
      publicationJourneyRequest: async (actualActor, action, body) => {
        assert.deepEqual(actualActor, actor); assert.equal(action, 'status'); assert.equal(body.requestKey, requestKey);
        if (++requests === 1) throw Error('outcome_unknown'); return structuredClone(journey);
      }, putPublicationPart: () => assert.fail('Restore sent photo bytes')},
    'src/features/v2-shell/model/identityEvents.ts': {identityChangePending: () => false,
      ACTIVE_IDENTITY_CHANGED_EVENT: 'changed', ACTIVE_IDENTITY_CHANGING_EVENT: 'changing', ACTIVE_IDENTITY_STORAGE_KEY: 'identity'},
  };
  let h, returned;
  try {
    h = hookHarness(overrides); const {useOrdinaryPublication} = h.load('src/features/listing-create/model/useOrdinaryPublication.ts');
    h.mount(() => useOrdinaryPublication(actor.userId)); await h.flush();
    assert.equal(h.current.view.phase, 'busy'); assert.equal(h.current.view.message, 'checkingSavedPublication');
    t.mock.timers.tick(250); await h.flush(); assert.equal(h.current.view.phase, 'published');
    assert.equal(h.current.contextReady, true); assert.equal(requests, 2);
    h.rerender(); await h.flush(); assert.equal(requests, 2); h.close(); h = null;
    returned = hookHarness(overrides); const second = returned.load('src/features/listing-create/model/useOrdinaryPublication.ts');
    returned.mount(() => second.useOrdinaryPublication(actor.userId)); await returned.flush();
    assert.equal(returned.current.view.phase, 'published'); assert.equal(returned.current.contextReady, true);
    assert.equal(requests, 2); assert.equal(writes, 1); assert.equal(clears, 0); assert.equal(saved.size, 1);
    assert.deepEqual(JSON.parse([...saved.values()][0]).terminal, {version: 1, ...actor, requestKey, receipt});
  } finally {
    h?.close(); returned?.close();
    for (const [k, descriptor] of Object.entries(previous)) {if (descriptor) Object.defineProperty(globalThis, k, descriptor); else delete globalThis[k];}
    if (previousOrigin === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL; else process.env.NEXT_PUBLIC_SUPABASE_URL = previousOrigin;
  }
});

test('returning status screen describes automatic checking, then shows Add next with no manual result button', () => {
  for (const extension of ['.ts', '.tsx']) require.extensions[extension] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true},
  }).outputText, filename);
  const {getCatalogTranslation} = require('../../lib/i18n/useTranslation.ts');
  const {React, jsxRuntime, renderToStaticMarkup} = require('../publication-followup-v1/client-render-runtime.cjs');
  const original = Module._load;
  let language = 'et', Action;
  Module._load = function(spec, parent, ...args) {
    if (spec === 'react') return React;
    if (spec === 'react/jsx-runtime') return jsxRuntime;
    if (spec === 'next/link') return {__esModule: true, default: 'a'};
    const resolved = spec.startsWith('.') ? path.resolve(path.dirname(parent.filename), spec) : spec;
    if (resolved.endsWith('/src/shared/i18n/V2LanguageProvider')) return {useV2Translation: catalog =>
      ({language, t: (key, params) => getCatalogTranslation(language, catalog, key, params)})};
    if (resolved.endsWith('/src/shared/supabase/browserClient')) return {supabaseBrowserClient: {}};
    return original.call(this, spec, parent, ...args);
  };
  try {Action = require('../../src/features/listing-create/components/OrdinaryPublicationAction.tsx').default;}
  finally {Module._load = original;}
  assert.equal(Module._load, original, 'Client renderer loader must be restored');
  const controller = {enabled: true, actor, contextReady: false, contextError: null, epoch: {current: 1},
    canAct: () => true, session: {current: null}, view: {phase: 'busy', message: 'checkingSavedPublication', snapshot: null, receipt: null}};
  const render = () => renderToStaticMarkup(React.createElement(Action, {controller, fields: {}, title: '', description: '', files: [],
    onNew() {}, onCaptureSubmission() {}, onSubmittingChange() {}}));
  for (const locale of ['et', 'en']) {
    language = locale; controller.contextReady = false;
    controller.view = {phase: 'busy', message: 'checkingSavedPublication', snapshot: null, receipt: null};
    const checking = render();
    assert.match(checking, locale === 'et' ? /Kontrollin eelmise kuulutuse avaldamist automaatselt/ : /Checking the previous listing/);
    assert.doesNotMatch(checking, /Kontrolli tulemust|Check result|Avaldamine on pooleli|Publication in progress|Hoia see leht avatuna|Keep this page open/);
    controller.contextReady = true; controller.view = {phase: 'published', message: 'published', snapshot: null, receipt};
    const published = render();
    assert.match(published, locale === 'et' ? /Lisa järgmine kuulutus/ : /Add another listing/);
    assert.doesNotMatch(published, /Kontrolli tulemust|Check result/); assert.match(published, /href="\/v2\/listing\/13"/);
  }
});
