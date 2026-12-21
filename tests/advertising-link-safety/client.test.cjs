'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {loader, deferred, jsonResponse, language} = require('../helpers/jobs-public-loader.cjs');
const {React, renderToStaticMarkup} = require('../publication-followup-v1/client-render-runtime.cjs');
const load = loader();
const {createAdvertisingLinkSafetyClient} = load('src/features/advertising-link-safety/model/client.ts');
const {AdvertisingLinkSafetySession, LINK_CHECK_WAIT_MS} = load('src/features/advertising-link-safety/model/session.ts');
const {linkSafetyPresentation} = load('src/features/advertising-link-safety/model/presentation.ts');
const {AdDraftError} = load('src/entities/advertising-draft/model/protocol.ts');
const id = n => '12345678-1234-4234-8234-' + String(n).padStart(12, '0');
const TIME = 1797888000000;
const binding = {reviewId: id(10), expectedVersion: id(11), draftRevision: id(12)};
function actor() {return {expectedUserId: id(1), expectedIdentityId: id(2), accessToken: 'test-token', generation: 1, signal: new AbortController().signal};}
function result(extra = {}) {return {verdict: 'no_known_threats', threatTypes: [], checkedAt: TIME, expiresAt: TIME + 3600000, ...extra};}
function job(extra = {}) {return {id: id(20), reviewId: binding.reviewId, draftRevision: binding.draftRevision,
  policyVersion: 'web-risk-lookup-v1', state: 'completed', createdAt: TIME - 1, finishedAt: TIME + 1,
  retryAt: null, source: 'lookup', result: result(), error: null, ...extra};}
function read(extra = {}) {return {reviewId: binding.reviewId, reviewVersion: binding.expectedVersion,
  draftRevision: binding.draftRevision, configured: true, check: null, scope: 'submitted_url_only', publishable: false, ...extra};}
function ready(extra = {}) {return {phase: 'ready', value: read(), error: null, pending: false, ...extra};}
function harness(overrides = {}) {
  let context = actor(), time = TIME, active = true, counter = 20;
  const calls = {reads: 0, checks: []};
  const client = {
    read: async (...args) => {calls.reads++; return overrides.read ? overrides.read(...args) : read();},
    check: async (...args) => {calls.checks.push(args[1]); return overrides.check ? overrides.check(...args) : read({check: job({id: args[1].requestId})});},
  };
  const session = new AdvertisingLinkSafetySession({binding, client, actor: () => context, current: () => active,
    uuid: () => id(counter++), now: () => time});
  return {session, calls, setTime: value => {time = value;}, changeActor: () => {context = actor();},
    deactivate: () => {active = false;}, actor: () => context};
}

