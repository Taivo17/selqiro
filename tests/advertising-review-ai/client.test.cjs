'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {loader, deferred} = require('../helpers/jobs-public-loader.cjs');
const load = loader();
const {AdDraftError} = load('src/entities/advertising-draft/model/protocol.ts');
const {AD_REVIEW_AI_POLICY_VERSION: policyVersion} = load('src/entities/advertising-review-ai/model/protocol.ts');
const {AdvertisingReviewAiSession} = load('src/features/advertising-review/model/aiSession.ts');
const {AdvertisingReviewReasonSession} = load('src/features/advertising-review/model/reasonSession.ts');
const {createAdvertisingReviewAiClient} = load('src/features/advertising-review/model/aiClient.ts');
const {OwnerAdvertisingReviewSession} = load('src/features/advertising-review/model/ownerSession.ts');
const {AdminAdvertisingReviewSession, decisionMatches} = load('src/features/advertising-review/model/adminSession.ts');
const id = n => `12345678-1234-4234-8234-${String(n).padStart(12, '0')}`;
const binding = {reviewId: id(10), expectedVersion: id(11)};
const source = 'Palun suurenda reklaampildil pakkumise teksti.';
const translated = 'Suurenna mainoskuvassa olevan tarjouksen tekstiä.';
const analysis = {languageCodes: ['fi'], extractedText: 'Hinauspalvelu 4 t', translationEt: 'Puksiirabi 4 t', summaryEt: 'Puksiirabi pakkumine.',
  verdict: 'no_issues', findings: [], uncertaintiesEt: []};
const job = (extra = {}) => ({id: id(12), kind: 'analysis', reviewId: binding.reviewId, reviewVersion: binding.expectedVersion,
  state: 'completed', createdAt: 1000, finishedAt: 1100, policyVersion, model: 'test-model', result: analysis, error: null, ...extra});
const read = (extra = {}) => ({configured: true, reviewId: binding.reviewId, reviewVersion: binding.expectedVersion,
  analysis: null, composition: null, ...extra});
function context() {
  const abort = new AbortController(); let active = true;
  let actor = {expectedUserId: id(1), expectedIdentityId: id(2), accessToken: 'test-token', generation: 1, signal: abort.signal};
  return {actor: () => actor, current: () => active, revoke() {active = false; abort.abort(); actor = null;},
    replace() {abort.abort(); actor = {...actor, generation: 2, signal: new AbortController().signal};}};
}
function reasonHarness(options = {}) {
  const ctx = context(); let calls = 0, reads = 0, last;
  const client = {
    compose: async (_actor, command) => {calls++; last = command;
      if (options.compose) return options.compose(command);
      return read({composition: job({id: command.requestId, kind: 'composition', result: {
        sourceText: command.sourceText, sourceLanguage: command.sourceLanguage, targetLanguage: command.targetLanguage,
        reasonCode: command.reasonCode, translatedText: translated}})});},
    read: async () => {reads++; return options.read ? options.read(last) : read();},
  };
  const session = new AdvertisingReviewReasonSession({client, binding, actor: ctx.actor, current: ctx.current,
    sourceLanguage: options.sourceLanguage ?? 'et', targetLanguage: options.targetLanguage === undefined ? 'fi' : options.targetLanguage,
    uuid: () => id(20)});
  return {ctx, session, get calls() {return calls;}, get reads() {return reads;}, get command() {return last;}};
}
function aiHarness(options = {}) {
  const ctx = context(); let calls = 0, reads = 0;
  const client = {read: async () => {reads++; return options.read ? options.read() : read();},
    analyze: async (_actor, command) => {calls++; return options.analyze ? options.analyze(command) : read({analysis: job({id: command.requestId})});}};
  const session = new AdvertisingReviewAiSession({client, binding, actor: ctx.actor, current: ctx.current, uuid: () => id(21)});
  return {ctx, session, get calls() {return calls;}, get reads() {return reads;}};
}

