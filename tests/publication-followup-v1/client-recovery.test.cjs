// Actual journal/session/wire contracts with synthetic local storage and HTTP.
// These tests do not claim a native browser, mobile device or live backend run.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {OrdinaryPublicationSession} = require('../../src/features/listing-create/model/ordinaryPublicationSession.ts');
const {bindOrdinaryPublicationJournal} = require('../../src/features/listing-create/model/ordinaryPublicationJournal.ts');
const {PublicationRecoveryError} = require('../../src/entities/listing/model/publicationRecovery.ts');
const uuid = n => `88000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const actor = {userId: uuid(1), identityId: uuid(2)}, request = uuid(3), attempt = uuid(4);
const stamp = '2026-12-06T09:00:00.000000Z', sale = {version: 1, transaction_kind: 'sale', rental_period: null};
const copy = value => structuredClone(value);
const flush = async () => {for (let n = 0; n < 40; n++) await Promise.resolve();};
const deferred = () => {let resolve, reject; const promise = new Promise((a, b) => {resolve = a; reject = b;}); return {promise, resolve, reject};};
const listing = () => ({basics: {title: 'Confirmed once', description: 'The next visit retains the confirmed result.', condition: 'used'},
  price: {kind: 'fixed', amount: '20', currency: 'EUR'}, category_path: ['electronics', 'computers'],
  location: {country: 'Eesti', city: 'Paide', latitude: null, longitude: null},
  attributes: {manufacturer: '', part_number: '', oem_number: '', vehicle_brand: '', vehicle_model: '', vehicle_year: '', engine: ''},
  details: {}, language: 'et'});
function fixture() {
  const f = {journal: null, calls: [], writes: [], clears: 0, rejectTerminalWrite: false, reply: null, rejected: [], locked: false};
  f.receipt = (key = request) => ({schema_version: 1, attempt_id: attempt, request_key: key,
    actor_user_id: actor.userId, identity_id: actor.identityId, listing_id: '13', state: 'published',
    published_at: stamp, content_deleted: false, files_remaining: 3});
  f.snapshot = (state = 'open', key = request) => ({schema_version: 2, attempt_id: attempt, request_key: key,
    actor_user_id: actor.userId, identity_id: actor.identityId, state, created_at: stamp,
    expires_at: '2026-12-13T09:00:00.000000Z', payload: state === 'open' ? {version: 1, ...listing()} : null, terms: sale, slots: []});
  f.journey = (state = 'published', key = request) => ({schema_version: 3, snapshot: f.snapshot(state, key),
    receipt: state === 'published' ? f.receipt(key) : null, intent_closed: ['cancelled', 'expired'].includes(state)});
  f.pending = (version = 2) => ({version, requestKey: request, dispatched: [],
    ...(version === 2 ? {locationCommand: {action: 'keep'}, editorBinding: {draftId: uuid(90), contentRevision: uuid(91)}} : {})});
  f.terminal = () => ({version: 1, ...actor, requestKey: request, receipt: f.receipt()});
  f.deps = {actor, projectOrigin: 'https://abcdefghijklmnopqrst.supabase.co',
    readJournal: () => copy(f.journal),
    writeJournal: value => {
      assert.equal(f.locked, true, 'journal writes must hold the actor lock');
      if (value.terminal && f.rejectTerminalWrite) throw Error('local_storage_full');
      f.journal = copy(value); f.writes.push(copy(value));
    },
    clearJournal: () => {assert.equal(f.locked, true); f.clears++; f.journal = null;},
    withLock: async work => {if (f.locked) throw Error('busy_elsewhere'); f.locked = true; try {return await work();} finally {f.locked = false;}},
    uuid: () => request, digest: async () => assert.fail('Unexpected image processing'), putPart: async () => assert.fail('Unexpected upload'),
    onContextRejected: detail => f.rejected.push(detail),
    request: async (action, body, signal) => {
      f.calls.push({action, body: copy(body), signal});
      assert.equal(Object.hasOwn(body, 'terminal'), false);
      if (f.reply) {const result = await f.reply(action, body, signal); if (result !== undefined) return result;}
      if (action === 'prepare-with-terms') return f.snapshot('open', body.requestKey);
      if (action === 'publish') return {...f.receipt(body.requestKey), replayed: false};
      if (action === 'status') return f.journey('published', body.requestKey);
      if (action === 'cancel') return f.journey('cancelled', body.requestKey);
      assert.fail('Unexpected action '+action);
    }};
  f.open = () => new OrdinaryPublicationSession(f.deps);
  return f;
}
const actions = f => f.calls.map(call => call.action);

test('confirmed publish persists a canonical actor/request-bound observation; return needs no new HTTP', async () => {
  const f = fixture(), first = f.open();
  const marker = Object.assign(() => {}, {editorBinding: {draftId: uuid(90), contentRevision: uuid(91)}});
  await first.start(listing(), [], sale, marker);
  assert.equal(first.view.phase, 'published'); assert.deepEqual(f.journal.terminal, f.terminal());
  assert.deepEqual(f.journal.editorBinding, marker.editorBinding); assert.equal(Object.hasOwn(f.journal.terminal.receipt, 'replayed'), false);
  const saved = copy(f.journal); first.invalidate(); f.reply = async () => assert.fail('Known result performed a new remote request');
  f.deps.withLock = async () => assert.fail('Historical display requested the mutation lock');
  const returned = f.open(); await returned.inspect({automatic: true}); await returned.inspect();
  assert.equal(returned.view.phase, 'published'); assert.equal(returned.view.message, 'previouslyPublished');
  assert.equal(returned.view.receipt.listing_id, '13'); assert.equal(returned.view.recovery, undefined);
  assert.deepEqual(f.journal, saved); assert.deepEqual(actions(f), ['prepare-with-terms', 'publish']);
  assert.equal(f.writes.length, 2); assert.equal(returned.canAutomaticallyInspect(), false);
});

for (const version of [1, 2]) test(`legacy v${version} status confirmation is retained and a later return is local`, async () => {
  const f = fixture(); f.journal = f.pending(version); const first = f.open();
  await first.inspect({automatic: true}); assert.equal(first.view.phase, 'published');
  assert.equal(f.journal.version, version); assert.deepEqual(f.journal.terminal, f.terminal()); first.invalidate();
  f.reply = async () => {throw Error('outcome_unknown');};
  const returned = f.open(); await returned.inspect({automatic: true});
  assert.equal(returned.view.message, 'previouslyPublished'); assert.deepEqual(actions(f), ['status']);
});

test('a verified closed intent is restored as ended, while an absent unresolved intent is never cached', async () => {
  const f = fixture(); f.journal = f.pending(); const s = f.open(); await s.cancel();
  assert.equal(f.journal.terminal.receipt, null); s.invalidate();
  const returned = f.open(); await returned.inspect({automatic: true});
  assert.equal(returned.view.phase, 'closed'); assert.equal(returned.view.message, 'previouslyClosed');
  assert.deepEqual(actions(f), ['cancel']);
  const missing = fixture(); missing.journal = missing.pending();
  missing.reply = async () => ({schema_version: 3, snapshot: null, receipt: null, intent_closed: false});
  const unknown = missing.open(); await unknown.inspect({automatic: true});
  assert.equal(unknown.view.phase, 'unknown'); assert.equal(missing.journal.terminal, undefined);
  assert.equal(await unknown.reset(), null); assert.equal(unknown.canAutomaticallyInspect(), false);
  assert.deepEqual(actions(missing), ['status']);
});

test('local terminal write failure retains known success and exact unresolved journal for later read recovery', async () => {
  const f = fixture(); f.rejectTerminalWrite = true; const first = f.open(); await first.start(listing(), [], sale);
  assert.equal(first.view.phase, 'published'); assert.equal(first.view.receipt.listing_id, '13');
  assert.equal(f.journal.terminal, undefined); assert.equal(f.writes.length, 1); first.invalidate();
  f.rejectTerminalWrite = false; const returned = f.open(); await returned.inspect({automatic: true});
  assert.equal(returned.view.phase, 'published'); assert.deepEqual(f.journal.terminal, f.terminal());
  assert.deepEqual(actions(f), ['prepare-with-terms', 'publish', 'status']);
});

for (const stage of ['publish', 'status']) test(`local journal read failure after verified ${stage} keeps the known result but cannot reset`, async () => {
  const f = fixture(); if (stage === 'status') f.journal = f.pending();
  let unavailable = false;
  f.deps.readJournal = () => {if (unavailable) throw Error('local_storage_unavailable'); return copy(f.journal);};
  f.reply = async action => {
    if (action !== stage) return;
    unavailable = true;
    return stage === 'publish' ? {...f.receipt(), replayed: false} : f.journey();
  };
  const s = f.open();
  if (stage === 'publish') await s.start(listing(), [], sale); else await s.inspect({automatic: true});
  assert.equal(s.view.phase, 'published'); assert.equal(s.view.receipt.listing_id, '13');
  assert.equal(f.journal.terminal, undefined);
  assert.equal(await s.reset(() => assert.fail('Unreadable journal retired a draft')), null);
  assert.equal(s.view.phase, 'published'); assert.equal(s.view.receipt.listing_id, '13'); assert.equal(f.clears, 0);
  assert.deepEqual(actions(f), stage === 'publish' ? ['prepare-with-terms', 'publish'] : ['status']);
});

test('malformed same-request cache after a verified receipt preserves confirmation without overwriting or clearing it', async () => {
  const f = fixture(); f.reply = async action => {
    if (action !== 'publish') return;
    f.journal.extra = 'damaged local field'; return {...f.receipt(), replayed: false};
  };
  const s = f.open(); await s.start(listing(), [], sale); const damaged = copy(f.journal);
  assert.equal(s.view.phase, 'published'); assert.equal(s.view.receipt.listing_id, '13'); assert.equal(f.writes.length, 1);
  assert.equal(await s.reset(() => assert.fail('Malformed journal retired a draft')), null);
  assert.deepEqual(f.journal, damaged); assert.equal(f.clears, 0); assert.equal(s.view.phase, 'published');
});

test('invalid, foreign or contradictory terminal observations never authorize reset or remote work', async () => {
  const f = fixture(), valid = {...f.pending(), terminal: f.terminal()};
  for (const mutate of [
    j => {j.terminal.extra = true;}, j => {j.terminal.version = 2;},
    j => {j.terminal.userId = uuid(7);}, j => {j.terminal.identityId = uuid(8);},
    j => {j.terminal.requestKey = uuid(9);}, j => {j.terminal.receipt.request_key = uuid(9);},
    j => {j.terminal.receipt.attempt_id = 'bad';}, j => {j.terminal.receipt.replayed = false;},
    j => {j.prepareRejected = 'publication_retained_bytes_limit';},
  ]) {
    const bad = copy(valid); mutate(bad); f.journal = bad; const s = f.open();
    assert.throws(() => bindOrdinaryPublicationJournal(bad, actor)); await s.inspect({automatic: true});
    assert.equal(s.view.phase, 'unknown'); assert.equal(s.view.receipt, null); assert.equal(s.canAutomaticallyInspect(), false);
    assert.equal(await s.reset(), null); assert.deepEqual(f.journal, bad); s.invalidate();
  }
  assert.deepEqual(actions(f), []); assert.equal(f.clears, 0); assert.equal(f.writes.length, 0);
});

test('late publish success cannot write a terminal observation over a replacement journal', async () => {
  const f = fixture(), pending = deferred(); f.reply = async action => action === 'publish' ? pending.promise : undefined;
  const s = f.open(), work = s.start(listing(), [], sale); await flush();
  f.journal = {...f.pending(), requestKey: uuid(99)}; const newer = copy(f.journal);
  pending.resolve({...f.receipt(), replayed: false}); await work;
  assert.deepEqual(f.journal, newer); assert.equal(s.view.phase, 'unknown'); assert.equal(s.view.receipt, null);
  assert.equal(f.writes.length, 1); assert.equal(await s.reset(), null);
});

test('cached terminal reset retains exact editable binding and cannot clear another request', async () => {
  const f = fixture(); f.journal = {...f.pending(), terminal: f.terminal()}; const s = f.open();
  await s.inspect({automatic: true}); const retired = [];
  assert.equal(await s.reset((key, binding) => retired.push({key, binding})), request);
  assert.deepEqual(retired, [{key: request, binding: {draftId: uuid(90), contentRevision: uuid(91)}}]);
  assert.equal(f.journal, null); assert.equal(s.view.phase, 'editing');
  f.journal = {...f.pending(), terminal: f.terminal()}; await s.inspect({automatic: true});
  const next = {...f.pending(), requestKey: uuid(99)}; f.journal = copy(next);
  assert.equal(await s.reset(() => assert.fail('Old result retired newer draft')), null);
  assert.equal(f.journal.requestKey, uuid(99)); assert.equal(f.clears, 1);
});

test('old capacity refusal restores a draft notice, while a new refusal remains an actionable current error', async () => {
  const f = fixture(); f.reply = async action => {if (action === 'prepare-with-terms') throw {code: '54000', message: 'publication_retained_bytes_limit'};};
  const first = f.open(); await first.start(listing(), [], sale);
  assert.equal(first.view.message, 'publicationCapacityBytes'); assert.equal(first.view.recovery.code, 'capacity_bytes'); first.invalidate();
  const saved = copy(f.journal), returned = f.open(); await returned.inspect({automatic: true});
  assert.equal(returned.view.phase, 'editing'); assert.equal(returned.view.message, 'restoredRejectedDraft');
  assert.equal(returned.view.recovery, undefined); assert.equal(returned.rejectedPreparationRequestKey(), request);
  assert.deepEqual(f.journal, saved); assert.deepEqual(actions(f), ['prepare-with-terms']);
  await returned.start(listing(), [], sale); assert.equal(returned.view.message, 'publicationCapacityBytes');
  assert.deepEqual(actions(f), ['prepare-with-terms', 'prepare-with-terms']);
});

test('a valid status reply beyond eight seconds is retained without a second request', async t => {
  t.mock.timers.enable({apis: ['setTimeout', 'Date']}); const f = fixture(); f.journal = f.pending(); const pending = deferred();
  f.reply = async action => {assert.equal(action, 'status'); return pending.promise;};
  const s = f.open(), work = s.inspect({automatic: true}); await flush();
  t.mock.timers.tick(8000); await flush(); assert.equal(f.calls[0].signal.aborted, false); assert.equal(s.view.phase, 'busy');
  t.mock.timers.tick(8000); pending.resolve(f.journey()); await work;
  assert.equal(s.view.phase, 'published'); assert.deepEqual(actions(f), ['status']); assert.equal(f.writes.length, 1);
  assert.deepEqual(f.journal.terminal, f.terminal());
});

test('one stalled read stops at the full budget and preserves its journal without immediate retry', async t => {
  t.mock.timers.enable({apis: ['setTimeout', 'Date']}); const f = fixture(); f.journal = f.pending(); const original = copy(f.journal);
  f.reply = async (_action, _body, signal) => new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(Error('outcome_unknown')), {once: true}));
  const s = f.open(), work = s.inspect({automatic: true}); await flush();
  t.mock.timers.tick(54999); await flush(); assert.equal(s.view.phase, 'busy'); assert.equal(f.calls[0].signal.aborted, false);
  t.mock.timers.tick(1); await work;
  assert.equal(s.view.phase, 'unknown'); assert.equal(s.view.recovery.code, 'status_timeout');
  assert.equal(s.view.recovery.statusReport.code, 'read_deadline'); assert.equal(s.canAutomaticallyInspect(), false);
  assert.deepEqual(f.journal, original); assert.equal(f.writes.length, 0); assert.equal(f.clears, 0);
  t.mock.timers.tick(250); await s.inspect({automatic: true}); assert.deepEqual(actions(f), ['status']);
  t.mock.timers.tick(9749); assert.equal(s.canAutomaticallyInspect(), false);
  t.mock.timers.tick(1); assert.equal(s.canAutomaticallyInspect(), true);
  t.mock.timers.tick(100000); await flush(); assert.deepEqual(actions(f), ['status']);
});

test('manual inspection may recover during the automatic cooldown without changing the saved attempt', async t => {
  t.mock.timers.enable({apis: ['setTimeout', 'Date']}); const f = fixture(); f.journal = f.pending();
  f.reply = async () => {throw new PublicationRecoveryError('outcome_unknown', {code: 'service_unavailable', stage: 'status', httpStatus: 503});};
  const s = f.open(); await s.inspect({automatic: true}); assert.equal(s.canAutomaticallyInspect(), false);
  f.reply = null; await s.inspect(); assert.equal(s.view.phase, 'published');
  assert.deepEqual(actions(f), ['status', 'status']); assert.equal(f.journal.requestKey, request);
});

test('automatic cooldown belongs only to its exact attempt and never blocks another request key', async t => {
  t.mock.timers.enable({apis: ['setTimeout', 'Date']}); const f = fixture(); f.journal = f.pending();
  f.reply = async () => {throw Error('outcome_unknown');}; const s = f.open(); await s.inspect({automatic: true});
  assert.equal(s.canAutomaticallyInspect(), false); const next = uuid(31); f.journal = {...f.pending(), requestKey: next};
  assert.equal(s.canAutomaticallyInspect(), true); f.reply = null; await s.inspect({automatic: true});
  assert.equal(s.view.phase, 'published'); assert.equal(s.view.receipt.request_key, next);
  assert.deepEqual(f.calls.map(call => call.body.requestKey), [request, next]);
});

test('auth refusal and invalid status do not receive automatic read retries', async () => {
  for (const reply of [() => {throw new PublicationRecoveryError('context_changed', {code: 'context_refused', stage: 'status'});},
    () => ({schema_version: 3, unexpected: true})]) {
    const f = fixture(); f.journal = f.pending(); f.reply = async () => reply();
    const s = f.open(); await s.inspect({automatic: true});
    assert.equal(s.view.phase, 'unknown'); assert.equal(s.canAutomaticallyInspect(), false);
    assert.deepEqual(actions(f), ['status']); assert.equal(f.writes.length, 0);
  }
});

test('invalidation after an unresolved read prevents any later automatic request or terminal cache write', async t => {
  t.mock.timers.enable({apis: ['setTimeout']}); const f = fixture(); f.journal = f.pending();
  f.reply = async () => {throw Error('outcome_unknown');}; const s = f.open(), work = s.inspect({automatic: true}); await flush();
  const before = s.view; s.invalidate(); await work; t.mock.timers.tick(10000); await flush();
  assert.equal(s.view, before); assert.deepEqual(actions(f), ['status']); assert.equal(f.writes.length, 0);
});
