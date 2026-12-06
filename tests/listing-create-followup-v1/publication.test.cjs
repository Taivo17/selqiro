// Actual ordinary session and strict wire parsers; synthetic transport only.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), crypto = require('node:crypto'), ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {OrdinaryPublicationSession} = require('../../src/features/listing-create/model/ordinaryPublicationSession.ts');
const uuid = n => `81000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const actor = {userId: uuid(1), identityId: uuid(2)}, REQUEST = uuid(3), ATTEMPT = uuid(4);
const STAMP = '2026-12-05T17:00:00.000000Z';
const sale = {version: 1, transaction_kind: 'sale', rental_period: null};
const copy = value => structuredClone(value);
const deferred = () => {let resolve, reject; const promise = new Promise((a, b) => {resolve = a; reject = b;}); return {promise, resolve, reject};};
const flush = async () => {for (let i = 0; i < 12; i++) await Promise.resolve();};
const listing = () => ({basics: {title: 'Completion evidence', description: 'A committed listing is read by its original intent.', condition: 'used'},
  price: {kind: 'fixed', amount: '123.4', currency: 'EUR'}, category_path: ['electronics', 'computers'],
  location: {country: 'Eesti', city: 'Paide', latitude: null, longitude: null},
  attributes: {manufacturer: '', part_number: '', oem_number: '', vehicle_brand: '', vehicle_model: '', vehicle_year: '', engine: ''},
  details: {}, language: 'et'});
function fixture(options = {}) {
  const f = {journal: null, requests: [], puts: 0, writes: [], clears: 0, seen: [], committed: false, snapshot: null};
  f.receipt = () => ({schema_version: 1, attempt_id: ATTEMPT, request_key: REQUEST, actor_user_id: actor.userId,
    identity_id: actor.identityId, listing_id: '9007199254740993', state: 'published', published_at: STAMP,
    content_deleted: false, files_remaining: 0});
  f.journey = (state = f.committed ? 'published' : 'open') => ({schema_version: 3,
    snapshot: {...copy(f.snapshot), state, ...(state === 'open' ? {} : {payload: null})},
    receipt: state === 'published' ? f.receipt() : null, intent_closed: ['cancelled', 'expired'].includes(state)});
  const deps = {actor, projectOrigin: 'https://abcdefghijklmnopqrst.supabase.co',
    readJournal: () => copy(f.journal), writeJournal: j => {f.journal = copy(j); f.writes.push(copy(j));},
    clearJournal: () => {f.clears++; f.journal = null;}, withLock: async work => work(),
    uuid: () => REQUEST, digest: async blob => crypto.createHash('sha256').update(Buffer.from(await blob.arrayBuffer())).digest('hex'),
    putPart: async () => {f.puts++; throw Error('Unexpected image byte dispatch');},
    request: async (action, body, signal) => {
      f.requests.push({action, body: copy(body), signal});
      if (options.request) {const result = await options.request(action, body, signal, f); if (result !== undefined) return result;}
      if (action === 'prepare-with-terms') {
        f.snapshot = {schema_version: 2, attempt_id: ATTEMPT, request_key: REQUEST, actor_user_id: actor.userId,
          identity_id: actor.identityId, state: 'open', created_at: STAMP, expires_at: '2026-12-12T17:00:00.000000Z',
          payload: {version: 1, ...copy(body.listing)}, terms: copy(body.terms), slots: body.images.map((image, ordinal) =>
            ({slot_id: uuid(10 + ordinal), ordinal, client_file_id: image.client_file_id,
              expected_bytes: image.byte_length, expected_sha256: image.sha256}))};
        return copy(f.snapshot);
      }
      if (action === 'publish') {f.committed = true; return {...f.receipt(), replayed: false};}
      if (action === 'status') return f.journey();
      throw Error('Unexpected action: ' + action);
    }};
  f.session = new OrdinaryPublicationSession(deps);
  f.session.subscribe(view => f.seen.push(view));
  f.start = (files = []) => f.session.start(listing(), files, sale);
  return f;
}
const actions = f => f.requests.map(r => r.action);
function kept(f) {
  const terminal = ['published', 'closed'].includes(f.session.view.phase);
  assert.equal(f.writes.length, terminal ? 2 : 1);
  if (terminal) {
    const confirmed = f.session.view.receipt ? {...f.session.view.receipt} : null;
    if (confirmed) delete confirmed.replayed;
    assert.deepEqual(f.journal, {...f.writes[0], terminal: {version: 1, ...actor, requestKey: REQUEST, receipt: confirmed}});
  } else assert.deepEqual(f.journal, f.writes[0]);
  assert.equal(f.clears, 0); assert.equal(f.puts, 0);
  assert.equal(f.requests.filter(r => r.action === 'prepare-with-terms').length, 1);
  assert.equal(f.requests.filter(r => r.action === 'publish').length, 1);
}
const lostPublish = (action, _body, _signal, f) => {
  if (action === 'publish') {f.committed = true; throw Error('outcome_unknown');}
};

test('known valid final receipt displays published without any extra status read', async () => {
  const f = fixture(); await f.start();
  assert.equal(f.session.view.phase, 'published'); assert.deepEqual(actions(f), ['prepare-with-terms', 'publish']); kept(f);
});
test('lost final reply reads the same durable receipt once and confirms publication without another server write', async () => {
  const f = fixture({request: lostPublish}); await f.start();
  assert.equal(f.session.view.phase, 'published'); assert.equal(f.session.view.receipt.listing_id, '9007199254740993');
  assert.deepEqual(actions(f), ['prepare-with-terms', 'publish', 'status']);
  assert.deepEqual(f.requests.at(-1).body, {expectedUserId: actor.userId, expectedIdentityId: actor.identityId, requestKey: REQUEST});
  assert(!f.seen.some(v => v.phase === 'unknown')); kept(f);
});
test('unusable final receipt is reconciled through the same strict status contract', async () => {
  const f = fixture({request: (action, _body, _signal, f) => {
    if (action === 'publish') {f.committed = true; return {...f.receipt(), replayed: false, unexpected: true};}
  }}); await f.start();
  assert.equal(f.session.view.phase, 'published'); assert.deepEqual(actions(f), ['prepare-with-terms', 'publish', 'status']); kept(f);
});
for (const state of ['open', 'absent']) test(`read without final receipt (${state}) remains uncertain and never resumes automatically`, async () => {
  const f = fixture({request: (action, body, signal, f) => {
    if (action === 'status') return state === 'absent' ? {schema_version: 3, snapshot: null, receipt: null, intent_closed: false} : f.journey('open');
    return lostPublish(action, body, signal, f);
  }}); await f.start();
  assert.equal(f.session.view.phase, 'unknown'); assert.equal(f.session.view.receipt, null);
  assert.deepEqual(actions(f), ['prepare-with-terms', 'publish', 'status']); kept(f);
});
for (const state of ['cancelled', 'expired']) test(`matching authoritative ${state} attempt becomes closed`, async () => {
  const f = fixture({request: (action, body, signal, f) => action === 'status' ? f.journey(state) : lostPublish(action, body, signal, f)});
  await f.start(); assert.equal(f.session.view.phase, 'closed'); assert.equal(f.session.view.message, 'attemptClosed'); kept(f);
});
test('matching deleted content receipt is shown as removed, never as published', async () => {
  const f = fixture({request: (action, body, signal, f) => {
    if (action === 'status') return {...f.journey('deleted'), receipt: {...f.receipt(), state: 'deleting', content_deleted: true, files_remaining: 1}};
    return lostPublish(action, body, signal, f);
  }}); await f.start(); assert.equal(f.session.view.phase, 'closed'); assert.equal(f.session.view.message, 'listingRemoved'); kept(f);
});
for (const [name, mutate] of [
  ['different actor', r => {r.snapshot.actor_user_id = r.receipt.actor_user_id = uuid(80);}],
  ['different identity', r => {r.snapshot.identity_id = r.receipt.identity_id = uuid(80);}],
  ['different request', r => {r.snapshot.request_key = r.receipt.request_key = uuid(80);}],
  ['different internally coherent attempt', r => {r.snapshot.attempt_id = r.receipt.attempt_id = uuid(80);}],
  ['unsupported schema', r => {r.schema_version = 2;}],
  ['unexpected field', r => {r.extra = true;}],
  ['published state without receipt', r => {r.receipt = null;}],
  ['open snapshot with closed intent', r => {r.snapshot.state = 'open'; r.snapshot.payload = {version: 1, ...listing()}; r.receipt = null; r.intent_closed = true;}],
]) test(`reconciliation refuses ${name} without accepting a terminal result`, async () => {
  const f = fixture({request: (action, body, signal, f) => {
    if (action === 'status') {const result = f.journey(); mutate(result); return result;}
    return lostPublish(action, body, signal, f);
  }}); await f.start(); assert.equal(f.session.view.phase, 'unknown'); assert.equal(f.session.view.receipt, null);
  assert.deepEqual(actions(f), ['prepare-with-terms', 'publish', 'status']); kept(f);
});
test('failed reconciliation remains unknown after exactly one read', async () => {
  const f = fixture({request: (action, body, signal, f) => {
    if (action === 'status') throw Error('read_unavailable');
    return lostPublish(action, body, signal, f);
  }}); await f.start(); assert.equal(f.session.view.phase, 'unknown'); kept(f);
  assert.deepEqual(actions(f), ['prepare-with-terms', 'publish', 'status']);
});
test('the reconciliation deadline aborts its read and ignores a late successful reply', async t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const entered = deferred(), read = deferred(); let readSignal;
  const f = fixture({request: (action, body, signal, f) => {
    if (action === 'status') {readSignal = signal; entered.resolve(); return read.promise;}
    return lostPublish(action, body, signal, f);
  }}); const running = f.start(); await entered.promise;
  assert.equal(f.session.view.phase, 'busy'); assert.equal(f.session.view.message, 'checkingPublication');
  t.mock.timers.tick(8000); await running;
  assert.equal(readSignal.aborted, true); assert.equal(f.session.view.phase, 'unknown');
  const state = f.session.view, changes = f.seen.length;
  read.resolve(f.journey()); await flush();
  assert.equal(f.session.view, state); assert.equal(f.seen.length, changes); kept(f);
});
for (const stage of ['publish', 'status']) test(`actor invalidation during ${stage} prevents late receipt display and follow-on work`, async () => {
  const entered = deferred(), reply = deferred();
  const f = fixture({request: (action, body, signal, f) => {
    if (action === stage) {entered.resolve(); return reply.promise;}
    return lostPublish(action, body, signal, f);
  }}); const running = f.start(); await entered.promise;
  const state = f.session.view, changes = f.seen.length, requestCount = f.requests.length;
  f.session.invalidate(); reply.resolve(stage === 'publish' ? {...f.receipt(), replayed: false} : f.journey()); await running; await flush();
  assert.equal(f.session.view, state); assert.equal(f.seen.length, changes); assert.equal(f.requests.length, requestCount); kept(f);
});
test('an explicit authentication/context refusal does not trigger a new status request', async () => {
  const f = fixture({request: action => {if (action === 'publish') throw Error('context_changed');}});
  await f.start(); assert.equal(f.session.view.phase, 'unknown');
  assert.deepEqual(actions(f), ['prepare-with-terms', 'publish']); kept(f);
});
test('pre-publication image failure does not run final reconciliation or publication', async () => {
  const f = fixture({request: action => {if (action === 'image-prepare') throw Error('outcome_unknown');}});
  await f.start([new Blob(['Synthetic selected photo'])]);
  assert.equal(f.session.view.phase, 'unknown'); assert.deepEqual(actions(f), ['prepare-with-terms', 'image-prepare']);
  assert.equal(f.clears, 0); assert.equal(f.puts, 0); assert.deepEqual(f.journal, f.writes[0]);
});
test('manual inspection of unresolved publication reads only and exposes an open attempt for explicit continuation', async () => {
  const f = fixture({request: (action, body, signal, f) => {
    if (action === 'status') return f.journey('open');
    return lostPublish(action, body, signal, f);
  }}); await f.start(); assert.equal(f.session.view.phase, 'unknown');
  const before = f.requests.length; await f.session.inspect();
  assert.equal(f.session.view.phase, 'resume'); assert.deepEqual(actions(f).slice(before), ['status']); kept(f);
});

// Render the real action component. The JSX observer also retains its real
// button callback so the read-only click is checked without a browser or Auth.
const path = require('node:path'), Module = require('node:module');
const {React, jsxRuntime, renderToStaticMarkup} = require('../publication-followup-v1/client-render-runtime.cjs');
const {getCatalogTranslation} = require('../../lib/i18n/useTranslation.ts');
let language = 'et', renderedButtons = [], activeHooks = null, policyRead = null;
require.extensions['.tsx'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
    jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true},
}).outputText, filename);
const originalLoad = Module._load;
Module._load = function(spec, parent, ...args) {
  const resolved = spec.startsWith('.') ? path.resolve(path.dirname(parent.filename), spec) : spec;
  if (spec === 'react' && parent.filename.endsWith('/OrdinaryPublicationAction.tsx')) return {...React,
    useState: initial => activeHooks ? activeHooks.useState(initial) : React.useState(initial),
    useRef: initial => activeHooks ? activeHooks.useRef(initial) : React.useRef(initial),
    useEffect: (setup, deps) => activeHooks ? activeHooks.useEffect(setup, deps) : React.useEffect(setup, deps)};
  if (spec === 'react') return React;
  if (spec === 'next/link') return {__esModule: true, default: 'a'};
  if (resolved.endsWith('/src/entities/publication-policy/api/getMyRequiredPublicationPolicyStatus')) return {
    getMyRequiredPublicationPolicyStatus: () => {assert(policyRead, 'Unexpected policy read'); return policyRead();}};
  if (resolved.endsWith('/src/shared/supabase/browserClient')) return {supabaseBrowserClient:
    new Proxy({}, {get() {throw Error('Result check must not read or accept publication policies');}})};
  if (resolved.endsWith('/src/shared/i18n/V2LanguageProvider')) return {useV2Translation: catalog =>
    ({language, t: (key, params) => getCatalogTranslation(language, catalog, key, params)})};
  if (resolved.endsWith('/src/shared/config/v2Integration')) return {v2IntegrationEnabled: () => true};
  const loaded = spec === 'react/jsx-runtime' ? jsxRuntime : originalLoad.call(this, spec, parent, ...args);
  if (spec === 'react/jsx-runtime') return {...loaded,
    jsx: (type, props, ...tail) => {if (type === 'button') renderedButtons.push(props); return loaded.jsx(type, props, ...tail);},
    jsxs: (type, props, ...tail) => {if (type === 'button') renderedButtons.push(props); return loaded.jsxs(type, props, ...tail);}};
  return loaded;
};
let Action;
try {Action = require('../../src/features/listing-create/components/OrdinaryPublicationAction.tsx').default;}
finally {Module._load = originalLoad;}
assert.equal(Module._load, originalLoad, 'Client renderer loader must be restored');
function renderAction(extra = {}) {
  renderedButtons = [];
  const observed = {reads: 0, submitting: []};
  const controller = {enabled: true, actor, contextReady: true, contextError: null,
    epoch: {current: 1}, canAct: () => true,
    session: {current: {inspect: async () => {observed.reads++;}, resume: () => assert.fail('Read click resumed publication'),
      start: () => assert.fail('Read click started publication')}},
    view: {phase: 'unknown', message: 'outcomeUnknown', snapshot: null, receipt: null}, ...extra};
  const html = renderToStaticMarkup(React.createElement(Action, {controller, fields: {}, title: '', description: '', files: [],
    onNew: () => assert.fail('Read click reset the journal'), onCaptureSubmission: () => assert.fail('Read click captured a new intent'),
    onSubmittingChange: value => observed.submitting.push(value)}));
  return {html, observed, controller, buttons: [...renderedButtons]};
}
test('uncertain-state button checks only the existing result without loaded or accepted publication policies', async () => {
  for (const [locale, label] of [['et', 'Kontrolli tulemust'], ['en', 'Check result']]) {
    language = locale;
    const r = renderAction(), button = r.buttons.find(b => b.children === label);
    assert(button); assert.equal(button.disabled, false);
    button.onClick(); button.onClick(); // Same rendered callback cannot dispatch twice.
    assert.equal(r.observed.reads, 1); await flush();
    assert.deepEqual(r.observed.submitting, [true, false]);
    assert.doesNotMatch(r.html, locale === 'et' ? />Kontrolli ja jätka</ : />Check and continue</);
  }
});
test('read-only result action remains fenced by current actor and context readiness', async () => {
  language = 'et';
  for (const extra of [{contextReady: false}, {contextError: 'identityUnavailable'}, {canAct: () => false}]) {
    const r = renderAction(extra), button = r.buttons.find(b => b.children === 'Kontrolli tulemust');
    assert(button); if ('canAct' in extra) assert.equal(button.disabled, false); else assert.equal(button.disabled, true);
    button.onClick(); await flush(); assert.equal(r.observed.reads, 0); assert.deepEqual(r.observed.submitting, []);
  }
});
test('confirmed publication shows its receipt links; open attempt still has the explicit policy-gated continue action', () => {
  language = 'et'; const f = fixture();
  const published = renderAction({view: {phase: 'published', message: 'published', snapshot: null, receipt: f.receipt()}});
  assert.match(published.html, /Kuulutus on avaldatud\./); assert.match(published.html, /href="\/v2\/listing\/9007199254740993"/);
  assert.match(published.html, /href="\/v2\/my-area"/); assert(!published.buttons.some(b => b.children === 'Kontrolli tulemust'));
  const open = renderAction({view: {phase: 'resume', message: 'attemptFound', snapshot: null, receipt: null}});
  const continueButton = open.buttons.find(b => b.children === 'Kontrolli ja jätka');
  assert(continueButton); assert.equal(continueButton.disabled, true); assert.equal(open.observed.reads, 0);
});

// Deterministic hook/effect scheduler for the real component body. It deliberately
// settles the pending policy effect after the result callback has confirmed the
// receipt. This is asynchronous state-branch evidence, not a browser/React timing claim.
function actionLifecycle(terminalPhase = 'published') {
  const cells = [], effects = [], pending = deferred(); let cursor = 0, policyReads = 0;
  const hooks = {
    useState(initial) {
      const i = cursor++; if (!cells[i]) cells[i] = {value: typeof initial === 'function' ? initial() : initial};
      const cell = cells[i]; return [cell.value, value => {cell.value = typeof value === 'function' ? value(cell.value) : value;}];
    },
    useRef(initial) {const i = cursor++; if (!cells[i]) cells[i] = {ref: {current: initial}}; return cells[i].ref;},
    useEffect(setup, deps) {
      const i = cursor++, previous = cells[i];
      if (previous?.deps && deps.length === previous.deps.length && deps.every((v, n) => Object.is(v, previous.deps[n]))) return;
      const cell = {deps}; cells[i] = cell;
      effects.push(() => {previous?.cleanup?.(); cell.cleanup = setup();});
    },
  };
  const controller = {enabled: true, actor, contextReady: true, contextError: null,
    epoch: {current: 1}, canAct: () => true,
    view: {phase: 'unknown', message: 'outcomeUnknown', snapshot: null, receipt: null},
    session: {current: {inspect: async () => {controller.view = {phase: terminalPhase,
      message: terminalPhase === 'published' ? 'published' : 'attemptClosed', snapshot: null,
      receipt: terminalPhase === 'published' ? fixture().receipt() : null};}}}};
  const props = {controller, fields: {}, title: '', description: '', files: [], onNew() {},
    onCaptureSubmission: () => assert.fail('Result read must not create another intent'), onSubmittingChange() {}};
  policyRead = () => {policyReads++; return pending.promise;};
  return {controller, pending,
    render() {
      cursor = 0; activeHooks = hooks; renderedButtons = [];
      let html;
      try {html = renderToStaticMarkup(React.createElement(Action, props));} finally {activeHooks = null;}
      while (effects.length) effects.shift()();
      return {html, status: html.match(/<p role="status" aria-live="polite"[^>]*>(.*?)<\/p>/s)?.[1], buttons: [...renderedButtons]};
    },
    reads: () => policyReads,
    close() {for (const cell of cells) cell?.cleanup?.(); pending.resolve([]); policyRead = null; activeHooks = null;},
  };
}
for (const phase of ['published', 'closed']) test(`late policy failure cannot mask authoritative ${phase} result or its later reset error`, async () => {
  language = 'et'; const f = actionLifecycle(phase);
  try {
    f.render(); const loading = f.render(); assert.equal(f.reads(), 1);
    assert.match(loading.html, /Laadin avaldamistingimusi/);
    loading.buttons.find(b => b.children === 'Kontrolli tulemust').onClick(); await flush();
    const confirmed = f.render();
    assert.equal(confirmed.status, phase === 'published' ? 'Kuulutus on avaldatud.'
      : 'Avaldamiskatse on suletud. Piltide koristamise tulemus jääb serveris alles.');
    f.pending.reject(Error('Late policy transport failure')); await flush();
    const late = f.render(); assert.equal(late.status, confirmed.status); assert.equal(f.reads(), 1);
    assert.doesNotMatch(late.html, /Avaldamistingimusi ei saanud laadida/);
    f.controller.view = {...f.controller.view, message: 'nextListingFailed'};
    assert.match(f.render().status, /^Uut kuulutust ei saanud veel alustada\./);
    f.controller.contextError = 'identityUnavailable';
    assert.match(f.render().status, /^Aktiivset identiteeti või avaldamise taastamise võtmeid ei saanud kontrollida\./);
  } finally {f.close();}
});
test('policy read failure remains visible while publication has no terminal confirmation', async () => {
  language = 'et'; const f = actionLifecycle();
  try {
    f.render(); f.pending.reject(Error('Policy read failed before result check')); await flush();
    assert.match(f.render().status, /^Avaldamistingimusi ei saanud laadida\./);
    assert.equal(f.controller.view.phase, 'unknown'); assert.equal(f.reads(), 1);
  } finally {f.close();}
});