test('AI translation is a draft until the exact displayed outgoing message is confirmed', async () => {
  const h = reasonHarness(); h.session.setSource('  ' + source + '  '); await h.session.compose();
  assert.equal(h.calls, 1); assert.equal(h.command.sourceText, source); assert.equal(h.session.getState().outgoingText, translated);
  assert.equal(h.session.getDecision(), null); h.session.confirm(true);
  assert.deepEqual(h.session.getDecision(), {reason: translated, reasonBundle: {sourceText: source, sourceLanguage: 'et', translatedText: translated, targetLanguage: 'fi'}});
});
test('editing the source immediately removes an old translation and its confirmation', async () => {
  const h = reasonHarness(); h.session.setSource(source); await h.session.compose(); h.session.confirm(true);
  h.session.setSource(source + ' Kontrolli ka telefonivaadet.');
  assert.equal(h.session.getState().outgoingText, ''); assert.equal(h.session.getState().confirmed, false);
  assert.equal(h.session.getDecision(), null); assert.equal(h.session.getState().error, 'reasonChanged');
});
test('editing the recipient text invalidates confirmation and sends the exact edited message', async () => {
  const h = reasonHarness(); h.session.setSource(source); await h.session.compose(); h.session.confirm(true);
  h.session.setOutgoing('  ' + translated + ' Tarkista myös puhelinnäkymä.  ');
  assert.equal(h.session.getDecision(), null); assert.equal(h.session.getState().origin, 'manual'); h.session.confirm(true);
  assert.equal(h.session.getDecision().reason, translated + ' Tarkista myös puhelinnäkymä.');
  assert.equal(h.session.getDecision().reasonBundle.translatedText, h.session.getDecision().reason);
});
test('changing category or source language invalidates a prepared message', async () => {
  const h = reasonHarness(); h.session.setSource(source); await h.session.compose(); h.session.confirm(true);
  h.session.setCategory('cropped_text'); assert.equal(h.session.getState().outgoingText, ''); assert.equal(h.session.getDecision(), null);
  await h.session.compose(); h.session.confirm(true); h.session.setSourceLanguage('en');
  assert.equal(h.session.getState().outgoingText, ''); assert.equal(h.session.getState().confirmed, false);
});
test('reviewer-selected wording examples do not call AI or invent a recipient language', () => {
  const h = reasonHarness({targetLanguage: null}); h.session.setCategory('unreadable_text'); h.session.useTemplate();
  assert.ok(h.session.getState().sourceText.includes('loetav')); assert.equal(h.calls, 0);
  assert.equal(h.session.getDecision().reasonBundle, null);
});
test('same-language correction stays manual and stores original plus exact recipient text', () => {
  const h = reasonHarness({targetLanguage: 'et'}); h.session.setSource(source);
  assert.deepEqual(h.session.getDecision(), {reason: source, reasonBundle: {sourceText: source, sourceLanguage: 'et', translatedText: source, targetLanguage: 'et'}});
  assert.equal(h.calls, 0);
});
test('legacy unknown-language correction is shown as written without false language metadata', () => {
  const h = reasonHarness({targetLanguage: null}); h.session.setSource('Please make all important advertisement text readable.');
  assert.equal(h.session.getDecision().reasonBundle, null); assert.match(h.session.getDecision().reason, /^Please/);
});
test('manual translated message can be confirmed during an AI outage', async () => {
  const h = reasonHarness({compose: async () => {throw new AdDraftError('unavailable');}});
  h.session.setSource(source); await h.session.compose(); assert.equal(h.session.getState().pending, true);
  h.session.setOutgoing(translated); h.session.confirm(true);
  assert.equal(h.session.getDecision().reason, translated); assert.equal(h.calls, 1);
});
test('a source edit during an in-flight call prevents late translation from repopulating the form', async () => {
  const waiting = deferred(); let command;
  const h = reasonHarness({compose: async value => {command = value; return waiting.promise;}});
  h.session.setSource(source); const pending = h.session.compose(); h.session.setSource(source + ' Uus selgitus.');
  waiting.resolve(read({composition: job({id: command.requestId, kind: 'composition', result: {...command, translatedText: translated}})}));
  await pending; assert.equal(h.session.getState().outgoingText, ''); assert.equal(h.session.getDecision(), null);
  assert.equal(h.session.getState().error, 'reasonChanged');
});
test('a manually entered translation is never overwritten by a late provider response', async () => {
  const waiting = deferred(); let command;
  const h = reasonHarness({compose: async value => {command = value; return waiting.promise;}});
  h.session.setSource(source); const pending = h.session.compose(); h.session.setOutgoing(translated + ' Oma viesti.'); h.session.confirm(true);
  waiting.resolve(read({composition: job({id: command.requestId, kind: 'composition', result: {...command, translatedText: translated}})}));
  await pending; assert.equal(h.session.getDecision().reason, translated + ' Oma viesti.'); assert.equal(h.session.getState().error, null);
});
test('compose prevents duplicate calls and an uncertain result permits reads only', async () => {
  const waiting = deferred(), h = reasonHarness({compose: async () => waiting.promise});
  h.session.setSource(source); const pending = h.session.compose(); await h.session.compose(); assert.equal(h.calls, 1);
  waiting.reject(new Error('response lost')); await pending; await h.session.compose(); await h.session.check();
  assert.equal(h.calls, 1); assert.equal(h.reads, 3); assert.equal(h.session.getState().pending, true);
  assert.equal(h.session.getDecision(), null);
});
test('lost compose response adopts only an exact current source-language-target-category result', async () => {
  const h = reasonHarness({compose: async () => {throw new Error('lost');}, read: command => read({composition: job({
    id: command.requestId, kind: 'composition', result: {...command, translatedText: translated}})})});
  h.session.setSource(source); await h.session.compose(); h.session.confirm(true);
  assert.equal(h.calls, 1); assert.equal(h.reads, 1); assert.equal(h.session.getDecision().reason, translated);
});
test('same-input server deduplication can reuse an earlier job without another provider request', async () => {
  const h = reasonHarness({compose: async () => {throw new Error('lost deduplicated reply');}, read: command => read({composition: job({
    id: id(99), kind: 'composition', result: {...command, translatedText: translated}})})});
  h.session.setSource(source); await h.session.compose(); h.session.confirm(true);
  assert.equal(h.session.getDecision().reason, translated); assert.equal(h.calls, 1);
});
test('another tab different composition and another review version cannot be adopted', async () => {
  const h = reasonHarness({compose: async () => {throw new Error('lost');}, read: command => read({composition: job({id: id(99), kind: 'composition',
    result: {...command, sourceText: 'Different content from another tab.', translatedText: translated}})})});
  h.session.setSource(source); await h.session.compose(); assert.equal(h.session.getState().pending, true); assert.equal(h.session.getState().outgoingText, '');
  const changed = reasonHarness({compose: async command => read({reviewVersion: id(88), composition: job({id: command.requestId, kind: 'composition', result: {...command, translatedText: translated}})})});
  changed.session.setSource(source); await changed.session.compose(); assert.equal(changed.session.getState().outgoingText, ''); assert.equal(changed.session.getState().error, 'aiStale');
});
test('invalid translation cannot be confirmed even if the request id matches', async () => {
  const h = reasonHarness({compose: async command => read({composition: job({id: command.requestId, kind: 'composition', result: {...command,
    targetLanguage: 'ru', translatedText: translated}})})});
  h.session.setSource(source); await h.session.compose(); h.session.confirm(true);
  assert.equal(h.session.getDecision(), null); assert.equal(h.session.getState().error, 'reasonFailed');
});
test('both sides of a correction require 10–1000 trimmed characters', () => {
  const h = reasonHarness(); h.session.setSource('short'); h.session.setOutgoing(translated); h.session.confirm(true); assert.equal(h.session.getDecision(), null);
  h.session.setSource(source); h.session.setOutgoing('short'); h.session.confirm(true); assert.equal(h.session.getDecision(), null);
  h.session.setOutgoing('x'.repeat(1001)); h.session.confirm(true); assert.equal(h.session.getDecision(), null);
  h.session.setOutgoing(translated); h.session.confirm(true); assert.ok(h.session.getDecision());
});
test('logout and unmount erase private correction content and suppress late updates', async () => {
  const waiting = deferred(); let command, changes = 0;
  const h = reasonHarness({compose: async value => {command = value; return waiting.promise;}});
  h.session.subscribe(() => changes++); h.session.setSource(source); const pending = h.session.compose(); h.ctx.revoke(); h.session.dispose(); const before = changes;
  waiting.resolve(read({composition: job({id: command.requestId, kind: 'composition', result: {...command, translatedText: translated}})})); await pending;
  assert.equal(changes, before); assert.equal(h.session.getState().sourceText, ''); assert.equal(h.session.getDecision(), null);
});
test('a renewed actor cannot inherit a translation response from the previous actor', async () => {
  const waiting = deferred(); let command;
  const h = reasonHarness({compose: async value => {command = value; return waiting.promise;}});
  h.session.setSource(source); const pending = h.session.compose(); h.ctx.replace();
  waiting.resolve(read({composition: job({id: command.requestId, kind: 'composition', result: {...command, translatedText: translated}})})); await pending;
  assert.equal(h.session.getState().sourceText, ''); assert.equal(h.session.getState().outgoingText, '');
});

