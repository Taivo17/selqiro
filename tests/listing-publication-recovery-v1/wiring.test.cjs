// Actual hook/session and JSX with deterministic synthetic dependencies.
// These checks do not claim a live browser, phone or production measurement.
const test = require('node:test'), assert = require('node:assert/strict');
const {hookHarness} = require('../discovery-scroll-v1/hook-harness.cjs');
const fs = require('node:fs'), path = require('node:path'), Module = require('node:module'), ts = require('typescript');
const uuid = n => `87000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const actor = {userId: uuid(1), identityId: uuid(2)}, otherActor = {...actor, identityId: uuid(9)};
const requestKey = uuid(3), attempt = uuid(4), stamp = '2026-12-06T12:00:00.000000Z';
const key = a => `selqiro:v2:publication:1:${a.userId}:${a.identityId}`;
const receipt = {schema_version: 1, attempt_id: attempt, request_key: requestKey, actor_user_id: actor.userId,
  identity_id: actor.identityId, listing_id: '13', state: 'published', published_at: stamp, content_deleted: false, files_remaining: 0};
const journey = {schema_version: 3, intent_closed: false, receipt,
  snapshot: {schema_version: 2, attempt_id: attempt, request_key: requestKey, actor_user_id: actor.userId,
    identity_id: actor.identityId, state: 'published', created_at: stamp, expires_at: '2026-12-13T12:00:00.000000Z',
    payload: null, terms: {version: 1, transaction_kind: 'sale', rental_period: null}, slots: []}};

async function recoveryHarness(work, {journal = true} = {}) {
  const saved = new Map(journal ? [[key(actor), JSON.stringify({version: 2, requestKey, dispatched: [], locationCommand: {action: 'keep'}})]] : []);
  const originalJournal = saved.get(key(actor));
  const previous = Object.fromEntries(['localStorage', 'navigator'].map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  const previousOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL;
  let actualActor = actor, refuse = true, actorReads = 0, requests = [], writes = 0, clears = 0;
  Object.defineProperty(globalThis, 'localStorage', {configurable: true, value: {
    getItem: k => saved.get(k) ?? null, setItem: (k, value) => {writes++; saved.set(k, value);}, removeItem: k => {clears++; saved.delete(k);}}});
  Object.defineProperty(globalThis, 'navigator', {configurable: true, value: {locks: {request: async (_key, _options, callback) => callback({})}}});
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://abcdefghijklmnopqrst.supabase.co';
  const h = hookHarness({
    'src/entities/listing/model/listingRentalPolicy.json': require('../../src/entities/listing/model/listingRentalPolicy.json'),
    'src/entities/listing/model/listingPhotoPreparation.ts': {prepareListingPhoto: () => assert.fail('Read recovery prepared a photo')},
    'src/shared/config/v2Integration.ts': {v2IntegrationEnabled: () => true, publicationUploadOrigin: () => undefined},
    'src/shared/supabase/browserClient.ts': {supabaseBrowserClient: {auth: {
      onAuthStateChange: () => ({data: {subscription: {unsubscribe() {}}}})}}},
    'src/entities/listing/api/getListingActivityActor.ts': {getListingActivityActor: async () => {actorReads++; return {...actualActor};}},
    'src/entities/listing/api/publicationJourneyClient.ts': {
      publicationJourneyRequest: async (a, action, body) => {
        requests.push({actor: {...a}, action, body: structuredClone(body)});
        assert.equal(action, 'status');
        if (refuse) throw Error('context_changed');
        return structuredClone(journey);
      }, putPublicationPart: () => assert.fail('Read recovery uploaded bytes')},
    'src/features/v2-shell/model/identityEvents.ts': {identityChangePending: () => false,
      ACTIVE_IDENTITY_CHANGED_EVENT: 'changed', ACTIVE_IDENTITY_CHANGING_EVENT: 'changing', ACTIVE_IDENTITY_STORAGE_KEY: 'identity'},
  });
  try {
    const {useOrdinaryPublication} = h.load('src/features/listing-create/model/useOrdinaryPublication.ts');
    h.mount(() => useOrdinaryPublication(actor.userId)); await h.flush();
    await work({h, saved, requests, originalJournal, get actorReads() {return actorReads;},
      setActor(value) {actualActor = value;}, allow() {refuse = false;}});
    assert.equal(writes, journal ? 1 : 0); assert.equal(clears, 0);
    if (journal) assert.deepEqual(JSON.parse(saved.get(key(actor))), {...JSON.parse(originalJournal), terminal: {version: 1, ...actor, requestKey, receipt}});
    else assert.equal(saved.get(key(actor)), undefined);
  } finally {
    h.close();
    for (const [k, descriptor] of Object.entries(previous)) {if (descriptor) Object.defineProperty(globalThis, k, descriptor); else delete globalThis[k];}
    if (previousOrigin === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL; else process.env.NEXT_PUBLIC_SUPABASE_URL = previousOrigin;
  }
}

test('a refused status retires the captured actor and requires bounded identity verification without a repeat loop', async () => {
  await recoveryHarness(async x => {
    assert.equal(x.requests.length, 1); assert.equal(x.actorReads, 1);
    assert.equal(x.h.current.contextReady, false); assert.equal(x.h.current.canAct(actor), false);
    assert.equal(x.h.current.ownsForm(actor), false); assert.equal(x.h.current.session.current, null);
    assert.equal(x.h.current.contextError, 'publicationContextUnavailable');
    assert.equal(x.h.current.contextRecovery.code, 'context_refused');
    x.h.rerender(); await x.h.flush(); assert.equal(x.requests.length, 1);
    x.allow(); x.h.current.retryContext(); await x.h.flush();
    assert.equal(x.actorReads, 2); assert.equal(x.requests.length, 2);
    assert.equal(x.h.current.view.phase, 'published'); assert.equal(x.h.current.contextReady, true);
    assert.equal(x.h.current.contextError, null); assert.equal(x.h.current.contextNotice, null);
    assert.equal(x.h.current.canAct(actor), true);
  });
});

test('identity verification never rebinds an old pending journal to the newly active identity', async () => {
  await recoveryHarness(async x => {
    x.setActor(otherActor); x.allow(); x.h.current.retryContext(); await x.h.flush();
    assert.equal(x.actorReads, 2); assert.equal(x.requests.length, 1);
    assert.deepEqual(x.h.current.actor, otherActor); assert.equal(x.h.current.view.phase, 'editing');
    assert.equal(x.h.current.canAct(actor), false); assert.equal(x.h.current.canAct(otherActor), true);
    assert.equal(x.h.current.contextNotice, 'previousIdentityPublication');
    assert.equal(x.saved.has(key(otherActor)), false);
    x.setActor(actor); x.h.replayEffects(); await x.h.flush();
    assert.deepEqual(x.h.current.actor, actor); assert.equal(x.h.current.contextNotice, null);
    assert.equal(x.h.current.view.phase, 'published');
  });
});

test('a prefill context refusal without a publication journal does not claim an older saved attempt', async () => {
  await recoveryHarness(async x => {
    assert.equal(x.requests.length, 0); assert.equal(x.h.current.contextReady, true);
    x.h.current.rejectContext(actor); await x.h.flush();
    assert.equal(x.h.current.contextReady, false);
    x.setActor(otherActor); x.allow(); x.h.current.retryContext(); await x.h.flush();
    assert.deepEqual(x.h.current.actor, otherActor); assert.equal(x.h.current.contextNotice, null);
    assert.equal(x.h.current.view.phase, 'editing'); assert.equal(x.requests.length, 0);
  }, {journal: false});
});

test('manual result reading uses checking copy and safe error details in both supported languages', () => {
  for (const extension of ['.ts', '.tsx']) require.extensions[extension] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true},
  }).outputText, filename);
  const {getCatalogTranslation} = require('../../lib/i18n/useTranslation.ts');
  const {React, jsxRuntime, renderToStaticMarkup} = require('../publication-followup-v1/client-render-runtime.cjs');
  const original = Module._load; let language = 'et', Action;
  Module._load = function(spec, parent, ...args) {
    if (spec === 'react') return React;
    if (spec === 'react/jsx-runtime') return jsxRuntime;
    if (spec === 'next/link') return {__esModule: true, default: 'a'};
    const resolved = spec.startsWith('.') ? path.resolve(path.dirname(parent.filename), spec) : spec;
    if (resolved.endsWith('/src/shared/i18n/V2LanguageProvider')) return {useV2Translation: catalog =>
      ({language, t: (k, params) => getCatalogTranslation(language, catalog, k, params)})};
    if (resolved.endsWith('/src/shared/supabase/browserClient')) return {supabaseBrowserClient: {}};
    return original.call(this, spec, parent, ...args);
  };
  try {Action = require('../../src/features/listing-create/components/OrdinaryPublicationAction.tsx').default;}
  finally {Module._load = original;}
  assert.equal(Module._load, original, 'Client renderer loader must be restored');
  const controller = {enabled: true, actor, contextReady: true, contextError: null, epoch: {current: 1},
    canAct: () => true, session: {current: null}, view: {phase: 'busy', message: 'checkingPublication', snapshot: null, receipt: null}};
  const render = () => renderToStaticMarkup(React.createElement(Action, {controller, fields: {}, title: '', description: '', files: [],
    onNew() {}, onCaptureSubmission() {}, onSubmittingChange() {}}));
  for (const locale of ['et', 'en']) {
    language = locale; controller.view = {phase: 'busy', message: 'checkingPublication', snapshot: null, receipt: null};
    const reading = render();
    assert.match(reading, locale === 'et' ? /Kontrollin avaldamise seisu/ : /Checking publication status/);
    assert.doesNotMatch(reading, /Avaldamine on pooleli|Publication in progress|Hoia see leht avatuna|Keep this page open/);
    controller.view = {phase: 'unknown', message: 'publicationAttemptNotFound', snapshot: null, receipt: null,
      recovery: {code: 'attempt_not_found', stage: 'status', ignoredPrivateText: 'synthetic-private-draft-text'}};
    const failed = render();
    assert.match(failed, locale === 'et' ? /Server ei leidnud selle avaldamiskatse seisu/ : /The server did not find a status/);
    assert.match(failed, /attempt_not_found/); assert.match(failed, /selqiro-publication-recovery-v1/);
    assert.doesNotMatch(failed, /synthetic-private-draft-text|ignoredPrivateText/);
    assert.doesNotMatch(failed, /Lisa järgmine kuulutus|Add another listing/);
  }
});
