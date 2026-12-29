// UID 1000 only, on the already verified Unix-only disposable cluster.
// No test selector, URL, identity or credential enters a worker.
import assert from 'node:assert/strict';
import {randomUUID as uuid} from 'node:crypto';
import {setup, source, fields, readyDraft, save, submitV2, decideV2, claimLink,
  finishLink, noMatch, readLink, admin, invoke} from './tests/advertising-review-hardening/sql/fixture.mjs';
import {installTestBridge} from './tests/advertising-observation/sql/fixture.mjs';

const original = 'https://shop.example.com/offer';
const edited = 'https://shop.example.com/changed';
const obs = 'advertising_observation_private';

async function one(db, sql, args=[]) {
  const result = await db.query(sql, args);
  assert.equal(result.rowCount, 1);
  return result.rows[0];
}

async function prepare(db) {
  await setup(db);
  for (const path of ['supabase/releases/advertising-lookup-budget-v1/changes.sql',
                      'supabase/releases/advertising-observation-v1/candidate.sql',
                      'redirect-table.sql', 'tests/advertising-observation/gateway/destinationHold.sql']) {
    await db.exec('BEGIN ISOLATION LEVEL READ COMMITTED;\n' + source(path) + '\nCOMMIT;');
  }
  await installTestBridge(db);
  const draft = await readyDraft(db, {creative:fields({destinationUrl:original})});
  const pending = (await submitV2(db,draft)).review;
  assert.equal(pending.status, 'pending');
  const requestId = uuid();
  const decision = await decideV2(db,pending,{requestId});
  assert.equal(decision.outcome, 'applied');
  const review = decision.review;
  assert.equal(review.status, 'approved');
  assert.equal(review.version, requestId);
  assert.equal(review.publishable, false);
  const claim = await claimLink(db,review,{mode:'admin'});
  assert.equal(claim.outcome, 'claimed');
  assert.equal(claim.job.source, 'lookup');
  await finishLink(db,review,claim.job,{mode:'admin',result:noMatch()});
  const args = [admin.user,admin.identity,review.id,review.version,draft.revision,claim.job.id];
  const lease = await invoke(db,'observation_take',args);
  assert.equal(lease?.checkedDestinationUrl, original);
  assert.equal(lease.saved.destinationUrl, original);
  assert.equal(lease.lookup.publishable, false);
  // Only ids in this private test record. No saved URL or permission flag.
  await db.exec(`CREATE TABLE `+obs+`.prior_decision (
    singleton boolean PRIMARY KEY CHECK(singleton), review_id uuid NOT NULL,
    pending_version uuid NOT NULL, approved_version uuid NOT NULL, revision uuid NOT NULL,
    check_id uuid NOT NULL, reservation_id uuid NOT NULL);
    REVOKE ALL ON `+obs+`.prior_decision FROM PUBLIC,anon,authenticated,service_role`);
  await one(db,'INSERT INTO '+obs+'.prior_decision VALUES(true,$1,$2,$3,$4,$5,$6) RETURNING singleton',
    [review.id,pending.version,requestId,draft.revision,claim.job.id,lease.reservationId]);
}

async function binding(db) {
  // A denial caused only by expiry, another admin, a replaced check, or a
  // missing record must fail this test. Never attribute it to a link edit.
  const row = await one(db,`SELECT p.*, r.draft_id,r.photo_id,
      advertising_review_private.is_current(r) AS current_draft,
      advertising_review_private.projection(r)->>'status' AS projected,
      d.revision AS saved_revision, d.fields::jsonb->'fields'->>'destinationUrl' AS url,
      j.state, j.error, j.result IS NULL AS cleared, h.ticket IS NOT NULL AS held,
      (SELECT count(*)::int FROM advertising_review_private.commands WHERE kind='decide') decisions,
      (SELECT count(*)::int FROM advertising_link_safety_private.jobs) jobs,
      (SELECT count(*)::int FROM advertising_observation_private.reservations) reservations,
      (SELECT count(*)::int FROM advertising_observation_private.usage_events) uses,
      (SELECT count(*)::int FROM advertising_observation_private.fixture_redirect) hops
    FROM advertising_observation_private.prior_decision p
    JOIN advertising_review_private.reviews r ON r.id=p.review_id AND r.version=p.approved_version
      AND r.draft_revision=p.revision AND r.status='approved' AND r.decided_by=$1
    JOIN advertising_drafts_private.drafts d ON d.identity_id=r.identity_id AND d.user_id=r.user_id
      AND d.draft_id=r.draft_id AND d.photo_id=r.photo_id
    JOIN advertising_link_safety_private.jobs j ON j.id=p.check_id AND j.review_id=p.review_id
      AND j.draft_revision=p.revision AND j.snapshot_sha256=r.snapshot_sha256
      AND j.destination_sha256=encode(sha256(convert_to($2::text,'UTF8')),'hex')
    JOIN advertising_observation_private.reservations a ON a.check_id=j.id
      AND a.reservation_id=p.reservation_id AND a.expires_at>clock_timestamp()
    LEFT JOIN advertising_observation_private.destination_hold h
      ON h.destination_sha256=j.destination_sha256`,[admin.user,original]);
  assert.deepEqual([row.decisions,row.jobs,row.reservations,row.uses,row.hops], [1,1,1,1,0]);
  row.args = [admin.user,admin.identity,row.review_id,row.approved_version,row.revision,row.check_id];
  return row;
}