test('AI disabled performs no analysis mutation and does not change any official review', async () => {
  const h = aiHarness({read: async () => read({configured: false})}); await h.session.load(); await h.session.analyze();
  assert.equal(h.calls, 0); assert.equal(h.session.getState().value.configured, false);
});
test('analysis no_issues remains assistance and returns no approval or publication mutation', async () => {
  const h = aiHarness(); await h.session.load(); await h.session.analyze();
  assert.equal(h.session.getState().value.analysis.result.verdict, 'no_issues'); assert.equal(h.calls, 1);
  assert.equal('status' in h.session.getState().value, false); assert.equal('publishable' in h.session.getState().value, false);
});
test('in-progress and unconfirmed analysis refreshes read status without another provider request', async () => {
  let state = read(), h = aiHarness({read: async () => state, analyze: async () => {throw new Error('lost');}});
  await h.session.load(); await h.session.analyze(); assert.equal(h.calls, 1); assert.equal(h.session.getState().pending, true);
  await h.session.analyze(); assert.equal(h.calls, 1);
  state = read({analysis: job({state: 'running', result: null, finishedAt: null})}); await h.session.load(); await h.session.analyze(); assert.equal(h.calls, 1);
});
test('expired interrupted analysis is displayed as failed and never automatically retried', async () => {
  const h = aiHarness({read: async () => read({analysis: job({state: 'failed', result: null, error: 'interrupted', finishedAt: null})})});
  await h.session.load(); await h.session.load(); await h.session.analyze(); assert.equal(h.calls, 0); assert.equal(h.session.getState().value.analysis.state, 'failed'); assert.equal(h.session.getState().pending, true);
});
test('stale version and failed authorization expose no old analysis output', async () => {
  const h = aiHarness({read: async () => read({reviewVersion: id(99), analysis: job()})}); await h.session.load();
  assert.equal(h.session.getState().value, null); assert.equal(h.session.getState().error, 'aiStale');
  const denied = aiHarness({read: async () => {throw new AdDraftError('refused');}}); await denied.session.load();
  assert.equal(denied.session.getState().value, null); assert.equal(denied.session.getState().error, 'aiForbidden');
});
test('analysis late response after actor replacement or disposal cannot repopulate private output', async () => {
  const waiting = deferred(), h = aiHarness({read: async () => waiting.promise}); const pending = h.session.load();
  h.ctx.replace(); waiting.resolve(read({analysis: job()})); await pending; assert.equal(h.session.getState().value, null);
  const waiting2 = deferred(), closed = aiHarness({read: async () => waiting2.promise}); let changes = 0;
  closed.session.subscribe(() => changes++); const pending2 = closed.session.load(); closed.ctx.revoke(); closed.session.dispose(); const before = changes;
  waiting2.resolve(read({analysis: job()})); await pending2; assert.equal(changes, before); assert.equal(closed.session.getState().value, null);
});

