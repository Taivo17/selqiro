'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {loader, deferred} = require('../helpers/jobs-public-loader.cjs');
const load = loader();
const {AdDraftError} = load('src/entities/advertising-draft/model/protocol.ts');
const {AdvertisingDraftSession} = load('src/features/advertising-draft/model/draftSession.ts');
const {EMPTY_ADVERTISING_DRAFT_FIELDS: emptyFields, serializeAdvertisingDraftFields: encode} = load('src/features/advertising-draft/model/creative.ts');
const {OwnerAdvertisingReviewSession, reviewMatchesSaved} = load('src/features/advertising-review/model/ownerSession.ts');
const {AdminAdvertisingReviewSession} = load('src/features/advertising-review/model/adminSession.ts');
const {createAdvertisingReviewClient} = load('src/features/advertising-review/model/client.ts');
const id = n => `12345678-1234-4234-8234-${String(n).padStart(12, '0')}`;
const saved = {revision: id(10), draftId: id(11), contentRevision: id(12)};
const fields = encode({...emptyFields, advertiserName: 'Testiklubi', headline: 'Trenn', description: 'Treening Paides',
  destinationUrl: 'https://example.com/', countryCode: 'EE', surface: 'jobs'});
const photo = {id: id(13), name: 'image.png', type: 'image/webp', lastModified: 1, byteLength: 3, width: 10, height: 10, sha256: 'a'.repeat(64)};
const review = (extra = {}) => ({id: id(50), version: id(50), draftRevision: saved.revision,
  draftId: saved.draftId, contentRevision: saved.contentRevision, status: 'pending', submittedAt: 1000,
  decidedAt: null, reason: null, linkCheck: 'not_configured', publishable: false, ...extra});
const detail = (item = review()) => ({review: item, identityId: id(2), record: item.status === 'stale' ? null : {
  revision: saved.revision, savedAt: 900, draft: {draftId: saved.draftId, contentRevision: saved.contentRevision, fields, photo}}});
const queue = () => ({items: [{review: review(), identityId: id(2), advertiserName: 'Testiklubi', countryCode: 'EE', surface: 'jobs', scope: 'country'}], nextCursor: null});
function context() {
  const abort = new AbortController();
  let value = {expectedUserId: id(1), expectedIdentityId: id(2), accessToken: 'test-token', generation: 1, signal: abort.signal};
  let active = true;
  return {actor: () => value, current: () => active, abort,
    revoke() {active = false; abort.abort(); value = null;},
    replace() {abort.abort(); value = {...value, generation: 2, signal: new AbortController().signal};},
  };
}
function ownerHarness(options = {}) {
  const ctx = context(); let readCount = 0, writeCount = 0, next = null, version = saved, allowed = true;
  const client = {
    ownerRead: async actor => {readCount++; return options.read ? options.read(actor, next) : {review: next, currentRevision: saved.revision};},
    submit: async (actor, command) => {writeCount++; next = review({id: command.requestId, version: command.requestId});
      return options.submit ? options.submit(actor, command, next) : {outcome: 'applied', review: next};},
  };
  const session = new OwnerAdvertisingReviewSession({client, actor: ctx.actor, current: ctx.current,
    saved: () => version, canSubmit: () => allowed, uuid: () => id(51)});
  return {session, ctx, client, get reads() {return readCount;}, get writes() {return writeCount;},
    setVersion(value) {version = value;}, setAllowed(value) {allowed = value;}};
}
function adminHarness(options = {}) {
  const ctx = context(); let current = detail(), writes = 0, reads = 0;
  const client = {
    list: async () => {if (options.list) return options.list(); return queue();},
    detail: async (actor, reviewId) => {reads++; return options.detail ? options.detail(actor, reviewId, current) : current;},
    decide: async (actor, command) => {writes++;
      current = detail(review({version: command.requestId, status: command.decision, reason: command.reason, decidedAt: 2000}));
      return options.decide ? options.decide(actor, command, current) : {outcome: 'applied', review: current.review};},
  };
  const session = new AdminAdvertisingReviewSession({client, actor: ctx.actor, current: ctx.current, uuid: () => id(60)});
  return {session, ctx, get writes() {return writes;}, get reads() {return reads;}, setDetail(value) {current = value;}};
}

