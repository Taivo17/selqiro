'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('../helpers/jobs-public-loader.cjs').loader();
const {reviewDestinationTarget} = load('src/entities/advertising-draft/model/reviewDestination.ts');
const {assessAdDestination, AD_DESTINATION_POLICY, MAX_TRACE_AGE_MS, MAX_AD_REDIRECTS} =
  load('src/server/advertising-destination/policy.ts');
const {AD_LINK_SAFETY_POLICY_VERSION, AD_LINK_SAFETY_NO_MATCH_TTL_MS} =
  load('src/entities/advertising-link-safety/model/protocol.ts');

const id = n => '11111111-2222-4333-8444-' + String(n).padStart(12, '0');
const entry = 'https://shop.example.com/ee/old';
const next = 'https://shop.example.com/new';
const checkedAt = 1797888000000, now = checkedAt + 500;
const binding = {reviewId: id(1), reviewVersion: id(2), draftRevision: id(3)};
const saved = {...binding, destinationUrl: entry};
const result = {verdict: 'no_known_threats', threatTypes: [], checkedAt, expiresAt: checkedAt + AD_LINK_SAFETY_NO_MATCH_TTL_MS};
const check = {id: id(4), reviewId: binding.reviewId, draftRevision: binding.draftRevision,
  source: 'lookup', state: 'completed', createdAt: checkedAt - 1, finishedAt: checkedAt + 1,
  result, policyVersion: AD_LINK_SAFETY_POLICY_VERSION, retryAt: null, error: null};
const read = {...binding, check, configured: true, scope: 'submitted_url_only', publishable: false};
const end = (url = entry) => ({url, status: 200, location: null});
const move = (location, url = entry, status = 302) => ({url, status, location});
const trace = (responses = [end()], extra = {}) => ({policy: AD_DESTINATION_POLICY, checkId: check.id, observedAt: now, responses, ...extra});
function verify(reason, {snapshot = saved, lookup = read, report = trace(), time = now, count} = {}) {
  const assessment = assessAdDestination(snapshot, lookup, report, time);
  assert.equal(assessment.reason, reason);
  if (count !== undefined) assert.equal(assessment.redirectCount, count);
  assert.equal(assessment.publishable, false);
  assert.equal(assessment.canNavigate, false);
  assert.ok(Object.isFrozen(assessment));
  assert.deepEqual(Object.keys(assessment).sort(), ['canNavigate', 'publishable', 'reason', 'redirectCount']);
}

test('saved spelling survives validation, including a public IDN, UTF-8 path and explicit default port', () => {
  for (const address of ['https://EXAMPLE.com', 'https://EXAMPLE.com:443/õli?teenus=pesu%20ja%20vaha#üksikasjad',
    'https://pood.ee/?id=32&utm_source=selqiro#info', 'https://müüja.ee/tooted']) {
    assert.equal(reviewDestinationTarget(address), address);
    verify('landing_review_required', {snapshot: {...saved, destinationUrl: address}, report: trace([end(address)])});
  }
});

test('rejects credentials, IPs, local addresses, ambiguous spellings, invisible characters and malformed escapes', () => {
  for (const raw of [null, 42, '', entry + ' ', entry + '\r', entry + '\u202e', entry + '\ud800',
    'http://shop.example.com', 'file:///new', '//shop.example.com', 'https:///shop.example.com',
    'https://user@shop.example.com', 'https://@shop.example.com', 'https://shop.example.com:8443',
    'https://shop.example.com:', 'https://ex%61mple.com', 'https://example。com', 'https://localhost',
    'https://intranet.local', 'https://node.internal', 'https://127.0.0.1', 'https://127.1',
    'https://[::1]', 'https://0x7f000001', 'https://2130706433', 'https://169.254.169.254',
    entry + '/%5C', entry + '/%0a', entry + '/%zz', entry + '/%2F', entry + '/%252f',
    entry + '/%2e%2e/', entry + '/%E2%80%AE', entry + 'x'.repeat(2048)]) {
    assert.equal(reviewDestinationTarget(raw), null);
    verify('invalid_destination', {snapshot: {...saved, destinationUrl: raw}});
  }
});

test('sensitive parameters are withheld on both initial target and redirect', () => {
  for (const suffix of ['?access_token=A', '?%74oken=A', '#/route?API_KEY=A', '?p=0;token=A', '?tokeN[]=A',
    '?next=%2Fpath%3Fpassword%3DA', '?redirect=https%3A%2F%2Fu%3Ap%40shop.example.com', '?signature=A', '#clientSecret=A', '?a=b&x-goog-signature=A',
    '?next=//other.example.com', '?redirect=https%3A%2F%2Fother.example.com', '?return=data%3Atext/plain',
    '?Authorization=A', '?auth=A', '?code=A', '?session_id=A', '?%2574oken=A', '?key=A']) {
    assert.equal(reviewDestinationTarget(entry + suffix), null);
    verify('invalid_location', {report: trace([move('/new' + suffix)])});
  }
});

