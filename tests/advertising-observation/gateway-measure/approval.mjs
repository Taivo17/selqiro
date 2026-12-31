// UID 1000 only, on the already verified Unix-only disposable cluster.
// No test selector, URL, identity or credential enters a worker.
import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
import {creative, finalTarget, probeLog} from './private_log.mjs';
import {planDecision,runAdmin} from './admin_decision.mjs';
import {takePair,armPair} from './permit_pair.mjs';
import {verifyWithdrawal} from './permit_withdrawal.mjs';
import {prepareSecond} from './second_ad.mjs';
import {prepareDistinct, verifyDistinct} from './distinct_ad.mjs';
import {arm, settle, verifyPending} from './pending.mjs';
import {randomUUID as uuid} from 'node:crypto';
import {setup, source, fields, readyDraft, save, submitV2, decideV2, claimLink,
  finishLink, noMatch, readLink, admin, ids, invoke} from './tests/advertising-review-hardening/sql/fixture.mjs';
import {installTestBridge} from './tests/advertising-observation/sql/fixture.mjs';

const original = 'https://shop.example.com/offer';
const edited = 'https://shop.example.com/changed';
const obs = 'advertising_observation_private';

async function one(db, sql, args=[]) {
  const result = await db.query(sql, args);
  assert.equal(result.rowCount, 1);
  return result.rows[0];
}

async function prepare(db,action) {
  const extended = action==='prepare_review', paired = action==='prepare_pair';
  const target = action==='prepare_final' ? finalTarget : original;
  await setup(db);
  for (const path of ['supabase/releases/advertising-lookup-budget-v1/changes.sql',
                      'supabase/releases/advertising-observation-v1/candidate.sql',
                      ...(extended ? ['review-schema.sql'] :
                        ['redirect-table.sql', 'tests/advertising-observation/gateway/destinationHold.sql'])]) {
    await db.exec('BEGIN ISOLATION LEVEL READ COMMITTED;\n' + source(path) + '\nCOMMIT;');
  }
  // This fixture arms direct holds only. No raw identifiers or cascading FK.
  await db.exec(`ALTER TABLE advertising_observation_private.destination_hold
    ADD COLUMN origin_key bytea NOT NULL CHECK(octet_length(origin_key)=32)`);
  await installTestBridge(db);
  if (extended) {
    await db.exec('BEGIN;\n'+source('direct_binding.sql')+'\nCOMMIT;');
    await prepareSecond(db,original);
    // Real same-URL cooldown, before A's lease or the first worker exists.
    await wait(60100);
  } else if (action==='prepare_distinct') await prepareDistinct(db);
  const draft = await readyDraft(db, {creative:fields({...creative,destinationUrl:target})});
  const pending = (await submitV2(db,draft)).review;
  assert.equal(pending.status, 'pending');
  if (action==='prepare_admin') return planDecision(db,draft,pending);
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
  const lease = paired ? await takePair(db,args) : await invoke(db,'observation_take',args);
  assert.equal(lease?.checkedDestinationUrl, target);
  assert.equal(lease.saved.destinationUrl, target);
  assert.equal(lease.lookup.publishable, false);
  // Only ids and the fixture type. No saved URL or permission flag.
  await db.exec(`CREATE TABLE `+obs+`.prior_decision (
    singleton boolean PRIMARY KEY CHECK(singleton), review_id uuid NOT NULL,
    pending_version uuid NOT NULL, approved_version uuid NOT NULL, revision uuid NOT NULL,
    check_id uuid NOT NULL, reservation_id uuid NOT NULL, fixture text NOT NULL);
    REVOKE ALL ON `+obs+`.prior_decision FROM PUBLIC,anon,authenticated,service_role`);
  await one(db,'INSERT INTO '+obs+'.prior_decision VALUES(true,$1,$2,$3,$4,$5,$6,$7) RETURNING singleton',
    [review.id,pending.version,requestId,draft.revision,claim.job.id,lease.reservationId,action]);
  if (extended) {
    await db.exec(`BEGIN;
      CREATE TABLE advertising_observation_private.direct_plan(
        fresh uuid PRIMARY KEY DEFAULT gen_random_uuid(), operation uuid);
      REVOKE ALL ON advertising_observation_private.direct_plan FROM PUBLIC,anon,authenticated,service_role;
      INSERT INTO advertising_observation_private.direct_plan DEFAULT VALUES;
      `+source('direct_receipt.sql')+'\nCOMMIT;');
  }
}

async function binding(db) {
  // A denial caused only by expiry, another admin, a replaced check, or a
  // missing record must fail this test. Never attribute it to a link edit.
  const row = await one(db,`SELECT p.*, r.draft_id,r.photo_id,
      to_regclass('advertising_observation_private.second_ad') IS NOT NULL paired,
      advertising_review_private.is_current(r) AS current_draft,
      advertising_review_private.projection(r)->>'status' AS projected,
      d.fields::jsonb->'fields' @> $3::jsonb AS marked,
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
      AND r.user_id=$4 AND r.identity_id=$5
      AND d.draft_id=r.draft_id AND d.photo_id=r.photo_id
    JOIN advertising_link_safety_private.jobs j ON j.id=p.check_id AND j.review_id=p.review_id
      AND j.draft_revision=p.revision AND j.snapshot_sha256=r.snapshot_sha256
      AND j.destination_sha256=encode(sha256(convert_to(
        CASE WHEN p.fixture='prepare_final' THEN $6::text ELSE $2::text END,'UTF8')),'hex')
    JOIN advertising_observation_private.reservations a ON a.check_id=j.id
      AND a.reservation_id=p.reservation_id AND a.expires_at>clock_timestamp()
    LEFT JOIN advertising_observation_private.destination_hold h
      ON h.destination_sha256=j.destination_sha256`,[admin.user,original,JSON.stringify(creative),ids.user,ids.identity,finalTarget]);
  assert.equal(row.marked,true);
  assert.equal(row.paired,['prepare_review','prepare_distinct'].includes(row.fixture));
  const ads = row.paired ? 2 : 1;
  assert.deepEqual([row.decisions,row.jobs,row.reservations,row.uses,row.hops], [ads,ads,1,1,0]);
  row.args = [admin.user,admin.identity,row.review_id,row.approved_version,row.revision,row.check_id];
  return row;
}

