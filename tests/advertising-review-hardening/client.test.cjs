/* eslint-disable @typescript-eslint/no-require-imports */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {loader, deferred} = require('../helpers/jobs-public-loader.cjs');
const f = require('../advertising-review/fixtures.cjs');
const load = loader();
const {AdDraftError} = load('src/entities/advertising-draft/model/protocol.ts');
const {createAdvertisingReviewClient} = load('src/features/advertising-review/model/client.ts');
const {AdminAdvertisingReviewSession} = load('src/features/advertising-review/model/adminSession.ts');
const {AdvertisingReviewAiSession} = load('src/features/advertising-review/model/aiSession.ts');
const {AdvertisingReviewReasonSession} = load('src/features/advertising-review/model/reasonSession.ts');
const {AdvertisingLinkSafetySession} = load('src/features/advertising-link-safety/model/session.ts');
const id = n => `12345678-1234-4234-8234-${String(n).padStart(12, '0')}`;
const tick = () => new Promise(resolve => setImmediate(resolve));
const actor = () => ({...f.actor, accessToken: 'synthetic-token', generation: 1, signal: new AbortController().signal});
const detail = (review = f.review(), record = f.record()) => ({review, identityId: f.I, record});
const queue = value => ({items: [{review: value.review, identityId: f.I, advertiserName: 'Synthetic advertiser',
  countryCode: 'EE', surface: 'services', scope: 'country'}], nextCursor: null});
const errorResponse = (code, status) => new Response(JSON.stringify({error: code}), {status, headers: {'content-type': 'application/json'}});
function harness(options = {}) {
  let currentActor = actor(), currentDetail = detail();
  const counts = {list: 0, detail: 0, decide: 0};
  const client = {
    list: async () => {counts.list++; return queue(currentDetail);},
    detail: async () => {counts.detail++; return options.read ? options.read(currentDetail) : currentDetail;},
    decide: async (_actor, command) => {
      counts.decide++;
      currentDetail = {...currentDetail, review: {...currentDetail.review, version: command.requestId,
        status: command.decision, reason: command.reason, reasonBundle: command.reasonBundle, decidedAt: Date.now()}};
      const result = {outcome: 'applied', review: currentDetail.review};
      return options.decide ? options.decide(command, result) : result;
    },
  };
  const session = new AdminAdvertisingReviewSession({client, actor: () => currentActor, current: () => true, uuid: () => id(60)});
  return {session, counts, actor: () => currentActor,
    replaceActor() {currentActor = {...actor(), generation: currentActor.generation + 1};},
    setDetail(value) {currentDetail = value;},
    invalidate(code = 'conflict') {session.invalidate({actor: currentActor, reviewId: f.R, expectedVersion: f.R, code});},
    async open() {await session.load(); await session.open(f.R);},
  };
}

for (const [code, status] of [['conflict', 409], ['unauthorized', 401], ['refused', 403], ['context_changed', 409], ['unavailable', 503]]) {
  test(`photo transport preserves ${code} without retrying the rejected version`, async () => {
    const requests = [], client = createAdvertisingReviewClient(async (url, init) => {
      requests.push({url, init}); return errorResponse(code, status);
    });
    await assert.rejects(() => client.photo(actor(), f.R, f.R, f.photo()), error => error instanceof AdDraftError && error.code === code);
    await tick(); await tick();
    assert.equal(requests.length, 1);
    assert.equal(requests[0].url, '/api/v2/advertising-review/admin-photo');
    assert.equal(requests[0].init.cache, 'no-store');
    assert.equal(requests[0].init.credentials, 'omit');
    assert.equal(requests[0].init.redirect, 'error');
    assert.equal(requests[0].init.referrerPolicy, 'no-referrer');
    assert.deepEqual(JSON.parse(requests[0].init.body), {...f.actor, reviewId: f.R, expectedVersion: f.R, photoId: f.P});
  });
}

test('a bounded photo error body cannot expose arbitrary server text or consume an unbounded stream', async () => {
  let canceled = false;
  const client = createAdvertisingReviewClient(async () => new Response(new ReadableStream({
    start(controller) {controller.enqueue(new TextEncoder().encode('private upstream text '.repeat(400)));},
    cancel() {canceled = true;},
  }), {status: 409, headers: {'content-type': 'application/json'}}));
  await assert.rejects(() => client.photo(actor(), f.R, f.R, f.photo()), error => error.code === 'conflict' && error.message === 'conflict');
  assert.equal(canceled, true);
});

