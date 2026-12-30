// Only the live database owner can finish one attempt. A restarted owner
// has no ticket. A pending observation always masks the prior clear result.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {writeSync} from 'node:fs';

let authority;

function command() {
  return new Promise((resolve,reject) => {
    const input = process.stdin;
    const timeout = setTimeout(fail,15000);
    function done(){
      clearTimeout(timeout);
      input.pause();
      input.off('data',read);
      input.off('end',fail);
      input.off('error',fail);
    }
    function fail(){ done(); reject(new Error('missing owner command')); }
    function read(chunk){
      if (chunk.length!==1) return fail();
      done();
      resolve(chunk.toString('latin1'));
    }
    input.once('data',read);
    input.once('end',fail);
    input.once('error',fail);
    input.resume();
  });
}

export async function awaitDecision(paired) {
  assert.ok(authority);
  writeSync(1,paired ? 'AUTH PAIRED\n' : 'AUTH ARMED\n');
  const decision = await command();
  if (decision==='X' && !paired) process.kill(process.pid,'SIGKILL');
  assert.ok(['D','R'].includes(decision));
  return decision==='D' ? 'deny' : 'release';
}

async function barrier(stage) {
  writeSync(1,'WRITER '+stage+'\n');
  const proceed = await command();
  if (proceed==='X') process.kill(process.pid,'SIGKILL');
  assert.equal(proceed,'C');
}

async function readLocked(db,b,one) {
  await db.exec("SET LOCAL ROLE service_role; SELECT set_config('request.jwt.claim.role','service_role',true)");
  const {lease} = await one(db,'SELECT public.observation_read($1,$2,$3,$4,$5,$6,$7) lease',
    [...b.args,b.reservation_id]);
  await db.exec('SET LOCAL ROLE postgres');
  return lease;
}

async function transaction(db,work) {
  await db.exec('BEGIN ISOLATION LEVEL READ COMMITTED; SET LOCAL synchronous_commit=on');
  try {
    await work();
    await db.exec('COMMIT');
  } catch (error) {
    await db.exec('ROLLBACK');
    throw error;
  }
}

export async function arm(db,b,one) {
  assert.equal(await tryArm(db,b,one),true);
}

// Losing a race must be an explicit refusal. Never count transaction errors
// or timeouts. Install authority only after a successful COMMIT.
export async function tryArm(db,b,one) {
  let won = false;
  assert.equal(authority,undefined);
  const ticket = randomUUID();
  await transaction(db,async () => {
    const lease = await readLocked(db,b,one);
    if (lease===null) return;
    assert.equal(lease?.checkedDestinationUrl,b.url);
    assert.equal(lease?.reservationId,b.reservation_id);
    assert.equal(lease.lookup.check.id,b.check_id);
    // Same URL lock as the public read. No request until this is durable.
    await one(db,`INSERT INTO advertising_observation_private.destination_hold
        (destination_sha256,ticket,recover_after,origin_key)
      SELECT j.destination_sha256,sha256(uuid_send($5::uuid)),
             floor(extract(epoch FROM a.expires_at)*1000)::bigint,
             sha256(uuid_send(j.id)||uuid_send(a.reservation_id))
      FROM advertising_link_safety_private.jobs j
      JOIN advertising_observation_private.reservations a ON a.check_id=j.id
      WHERE j.id=$1 AND a.reservation_id=$2 AND j.review_id=$3 AND j.draft_revision=$4
        AND j.state='completed' AND j.result->>'verdict'='no_known_threats'
        AND a.expires_at>clock_timestamp() RETURNING true AS armed`,
      [b.check_id,b.reservation_id,b.review_id,b.revision,ticket]);
    // Witness only. Neither eligibility nor settlement reads this table.
    await db.exec(`CREATE TABLE advertising_observation_private.arm_witness AS
      SELECT pg_postmaster_start_time() AS boot, (pg_control_system()).system_identifier AS cluster_id,
             h.xmin::text AS hold_xid, h.ticket AS digest, j.xmin::text AS job_xid,
             a.reservation_id, a.expires_at
      FROM advertising_observation_private.destination_hold h
      JOIN advertising_link_safety_private.jobs j USING (destination_sha256)
      JOIN advertising_observation_private.reservations a ON a.check_id=j.id;
      REVOKE ALL ON advertising_observation_private.arm_witness FROM PUBLIC,anon,authenticated,service_role`);
    won = true;
  });
  if (!won) return false;
  assert.equal(authority,undefined);
  authority = {ticket,id:b.reservation_id};
  return true;
}