test('owner captures an explicit communication language on the exact saved submission', async () => {
  const ctx = context(), saved = {revision: id(30), draftId: id(31), contentRevision: id(32)}; let command;
  const session = new OwnerAdvertisingReviewSession({actor: ctx.actor, current: ctx.current, saved: () => saved, canSubmit: () => true, uuid: () => id(33), client: {
    ownerRead: async () => ({review: null, currentRevision: saved.revision}), submit: async (_actor, value) => {command = value; return {outcome: 'applied', review: {
      id: value.requestId, version: value.requestId, draftRevision: saved.revision, draftId: saved.draftId, contentRevision: saved.contentRevision, status: 'pending', communicationLanguage: value.communicationLanguage}};}}});
  await session.refresh(); await session.submit('fi'); assert.equal(command.communicationLanguage, 'fi'); assert.equal(session.getState().review.communicationLanguage, 'fi');
});
test('lost submission with a different communication language is conflict, not a confirmed intended submission', async () => {
  const ctx = context(), saved = {revision: id(30), draftId: id(31), contentRevision: id(32)}; let sent = false;
  const session = new OwnerAdvertisingReviewSession({actor: ctx.actor, current: ctx.current, saved: () => saved, canSubmit: () => true, uuid: () => id(33), client: {
    ownerRead: async () => ({currentRevision: saved.revision, review: !sent ? null : {id: id(33), draftRevision: saved.revision, draftId: saved.draftId, contentRevision: saved.contentRevision, status: 'pending', communicationLanguage: 'ru'}}),
    submit: async () => {sent = true; throw new Error('lost');}}});
  await session.refresh(); await session.submit('fi'); assert.equal(session.getState().error, 'conflict'); assert.equal(session.getState().phase, 'blocked');
});
test('human decision readback includes exact original and translated text, not just displayed reason', () => {
  const bundle = {sourceText: source, sourceLanguage: 'et', translatedText: translated, targetLanguage: 'fi'};
  const command = {reviewId: id(10), requestId: id(11), expectedVersion: id(9), decision: 'needs_changes', reason: translated, reasonBundle: bundle};
  const value = {id: id(10), version: id(11), status: 'needs_changes', reason: translated, reasonBundle: bundle};
  assert.equal(decisionMatches(value, command), true);
  assert.equal(decisionMatches({...value, reasonBundle: {...bundle, sourceText: source + ' Changed.'}}, command), false);
  assert.equal(decisionMatches({...value, reasonBundle: null}, command), false);
});
test('human approval ignores correction bundle and requires no AI request or reason', async () => {
  const ctx = context(), item = {id: id(10), version: id(11), draftRevision: id(30), status: 'pending', reason: null, reasonBundle: null}; let sent;
  const detail = {review: item, record: {draft: {}}, identityId: id(2)};
  const session = new AdminAdvertisingReviewSession({actor: ctx.actor, current: ctx.current, uuid: () => id(40), client: {
    list: async () => ({items: [{review: item}], nextCursor: null}), detail: async () => detail,
    decide: async (_actor, command) => {sent = command; return {outcome: 'applied', review: {...item, version: command.requestId, status: command.decision, reason: command.reason, reasonBundle: command.reasonBundle}};}}});
  await session.load(); await session.open(item.id); await session.decide('approved', '', true, {sourceText: source, sourceLanguage: 'et', translatedText: translated, targetLanguage: 'fi'});
  assert.equal(sent.reason, null); assert.equal(sent.reasonBundle, null); assert.equal(session.getState().detail.review.status, 'approved');
});