test('image scope cancellation aborts the fetch and rejects a late response without a second request', async () => {
  const waiting = deferred(), cancellation = new AbortController(); let calls = 0, requestSignal;
  const client = createAdvertisingReviewClient(async (_url, init) => {calls++; requestSignal = init.signal; return waiting.promise;});
  const pending = client.photo(actor(), f.R, f.R, f.photo(), cancellation.signal);
  await tick(); cancellation.abort();
  await assert.rejects(pending, error => error.code === 'context_changed');
  assert.equal(requestSignal.aborted, true);
  waiting.resolve(new Response('late', {headers: {'content-type': 'image/webp'}})); await tick();
  assert.equal(calls, 1);
});

test('canceling an image also cancels a response stream that has not finished', async () => {
  const cancellation = new AbortController(); let canceled = false;
  const client = createAdvertisingReviewClient(async () => new Response(new ReadableStream({
    start(controller) {controller.enqueue(new Uint8Array([1]));}, cancel() {canceled = true;},
  }), {headers: {'content-type': 'image/webp'}}));
  const pending = client.photo(actor(), f.R, f.R, f.photo(), cancellation.signal);
  await tick(); cancellation.abort();
  await assert.rejects(pending, error => error.code === 'context_changed');
  assert.equal(canceled, true);
});

test('an aborted actor or image scope cannot start a private image request', async () => {
  let calls = 0;
  const client = createAdvertisingReviewClient(async () => {calls++; throw new Error('must not fetch');});
  await assert.rejects(() => client.photo({...actor(), signal: AbortSignal.abort()}, f.R, f.R, f.photo()), error => error.code === 'context_changed');
  await assert.rejects(() => client.photo(actor(), f.R, f.R, f.photo(), AbortSignal.abort()), error => error.code === 'context_changed');
  assert.equal(calls, 0);
});

test('a terminal image conflict removes the whole selected review and requires explicit fresh information', async () => {
  const h = harness(); await h.open();
  h.invalidate();
  assert.equal(h.session.getState().detail, null);
  assert.equal(h.session.getState().error, 'reviewChanged');
  assert.deepEqual(h.session.getState().queue.items, []);
  const before = {...h.counts};
  await h.session.resume(); await h.session.open(f.R); await h.session.decide('approved', '', true);
  assert.deepEqual(h.counts, before);
  const newReview = f.review({id: id(90), version: id(90), draftRevision: id(91), contentRevision: id(92)});
  h.setDetail(detail(newReview, f.record({revision: id(91), draft: {...f.record().draft, contentRevision: id(92)}})));
  await h.session.refresh(); await h.session.open(id(90));
  assert.equal(h.session.getState().detail.review.version, id(90));
  assert.equal(h.session.getState().phase, 'ready');
});

test('an already approved detail is also retired when its saved image or draft becomes stale', async () => {
  const h = harness(); await h.open(); await h.session.decide('approved', '', true);
  const reviewed = h.session.getState().detail.review;
  h.session.invalidate({actor: h.actor(), reviewId: reviewed.id, expectedVersion: reviewed.version, code: 'conflict'});
  assert.equal(h.session.getState().detail, null);
  assert.equal(h.session.getState().error, 'reviewChanged');
  await h.session.resume(); assert.equal(h.counts.detail, 1);
});

for (const code of ['unauthorized', 'refused', 'context_changed']) {
  test(`${code} removes queue and detail rather than leaving a cached image or decision`, async () => {
    const h = harness(); await h.open(); h.invalidate(code);
    assert.equal(h.session.getState().detail, null); assert.equal(h.session.getState().queue, null);
    assert.equal(h.session.getState().error, 'forbidden');
    await h.session.resume(); await h.session.decide('approved', '', true);
    assert.equal(h.counts.list, 1); assert.equal(h.counts.detail, 1); assert.equal(h.counts.decide, 0);
  });
}

test('an error from another version or retired actor cannot invalidate the newly selected review', async () => {
  const h = harness(); await h.open(); const oldActor = h.actor();
  h.session.invalidate({actor: h.actor(), reviewId: f.R, expectedVersion: id(99), code: 'conflict'});
  assert.ok(h.session.getState().detail);
  h.replaceActor();
  h.session.invalidate({actor: oldActor, reviewId: f.R, expectedVersion: f.R, code: 'conflict'});
  assert.ok(h.session.getState().detail);
});