export async function verifyPending(db,b,one,restarted) {
  const {new_boot} = await one(db,`SELECT pg_postmaster_start_time()>w.boot AS new_boot
    FROM advertising_observation_private.arm_witness w
    JOIN advertising_observation_private.reservations a USING(reservation_id)
    JOIN advertising_link_safety_private.jobs j ON j.id=a.check_id
    JOIN advertising_observation_private.destination_hold h ON h.destination_sha256=j.destination_sha256
    WHERE a.reservation_id=$1 AND a.check_id=$2 AND a.expires_at=w.expires_at
      AND a.expires_at>clock_timestamp() AND w.cluster_id=(pg_control_system()).system_identifier
      AND h.origin_key=sha256(uuid_send(j.id)||uuid_send(a.reservation_id))
      AND w.digest=h.ticket AND w.hold_xid=h.xmin::text AND w.job_xid=j.xmin::text
      AND j.state='completed' AND j.result->>'verdict'='no_known_threats'
      AND (j.result->>'expiresAt')::bigint>floor(extract(epoch FROM clock_timestamp())*1000)
      AND h.recovery IS NULL AND h.recover_after=floor(extract(epoch FROM a.expires_at)*1000)::bigint`,
    [b.reservation_id,b.check_id]);
  assert.equal(new_boot,restarted);
  if (restarted) assert.equal(authority,undefined);
}

export async function settle(db,b,one,deny) {
  const token = authority;
  authority = undefined;
  assert.equal(token?.id,b.reservation_id);
  if (deny) await barrier('before_write');
  await transaction(db,async () => {
    assert.equal(await readLocked(db,b,one),null);
    const {target} = await one(db,`SELECT h.destination_sha256 AS target
      FROM advertising_observation_private.destination_hold h
      JOIN advertising_link_safety_private.jobs j USING(destination_sha256)
      JOIN advertising_observation_private.reservations a ON a.check_id=j.id
      WHERE j.id=$1 AND a.reservation_id=$2 AND a.expires_at>clock_timestamp()
        AND h.origin_key=sha256(uuid_send(j.id)||uuid_send(a.reservation_id))
        AND h.ticket=sha256(uuid_send($3::uuid)) AND h.recovery IS NULL
        AND h.recover_after>floor(extract(epoch FROM clock_timestamp())*1000)
        AND j.state='completed' AND j.result->>'verdict'='no_known_threats' FOR UPDATE OF h`,
      [b.check_id,b.reservation_id,token.ticket]);
    if (deny) {
      assert.equal((await one(db,'SELECT advertising_observation_private.retire_clear($1) ok',[target])).ok,true);
      await one(db,`SELECT 1 FROM advertising_link_safety_private.jobs
        WHERE id=$1 AND state='stale' AND result IS NULL AND error='stale'`,[b.check_id]);
      await barrier('before_commit');
    } else {
      await one(db,`DELETE FROM advertising_observation_private.destination_hold
        WHERE destination_sha256=$1 AND ticket=sha256(uuid_send($2::uuid)) AND recovery IS NULL
        RETURNING true AS released`,[target,token.ticket]);
      const lease = await readLocked(db,b,one);
      assert.equal(lease?.reservationId,b.reservation_id);
      assert.equal(lease.lookup.check.id,b.check_id);
    }
  });
}