const leaseArgs = b => [...b.args,b.reservation_id];
async function check(db,b) {
  const live = await invoke(db,'observation_read',leaseArgs(b));
  if (live !== null) {
    assert.equal(b.held,false);
    assert.equal(b.current_draft,true);
    assert.equal(b.projected,'approved');
    assert.equal(b.url,original);
    assert.equal(live.reservationId,b.reservation_id);
    assert.deepEqual(live.saved,{reviewId:b.review_id,reviewVersion:b.approved_version,
                                draftRevision:b.revision,destinationUrl:original});
    assert.equal(live.checkedDestinationUrl,original);
    assert.equal(live.lookup.check.id,b.check_id);
    assert.equal(live.lookup.check.result.verdict,'no_known_threats');
    assert.equal(live.lookup.publishable,false);
    return 'CURRENT';
  }
  if (b.held) {
    assert.equal(b.current_draft,true);
    assert.equal(b.projected,'approved');
    assert.equal(b.url,original);
    assert.deepEqual([b.state,b.error,b.cleared],['stale','stale',true]);
    const read = await readLink(db,{id:b.review_id,version:b.approved_version},{mode:'admin'});
    assert.equal(read.check.id,b.check_id);
    assert.equal(read.check.state,'stale');
    assert.equal(read.check.result,null);
    assert.equal(read.publishable,false);
    return 'HELD';
  }
  assert.equal(b.current_draft,false);
  assert.equal(b.projected,'stale');
  assert.notEqual(b.revision,b.saved_revision);
  assert.equal(b.state,'completed');
  return 'STALE';
}

async function change(db,b,target) {
  const next = uuid();
  const value = {draftId:b.draft_id,photoId:b.photo_id,contentRevision:uuid(),
                 fields:fields({destinationUrl:target})};
  const saved = await save(db,b.saved_revision,next,value);
  assert.equal(saved.outcome,'applied');
  const changed = await binding(db);
  assert.equal(changed.saved_revision,next);
  assert.equal(changed.url,target);
  assert.equal(await check(db,changed),'STALE');
  return changed;
}

// Only the trusted controller can request this after it has matched the
// decrypted refusal to the origin and verified all role exits and counters.
// The caller cannot select a destination. Derive it from the original lease.
async function hold(db,b) {
  await db.exec('BEGIN ISOLATION LEVEL READ COMMITTED');
  try {
    await db.exec("SET LOCAL ROLE service_role; SELECT set_config('request.jwt.claim.role','service_role',true)");
    const {lease} = await one(db,'SELECT public.observation_read($1,$2,$3,$4,$5,$6,$7) lease',leaseArgs(b));
    assert.equal(lease?.checkedDestinationUrl,original);
    assert.equal(lease?.reservationId,b.reservation_id);
    // read() has locked the review and the exact URL until commit.
    await db.exec('SET LOCAL ROLE postgres');
    const {target} = await one(db,`INSERT INTO advertising_observation_private.destination_hold
        (destination_sha256,ticket,recover_after)
      SELECT j.destination_sha256,sha256(uuid_send(a.reservation_id)),
             floor(extract(epoch FROM a.expires_at)*1000)::bigint
      FROM advertising_link_safety_private.jobs j
      JOIN advertising_observation_private.reservations a ON a.check_id=j.id
      WHERE j.id=$1 AND a.reservation_id=$2 AND j.review_id=$3 AND j.draft_revision=$4
        AND j.state='completed' AND j.result->>'verdict'='no_known_threats'
        AND a.expires_at>clock_timestamp() RETURNING destination_sha256 AS target`,
      [b.check_id,b.reservation_id,b.review_id,b.revision]);
    assert.equal((await one(db,'SELECT advertising_observation_private.retire_clear($1) ok',[target])).ok,true);
    await db.exec('COMMIT');
  } catch (error) {
    await db.exec('ROLLBACK');
    throw error;
  }
}

async function replay(db,b) {
  // Repeat only the original command id. No new approval, job or grant.
  const decision = await decideV2(db,{id:b.review_id,version:b.pending_version},
                                  {requestId:b.approved_version});
  assert.equal(decision.outcome,'replayed');
  assert.equal(decision.review.version,b.approved_version);
  assert.equal(decision.review.status,b.projected);
  assert.equal(decision.review.publishable,false);
  assert.equal(await invoke(db,'observation_take',b.args),null);
}

export async function runApproval(client, action) {
  assert.equal(process.getuid(),1000);
  assert.equal(client.host,'/tmp/db-owner');
  assert.equal(client.user,'fixture');
  const db = {query:(...args)=>client.query(...args),exec:sql=>client.query(sql)};
  assert(['prepare','inspect','edit','restore','hold','replay'].includes(action));
  if (action==='prepare') {
    await db.exec('CREATE ROLE postgres NOLOGIN SUPERUSER; ALTER DATABASE postgres OWNER TO postgres');
  }
  await db.exec('SET ROLE postgres; SET search_path=pg_catalog');
  if (action==='prepare') await prepare(db);
  const b = await binding(db);
  if (['edit','restore','hold'].includes(action)) {
    assert.equal(await check(db,b),'CURRENT');
    if (action==='hold') await hold(db,b);
    else {
      const first = await change(db,b,edited);
      if (action==='restore') await change(db,first,original);
    }
  } else if (action==='replay') await replay(db,b);
  return 'AUTH '+await check(db,await binding(db));
}