test('AI transport is private, same-origin, bounded and sends exact binding plus actor without fetching a destination', async () => {
  const ctx = context(), requests = [];
  const client = createAdvertisingReviewAiClient(async (url, init) => {requests.push({url, init}); return new Response(JSON.stringify(read()), {headers: {'content-type': 'application/json'}});});
  await client.read(ctx.actor(), binding); await client.compose(ctx.actor(), {...binding, requestId: id(20), reasonCode: 'other', sourceText: source, sourceLanguage: 'et', targetLanguage: 'fi'});
  assert.deepEqual(requests.map(r => r.url), ['/api/v2/advertising-review-ai/read', '/api/v2/advertising-review-ai/compose']);
  assert.equal(requests[0].init.headers.get('authorization'), 'Bearer test-token'); assert.equal(requests[0].init.cache, 'no-store'); assert.equal(requests[0].init.credentials, 'omit');
  assert.equal(JSON.parse(requests[1].init.body).sourceText, source); assert.equal(JSON.parse(requests[1].init.body).expectedIdentityId, id(2));
});
test('aborted actor cannot send AI requests and malformed provider transport result is rejected', async () => {
  const ctx = context(); let count = 0;
  const client = createAdvertisingReviewAiClient(async () => {count++; return new Response(JSON.stringify({analysis: '<script>bad</script>'}), {headers: {'content-type': 'application/json'}});});
  await assert.rejects(() => client.read(ctx.actor(), binding)); assert.equal(count, 1);
  const actor = {...ctx.actor(), signal: AbortSignal.abort()}; await assert.rejects(() => client.read(actor, binding), error => error.code === 'context_changed'); assert.equal(count, 1);
});

