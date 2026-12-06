// Actual session, journal and strict wire parsers; synthetic transport/locks.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {OrdinaryPublicationSession} = require('../../src/features/listing-create/model/ordinaryPublicationSession.ts');
const uuid = n => `85000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const actor = {userId: uuid(1), identityId: uuid(2)}, REQUEST = uuid(3), ATTEMPT = uuid(4);
const STAMP = '2026-12-06T09:00:00.000000Z';
const clone = value => structuredClone(value);
const deferred = () => {let resolve, reject; const promise = new Promise((a, b) => {resolve = a; reject = b;}); return {promise, resolve, reject};};
const flush = async () => {for (let i = 0; i < 30; i++) await Promise.resolve();};
const listing = () => ({basics: {title: 'Return after publication', description: 'The result belongs to this exact actor and request.', condition: 'used'},
  price: {kind: 'fixed', amount: '20', currency: 'EUR'}, category_path: ['electronics', 'computers'],
  location: {country: 'Eesti', city: 'Paide', latitude: null, longitude: null},
  attributes: {manufacturer: '', part_number: '', oem_number: '', vehicle_brand: '', vehicle_model: '', vehicle_year: '', engine: ''},
  details: {}, language: 'et'});
function fixture() {
  const f = {journal: {version: 2, requestKey: REQUEST, dispatched: [], locationCommand: {action: 'keep'}},
    requests: [], locks: 0, writes: 0, clears: 0, status: null, lock: null, views: []};
  f.receipt = () => ({schema_version: 1, attempt_id: ATTEMPT, request_key: REQUEST, actor_user_id: actor.userId,
    identity_id: actor.identityId, listing_id: '9007199254740993', state: 'published', published_at: STAMP,
    content_deleted: false, files_remaining: 0});
  f.snapshot = state => ({schema_version: 2, attempt_id: ATTEMPT, request_key: REQUEST,
    actor_user_id: actor.userId, identity_id: actor.identityId, state, created_at: STAMP,
    expires_at: '2026-12-13T09:00:00.000000Z', payload: state === 'open' ? {version: 1, ...listing()} : null,
    terms: {version: 1, transaction_kind: 'sale', rental_period: null}, slots: []});
  f.journey = (state = 'published') => ({schema_version: 3, snapshot: f.snapshot(state),
    receipt: state === 'published' ? f.receipt() : null, intent_closed: ['cancelled', 'expired'].includes(state)});
  f.deps = {actor, projectOrigin: 'https://abcdefghijklmnopqrst.supabase.co',
    readJournal: () => clone(f.journal), writeJournal: j => {f.writes++; f.journal = clone(j);},
    clearJournal: () => {f.clears++; f.journal = null;},
    withLock: async work => {f.locks++; return f.lock ? f.lock(work) : work();},
    uuid: () => REQUEST, digest: async () => assert.fail('Restore hashed image bytes'),
    putPart: async () => assert.fail('Restore uploaded image bytes'),
    request: async (action, body, signal) => {
      f.requests.push({action, body: clone(body), signal});
      if (action === 'status') return f.status ? f.status(signal) : f.journey();
      if (action === 'prepare-with-terms') return f.snapshot('open');
      if (action === 'publish') return {...f.receipt(), replayed: false};
      assert.fail('Unexpected action ' + action);
    }};
  f.open = () => {const s = new OrdinaryPublicationSession(f.deps); s.subscribe(view => f.views.push(view)); return s;};
  return f;
}
const actions = f => f.requests.map(r => r.action);
function readsOnly(f, count = 1) {
  assert.deepEqual(actions(f), Array(count).fill('status'));
  // A verified terminal read may record its local observation, never a remote
  // preparation, upload, publish or cancellation command.
  assert.equal(f.writes, f.journal?.terminal ? 1 : 0); assert.equal(f.clears, 0);
  for (const r of f.requests) assert.deepEqual(r.body,
    {expectedUserId: actor.userId, expectedIdentityId: actor.identityId, requestKey: REQUEST});
}
async function retry(t, work) {await flush(); t.mock.timers.tick(250); await work;}

test('completed publication survives leaving and returning without a result button or another publication', async () => {
  const f = fixture(); f.journal = null;
  const first = f.open();
  await first.start(listing(), [], {version: 1, transaction_kind: 'sale', rental_period: null});
  assert.equal(first.view.phase, 'published'); first.invalidate();
  const journal = clone(f.journal), before = f.requests.length, writes = f.writes;
  const returned = f.open(); await returned.inspect({automatic: true});
  assert.equal(returned.view.phase, 'published'); assert.equal(returned.view.receipt.listing_id, '9007199254740993');
  assert.deepEqual(actions(f).slice(before), []); assert.deepEqual(f.journal, journal);
  assert.equal(f.writes, writes); assert.equal(f.clears, 0);
  assert.equal(actions(f).filter(a => a === 'publish').length, 1);
});
test('return automatically recovers one transient status failure without displaying an uncertain interlude', async t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const f = fixture(), journal = clone(f.journal), s = f.open(); let reads = 0;
  f.status = async () => {if (++reads === 1) throw Error('outcome_unknown'); return f.journey();};
  const work = s.inspect({automatic: true}); await flush();
  assert.equal(s.view.phase, 'busy'); assert.equal(s.view.message, 'checkingSavedPublication');
  assert(!f.views.some(v => v.phase === 'unknown'));
  await retry(t, work);
  assert.equal(s.view.phase, 'published'); assert(!f.views.some(v => v.phase === 'unknown'));
  readsOnly(f, 2); const {terminal, ...retained} = f.journal; assert.deepEqual(retained, journal);
  assert.deepEqual(terminal, {version: 1, ...actor, requestKey: REQUEST, receipt: f.receipt()});
});
test('transport-level network uncertainty also receives only one automatic retry', async t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const f = fixture(), s = f.open(); let reads = 0;
  f.status = async () => {if (++reads === 1) throw Error('private_upload_outcome_unknown'); return f.journey();};
  const work = s.inspect({automatic: true}); await retry(t, work);
  assert.equal(s.view.phase, 'published'); readsOnly(f, 2);
});
test('persistent failure stops after two reads and leaves the saved attempt for a manual retry', async t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const f = fixture(), journal = clone(f.journal), s = f.open();
  f.status = async () => {throw Error('outcome_unknown');};
  const work = s.inspect({automatic: true}); await retry(t, work);
  assert.equal(s.view.phase, 'unknown'); assert.equal(s.view.message, 'publicationRestoreFailed');
  readsOnly(f, 2); assert.deepEqual(f.journal, journal);
  t.mock.timers.tick(100000); await flush(); readsOnly(f, 2);
  f.status = null; await s.inspect(); assert.equal(s.view.phase, 'published'); readsOnly(f, 3);
});
test('the previous manual inspection remains a single read and does not silently start a retry loop', async () => {
  const f = fixture(), s = f.open(); f.status = async () => {throw Error('outcome_unknown');};
  await s.inspect(); assert.equal(s.view.phase, 'unknown'); readsOnly(f);
});
for (const state of ['open', 'cancelled', 'expired']) test(`authoritative ${state} stops automatic recovery without retry or continuation`, async () => {
  const f = fixture(), s = f.open(); f.status = async () => f.journey(state);
  await s.inspect({automatic: true}); assert.equal(s.view.phase, state === 'open' ? 'resume' : 'closed'); readsOnly(f);
});
for (const [name, status] of [
  ['different actor', f => ({...f.journey(), snapshot: {...f.snapshot('published'), actor_user_id: uuid(8)}})],
  ['different request', f => ({...f.journey(), snapshot: {...f.snapshot('published'), request_key: uuid(8)}})],
  ['malformed envelope', () => ({schema_version: 3, unexpected: true})],
]) test(`${name} is rejected after one read without trusting a terminal result`, async () => {
  const f = fixture(), s = f.open(); f.status = async () => status(f);
  await s.inspect({automatic: true}); assert.equal(s.view.phase, 'unknown'); assert.equal(s.view.receipt, null); readsOnly(f);
});
test('authentication/context refusal is not automatically retried', async () => {
  const f = fixture(), s = f.open(); f.status = async () => {throw Error('context_changed');};
  await s.inspect({automatic: true}); assert.equal(s.view.phase, 'unknown'); readsOnly(f);
});
test('a brief lock collision is retried once before reading; persistent lock ownership never causes another write', async t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const f = fixture(), s = f.open();
  f.lock = async work => {if (f.locks === 1) throw Error('busy_elsewhere'); return work();};
  const work = s.inspect({automatic: true}); await retry(t, work);
  assert.equal(s.view.phase, 'published'); assert.equal(f.locks, 2); readsOnly(f);
  delete f.journal.terminal; f.writes = 0;
  const next = f.open(); f.lock = async () => {throw Error('busy_elsewhere');};
  const blocked = next.inspect({automatic: true}); await retry(t, blocked);
  assert.equal(next.view.phase, 'unknown'); assert.equal(next.view.message, 'busyElsewhere');
  assert.equal(f.locks, 4); readsOnly(f);
});
test('missing browser locks fail without retrying or bypassing the journal lock', async () => {
  const f = fixture(), s = f.open(); f.lock = async () => {throw Error('lock_unavailable');};
  await s.inspect({automatic: true}); assert.equal(s.view.message, 'publicationLockUnavailable');
  assert.equal(f.locks, 1); readsOnly(f, 0);
});
test('a late first reply cannot confirm either bounded restore attempt', async t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const f = fixture(), s = f.open(), pending = deferred(); let signal;
  f.status = active => {signal = active; return pending.promise;};
  const work = s.inspect({automatic: true}); await flush();
  t.mock.timers.tick(8000); await flush(); t.mock.timers.tick(250); await flush(); t.mock.timers.tick(8000); await work;
  assert.equal(signal.aborted, true); assert.equal(s.view.phase, 'unknown'); const view = s.view;
  pending.resolve(f.journey()); await flush(); assert.equal(s.view, view); readsOnly(f, 2);
});
test('retry has its own eight-second deadline after the first failed read', async t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const f = fixture(), s = f.open(), first = deferred(), second = deferred(); let reads = 0;
  f.status = () => ++reads === 1 ? first.promise : second.promise;
  const work = s.inspect({automatic: true}); await flush();
  t.mock.timers.tick(7000); first.reject(Error('outcome_unknown')); await flush();
  t.mock.timers.tick(250); await flush(); assert.equal(reads, 2);
  t.mock.timers.tick(750); await flush(); assert.equal(s.view.phase, 'busy');
  t.mock.timers.tick(7250); await work; assert.equal(s.view.phase, 'unknown');
  second.resolve(f.journey()); await flush(); assert.equal(s.view.phase, 'unknown'); readsOnly(f, 2);
});
test('identity invalidation during retry delay stops the retry and later UI updates', async t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const f = fixture(), s = f.open(); f.status = async () => {throw Error('outcome_unknown');};
  const work = s.inspect({automatic: true}); await flush(); const view = s.view, seen = f.views.length;
  s.invalidate(); await work; t.mock.timers.tick(10000); await flush();
  assert.equal(s.view, view); assert.equal(f.views.length, seen); readsOnly(f);
});
test('identity invalidation during the request ignores a late matching receipt', async () => {
  const f = fixture(), s = f.open(), pending = deferred(); f.status = () => pending.promise;
  const work = s.inspect({automatic: true}); await flush(); const view = s.view;
  s.invalidate(); await work; pending.resolve(f.journey()); await flush();
  assert.equal(s.view, view); readsOnly(f);
});
test('a newer journal during retry is preserved and cannot inherit an old receipt', async t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const f = fixture(), s = f.open(); f.status = async () => {throw Error('outcome_unknown');};
  const work = s.inspect({automatic: true}); await flush(); f.journal.requestKey = uuid(90);
  await retry(t, work); assert.equal(s.view.phase, 'unknown'); assert.equal(s.view.receipt, null);
  assert.equal(f.journal.requestKey, uuid(90)); readsOnly(f);
});
test('a journal changed while a read is pending prevents its late receipt display', async () => {
  const f = fixture(), s = f.open(), pending = deferred(); f.status = () => pending.promise;
  const work = s.inspect({automatic: true}); await flush(); f.journal.requestKey = uuid(90);
  pending.resolve(f.journey()); await work;
  assert.equal(s.view.phase, 'unknown'); assert.equal(s.view.receipt, null); assert.equal(f.journal.requestKey, uuid(90)); readsOnly(f);
});
test('duplicate inspections share one operation; reset/start cannot race the returning read', async () => {
  const f = fixture(), s = f.open(), pending = deferred(); f.status = () => pending.promise;
  const first = s.inspect({automatic: true}), second = s.inspect({automatic: true});
  assert.equal(first, second); await flush(); assert.equal(await s.reset(), null);
  const start = s.start(listing(), [], {version: 1, transaction_kind: 'sale', rental_period: null});
  assert.equal(first, start); pending.resolve(f.journey()); await first; readsOnly(f);
});
test('Add next removes only the confirmed command; a later return with no journal opens the clean form', async () => {
  const f = fixture(), s = f.open(); await s.inspect({automatic: true}); let finished;
  assert.equal(await s.reset(key => {finished = key;}), REQUEST); assert.equal(finished, REQUEST);
  assert.equal(f.journal, null); assert.equal(f.clears, 1); s.invalidate();
  const returned = f.open(), before = f.requests.length; await returned.inspect({automatic: true});
  assert.equal(returned.view.phase, 'editing'); assert.equal(f.requests.length, before);
});
test('inspection during first lock acquisition does not reopen a form before its publication journal exists', async () => {
  const f = fixture(), s = f.open(), gate = deferred(); f.journal = null;
  f.lock = async work => {await gate.promise; return work();};
  const save = s.start(listing(), [], {version: 1, transaction_kind: 'sale', rental_period: null});
  const inspect = s.inspect({automatic: true}); assert.equal(inspect, save);
  gate.resolve(); await save; assert.equal(s.view.phase, 'published');
  assert.deepEqual(actions(f), ['prepare-with-terms', 'publish']); assert.equal(f.writes, 2);
});
