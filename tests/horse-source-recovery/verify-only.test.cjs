'use strict';
const {test, after} = require('node:test');
const assert = require('node:assert/strict');
const {installTypescript, proofSuite} = require('./proof-helper.cjs');
installTypescript();
const {HorsePublicationSession} = require('../../src/entities/horse-offer/model/horsePublicationSession.ts');
const {fixture, clientBoundary} = require('../helpers/horse-publication-timing-fixture.cjs');
const {harness, command, TOKEN} = require('../helpers/multipart-web-finalization-fixture.cjs');
const suite = proofSuite('selqiro-source-403-recovery-tests-v1', [
  'tests/horse-source-recovery/verify-only.test.cjs',
  'src/entities/horse-offer/model/horsePublicationSession.ts',
  'src/entities/horse-offer/api/horsePublicationClient.ts',
  'src/entities/listing/api/publicationJourneyClient.ts',
  'src/server/listing-publication/multipart/multipartPublicationImages.ts',
], 'Actual horse session, SOURCE PUT client, HTTP decoder and multipart flow. Synthetic Auth, HTTP/RPC, persistence, photo codec and S3. No hosted upload, real browser or database operation.');
after(() => suite.save('verify-only-report.json'));
async function failedAttempt() {
  const f = fixture(2), puts = [];
  let storageFixed = false;
  const client = clientBoundary(async (_url, init) => {
    assert.equal(init.method, 'PUT');
    puts.push({status: storageFixed ? 200 : 403, bodyBytes: init.body.size});
    return new Response(storageFixed ? null : '<Error><Code>AccessDenied</Code></Error>', {status: storageFixed ? 200 : 403});
  }, async () => {throw Error('No Auth needed for SOURCE PUT');});
  const deps = {...f.deps, putPart: client.parts.putPublicationPart};
  const original = new HorsePublicationSession(deps);
  await original.start(f.input);
  assert.equal(original.getSnapshot().phase, 'unknown');
  assert.equal(puts.length, 1); assert.equal(puts[0].status, 403);
  assert.equal(f.journal.dispatched.length, 1);
  const journal = JSON.stringify(f.journal), attemptId = f.journal.attemptId;
  original.invalidate(); storageFixed = true;
  f.hooks['image-verify'] = body => Response.json({kind: 'pending', attemptId, slotId: body.slotId});
  const session = new HorsePublicationSession(deps);
  await session.inspect(); assert.equal(session.getSnapshot().phase, 'resume');
  return {f, session, journal, puts};
}
suite.recordTest(test, 'horse SOURCE 403: two resumes with original photos keep the same attempt and perform zero new PUTs', async () => {
  const {f, session, journal, puts} = await failedAttempt();
  try {
    const resumes = [];
    for (let n = 0; n < 2; n++) {
      const offset = f.calls.length;
      await session.resume(f.originals);
      const calls = f.calls.slice(offset).map(call => call.action);
      assert.deepEqual(calls, ['status', 'image-verify']);
      assert.equal(session.getSnapshot().phase, 'unknown');
      assert.equal(JSON.stringify(f.journal), journal); assert.equal(puts.length, 1);
      resumes.push({calls, phase: 'unknown', sameJournal: true});
    }
    return {initialHttpStatus: 403, putsBeforeRepair: 1, putsAfterRepair: 0, resumes};
  } finally {session.invalidate();}
});
suite.recordTest(test, 'horse SOURCE cancellation: unknown acknowledgement cannot reset or reopen editing', async () => {
  const {f, session, journal, puts} = await failedAttempt();
  try {
    f.hooks.cancel = () => Response.json({error: 'outcome_unknown'}, {status: 503});
    await session.cancel(); await session.reset();
    assert.equal(session.getSnapshot().phase, 'unknown');
    assert.equal(JSON.stringify(f.journal), journal); assert.equal(puts.length, 1);
    return {phase: 'unknown', sameJournal: true, extraPuts: 0, editingReopened: false};
  } finally {session.invalidate();}
});
suite.recordTest(test, 'horse SOURCE cancellation: confirmed cancellation retains the journal without requiring reset', async () => {
  const {f, session, journal, puts} = await failedAttempt();
  try {
    await session.cancel();
    assert.equal(session.getSnapshot().phase, 'closed');
    assert.equal(session.getSnapshot().result.state, 'cancelled');
    assert.equal(JSON.stringify(f.journal), journal); assert.equal(puts.length, 1);
    return {phase: 'closed', state: 'cancelled', sameJournal: true, extraPuts: 0};
  } finally {session.invalidate();}
});
suite.recordTest(test, 'horse SOURCE cancellation: only explicit reset after confirmed cancellation clears the journal', async () => {
  const {f, session} = await failedAttempt();
  try {
    await session.cancel(); await session.reset();
    assert.equal(session.getSnapshot().phase, 'editing'); assert.equal(f.journal, null);
    return {phase: 'editing', journalClearedOnlyAfterConfirmedCancel: true};
  } finally {session.invalidate();}
});
for (const [ageSeconds, label] of [[0, 'before signing expiry'], [3600, 'after signing expiry']]) {
  suite.recordTest(test, 'horse SOURCE verification: open zero-part session remains pending ' + label, async () => {
    const h = harness({partMissing: true, mode: {webFinalization: 'atomic-v1', sourceClaim: 'atomic-v1', webPartReceipt: 'acknowledged-v1'}});
    h.sessions.source.part_sign_epoch = Math.floor(Date.now() / 1000) - ageSeconds;
    const before = JSON.stringify(h.sessions.source);
    const result = await h.flow.verify(TOKEN, command);
    assert.deepEqual(result, {kind: 'pending', attemptId: command.attemptId, slotId: command.slotId});
    assert.deepEqual(h.calls, ['auth', 'rpc:get_listing_multipart_v2:source', 'storage:list:source']);
    assert.equal(JSON.stringify(h.sessions.source), before);
    return {signEpochAgeSeconds: ageSeconds, resultKind: 'pending', calls: h.calls, sourceSessionUnchanged: true};
  });
}