test('saved submission binding exists only for a clean, confirmed, current draft', async () => {
  const content = {draftId: saved.draftId, contentRevision: saved.contentRevision, fields, photos: []};
  let stored = {revision: saved.revision, savedAt: 900, draft: content}, serial = 100;
  const session = new AdvertisingDraftSession({canAct: () => true, uuid: () => id(++serial), store: {
    read: async () => stored, compareAndWrite: async (_expected, draft) => stored = {revision: id(++serial), savedAt: 1000, draft},
  }});
  assert.equal(session.getSavedVersion(), null); await session.load();
  assert.deepEqual(session.getSavedVersion(), saved); assert.ok(Object.isFrozen(session.getSavedVersion()));
  session.change('headline', 'New text'); assert.equal(session.getSavedVersion(), null);
  await session.save(); assert.equal(session.getSavedVersion().revision, stored.revision);
  assert.equal(session.getSavedVersion().contentRevision, stored.draft.contentRevision);
  await session.discard(); assert.equal(session.getSavedVersion(), null);
  session.dispose(); assert.equal(session.getSavedVersion(), null);
});

test('edits made during save never obtain the confirmed older submission binding', async () => {
  const waiting = deferred(); let allowed = true;
  const session = new AdvertisingDraftSession({canAct: () => allowed, uuid: () => id(99), store: {
    read: async () => ({revision: saved.revision, savedAt: 900, draft: {draftId: saved.draftId, contentRevision: saved.contentRevision, fields, photos: []}}),
    compareAndWrite: async (_expected, draft) => {await waiting.promise; return {revision: id(100), savedAt: 1000, draft};},
  }});
  await session.load(); session.change('headline', 'First'); const pending = session.save();
  assert.equal(session.getSavedVersion(), null); session.change('headline', 'After'); waiting.resolve(); await pending;
  assert.equal(session.getState().dirty, true); assert.equal(session.getSavedVersion(), null);
  allowed = false; assert.equal(session.getSavedVersion(), null);
});

test('owner must read the current revision, finish changes and submit only once', async () => {
  const h = ownerHarness(); await h.session.submit(); assert.equal(h.writes, 0);
  await h.session.refresh(); h.setVersion(null); await h.session.submit(); assert.equal(h.writes, 0);
  h.setVersion(saved); h.setAllowed(false); await h.session.submit(); assert.equal(h.writes, 0);
  h.setAllowed(true); await h.session.submit(); assert.equal(h.writes, 1);
  assert.equal(h.session.getState().review.status, 'pending'); await h.session.submit(); assert.equal(h.writes, 1);
});

test('duplicate submit clicks cannot race a pending mutation', async () => {
  const waiting = deferred(), h = ownerHarness({submit: async (_actor, _command, item) => {await waiting.promise; return {outcome: 'applied', review: item};}});
  await h.session.refresh(); const first = h.session.submit(); await h.session.submit(); await h.session.refresh();
  assert.equal(h.writes, 1); assert.equal(h.reads, 1); waiting.resolve(); await first;
  assert.equal(h.session.getState().phase, 'ready');
});

test('a lost submit reply is confirmed by an exact saved-version read, never a repeated write', async () => {
  const h = ownerHarness({submit: async () => {throw new Error('network interrupted');}});
  await h.session.refresh(); await h.session.submit();
  assert.equal(h.writes, 1); assert.equal(h.reads, 2); assert.equal(h.session.getState().phase, 'ready');
  assert.equal(h.session.getState().review.id, id(51));
});

test('another tab winning the same revision also confirms a lost existing response', async () => {
  let reads = 0;
  const h = ownerHarness({read: async () => ({review: ++reads === 1 ? null : review(), currentRevision: saved.revision}),
    submit: async () => {throw new Error('existing reply was lost');}});
  await h.session.refresh(); await h.session.submit();
  assert.equal(h.writes, 1); assert.equal(h.session.getState().review.id, id(50));
  assert.equal(h.session.getState().phase, 'ready'); await h.session.submit(); assert.equal(h.writes, 1);
});

test('unconfirmed submit blocks another write and permits status reads only', async () => {
  const h = ownerHarness({read: async () => ({review: null, currentRevision: saved.revision}), submit: async () => {throw new Error('lost');}});
  await h.session.refresh(); await h.session.submit(); await h.session.submit(); await h.session.refresh();
  assert.equal(h.writes, 1); assert.equal(h.session.getState().phase, 'blocked'); assert.equal(h.session.getState().error, 'outcomeUnknown');
});