test('owner and admin reads/checks only contact their private endpoints with saved-version references', async () => {
  for (const mode of ['owner', 'admin']) {
    const calls = [], context = actor();
    const client = createAdvertisingLinkSafetyClient(mode, async (url, init) => {calls.push({url, init}); return jsonResponse(read());});
    await client.read(context, binding); await client.check(context, {...binding, requestId: id(21), destinationUrl: 'https://not-sent.invalid'});
    assert.deepEqual(calls.map(c => c.url), [`/api/v2/advertising-link-safety/${mode}-read`, `/api/v2/advertising-link-safety/${mode}-check`]);
    for (const [index, call] of calls.entries()) {
      assert.deepEqual(JSON.parse(call.init.body), {expectedUserId: context.expectedUserId, expectedIdentityId: context.expectedIdentityId,
        reviewId: binding.reviewId, expectedVersion: binding.expectedVersion, ...(index ? {requestId: id(21)} : {})});
      assert.equal(call.init.headers.get('authorization'), 'Bearer test-token');
      for (const [key, expected] of Object.entries({redirect: 'error', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer'})) assert.equal(call.init[key], expected);
    }
  }
});

test('malformed or oversized responses are never a usable safety result and raw provider messages are not surfaced', async () => {
  const variants = [jsonResponse({...read(), safe: true}), jsonResponse(read({check: job({result: result({verdict: 'threat_detected'})})})),
    new Response('x'.repeat(65537)), jsonResponse({error: 'provider says SECRET'}, 503)];
  for (const response of variants) {
    const client = createAdvertisingLinkSafetyClient('owner', async () => response);
    await assert.rejects(() => client.read(actor(), binding), error => !String(error).includes('SECRET'));
  }
});

test('aborted actor cannot send a request', async () => {
  const controller = new AbortController(); controller.abort(); let calls = 0;
  const client = createAdvertisingLinkSafetyClient('owner', async () => {calls++; return jsonResponse(read());});
  await assert.rejects(() => client.read({...actor(), signal: controller.signal}, binding), error => error.code === 'context_changed');
  assert.equal(calls, 0);
});

test('mount-equivalent load and refresh are read-only; an explicit check has one UUID and no duplicate in-flight write', async () => {
  const pending = deferred(); const h = harness({check: () => pending.promise});
  await h.session.load(); await h.session.load(); assert.equal(h.calls.reads, 2); assert.equal(h.calls.checks.length, 0);
  const operation = h.session.check(); await h.session.check(); assert.equal(h.calls.checks.length, 1);
  pending.resolve(read({check: job({id: h.calls.checks[0].requestId})})); await operation;
  assert.equal(h.session.getState().value.check.state, 'completed'); assert.equal(h.session.getState().pending, false);
});

test('missing write response does one readback, accepts a confirmed terminal job, and never retries a write', async () => {
  let checked = false;
  const h = harness({read: () => read({check: checked ? job() : null}), check: () => {checked = true; throw new Error('lost reply');}});
  await h.session.load(); await h.session.check();
  assert.equal(h.calls.reads, 2); assert.equal(h.calls.checks.length, 1);
  assert.equal(h.session.getState().error, null); assert.equal(h.session.getState().pending, false);
  assert.equal(linkSafetyPresentation(h.session.getState(), TIME).notice, 'clear');
});

test('an uncertain null readback permits a new action only after 60s and successful authoritative refresh with a new UUID', async () => {
  const h = harness({check: () => {throw new Error('lost reply');}});
  await h.session.load(); await h.session.check();
  assert.equal(h.session.getState().pending, true); assert.equal(h.session.getState().error, 'unknown');
  await h.session.check(); assert.equal(h.calls.checks.length, 1);
  h.setTime(TIME + LINK_CHECK_WAIT_MS); await h.session.load();
  assert.equal(h.session.getState().pending, false); assert.equal(h.calls.checks.length, 1);
  await h.session.check(); assert.equal(h.calls.checks.length, 2);
  assert.notEqual(h.calls.checks[0].requestId, h.calls.checks[1].requestId);
});

test('an uncertain young running readback stays read-only even when it matches the request ID', async () => {
  let checked = false;
  const running = job({state: 'running', createdAt: TIME, finishedAt: null, retryAt: TIME + LINK_CHECK_WAIT_MS, result: null});
  const h = harness({read: () => read({check: checked ? running : null}), check: () => {checked = true; throw new Error('lost reply');}});
  await h.session.load(); await h.session.check();
  assert.equal(h.session.getState().pending, true);
  h.setTime(TIME + LINK_CHECK_WAIT_MS); assert.equal(linkSafetyPresentation(h.session.getState(), TIME + LINK_CHECK_WAIT_MS).canCheck, false);
  await h.session.load(); assert.equal(h.session.getState().pending, false);
  assert.equal(linkSafetyPresentation(h.session.getState(), TIME + LINK_CHECK_WAIT_MS).canCheck, true);
});

test('elapsed time alone and failed readback cannot authorize an uncertain new provider check', async () => {
  let reads = 0;
  const h = harness({read: () => {if (++reads > 1) throw new Error('unreachable'); return read();}, check: () => {throw new Error('lost reply');}});
  await h.session.load(); await h.session.check(); h.setTime(TIME + 3600000); await h.session.check();
  assert.equal(h.calls.checks.length, 1); assert.equal(h.session.getState().pending, true);
  assert.equal(linkSafetyPresentation(h.session.getState(), TIME + 3600000).canCheck, false);
});

test('provider retryAt is honored by both the UI and command session', async () => {
  const blocked = job({state: 'failed', finishedAt: TIME, retryAt: TIME + 3600000, result: null, error: 'provider_unavailable'});
  const h = harness({read: () => read({check: blocked})}); await h.session.load();
  h.setTime(TIME + LINK_CHECK_WAIT_MS); await h.session.check(); assert.equal(h.calls.checks.length, 0);
  assert.equal(linkSafetyPresentation(h.session.getState(), TIME + LINK_CHECK_WAIT_MS).canCheck, false);
  h.setTime(TIME + 3600000); assert.equal(linkSafetyPresentation(h.session.getState(), TIME + 3600000).canCheck, true);
  await h.session.check(); assert.equal(h.calls.checks.length, 1);
});

test('unconfigured checks, stale version receipts and invalid saved URLs cannot trigger a new lookup', async () => {
  for (const value of [read({configured: false}), read({reviewVersion: id(99)}),
    read({check: job({state: 'failed', result: null, error: 'invalid_url', retryAt: TIME})})]) {
    const h = harness({read: () => value}); await h.session.load(); await h.session.check();
    assert.equal(h.calls.checks.length, 0); assert.equal(linkSafetyPresentation(h.session.getState(), TIME).canCheck, false);
  }
});

test('foreign nested review binding is discarded before rendering a positive or no-match result', async () => {
  for (const delta of [{reviewId: id(99)}, {draftRevision: id(99)}]) {
    const h = harness({read: () => read({check: job(delta)})}); await h.session.load();
    assert.equal(h.session.getState().value, null); assert.equal(h.session.getState().error, 'stale');
  }
});

test('authorization failure clears private results and cannot be treated as a successful check', async () => {
  const h = harness({check: () => {throw new AdDraftError('refused');}});
  await h.session.load(); await h.session.check();
  assert.equal(h.session.getState().value, null); assert.equal(h.session.getState().error, 'forbidden');
  assert.equal(h.session.getState().pending, false); assert.equal(h.calls.reads, 1);
});

test('actor replacement and disposal ignore a late read response', async () => {
  for (const action of ['changeActor', 'dispose']) {
    const pending = deferred(), h = harness({read: () => pending.promise}); const operation = h.session.load();
    if (action === 'dispose') h.session.dispose(); else h.changeActor();
    pending.resolve(read({check: job()})); await operation;
    assert.equal(h.session.getState().value, null);
  }
});

test('actor replacement ignores a late check response and never starts reconciliation for the new actor', async () => {
  const pending = deferred(), h = harness({check: () => pending.promise});
  await h.session.load(); const operation = h.session.check(); h.changeActor(); pending.reject(new Error('old actor response')); await operation;
  assert.equal(h.calls.reads, 1); assert.equal(h.session.getState().value, null); assert.equal(h.session.getState().error, 'forbidden');
});

test('positive and no-match results both expire exactly at expiresAt without a provider request', () => {
  for (const verdict of ['threat_detected', 'no_known_threats']) {
    const value = ready({value: read({check: job({result: result({verdict, threatTypes: verdict === 'threat_detected' ? ['MALWARE'] : []})})})});
    assert.equal(linkSafetyPresentation(value, TIME + 3599999).notice, verdict === 'threat_detected' ? 'threat' : 'clear');
    const expired = linkSafetyPresentation(value, TIME + 3600000);
    assert.equal(expired.notice, 'expired'); assert.equal(expired.result, null); assert.equal(expired.canCheck, true);
  }
});

test('uncertain, failed, stale and loading states never retain a previous safety conclusion', () => {
  const value = read({check: job()});
  for (const state of [ready({value, phase: 'loading'}), ready({value, phase: 'checking'}), ready({value, pending: true}),
    ready({value, error: 'unknown'}), ready({value, error: 'forbidden'}), ready({value, error: 'stale'})]) {
    assert.equal(linkSafetyPresentation(state, TIME).result, null);
  }
});

test('rendered warnings provide qualified text, provider attribution and threat help; expired results remove all active accusations', () => {
  const threats = ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE'];
  const state = ready({value: read({check: job({result: result({verdict: 'threat_detected', threatTypes: threats})})})});
  const render = (now, value = state) => {
    const uiLoad = loader({
      'src/shared/i18n/V2LanguageProvider.tsx': language('et'),
      'src/features/advertising-link-safety/model/useLinkSafety.ts': {useLinkSafety: () => ({state: value, session: {}}), useLinkSafetyClock: () => now},
    });
    const Component = uiLoad('src/features/advertising-link-safety/components/AdvertisingLinkSafety.tsx').default;
    return renderToStaticMarkup(React.createElement(Component, {ready: true}));
  };
  const html = render(TIME);
  assert.match(html, /Sihtlingil võib olla turvarisk/); assert.match(html, /Advisory provided by Google/);
  for (const url of ['https://docs.cloud.google.com/web-risk/docs/advisory', 'https://www.antiphishing.org/',
    'https://developers.google.com/search/docs/monitor-debug/security/malware', 'https://www.google.com/about/unwanted-software-policy.html']) assert.ok(html.includes(url));
  assert.match(html, /Kontroll võib anda eksliku hoiatuse või jätta ohu märkamata/);
  assert.match(html, /Reklaamipilte ja -teksti ei saadeta/);
  const expired = render(TIME + 3600000);
  assert.match(expired, /Sihtlink vajab uut kontrolli/); assert.doesNotMatch(expired, /Advisory provided by Google|Võimalik pahavara|võib olla turvarisk/);
});

test('submission notice explains saved URL disclosure and both kinds of check error before the submit action', () => {
  const uiLoad = loader({'src/shared/i18n/V2LanguageProvider.tsx': language('et')});
  const {AdvertisingLinkSafetySubmissionNotice} = uiLoad('src/features/advertising-link-safety/components/AdvertisingLinkSafety.tsx');
  const html = renderToStaticMarkup(React.createElement(AdvertisingLinkSafetySubmissionNotice));
  assert.match(html, /salvestatud sihtlink/); assert.match(html, /Google/); assert.match(html, /eksliku hoiatuse/); assert.match(html, /ohu märkamata/);
});
