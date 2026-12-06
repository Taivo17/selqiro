// Actual session/journal/wire parsers with a synthetic actor-scoped exclusive lock.
// No network, database, storage or real account state is used by these scenarios.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {OrdinaryPublicationSession} = require('../../src/features/listing-create/model/ordinaryPublicationSession.ts');
const {bindOrdinaryPublicationJournal} = require('../../src/features/listing-create/model/ordinaryPublicationJournal.ts');
const {PublicationRecoveryError} = require('../../src/entities/listing/model/publicationRecovery.ts');
const uuid = n => `87000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const actor = {userId: uuid(1), identityId: uuid(2)}, REQUEST = uuid(3), ATTEMPT = uuid(4);
const STAMP = '2026-12-06T09:00:00.000000Z', sale = {version: 1, transaction_kind: 'sale', rental_period: null};
const copy = value => structuredClone(value);
const deferred = () => {let resolve, reject; const promise = new Promise((a, b) => {resolve = a; reject = b;}); return {promise, resolve, reject};};
const flush = async () => {for (let i = 0; i < 40; i++) await Promise.resolve();};
const listing = () => ({basics: {title: 'Recovery keeps my listing', description: 'Original input remains available after a known preparation refusal.', condition: 'used'},
  price: {kind: 'fixed', amount: '20', currency: 'EUR'}, category_path: ['electronics', 'computers'],
  location: {country: 'Eesti', city: 'Paide', latitude: null, longitude: null},
  attributes: {manufacturer: '', part_number: '', oem_number: '', vehicle_brand: '', vehicle_model: '', vehicle_year: '', engine: ''},
  details: {}, language: 'et'});
const journal = () => ({version: 2, requestKey: REQUEST, dispatched: [], locationCommand: {action: 'keep'}});
function fixture() {
  const f = {journal: journal(), requests: [], writes: [], clears: 0, locks: 0, lockHeld: false,
    views: [], rejections: [], nextId: REQUEST, reply: null, committed: false};
  f.receipt = (key = REQUEST) => ({schema_version: 1, attempt_id: ATTEMPT, request_key: key,
    actor_user_id: actor.userId, identity_id: actor.identityId, listing_id: '9007199254740993',
    state: 'published', published_at: STAMP, content_deleted: false, files_remaining: 0});
  f.snapshot = (state = 'open', key = REQUEST, input = listing()) => ({schema_version: 2, attempt_id: ATTEMPT,
    request_key: key, actor_user_id: actor.userId, identity_id: actor.identityId, state, created_at: STAMP,
    expires_at: '2026-12-13T09:00:00.000000Z', payload: state === 'open' ? {version: 1, ...copy(input)} : null,
    terms: copy(sale), slots: []});
  f.journey = (state = 'published', key = REQUEST) => ({schema_version: 3, snapshot: f.snapshot(state, key),
    receipt: state === 'published' ? f.receipt(key) : null, intent_closed: ['cancelled', 'expired'].includes(state)});
  f.absent = (closed = false) => ({schema_version: 3, snapshot: null, receipt: null, intent_closed: closed});
  f.deps = {actor, projectOrigin: 'https://abcdefghijklmnopqrst.supabase.co',
    readJournal: () => copy(f.journal), writeJournal: j => {f.journal = copy(j); f.writes.push(copy(j));},
    clearJournal: () => {f.clears++; f.journal = null;},
    withLock: async work => {
      f.locks++;
      if (f.lockHeld) throw Error('busy_elsewhere');
      f.lockHeld = true; try {return await work();} finally {f.lockHeld = false;}
    },
    uuid: () => f.nextId, digest: async () => assert.fail('Unexpected image hashing'),
    putPart: async () => assert.fail('Unexpected upload'),
    onContextRejected: detail => {f.rejections.push({detail, view: f.views.at(-1)});},
    request: async (action, body, signal) => {
      f.requests.push({action, body: copy(body), signal});
      if (f.reply) {const r = await f.reply(action, body, signal); if (r !== undefined) return r;}
      if (action === 'prepare-with-terms') return f.snapshot('open', body.requestKey, body.listing);
      if (action === 'publish') {f.committed = true; return {...f.receipt(body.requestKey), replayed: false};}
      if (action === 'status') return f.journey('published', body.requestKey);
      if (action === 'cancel') return f.absent(true);
      assert.fail('Unexpected action ' + action);
    }};
  f.open = () => {const s = new OrdinaryPublicationSession(f.deps); s.subscribe(view => f.views.push(view)); return s;};
  return f;
}
const actions = f => f.requests.map(r => r.action);
function unchanged(f, saved, count = 0) {
  assert.deepEqual(f.journal, saved); assert.equal(f.writes.length, count); assert.equal(f.clears, 0);
}
function confirmed(f, saved, receipt, count = 1) {
  assert.deepEqual(f.journal, {...saved, terminal: {version: 1, userId: actor.userId, identityId: actor.identityId, requestKey: saved.requestKey, receipt}});
  assert.equal(f.writes.length, count); assert.equal(f.clears, 0);
}
const capacity = [
  ['publication_open_attempt_limit', 'capacity_open', 'publicationCapacityOpen'],
  ['publication_daily_attempt_limit', 'capacity_daily', 'publicationCapacityDaily'],
  ['publication_retained_bytes_limit', 'capacity_bytes', 'publicationCapacityBytes'],
];

for (const [reason, code, message] of capacity) test(`known prepare refusal ${reason} is durable and never sent again automatically`, async () => {
  const f = fixture(); f.journal = null;
  f.reply = async action => {if (action === 'prepare-with-terms') throw {code: '54000', message: reason};};
  const first = f.open(), input = listing(), created = [];
  await first.start(input, [], sale, key => created.push(key));
  assert.equal(first.view.phase, 'editing'); assert.equal(first.view.message, message);
  assert.deepEqual(first.view.recovery, {code, stage: 'prepare'});
  assert.deepEqual(created, [REQUEST]); assert.equal(f.journal.prepareRejected, reason);
  assert.deepEqual(f.journal.dispatched, []); assert.equal(first.rejectedPreparationRequestKey(), REQUEST);
  assert.equal(first.rejectedLocationCommand(), null); assert.equal(f.clears, 0);
  assert.deepEqual(f.requests[0].body.listing, input); assert.deepEqual(f.requests[0].body.terms, sale);
  const saved = copy(f.journal), writes = f.writes.length; first.invalidate();
  const returned = f.open(); await returned.inspect({automatic: true}); await returned.inspect();
  assert.equal(returned.view.phase, 'editing'); assert.equal(returned.view.message, 'restoredRejectedDraft');
  assert.equal(returned.view.recovery, undefined);
  assert.equal(returned.rejectedPreparationRequestKey(), REQUEST); assert.deepEqual(actions(f), ['prepare-with-terms']);
  unchanged(f, saved, writes);
  // Only a new explicit action can allocate a new request after this finite refusal.
  f.reply = null; f.nextId = uuid(30);
  await returned.start(input, [], sale);
  assert.deepEqual(actions(f), ['prepare-with-terms', 'prepare-with-terms', 'publish']);
  assert.equal(f.requests[1].body.requestKey, uuid(30)); assert.equal(returned.view.phase, 'published');
  assert.equal(returned.view.recovery, undefined); assert.equal(f.clears, 0);
});
test('a late capacity refusal after actor invalidation cannot persist a rejection marker or change the view', async () => {
  const f = fixture(), pending = deferred(); f.journal = null;
  f.reply = async action => {if (action === 'prepare-with-terms') return pending.promise;};
  const s = f.open(), work = s.start(listing(), [], sale); await flush();
  assert.deepEqual(actions(f), ['prepare-with-terms']); const saved = copy(f.journal), view = s.view;
  s.invalidate(); pending.reject({code: '54000', message: capacity[0][0]}); await work;
  assert.equal(s.view, view); assert.deepEqual(f.rejections, []); assert.equal(f.journal.prepareRejected, undefined);
  unchanged(f, saved, 1); assert.deepEqual(actions(f), ['prepare-with-terms']);
});
test('a late capacity refusal cannot mark a replacement journal as rejected', async () => {
  const f = fixture(), pending = deferred(); f.journal = null;
  f.reply = async action => {if (action === 'prepare-with-terms') return pending.promise;};
  const s = f.open(), work = s.start(listing(), [], sale); await flush();
  assert.deepEqual(actions(f), ['prepare-with-terms']); f.journal = {...journal(), requestKey: uuid(77)};
  const newer = copy(f.journal); pending.reject({code: '54000', message: capacity[0][0]}); await work;
  assert.equal(s.view.phase, 'unknown'); assert.equal(s.rejectedPreparationRequestKey(), null);
  assert.equal(f.journal.prepareRejected, undefined); assert.equal(await s.reset(), null);
  unchanged(f, newer, 1); assert.deepEqual(actions(f), ['prepare-with-terms']);
});
test('a failed rejection-marker write retains the original uncertain intent instead of reopening editing', async () => {
  const f = fixture(); f.journal = null;
  const persist = f.deps.writeJournal;
  f.deps.writeJournal = value => {if (value.prepareRejected) throw Error('synthetic storage failure'); persist(value);};
  f.reply = async action => {if (action === 'prepare-with-terms') throw {code: '54000', message: capacity[0][0]};};
  const s = f.open(); await s.start(listing(), [], sale);
  assert.equal(s.view.phase, 'unknown'); assert.equal(s.rejectedPreparationRequestKey(), null);
  assert.equal(f.journal.prepareRejected, undefined); assert.equal(await s.reset(), null);
  assert.equal(f.writes.length, 1); unchanged(f, f.writes[0], 1); assert.deepEqual(actions(f), ['prepare-with-terms']);
});
test('location-expiry rejection remains separately recoverable without being mistaken for capacity', async () => {
  const f = fixture(); f.journal.prepareRejected = 'offer_location_expired'; const s = f.open();
  await s.inspect({automatic: true}); assert.equal(s.view.message, 'locationSelectionExpired');
  assert.equal(s.view.recovery, undefined); assert.equal(s.rejectedPreparationRequestKey(), REQUEST);
  assert.deepEqual(s.rejectedLocationCommand(), {action: 'keep'}); assert.deepEqual(actions(f), []);
});
test('rejection markers cannot bless malformed or already dispatched recovery journals', async () => {
  for (const [reason] of capacity) assert.equal(bindOrdinaryPublicationJournal({...journal(), prepareRejected: reason}).prepareRejected, reason);
  for (const bad of [
    {...journal(), prepareRejected: 'some_other_failure'},
    {...journal(), prepareRejected: capacity[0][0], dispatched: [uuid(99)]},
    {...journal(), prepareRejected: capacity[0][0], permission: 'retry'},
  ]) {
    assert.throws(() => bindOrdinaryPublicationJournal(bad));
    const f = fixture(); f.journal = bad; const s = f.open(); await s.inspect({automatic: true});
    assert.equal(s.view.phase, 'unknown'); assert.equal(s.view.message, 'publicationJournalInvalid');
    assert.deepEqual(s.view.recovery, {code: 'journal_invalid', stage: 'journal'});
    assert.equal(f.locks, 1);
    assert.equal(s.rejectedPreparationRequestKey(), null); unchanged(f, bad); assert.deepEqual(actions(f), []);
  }
});
for (const refusal of [Error('outcome_unknown'), {code: '54000', message: 'unrecognised_limit'},
  {code: '42501', message: 'publication_open_attempt_limit'}]) test(`unproven preparation failure (${refusal.message}) retains the intent and cannot reopen editing`, async () => {
  const f = fixture(); f.journal = null;
  f.reply = async action => {if (action === 'prepare-with-terms') throw refusal; if (action === 'status') return f.absent();};
  const s = f.open(); await s.start(listing(), [], sale); const saved = copy(f.journal);
  assert.equal(s.view.phase, 'unknown'); assert.equal(s.rejectedPreparationRequestKey(), null);
  assert.equal(f.journal.prepareRejected, undefined); assert.equal(await s.reset(), null);
  f.nextId = uuid(20); await s.start(listing(), [], sale);
  assert.deepEqual(actions(f), ['prepare-with-terms', 'status']); assert.equal(s.view.recovery.code, 'attempt_not_found');
  unchanged(f, saved, 1);
});
test('an absent authoritative status is distinct, is not automatically repeated, and never authorizes a fresh attempt', async t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const f = fixture(), saved = copy(f.journal), s = f.open(); f.reply = async () => f.absent();
  await s.inspect({automatic: true});
  assert.equal(s.view.phase, 'unknown'); assert.equal(s.view.message, 'publicationAttemptNotFound');
  assert.deepEqual(s.view.recovery, {code: 'attempt_not_found', stage: 'status'});
  t.mock.timers.tick(100000); await flush(); assert.deepEqual(actions(f), ['status']);
  assert.equal(await s.reset(), null); assert.equal(s.rejectedPreparationRequestKey(), null);
  await s.inspect(); await s.start(listing(), [], sale);
  assert.deepEqual(actions(f), ['status', 'status', 'status']); unchanged(f, saved);
});
test('an open status remains an explicit resume decision without publishing or claiming missing intent', async () => {
  const f = fixture(), saved = copy(f.journal), s = f.open(); f.reply = async () => f.journey('open');
  await s.inspect({automatic: true}); assert.equal(s.view.phase, 'resume'); assert.equal(s.view.message, 'attemptFound');
  assert.equal(s.view.recovery, undefined); assert.equal(s.view.snapshot.payload.price.currency, 'EUR');
  assert.deepEqual(actions(f), ['status']); unchanged(f, saved);
});
for (const state of ['open', 'published', 'deleted']) test(`inconsistent ${state} status cannot confirm closure or retire the intent`, async () => {
  const f = fixture(), saved = copy(f.journal), s = f.open();
  f.reply = async () => ({...f.journey(state), receipt: null, intent_closed: state === 'open'});
  await s.inspect({automatic: true});
  assert.equal(s.view.phase, 'unknown'); assert.equal(s.view.message, 'publicationResponseInvalid');
  assert.equal(s.view.snapshot, null); assert.equal(s.view.receipt, null); assert.equal(await s.reset(), null);
  assert.deepEqual(actions(f), ['status']); unchanged(f, saved);
});
test('manual inspection has one complete status budget, releases the lock, and ignores a late receipt', async t => {
  t.mock.timers.enable({apis: ['setTimeout', 'Date']});
  const f = fixture(), saved = copy(f.journal), pending = deferred(), s = f.open();
  f.reply = async action => {if (action === 'status') return pending.promise;};
  const work = s.inspect(); await flush(); assert.equal(f.lockHeld, true);
  assert.equal(s.view.message, 'checkingPublication'); assert.equal(s.inspect(), work);
  t.mock.timers.tick(55000); await work;
  assert.equal(f.lockHeld, false); assert.equal(f.requests[0].signal.aborted, true);
  assert.equal(s.view.phase, 'unknown'); assert.equal(s.view.recovery.stage, 'status');
  const view = s.view; pending.resolve(f.journey()); await flush(); assert.equal(s.view, view);
  assert.deepEqual(actions(f), ['status']); unchanged(f, saved);
});
for (const [code, message] of [
  ['auth_failed', 'publicationAuthFailed'], ['request_refused', 'publicationRequestRefused'],
  ['invalid_response', 'publicationResponseInvalid'],
]) test(`permanent ${code} read failure does not consume an automatic retry`, async () => {
  const f = fixture(), saved = copy(f.journal), s = f.open();
  f.reply = async () => {throw new PublicationRecoveryError('outcome_unknown', {code, stage: code === 'auth_failed' ? 'auth' : 'status'});};
  await s.inspect({automatic: true}); assert.equal(s.view.phase, 'unknown'); assert.equal(s.view.message, message);
  assert.deepEqual(actions(f), ['status']); unchanged(f, saved);
});
test('a transient network read waits for another user check and clears metadata after confirmation', async t => {
  t.mock.timers.enable({apis: ['setTimeout', 'Date']});
  const f = fixture(), saved = copy(f.journal), s = f.open(); let reads = 0;
  f.reply = async () => {if (++reads === 1) throw new PublicationRecoveryError('outcome_unknown', {code: 'network_failure', stage: 'status'}); return f.journey();};
  await s.inspect({automatic: true});
  assert.equal(s.view.phase, 'unknown'); assert.equal(s.view.recovery.code, 'network_failure');
  t.mock.timers.tick(250); await flush(); assert.deepEqual(actions(f), ['status']); unchanged(f, saved);
  await s.inspect();
  assert.equal(s.view.phase, 'published'); assert.equal(s.view.recovery, undefined);
  assert.deepEqual(actions(f), ['status', 'status']); confirmed(f, saved, f.receipt());
});
test('explicit context refusal records its safe diagnostic before notifying the owner once', async () => {
  const f = fixture(), saved = copy(f.journal), s = f.open();
  f.reply = async () => {throw new PublicationRecoveryError('context_changed', {code: 'context_refused', stage: 'status', httpStatus: 403});};
  await s.inspect({automatic: true}); await s.inspect();
  assert.equal(s.view.phase, 'unknown'); assert.equal(s.view.message, 'publicationContextRefused');
  assert.equal(f.rejections.length, 1); assert.equal(f.rejections[0].view.recovery, f.rejections[0].detail);
  assert.deepEqual(f.rejections[0].detail, {code: 'context_refused', stage: 'status', httpStatus: 403});
  assert.deepEqual(actions(f), ['status', 'status']); unchanged(f, saved);
});
test('context invalidation suppresses a late refusal and cannot notify a replacement actor', async () => {
  const f = fixture(), saved = copy(f.journal), pending = deferred(), s = f.open();
  f.reply = async () => pending.promise;
  const work = s.inspect({automatic: true}); await flush(); const view = s.view;
  s.invalidate(); await work;
  pending.reject(new PublicationRecoveryError('context_changed', {code: 'context_refused', stage: 'status', httpStatus: 403})); await flush();
  assert.equal(s.view, view); assert.deepEqual(f.rejections, []); unchanged(f, saved);
});
test('a broken local journal read is retained and reported without an unhandled rejection or request', async () => {
  const f = fixture(), saved = copy(f.journal); f.deps.readJournal = () => {throw Error('private details not for display');};
  const s = f.open(); await s.inspect({automatic: true});
  assert.equal(s.view.phase, 'unknown'); assert.equal(s.view.message, 'publicationJournalInvalid');
  assert.deepEqual(s.view.recovery, {code: 'journal_invalid', stage: 'journal'});
  assert.deepEqual(actions(f), []); unchanged(f, saved);
});
test('cancel seals an absent request only after the explicit command and confirmed closure', async () => {
  const f = fixture(), saved = copy(f.journal), s = f.open();
  f.reply = async action => action === 'status' ? f.absent() : undefined;
  await s.inspect({automatic: true}); assert.deepEqual(actions(f), ['status']);
  assert.equal(s.view.phase, 'unknown'); await s.cancel();
  assert.equal(s.view.phase, 'closed'); assert.equal(s.view.message, 'attemptClosedCleanup');
  assert.deepEqual(actions(f), ['status', 'cancel']); confirmed(f, saved, null);
  assert.equal(await s.reset(), REQUEST); assert.equal(f.clears, 1); assert.equal(f.journal, null);
});
test('a publication that wins the cancel race stays published even with intent_closed false', async () => {
  const f = fixture(), saved = copy(f.journal), s = f.open();
  f.reply = async action => action === 'cancel' ? f.journey('published') : undefined;
  await s.cancel(); assert.equal(s.view.phase, 'published'); assert.equal(s.view.message, 'published');
  assert.equal(s.view.receipt.listing_id, '9007199254740993'); assert.equal(s.view.recovery, undefined);
  assert.deepEqual(actions(f), ['cancel']); confirmed(f, saved, f.receipt());
  assert.equal(await s.reset(), REQUEST); assert.equal(f.clears, 1);
});
for (const response of ['absent-unclosed', 'open-closed', 'terminal-no-receipt', 'foreign-receipt', 'unavailable']) test(`cancel ${response} cannot establish closure or clear the intent`, async () => {
  const f = fixture(), saved = copy(f.journal), s = f.open();
  f.reply = async () => {
    if (response === 'absent-unclosed') return f.absent();
    if (response === 'open-closed') return {...f.journey('open'), intent_closed: true};
    if (response === 'terminal-no-receipt') return {...f.journey('published'), receipt: null, intent_closed: true};
    if (response === 'foreign-receipt') return {...f.journey('published'), receipt: {...f.receipt(), request_key: uuid(99)}};
    throw new PublicationRecoveryError('outcome_unknown', {code: 'service_unavailable', stage: 'cancel', httpStatus: 503});
  };
  await s.cancel(); assert.equal(s.view.phase, 'unknown'); assert.equal(s.view.receipt, null);
  assert.equal(await s.reset(), null); assert.equal(s.rejectedPreparationRequestKey(), null);
  assert.deepEqual(actions(f), ['cancel']); unchanged(f, saved);
});
test('a replacement journal during cancel cannot inherit the prior terminal result', async () => {
  const f = fixture(), pending = deferred(), s = f.open(); f.reply = async () => pending.promise;
  const work = s.cancel(); await flush(); f.journal.requestKey = uuid(77); const newer = copy(f.journal);
  pending.resolve(f.journey('published')); await work;
  assert.equal(s.view.phase, 'unknown'); assert.equal(s.view.receipt, null); assert.equal(await s.reset(), null);
  assert.deepEqual(actions(f), ['cancel']); unchanged(f, newer);
});
test('an uncertain publish reply still confirms only its bound receipt without repeated publication', async () => {
  const f = fixture(); f.journal = null; f.reply = async action => {if (action === 'publish') throw Error('outcome_unknown');};
  const s = f.open(); await s.start(listing(), [], sale);
  assert.equal(s.view.phase, 'published'); assert.equal(s.view.recovery, undefined);
  assert.deepEqual(actions(f), ['prepare-with-terms', 'publish', 'status']);
  assert.equal(f.writes.length, 2); assert.equal(f.clears, 0); assert.equal(f.journal.requestKey, REQUEST);
  confirmed(f, f.writes[0], f.receipt(), 2);
});