test('AI transport accepts a valid multilingual response over64KiB within its128KiB profile', async () => {
  const ctx = context(), large = {...analysis, extractedText: '語'.repeat(6000), translationEt: '語'.repeat(6000), summaryEt: '語'.repeat(1200), verdict: 'attention',
    findings: Array.from({length: 8}, () => ({code: 'unreadable_text', view: 'mobile', evidence: '語'.repeat(400), explanationEt: '語'.repeat(600), suggestionEt: '語'.repeat(600)})),
    uncertaintiesEt: Array.from({length: 8}, () => '語'.repeat(300))};
  const body = JSON.stringify(read({analysis: job({result: large})})); assert.ok(Buffer.byteLength(body) > 65536 && Buffer.byteLength(body) < 131072);
  const client = createAdvertisingReviewAiClient(async () => new Response(body, {headers: {'content-type': 'application/json'}}));
  const result = await client.read(ctx.actor(), binding); assert.equal(result.analysis.result.extractedText.length, 6000);
});
test('AI transport rejects responses above128KiB and the ordinary transport retains its64KiB ceiling', async () => {
  const ctx = context();
  const client = createAdvertisingReviewAiClient(async () => new Response(JSON.stringify({excess: 'x'.repeat(131072)}), {headers: {'content-type': 'application/json'}}));
  await assert.rejects(() => client.read(ctx.actor(), binding));
  const {privateUploadHttp} = load('src/entities/listing/api/privateUploadHttp.ts'); let called = false;
  await assert.rejects(() => privateUploadHttp(async () => {called = true; return new Response('{}');}, '/private', {}, {responseBytes: 131072}), error => error.code === 'configuration');
  assert.equal(called, false);
});

test('provider-disabled compose response is unavailable rather than an invented running request', async () => {
  const h = reasonHarness({compose: async () => read({configured: false})}); h.session.setSource(source); await h.session.compose();
  assert.equal(h.session.getState().pending, false); assert.equal(h.session.getState().error, 'reasonFailed');
  h.session.setOutgoing(translated); h.session.confirm(true); assert.equal(h.session.getDecision().reason, translated);
});
test('provider disabled between read and analyze leaves no invented pending analysis', async () => {
  const h = aiHarness({analyze: async () => read({configured: false})}); await h.session.load(); await h.session.analyze();
  assert.equal(h.session.getState().pending, false); assert.equal(h.session.getState().value.configured, false);
});