test('a different server revision cannot inherit the local approval or be submitted with a stale binding', async () => {
  const h = ownerHarness({read: async () => ({review: review({status: 'stale'}), currentRevision: id(88)})});
  await h.session.refresh(); await h.session.submit(); assert.equal(h.writes, 0);
  assert.equal(reviewMatchesSaved(review(), {...saved, revision: id(88)}), false);
  assert.equal(reviewMatchesSaved(review(), {...saved, contentRevision: id(88)}), false);
});

test('owner revocation/disposal ignores late private results without notifying old listeners', async () => {
  const waiting = deferred(), h = ownerHarness({read: async () => waiting.promise}); let changes = 0;
  h.session.subscribe(() => changes++); const pending = h.session.refresh();
  h.ctx.revoke(); h.session.dispose(); const before = changes;
  waiting.resolve({review: review(), currentRevision: saved.revision}); await pending;
  assert.equal(changes, before); assert.equal(h.session.getState().review, null); await h.session.submit(); assert.equal(h.writes, 0);
});

test('focus revalidation cannot accept an old actor reply and can observe the saved result with the new actor', async () => {
  const waiting = deferred(); let calls = 0;
  const h = ownerHarness({read: async () => ++calls === 1 ? waiting.promise : {review: review(), currentRevision: saved.revision}});
  const pending = h.session.refresh(); h.ctx.replace(); waiting.resolve({review: review(), currentRevision: saved.revision}); await pending;
  assert.equal(h.session.getState().review, null); assert.equal(h.session.getState().phase, 'blocked');
  await h.session.refresh(); assert.equal(h.session.getState().phase, 'ready'); assert.equal(h.session.getState().review.id, id(50));
});

test('admin queue authorization is server-controlled and a refused read reveals no rows', async () => {
  const h = adminHarness({list: async () => {throw new AdDraftError('refused');}});
  await h.session.open(id(50)); assert.equal(h.reads, 0); await h.session.load();
  assert.equal(h.session.getState().error, 'forbidden'); assert.equal(h.session.getState().queue, null);
  await h.session.decide('approved', 'Reviewed the creative.', true); assert.equal(h.writes, 0);
});

test('admin approval requires current content and a displayed verified image; corrections require an explanation', async () => {
  const h = adminHarness(); await h.session.load(); await h.session.open(id(50));
  await h.session.decide('approved', 'short', true); await h.session.decide('approved', 'Reviewed the creative.', false);
  await h.session.decide('approved', '', false);
  await h.session.decide('needs_changes', '', true); await h.session.decide('needs_changes', '   ', true);
  await h.session.decide('needs_changes', 'short', true);
  assert.equal(h.writes, 0); await h.session.decide('needs_changes', 'Please correct the displayed brand.', false);
  assert.equal(h.writes, 1); assert.equal(h.session.getState().detail.review.status, 'needs_changes');
  assert.equal(h.session.getState().queue.items.length, 0); await h.session.decide('approved', 'Another decision.', true); assert.equal(h.writes, 1);
});

test('approval without an explanation sends canonical null and the owner can read the resulting status', async () => {
  let command;
  const h = adminHarness({decide: async (_actor, sent, result) => {command=sent;return {outcome:'applied',review:result.review};}});
  await h.session.load(); await h.session.open(id(50)); await h.session.decide('approved', '   ', true);
  assert.equal(h.writes,1); assert.equal(command.reason,null); assert.equal(command.decision,'approved');
  const approved=h.session.getState().detail.review;
  assert.equal(approved.reason,null); assert.equal(approved.decidedAt,2000); assert.equal(approved.publishable,false);
  const owner=ownerHarness({read:async()=>({review:approved,currentRevision:saved.revision})});
  await owner.session.refresh();
  assert.equal(owner.session.getState().review.status,'approved');
  assert.equal(owner.session.getState().review.reason,null);
  await owner.session.submit(); assert.equal(owner.writes,0);
});

test('a lost reason-free approval reply is confirmed by one private read without another decision write', async () => {
  const h=adminHarness({decide:async()=>{throw new Error('lost null approval reply');}});
  await h.session.load(); await h.session.open(id(50)); await h.session.decide('approved','',true);
  assert.equal(h.writes,1); assert.equal(h.reads,2); assert.equal(h.session.getState().phase,'ready');
  assert.equal(h.session.getState().detail.review.reason,null);
  await h.session.decide('approved','',true); assert.equal(h.writes,1);
});