const leaseArgs = b => [...b.args,b.reservation_id];
async function check(db,b,restarted=false) {
  const target = b.fixture==='prepare_final' ? finalTarget : original;
  if (b.fixture==='prepare_distinct') await verifyDistinct(db,b,one);
  const live = await invoke(db,'observation_read',leaseArgs(b));
  if (live !== null) {
    assert.equal(b.held,false);
    assert.equal(b.current_draft,true);
    assert.equal(b.projected,'approved');
    assert.equal(b.url,target);
    assert.equal(live.reservationId,b.reservation_id);
    assert.deepEqual(live.saved,{reviewId:b.review_id,reviewVersion:b.approved_version,
                                draftRevision:b.revision,destinationUrl:target});
    assert.equal(live.checkedDestinationUrl,target);
    assert.equal(live.lookup.check.id,b.check_id);
    assert.equal(live.lookup.check.result.verdict,'no_known_threats');
    assert.equal(live.lookup.publishable,false);
    return 'CURRENT';
  }
  if (b.held) {
    assert.equal(b.current_draft,true);
    assert.equal(b.projected,'approved');
    assert.equal(b.url,target);
    const read = await readLink(db,{id:b.review_id,version:b.approved_version},{mode:'admin'});
    assert.equal(read.check.id,b.check_id);
    assert.equal(read.check.state,'stale');
    assert.equal(read.check.result,null);
    assert.equal(read.publishable,false);
    if (b.state==='completed') {
      await verifyPending(db,b,one,restarted);
      return 'PENDING';
    }
    assert.deepEqual([b.state,b.error,b.cleared],['stale','stale',true]);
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
                 fields:fields({...creative,destinationUrl:target})};
  const saved = await save(db,b.saved_revision,next,value);
  assert.equal(saved.outcome,'applied');
  const changed = await binding(db);
  assert.equal(changed.saved_revision,next);
  assert.equal(changed.url,target);
  assert.equal(await check(db,changed),'STALE');
  return changed;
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
  const setupNeeded = ['prepare_admin','prepare','prepare_review','prepare_pair','prepare_final','prepare_distinct'].includes(action);
  if (setupNeeded) {
    await db.exec('CREATE ROLE postgres NOLOGIN SUPERUSER; ALTER DATABASE postgres OWNER TO postgres');
  }
  await db.exec('SET ROLE postgres; SET search_path=pg_catalog');
  if (setupNeeded) {
    await prepare(db,action);
    if (action==='prepare_admin') return runAdmin(db,client,action);
  } else if (action.startsWith('admin_')) {
    return runAdmin(db,client,action);
  } else if (['remove_lease','check_removed','revoke_admin','check_revoked'].includes(action)) {
    return verifyWithdrawal(db,action,{binding,check,one,admin,original,invoke});
  }
  else if (action.startsWith('review_')) {
    const {runReview} = await import('./review_check.mjs');
    return 'RECHECK '+await runReview(db,action.slice(7));
  } else assert.ok(['inspect','edit','restore','arm','arm_pair','deny','release','replay','recover','reread','check_distinct'].includes(action));
  const b = await binding(db);
  if (setupNeeded || action==='recover') {
    // Deliberately provoke an error carrying fixture markers in this session.
    // Probe only after confirming the corresponding stored fields and actor.
    assert.equal(await probeLog(client,b.fixture==='prepare_final' ? finalTarget : original),true);
  }
  if (action==='arm' || action==='arm_pair') {
    assert.equal(await check(db,b),'CURRENT');
    if (action==='arm_pair') await armPair(db,b,one);
    else await arm(db,b,one);
    assert.equal(await check(db,await binding(db)),'PENDING');
    return action==='arm_pair' ? 'AUTH PAIRED' : 'AUTH ARMED';
  }
  if (action==='recover' || action==='reread') {
    // The first read after a restart must be closed without any repair.
    assert.equal(await check(db,b,true),'PENDING');
    if (action==='recover') assert.equal(await invoke(db,'observation_take',b.args),null);
    assert.equal(await check(db,await binding(db),true),'PENDING');
    return 'AUTH PENDING';
  }
  if (action==='deny' || action==='release') {
    assert.equal(await check(db,b),'PENDING');
    await settle(db,b,one,action==='deny');
  } else if (action==='edit' || action==='restore') {
    assert.equal(await check(db,b),'CURRENT');
    const first = await change(db,b,edited);
    if (action==='restore') await change(db,first,original);
  } else if (action==='replay') await replay(db,b);
  const current = await check(db,await binding(db));
  if (action==='prepare_final' || action==='prepare_distinct') {
    assert.equal(b.fixture,action);
    assert.equal(current,'CURRENT');
    return action==='prepare_final' ? 'AUTH FINAL' : 'AUTH DISTINCT';
  }
  if (action==='check_distinct') {
    assert.equal(b.fixture,'prepare_distinct');
    assert.ok(current==='PENDING' || current==='HELD');
    return 'AUTH DISTINCT_'+current;
  }
  if (action==='prepare_pair') {
    assert.equal(current,'CURRENT');
    return 'AUTH UNIQUE';
  }
  return 'AUTH '+current;
}
