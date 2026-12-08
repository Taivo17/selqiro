// Actual hook/session with deterministic event scheduling and no real network.
const test = require('node:test'), assert = require('node:assert/strict');
const {clientHookHarness} = require('./client-hook-harness.cjs');
const uuid = n => `89000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const actor = {userId: uuid(1), identityId: uuid(2)}, requestKey = uuid(3), attempt = uuid(4);
const stamp = '2026-12-06T09:00:00.000000Z', key = who => `selqiro:v2:publication:1:${who.userId}:${who.identityId}`;
const deferred = () => {let resolve; const promise = new Promise(yes => {resolve = yes;}); return {promise, resolve};};
const receipt = {schema_version: 1, attempt_id: attempt, request_key: requestKey, actor_user_id: actor.userId,
  identity_id: actor.identityId, listing_id: '13', state: 'published', published_at: stamp, content_deleted: false, files_remaining: 0};
const journey = {schema_version: 3, intent_closed: false, receipt,
  snapshot: {schema_version: 2, attempt_id: attempt, request_key: requestKey, actor_user_id: actor.userId,
    identity_id: actor.identityId, state: 'published', created_at: stamp, expires_at: '2026-12-13T09:00:00.000000Z',
    payload: null, terms: {version: 1, transaction_kind: 'sale', rental_period: null}, slots: []}};

async function fixture(work) {
  const journal = {version: 2, requestKey, dispatched: [], locationCommand: {action: 'keep'}};
  const saved = new Map([[key(actor), JSON.stringify(journal)]]), calls = [];
  const previous = Object.fromEntries(['localStorage', 'navigator'].map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  const origin = process.env.NEXT_PUBLIC_SUPABASE_URL;
  let actualActor = actor, reply = async () => {throw Error('outcome_unknown');}, actorReads = 0, writes = 0, lockHeld = false;
  Object.defineProperty(globalThis, 'localStorage', {configurable: true, value: {
    getItem: k => saved.get(k) ?? null, setItem: (k, v) => {writes++; saved.set(k, v);}, removeItem: k => saved.delete(k)}});
  Object.defineProperty(globalThis, 'navigator', {configurable: true, value: {locks: {request: async (_key, _options, callback) => {
    if (lockHeld) return callback(null); lockHeld = true; try {return await callback({});} finally {lockHeld = false;}
  }}}});
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://abcdefghijklmnopqrst.supabase.co';
  const h = clientHookHarness({
    'src/entities/listing/model/listingRentalPolicy.json': require('../../src/entities/listing/model/listingRentalPolicy.json'),
    'src/entities/listing/model/listingPhotoPreparation.ts': {prepareListingPhoto: () => assert.fail('Read recovery processed images')},
    'src/shared/config/v2Integration.ts': {v2IntegrationEnabled: () => true, publicationUploadOrigin: () => undefined},
    'src/shared/supabase/browserClient.ts': {supabaseBrowserClient: {auth: {
      onAuthStateChange: () => ({data: {subscription: {unsubscribe() {}}}})}}},
    'src/entities/listing/api/getListingActivityActor.ts': {getListingActivityActor: async () => {actorReads++; return {...actualActor};}},
    'src/entities/listing/api/publicationJourneyClient.ts': {publicationJourneyRequest: async (who, action, body, signal) => {
      calls.push({actor: {...who}, action, body: structuredClone(body), signal}); assert.equal(action, 'status');
      return reply(signal);
    }, putPublicationPart: () => assert.fail('Read recovery uploaded bytes')},
    'src/features/v2-shell/model/identityEvents.ts': {identityChangePending: () => false,
      ACTIVE_IDENTITY_CHANGED_EVENT: 'changed', ACTIVE_IDENTITY_CHANGING_EVENT: 'changing', ACTIVE_IDENTITY_STORAGE_KEY: 'identity'},
  });
  try {
    const {useOrdinaryPublication} = h.load('src/features/listing-create/model/useOrdinaryPublication.ts');
    await work({h, saved, calls, journal, mount: () => h.mount(() => useOrdinaryPublication(actor.userId)),
      renderUserBeforeEffects: userId => h.renderWithoutEffects(() => useOrdinaryPublication(userId)),
      reply(fn) {reply = fn;}, actor(who) {actualActor = who;}, get writes() {return writes;}, get actorReads() {return actorReads;}});
  } finally {
    h.close(); assert.equal(h.listenerCount('online'), 0); assert.equal(h.listenerCount('focus'), 0);
    for (const [k, descriptor] of Object.entries(previous)) {if (descriptor) Object.defineProperty(globalThis, k, descriptor); else delete globalThis[k];}
    if (origin === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL; else process.env.NEXT_PUBLIC_SUPABASE_URL = origin;
  }
}

test('focus and online events coalesce one recovery of a retryable unknown result, then stay quiet after confirmation', async t => {
  t.mock.timers.enable({apis: ['setTimeout', 'Date']});
  await fixture(async f => {
    f.mount(); await f.h.flush();
    assert.equal(f.h.current.view.phase, 'unknown'); assert.equal(f.h.current.contextReady, true); assert.equal(f.calls.length, 1);
    f.h.event('focus'); f.h.event('online'); await f.h.flush(); assert.equal(f.calls.length, 1);
    t.mock.timers.tick(10000); await f.h.flush();
    const pending = deferred(); f.reply(() => pending.promise);
    const reads = f.actorReads; f.h.event('focus'); f.h.event('online'); f.h.event('focus'); await f.h.flush();
    assert.equal(f.actorReads, reads + 1); assert.equal(f.calls.length, 2); assert.equal(f.h.current.view.phase, 'busy');
    f.h.event('focus'); f.h.event('online'); await f.h.flush(); assert.equal(f.calls.length, 2);
    pending.resolve(structuredClone(journey)); await f.h.flush();
    assert.equal(f.h.current.view.phase, 'published'); assert.equal(f.writes, 1);
    const known = JSON.parse(f.saved.get(key(actor))); assert.deepEqual(known.terminal.receipt, receipt);
    f.h.event('online'); f.h.event('focus'); await f.h.flush(); assert.equal(f.calls.length, 2); assert.equal(f.writes, 1);
  });
});

test('a saved terminal observation mounts without requesting a result even when transport would fail', async () => {
  await fixture(async f => {
    f.saved.set(key(actor), JSON.stringify({...f.journal, terminal: {version: 1, ...actor, requestKey, receipt}}));
    f.reply(async () => assert.fail('Cached confirmation performed HTTP'));
    f.mount(); await f.h.flush(); assert.equal(f.h.current.view.phase, 'published');
    assert.equal(f.h.current.view.message, 'previouslyPublished'); assert.equal(f.h.current.contextReady, true);
    assert.equal(f.h.current.timing, null); assert.equal(f.h.current.canDownloadTiming(), false);
    f.h.event('online'); f.h.event('focus'); await f.h.flush(); assert.equal(f.calls.length, 0); assert.equal(f.writes, 0);
  });
});

test('malformed status is not automatically repeated on focus or online', async () => {
  await fixture(async f => {
    f.reply(async () => ({schema_version: 3, unexpected: true})); f.mount(); await f.h.flush();
    assert.equal(f.h.current.view.recovery.code, 'invalid_response'); assert.equal(f.calls.length, 1);
    f.h.event('online'); f.h.event('focus'); await f.h.flush(); assert.equal(f.calls.length, 1); assert.equal(f.writes, 0);
  });
});

test('an identity change during event recovery cannot persist a late receipt or expose the former result', async t => {
  t.mock.timers.enable({apis: ['setTimeout', 'Date']});
  await fixture(async f => {
    f.mount(); await f.h.flush();
    const original = f.saved.get(key(actor)), pending = deferred(); f.reply(() => pending.promise);
    t.mock.timers.tick(10000); await f.h.flush();
    f.h.event('online'); await f.h.flush(); assert.equal(f.calls.length, 2);
    const other = {...actor, identityId: uuid(9)}; f.actor(other); f.h.event('changed'); await f.h.flush();
    assert.deepEqual(f.h.current.actor, other); assert.equal(f.h.current.view.phase, 'editing');
    pending.resolve(structuredClone(journey)); await f.h.flush();
    assert.equal(f.saved.get(key(actor)), original); assert.equal(f.saved.has(key(other)), false);
    assert.equal(f.writes, 0); assert.equal(f.h.current.view.receipt, null);
    assert.equal(f.h.current.view.phase, 'editing');
  });
});

test('ordinary timing download follows the exact active actor and report across focus recheck and identity replacement', async () => {
  await fixture(async f => {
    f.mount(); await f.h.flush(); assert.equal(f.h.current.timing, null);
    f.reply(async () => structuredClone(journey)); const session = f.h.current.session.current;
    await session.resume([]); await f.h.flush();
    const report = f.h.current.timing, download = f.h.current.canDownloadTiming;
    assert.equal(report.action, 'resume'); assert.equal(report.outcome, 'published'); assert.equal(download(), true);
    f.h.event('focus'); assert.equal(download(), false); assert.equal(f.h.current.timing, report);
    await f.h.flush(); assert.equal(f.h.current.timing, report); assert.equal(download(), true);
    f.h.event('changing'); assert.equal(download(), false); assert.equal(f.h.current.timing, null); assert.equal(session.getTimingSnapshot(), null);
    const other = {...actor, identityId: uuid(9)}; f.actor(other); f.h.event('changed'); await f.h.flush();
    assert.deepEqual(f.h.current.actor, other); assert.equal(f.h.current.timing, null); assert.equal(f.h.current.canDownloadTiming(), false);
    assert.equal(download(), false); assert.equal(f.calls.filter(call => call.action === 'status').length, 2);
  });
});

test('ordinary timing reset retires the captured download and unmount cannot expose stale evidence', async () => {
  await fixture(async f => {
    f.mount(); await f.h.flush(); f.reply(async () => structuredClone(journey));
    await f.h.current.session.current.resume([]); await f.h.flush();
    const download = f.h.current.canDownloadTiming, session = f.h.current.session.current;
    assert.equal(download(), true); await session.reset(); await f.h.flush();
    assert.equal(f.h.current.timing, null); assert.equal(download(), false); assert.equal(f.h.current.view.phase, 'editing');
    const finish = session.beginTiming('start'); finish('refused'); await f.h.flush();
    const currentDownload = f.h.current.canDownloadTiming; assert.equal(currentDownload(), true);
    f.h.close(); assert.equal(currentDownload(), false); assert.equal(session.getTimingSnapshot(), null);
  });
});

test('ordinary timing hides the former account and revokes captured downloads in a new-user render before effect cleanup', async () => {
  await fixture(async f => {
    f.mount(); await f.h.flush(); f.reply(async () => structuredClone(journey));
    await f.h.current.session.current.resume([]); await f.h.flush();
    const old = f.h.current, download = old.canDownloadTiming, report = old.timing, session = old.session.current;
    assert.equal(report.outcome, 'published'); assert.equal(download(), true);
    const next = f.renderUserBeforeEffects(uuid(99));
    assert.equal(next.actor.userId, actor.userId, 'old hook state is intentionally retained until effect cleanup');
    assert.equal(next.session.current, session); assert.equal(session.getTimingSnapshot(), report);
    assert.equal(next.timing, null); assert.equal(next.canDownloadTiming(), false); assert.equal(download(), false);
    assert.equal(f.calls.length, 2, 'render scope check must not request or retry publication');
  });
});