test('a reason-free decision cannot be confirmed by a different stored explanation', async () => {
  const h=adminHarness({decide:async()=>{throw new Error('lost');}, detail:async(_actor,_id,current)=>current.review.status==='pending'
    ? current : detail({...current.review,reason:'A different administrator note.'})});
  await h.session.load(); await h.session.open(id(50)); await h.session.decide('approved','',true);
  assert.equal(h.writes,1); assert.equal(h.session.getState().error,'conflict');
});

test('correction explanation is trimmed, saved and visible to the advertiser', async () => {
  const h=adminHarness(); await h.session.load(); await h.session.open(id(50));
  await h.session.decide('needs_changes','  Palun tee pildil olev tekst loetavaks.  ',false);
  const returned=h.session.getState().detail.review;
  assert.equal(returned.reason,'Palun tee pildil olev tekst loetavaks.');
  const owner=ownerHarness({read:async()=>({review:returned,currentRevision:saved.revision})});
  await owner.session.refresh();
  assert.equal(owner.session.getState().review.status,'needs_changes');
  assert.equal(owner.session.getState().review.reason,returned.reason);
});

test('private review transport sends an explicit null approval reason and reads it back', async () => {
  const ctx=context(),requests=[];
  const client=createAdvertisingReviewClient(async(url,init)=>{
    requests.push({url,init}); const sent=JSON.parse(init.body);
    return new Response(JSON.stringify({outcome:'applied',review:review({status:'approved',version:sent.requestId,reason:null,decidedAt:2000})}),
      {headers:{'content-type':'application/json'}});
  });
  const result=await client.decide(ctx.actor(),{reviewId:id(50),expectedVersion:id(50),decision:'approved',reason:null,requestId:id(60)});
  assert.equal(requests.length,1); assert.equal(requests[0].url,'/api/v2/advertising-review/admin-decide');
  assert.equal(JSON.parse(requests[0].init.body).reason,null); assert.equal(result.review.reason,null);
  assert.equal(result.review.publishable,false); assert.equal(result.review.linkCheck,'not_configured');
});

test('lost decision replies require the exact request id, status and reason on readback', async () => {
  const h = adminHarness({decide: async () => {throw new Error('lost decision reply');}});
  await h.session.load(); await h.session.open(id(50)); await h.session.decide('approved', 'Reviewed image, text and scope.', true);
  assert.equal(h.writes, 1); assert.equal(h.reads, 2); assert.equal(h.session.getState().phase, 'ready');
  assert.equal(h.session.getState().detail.review.version, id(60)); assert.equal(h.session.getState().detail.review.publishable, false);
});

test('a concurrent different decision is a conflict, not confirmation of this administrator action', async () => {
  const h = adminHarness({decide: async () => {throw new Error('lost');}, detail: async (_actor, _id, current) => current.review.status === 'pending'
    ? current : detail(review({version: id(61), status: 'needs_changes', reason: 'Correct the destination link.', decidedAt: 2000}))});
  await h.session.load(); await h.session.open(id(50)); await h.session.decide('approved', 'Reviewed image, text and scope.', true);
  assert.equal(h.session.getState().error, 'conflict'); assert.equal(h.writes, 1);
  await h.session.decide('approved', 'Reviewed image, text and scope.', true); assert.equal(h.writes, 1);
});

test('an unconfirmed decision remains read-only and ignores repeated clicks', async () => {
  const h = adminHarness({decide: async () => {throw new Error('lost');}, detail: async () => detail()});
  await h.session.load(); await h.session.open(id(50)); await h.session.decide('approved', 'Reviewed image, text and scope.', true);
  await h.session.decide('approved', 'Reviewed image, text and scope.', true); await h.session.check();
  assert.equal(h.writes, 1); assert.equal(h.session.getState().error, 'outcomeUnknown');
});

test('a stale saved version cannot be decided even when the queue previously showed it', async () => {
  const h = adminHarness(); await h.session.load(); h.setDetail(detail(review({status: 'stale'}))); await h.session.open(id(50));
  assert.equal(h.session.getState().detail.record, null);
  await h.session.decide('approved', 'Reviewed image, text and scope.', true); assert.equal(h.writes, 0);
});

