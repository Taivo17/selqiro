// C5. This module is staged only beside the disposable PostgreSQL owner.
// Each action receives a fresh local socket. The reader gets no expected result.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {writeSync} from 'node:fs';
import {admin,ids,decideV2,detailV2} from './tests/advertising-review-hardening/sql/fixture.mjs';
import {challenge} from './admin_access.mjs';
import {creative,probeLog} from './private_log.mjs';

const plan='advertising_observation_private.admin_plan';
const service="SET LOCAL ROLE service_role";
const jwt="SELECT set_config('request.jwt.claim.role',$1,true)";
async function one(db,sql,args=[]) {
  const {rows,rowCount}=await db.query(sql,args);
  assert.equal(rowCount,1);
  return rows[0];
}

export async function planDecision(db,draft,pending) {
  // Save the request id outside the transaction whose outcome is unknown.
  await db.exec(`CREATE TABLE ${plan} (
    singleton boolean PRIMARY KEY CHECK(singleton), review_id uuid NOT NULL,
    pending_version uuid NOT NULL, operation uuid NOT NULL, revision uuid NOT NULL,
    draft_id uuid NOT NULL, photo_id uuid NOT NULL, original_xid text NOT NULL,
    setup_pid integer NOT NULL, boot timestamptz NOT NULL, writer_pid integer);
    REVOKE ALL ON ${plan} FROM PUBLIC,anon,authenticated,service_role`);
  await one(db,`INSERT INTO ${plan}
    SELECT true,r.id,r.version,$3::uuid,r.draft_revision,r.draft_id,r.photo_id,
           r.xmin::text,pg_backend_pid(),pg_postmaster_start_time(),NULL
    FROM advertising_review_private.reviews r
    WHERE r.id=$1 AND r.version=$2 AND r.status='pending' AND r.version<>$3::uuid
      AND r.draft_revision=$4 AND r.draft_id=$5 AND r.photo_id=$6
      AND r.user_id=$7 AND r.identity_id=$8 AND advertising_review_private.is_current(r)
    RETURNING singleton`,[pending.id,pending.version,randomUUID(),draft.revision,draft.draft.draftId,
      draft.photoId,ids.user,ids.identity]);
}

async function audit(db,after) {
  await db.exec('BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY');
  try {
    const b=await one(db,`SELECT p.*,r.status,r.version,r.decided_by,r.decided_at,
        r.xmin::text AS review_xid,c.xmin::text AS command_xid,v.xmin::text AS binding_xid,
        advertising_review_ai_private.review_projection(
          advertising_review_private.projection(r)) AS review,
        (SELECT count(*)::int FROM advertising_review_private.commands WHERE kind='decide') decisions,
        (SELECT count(*)::int FROM advertising_review_ai_private.command_bindings
          WHERE request_id=p.operation) bindings,
        (SELECT count(*)::int FROM advertising_link_safety_private.jobs) jobs,
        (SELECT count(*)::int FROM advertising_observation_private.reservations) slots,
        (SELECT count(*)::int FROM advertising_observation_private.usage_events) uses
      FROM ${plan} p
      JOIN advertising_review_private.reviews r ON r.id=p.review_id AND r.draft_revision=p.revision
        AND r.draft_id=p.draft_id AND r.photo_id=p.photo_id AND r.user_id=$1 AND r.identity_id=$2
        AND advertising_review_private.is_current(r) AND r.reason IS NULL
      JOIN advertising_drafts_private.drafts d ON d.draft_id=r.draft_id AND d.revision=p.revision
        AND d.fields::jsonb->'fields' @> $3::jsonb
      LEFT JOIN advertising_review_private.commands c ON c.request_id=p.operation
        AND c.review_id=p.review_id AND c.kind='decide' AND c.actor_user_id=$4 AND c.identity_id=$5
      LEFT JOIN advertising_review_ai_private.command_bindings v ON v.request_id=c.request_id
      WHERE current_setting('transaction_read_only')='on' AND pg_postmaster_start_time()=p.boot
        AND (p.writer_pid IS NULL OR (p.writer_pid<>pg_backend_pid()
          AND NOT EXISTS (SELECT 1 FROM pg_stat_activity WHERE pid=p.writer_pid)))`,
      [ids.user,ids.identity,JSON.stringify({...creative,destinationUrl:'https://shop.example.com/offer'}),
       admin.user,admin.identity]);
    assert.equal(b.writer_pid!==null,after);
    assert.deepEqual([b.jobs,b.slots,b.uses],[0,0,0]);
    assert.equal(b.review.publishable,false);
    assert.equal(b.review.status,b.status);
    assert.equal(b.review.version,b.version);
    if (b.status==='approved') {
      assert.ok(after && b.decided_at && b.decided_by===admin.user && b.version===b.operation);
      assert.notEqual(b.review_xid,b.original_xid);
      assert.deepEqual([b.decisions,b.bindings,b.command_xid,b.binding_xid],
                       [1,1,b.review_xid,b.review_xid]);
    } else {
      assert.deepEqual([b.status,b.version,b.review_xid,b.decided_at,b.decided_by],
                       ['pending',b.pending_version,b.original_xid,null,null]);
      assert.deepEqual([b.decisions,b.bindings,b.command_xid,b.binding_xid],[0,0,null,null]);
    }
    return b;
  } finally { await db.exec('ROLLBACK'); }
}