test('a concurrent same-binding access denial escalates a photo conflict and cannot be weakened by a later conflict', async () => {
  const h = harness(); await h.open();
  h.invalidate('conflict'); assert.ok(h.session.getState().queue);
  h.invalidate('refused');
  assert.equal(h.session.getState().queue, null); assert.equal(h.session.getState().detail, null);
  assert.equal(h.session.getState().error, 'forbidden');
  h.invalidate('conflict'); assert.equal(h.session.getState().error, 'forbidden');
  await h.session.resume(); assert.equal(h.counts.list, 1); assert.equal(h.counts.detail, 1);
});

test('fresh detail returning a stale review and no record cannot be approved or reuse old content', async () => {
  const h = harness(); await h.open(); h.setDetail(detail(f.review({status: 'stale'}), null));
  await h.session.refresh();
  assert.equal(h.session.getState().detail.record, null);
  await h.session.decide('approved', '', true); assert.equal(h.counts.decide, 0);
});

test('photo invalidation during a sent decision preserves its exact pending receipt and never restores obsolete detail', async () => {
  const waiting = deferred(), h = harness({decide: async (_command, result) => {await waiting.promise; return result;}});
  await h.open(); const pending = h.session.decide('approved', '', true);
  h.invalidate();
  assert.equal(h.session.getState().phase, 'deciding'); assert.equal(h.session.getState().detail, null);
  await h.session.refresh(); await h.session.decide('approved', '', true);
  assert.equal(h.counts.decide, 1); assert.equal(h.counts.detail, 1);
  waiting.resolve(); await pending;
  assert.equal(h.session.getState().phase, 'blocked'); assert.equal(h.session.getState().detail, null);
  assert.equal(h.session.getState().error, 'reviewChanged');
  await h.session.resume(); assert.equal(h.counts.detail, 1);
  await h.session.check(); assert.equal(h.counts.detail, 1, 'the exact received decision already settled its request');
});

test('an invalidated pending decision with a lost reply requires one explicit readback and cannot be written again', async () => {
  const waiting = deferred(), h = harness({decide: async () => {await waiting.promise; throw new Error('lost receipt');}});
  await h.open(); const pending = h.session.decide('approved', '', true); h.invalidate();
  waiting.resolve(); await pending;
  assert.equal(h.session.getState().error, 'outcomeUnknown'); assert.equal(h.session.getState().detail, null);
  assert.equal(h.counts.detail, 1, 'terminal invalidation must not trigger an automatic status read');
  await h.session.decide('approved', '', true); await h.session.resume();
  assert.equal(h.counts.decide, 1); assert.equal(h.counts.detail, 1);
  await h.session.check();
  assert.equal(h.counts.detail, 2); assert.equal(h.session.getState().detail.review.status, 'approved');
  await h.session.check(); assert.equal(h.counts.detail, 2); assert.equal(h.counts.decide, 1);
});

test('a conflicting decision response clears the detail instead of leaving its old images mounted', async () => {
  const h = harness({decide: async () => {throw new AdDraftError('conflict');}});
  await h.open(); await h.session.decide('approved', '', true);
  assert.equal(h.session.getState().detail, null); assert.equal(h.session.getState().error, 'conflict');
  await h.session.resume(); assert.equal(h.counts.detail, 1);
});

for (const kind of ['analysis', 'reason', 'link']) {
  test(`${kind} reports recognized stale/auth failures to the selected review, while provider failures stay advisory`, async () => {
    const currentActor = actor(), failures = [];
    let code = 'unavailable';
    const fail = async () => {throw new AdDraftError(code);};
    const common = {actor: () => currentActor, current: () => true, onInvalidated: value => failures.push(value),
      binding: {reviewId: f.R, expectedVersion: f.R, draftRevision: f.N}};
    const session = kind === 'analysis' ? new AdvertisingReviewAiSession({...common, client: {read: fail, analyze: fail}})
      : kind === 'link' ? new AdvertisingLinkSafetySession({...common, client: {read: fail, check: fail}})
        : new AdvertisingReviewReasonSession({...common, client: {read: fail, compose: fail},
          sourceLanguage: 'et', targetLanguage: 'en', uuid: () => id(71)});
    if (kind === 'reason') session.setSource('Palun muuda pildi pealkirja.');
    const run = () => kind === 'reason' ? session.compose() : session.load();
    await run(); assert.deepEqual(failures, []);
    code = 'conflict'; await run();
    assert.equal(failures.at(-1).code, 'conflict'); assert.equal(failures.at(-1).reviewId, f.R);
    assert.equal(failures.at(-1).expectedVersion, f.R); assert.equal(failures.at(-1).actor, currentActor);
    code = 'refused'; await run(); assert.equal(failures.at(-1).code, 'refused');
    session.dispose(); const before = failures.length; await run(); assert.equal(failures.length, before);
  });
}