test('administrator logout clears the controller and ignores a late decision response', async () => {
  const waiting = deferred(), h = adminHarness({decide: async (_actor, _command, result) => {await waiting.promise; return {outcome: 'applied', review: result.review};}});
  await h.session.load(); await h.session.open(id(50)); const pending = h.session.decide('approved', 'Reviewed image, text and scope.', true);
  h.ctx.revoke(); h.session.dispose(); waiting.resolve(); await pending;
  assert.equal(h.session.getState().queue, null); assert.equal(h.session.getState().detail, null);
});

test('review transport uses only private authenticated no-cache endpoints and does not fetch ad destinations', async () => {
  const requests = [], ctx = context();
  const client = createAdvertisingReviewClient(async (url, init) => {requests.push({url, init});
    return new Response(JSON.stringify({review: review(), currentRevision: saved.revision}), {headers: {'content-type': 'application/json'}});});
  const result = await client.ownerRead(ctx.actor()); assert.equal(result.review.publishable, false);
  assert.equal(requests.length, 1); assert.equal(requests[0].url, '/api/v2/advertising-review/owner-read');
  assert.equal(requests[0].init.headers.get('authorization'), 'Bearer test-token'); assert.equal(requests[0].init.cache, 'no-store');
  assert.deepEqual(JSON.parse(requests[0].init.body), {expectedUserId: id(1), expectedIdentityId: id(2)});
  ctx.revoke(); await assert.rejects(() => client.ownerRead({...ctx.actor(), signal: AbortSignal.abort()}), error => error.code === 'context_changed');
  assert.equal(requests.length, 1);
});

test('recognized administrator revocation removes already loaded private rows and detail', async () => {
  let refused = false;
  const h = adminHarness({detail: async (_actor, _id, current) => {
    if (refused) throw new AdDraftError('refused'); return current;
  }});
  await h.session.load(); await h.session.open(id(50)); assert.ok(h.session.getState().detail);
  refused = true; await h.session.refresh();
  assert.equal(h.session.getState().error, 'forbidden');
  assert.equal(h.session.getState().queue, null); assert.equal(h.session.getState().detail, null);
});

test('authorization failure during ambiguous decision confirmation also hides private data', async () => {
  let refused = false;
  const h = adminHarness({detail: async (_actor, _id, current) => {
    if (refused) throw new AdDraftError('unauthorized'); return current;
  }, decide: async () => {refused = true; throw new Error('lost reply');}});
  await h.session.load(); await h.session.open(id(50)); await h.session.decide('approved', 'Reviewed image, text and scope.', true);
  assert.equal(h.writes, 1); assert.equal(h.session.getState().error, 'forbidden');
  assert.equal(h.session.getState().queue, null); assert.equal(h.session.getState().detail, null);
  await h.session.decide('approved', 'Reviewed image, text and scope.', true); assert.equal(h.writes, 1);
});

test('private review image is verified against its exact length and digest before display', async () => {
  const {createHash} = require('node:crypto'), data = Buffer.from('synthetic-webp'), ctx = context(), requests = [];
  const descriptor = {...photo, byteLength: data.length, sha256: createHash('sha256').update(data).digest('hex')};
  let bytes = data;
  const client = createAdvertisingReviewClient(async (url, init) => {requests.push({url, init});
    return new Response(bytes, {headers: {'content-type': 'image/webp'}});});
  const image = await client.photo(ctx.actor(), id(50), id(50), descriptor);
  assert.equal(await image.text(), 'synthetic-webp');
  assert.deepEqual(JSON.parse(requests[0].init.body), {expectedUserId: id(1), expectedIdentityId: id(2), reviewId: id(50), expectedVersion: id(50), photoId: id(13)});
  assert.equal(requests[0].url, '/api/v2/advertising-review/admin-photo'); assert.equal(requests[0].init.credentials, 'omit');
  bytes = Buffer.from('different-webp'); await assert.rejects(() => client.photo(ctx.actor(), id(50), id(50), descriptor), error => error.code === 'unavailable');
  bytes = Buffer.from('oversize-webp-image'); await assert.rejects(() => client.photo(ctx.actor(), id(50), id(50), descriptor), error => error.code === 'unavailable');
});