// Match the pinned fixture client's exact RPC transcript. In particular, a
// second decision call would fail even if the RPC replayed the same receipt.
function session(db,query,params,cut) {
  const steps=[['BEGIN'],[service],[jwt,['service_role']],[query,params],['COMMIT']];
  return {async query(sql,args) {
    if (sql==='ROLLBACK') return db.exec('ROLLBACK');
    const next=steps.shift();
    assert.ok(next && sql===next[0]);
    assert.deepEqual(args,next[1]);
    if (sql==='COMMIT' && cut) {
      writeSync(1,'ADMIN_REQUESTED\n');
      if (cut==='admin_commit') await db.exec('COMMIT');
      process.kill(process.pid,'SIGKILL');
      throw new Error('injection failed');
    }
    const result=await db.query(sql,args);
    if (cut && sql===query) {
      const row=result.rows[0].result;
      assert.deepEqual([row.outcome,row.review.id,row.review.status,row.review.version,
                        row.review.publishable],['applied',params[2],'approved',params[6],false]);
    }
    return result;
  }};
}

async function loseReply(db,b,action) {
  // Single-use latch committed before the real decide RPC. It records an
  // attempt even if COMMIT never happens and the writer is lost.
  await one(db,`UPDATE ${plan} SET writer_pid=pg_backend_pid()
    WHERE operation=$1 AND writer_pid IS NULL RETURNING singleton`,[b.operation]);
  const client=session(db,'SELECT public.decide_advertising_review_v2($1,$2,$3,$4,$5,$6,$7,$8) result',
    [admin.user,admin.identity,b.review_id,b.pending_version,'approved',null,b.operation,null],action);
  await decideV2(db,b.review,{requestId:b.operation,client});
  throw new Error('writer returned');
}

export async function runAdmin(db,client,action) {
  if (action==='prepare_admin') {
    await audit(db,false);
    assert.equal(await probeLog(client),true);
    return 'AUTH PREPARED';
  }
  if (action==='admin_access') {
    const b=await audit(db,false);
    const receipt=await challenge(db,b);
    assert.deepEqual(await audit(db,false),b);
    return receipt;
  }
  if (action==='admin_commit' || action==='admin_abort')
    return loseReply(db,await audit(db,false),action);
  assert.ok(['admin_read','admin_audit'].includes(action));
  const b=await audit(db,true);
  if (action==='admin_read') {
    // The existing detail RPC takes row locks. Permit just this read between
    // two independent READ ONLY snapshots. Neither client can retry a decision.
    const reader=session(db,'SELECT public.get_advertising_review_detail_v2($1,$2,$3) result',
      [admin.user,admin.identity,b.review_id]);
    const detail=await detailV2(db,b.review_id,{client:reader});
    assert.deepEqual(detail.review,b.review);
    assert.equal(detail.identityId,ids.identity);
    assert.equal(detail.record.revision,b.revision);
    assert.deepEqual(await audit(db,true),b);
    return 'AUTH READ_'+b.status.toUpperCase();
  }
  return 'AUTH AUDIT_'+b.status.toUpperCase();
}