test('relative Location resolves against each previous resource, without a network request', () => {
  for (const status of [301, 302, 303, 307, 308]) {
    const report = trace([move('../new', entry, status), move('?lang=et', next), end(next + '?lang=et')]);
    verify('redirect_checks_required', {report, count: 2});
  }
  verify('redirect_checks_required', {report: trace([move('https://SHOP.example.com:443/new'), end(next)])});
});

test('the fragment is inherited unless explicitly replaced, but cannot distinguish loop resources', () => {
  const snapshot = {...saved, destinationUrl: entry + '#info'};
  verify('redirect_checks_required', {snapshot, report: trace([move('../new', snapshot.destinationUrl), end(next + '#info')])});
  verify('redirect_checks_required', {snapshot, report: trace([move('/new#more', snapshot.destinationUrl), end(next + '#more')])});
  verify('redirect_loop', {snapshot, report: trace([move('#changed', snapshot.destinationUrl)])});
  verify('redirect_loop', {report: trace([move('/new'), move('/ee/./old#x', next)])});
});

test('dangerous or ambiguous Location values never become relative path repairs', () => {
  for (const location of [null, [], 5, '', '  /new', '//shop.example.com/path', '/a, /b', '/new\n',
    'https:shop.example.com', 'https:///shop.example.com', 'javascript:void(0)', 'data:text/plain,x',
    'http://shop.example.com/', 'https://localhost/', 'https://node.lan/', 'https://10.1.1.1',
    'https://name:p@shop.example.com/new', 'https://shop.example.com:8443/', '/%5c', '/%252e%252e', '/x'.repeat(1024)]) {
    verify('invalid_location', {report: trace([move(location)])});
  }
});

test('cross-origin locations stop before considering a subsequent response', () => {
  for (const url of ['https://elsewhere.example.com', 'https://shop.example.com.other.org', 'https://www.shop.example.com']) {
    verify('origin_changed', {report: trace([move(url), end(url)])});
  }
});

test('the first observation must match the exact saved spelling and all later observations must match Location', () => {
  for (const url of [next, entry + '?changed', entry.replace('shop', 'SHOP')]) {
    verify('target_mismatch', {report: trace([end(url)])});
  }
  verify('target_mismatch', {report: trace([move('/new'), end(next + '?other')])});
});

test('the redirect count is bounded even when each URL differs', () => {
  assert.equal(MAX_AD_REDIRECTS, 3);
  const a = next + '1', b = next + '2';
  const moves = [move(next), move(a, next), move(b, a)];
  verify('redirect_checks_required', {report: trace([...moves, end(b)]), count: 3});
  verify('too_many_redirects', {report: trace([...moves, move(entry, b)])});
  verify('too_many_redirects', {report: trace([...moves, move(entry, b), end()])});
});

test('only an unambiguous terminal 200 is a complete observation, never approval', () => {
  verify('landing_review_required', {count: 0});
  verify('trace_required', {report: null});
  for (const responses of [[], [move('/new')]]) verify('trace_required', {report: trace(responses)});
  for (const status of [201, 204, 300, 304, 401, 500, '200']) {
    verify('unsupported_response', {report: trace([move('/new', entry, status)])});
  }
  for (const responses of [[end(), end()], [move('/new', entry, 200)], [{...end(), extra: true}], [null]]) {
    verify('invalid_trace', {report: trace(responses)});
  }
  verify('invalid_trace', {report: {...trace(), publishable: true}});
});

test('current server evidence must bind the same review, version and draft', () => {
  for (const key of Object.keys(binding)) verify('changed_review', {snapshot: {...saved, [key]: id(9)}});
  for (const lookup of [null, {...read, configured: false}, {...read, check: null},
    {...read, check: {...check, state: 'running', finishedAt: null, result: null}}]) verify('lookup_required', {lookup});
  verify('invalid_trace', {lookup: {...read, publishable: true}});
  verify('invalid_trace', {lookup: {...read, check: {...check, reviewId: id(6)}}});
  verify('lookup_required', {time: result.expiresAt});
  verify('lookup_required', {time: checkedAt - 1});
  verify('lookup_required', {time: NaN});
  const threat = {...result, verdict: 'threat_detected', threatTypes: ['MALWARE']};
  verify('threat_reported', {lookup: {...read, check: {...check, result: threat}}});
});

test('a replaced job, stale policy or expired trace requires new evidence', () => {
  for (const extra of [{checkId: id(9)}, {policy: 'older'}, {observedAt: checkedAt}, {observedAt: now + 1}, {observedAt: NaN}]) {
    verify('stale_trace', {report: trace([end()], extra)});
  }
  verify('landing_review_required', {time: now + MAX_TRACE_AGE_MS - 1});
  verify('stale_trace', {time: now + MAX_TRACE_AGE_MS});
});
