'use strict';
// Build-only. Stage the actual destination assessment and its pure dependencies.
// The generated module has no imports, I/O, clock access or approval override.
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const {stripTypeScriptTypes} = require('node:module');
const {resolve} = require('node:path');

function source(root, name, sha256) {
  const bytes = fs.readFileSync(resolve(root, 'src', name));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), sha256, name);
  return bytes.toString('utf8');
}

function section(text, first, until) {
  const start = text.indexOf(first);
  const end = until ? text.indexOf(until) : text.length;
  assert(start >= 0 && start === text.lastIndexOf(first) && end > start);
  if (until) assert.equal(end, text.lastIndexOf(until));
  return text.slice(start, end);
}

function stage(root) {
  const draft = 'entities/advertising-draft/model/';
  const records = source(root, draft+'protocol.ts',
    'a672e9f665fb5aeaf7a33fbdfdc8a6cd7a268920a313c40ec38f3d905121a94f');
  const destination = source(root, draft+'destination.ts',
    '597aca2d3311c66b6474f9f9f1b083214210cc4a111e535f20671a9ab00ca871');
  const review = source(root, draft+'reviewDestination.ts',
    '9d720004e3c0c05982dd6544df9e4d28386183a2d13f03cf06233f578bfa2dff');
  const safety = source(root, 'entities/advertising-link-safety/model/protocol.ts',
    'ec79d08fc311f0daffb07f43578558255a42d23d0f2fd6b935edb12e921df28d');
  const policy = source(root, 'server/advertising-destination/policy.ts',
    '5d5ba121c4295b4df90bd5b1c16f32d3264a2301d582f0176b49bf22c08dae37');
  const pure = [
    section(records, 'export type AdDraftErrorCode', 'export type AdDraftActor'),
    destination,
    section(review, 'const PRIVATE_KEYS'),
    section(safety, 'export const AD_LINK_SAFETY_POLICY_VERSION', 'function bind('),
    section(safety, 'export function parseAdLinkSafetyResult', 'export function parseAdLinkSafetyClaim'),
    section(policy, 'export const AD_DESTINATION_POLICY'),
  ].join('\n');
  // Transform is needed for the TypeScript parameter property of AdDraftError.
  const js = stripTypeScriptTypes(pure, {mode:'transform'}).replace(/^export /gm, '');
  assert(!/^(?:import|export)\b|\brequire\s*\(/m.test(js));
  return "'use strict';\n" + js + '\nmodule.exports = ' + assessFixture.toString() + ';\n';
}

// A fixed synthetic clock and fresh lookup make the trace decisive. The only
// observation is the one received response. Do not invent a second hop.
function assessFixture(status, location) {
  const now = 1800000000000;
  const destinationUrl = 'https://shop.example.com/offer';
  const reviewId = '00000000-0000-4000-8000-000000000001';
  const reviewVersion = '00000000-0000-4000-8000-000000000002';
  const draftRevision = '00000000-0000-4000-8000-000000000003';
  const checkId = '00000000-0000-4000-8000-000000000004';
  const review = {reviewId, reviewVersion, draftRevision};
  const checkedAt = now - 1000;
  const check = {
    id:checkId, reviewId, draftRevision, policyVersion:AD_LINK_SAFETY_POLICY_VERSION,
    state:'completed', createdAt:checkedAt-100, finishedAt:checkedAt, retryAt:null,
    error:null, source:'lookup',
    result:{verdict:'no_known_threats', threatTypes:[], checkedAt,
            expiresAt:checkedAt+AD_LINK_SAFETY_NO_MATCH_TTL_MS},
  };
  const lookup = {...review, check, scope:'submitted_url_only', publishable:false, configured:true};
  const trace = {policy:AD_DESTINATION_POLICY, checkId, observedAt:now,
                 responses:[{url:destinationUrl, status, location}]};
  return assessAdDestination({...review, destinationUrl}, lookup, trace, now);
}

function verify(assess) {
  for (const [status, location, reason, redirectCount] of [
    [200, null, 'landing_review_required', 0],
    [301, 'https://other.example.com/offer', 'origin_changed', 0],
    [302, 'http://shop.example.com/offer', 'invalid_location', 0],
    [303, '/offer#again', 'redirect_loop', 0],
    [307, '/next', 'trace_required', 1],
    [308, 'https://127.0.0.1/offer', 'invalid_location', 0],
  ]) {
    const verdict = assess(status, location);
    assert.deepEqual(verdict, {reason, redirectCount, publishable:false, canNavigate:false});
    assert(Object.isFrozen(verdict));
  }
}

if (require.main === module) {
  assert.equal(process.argv.length, 4);
  const output = resolve(process.argv[3]);
  assert(output.endsWith('.cjs'));
  fs.writeFileSync(output, stage(process.argv[2]), {flag:'wx', mode:0o444});
  try {
    verify(require(output));
  } catch (error) {
    fs.unlinkSync(output);
    throw error;
  }
}
