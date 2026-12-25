// Only the issuer knows the synthetic next hop. The gateway cannot choose
// a URL, a policy, a digest or a delay for the database.
import {createHash} from 'node:crypto';
import fixture from '../../advertising-destination/lease-fixture.cjs';

export const redirectUrl = fixture.next;
export const targetHash = createHash('sha256').update(redirectUrl,'utf8').digest('hex');

// Use the same URL lock name and lock order as the direct claim. These are
// short transactions. No network request is performed while holding a lock.
async function lockDestination(client) {
  await client.query(`
    SELECT pg_advisory_xact_lock(hashtextextended(
      'advertising-link-safety-url:'||$1::text||':web-risk-lookup-v1',0))
  `,[targetHash]);
}

export async function lockTarget(client) {
  await lockDestination(client);
  const guard = await client.query(`
    SELECT 1 FROM advertising_link_safety_private.provider_state
    WHERE singleton FOR UPDATE
  `);
  if (guard.rowCount !== 1) return false;
  const allowed = await client.query(`
    WITH moment AS (SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint AS n)
    SELECT 1 FROM advertising_link_safety_private.provider_state, moment
    WHERE singleton AND blocked_until<=n AND NOT EXISTS (
      SELECT 1 FROM advertising_link_safety_private.jobs
      WHERE policy_version='web-risk-lookup-v1' AND destination_sha256=$1
        AND (state='running' OR (cached_threat->>'expiresAt')::bigint>n
          OR (result->>'verdict'='threat_detected' AND (result->>'expiresAt')::bigint>n))
    )
  `,[targetHash]);
  return allowed.rowCount === 1;
}

// A fresh admission check closes the gap between reservation and dispatch.
// Only one caller can start, and the URL stays blocked for a full minute
// from that point even if the parent is deleted.
export async function startLookup(client,parent,check) {
  const started = await client.query(`
    WITH moment AS (SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint AS n)
    UPDATE advertising_observation_private.lookup_window w
    SET started_at=n, retry_at=n+60000
    FROM advertising_observation_private.fixture_redirect f, moment
    WHERE f.parent_id=$1 AND f.check_id=$2 AND NOT f.revoked AND f.created_at<=n
      AND w.destination_sha256=f.destination_sha256 AND w.started_at IS NULL AND w.retry_at>n
      AND w.pending=advertising_observation_private.pending_key(f.parent_id,f.check_id)
  `,[parent,check]);
  return started.rowCount === 1;
}

const validExpiry = value => Number.isSafeInteger(value) && value>Date.now() && value<=8640000000000000;

// The URL lock is held until commit. Keep the original operation identities,
// finish receipts and charges. Neither a replay nor expiry of the warning
// can make a superseded result usable again.
async function invalidatePriorClear(client,expiresAt) {
  const clean = `destination_sha256=$1 AND policy_version='web-risk-lookup-v1'
    AND state='completed' AND result->>'verdict'='no_known_threats'`;
  const eligible = 'destination_sha256=$1 AND (is_clear OR NOT revoked)';
  await client.query(`
    UPDATE advertising_link_safety_private.jobs SET state='stale',result=NULL,error='stale'
    WHERE ${clean}
  `,[targetHash]);
  await client.query(`
    UPDATE advertising_observation_private.fixture_redirect SET is_clear=false,revoked=true
    WHERE ${eligible}
  `,[targetHash]);
  // Fail the whole settlement even if a trigger silently skipped an update.
  const verified = await client.query(`
    SELECT 1 FROM advertising_observation_private.lookup_window
    WHERE destination_sha256=$1 AND pending IS NULL AND started_at IS NULL AND clear_key IS NULL AND retry_at>=$2
      AND NOT EXISTS (SELECT 1 FROM advertising_link_safety_private.jobs WHERE ${clean})
      AND NOT EXISTS (SELECT 1 FROM advertising_observation_private.fixture_redirect WHERE ${eligible})
  `,[targetHash,expiresAt]);
  return verified.rowCount===1;
}

// An authenticated reread can supersede the matching clear result once
// during the same window, even if cancellation has removed its parent.
// This correction is not a dispatch and cannot reset provider backoff.
export async function warnLookup(client,parent,check,expiresAt) {
  if (!validExpiry(expiresAt)) return false;
  await lockDestination(client);
  const extended = await client.query(`
    UPDATE advertising_observation_private.lookup_window w
    SET retry_at=greatest(w.retry_at,$4::bigint),clear_key=NULL
    WHERE w.destination_sha256=$3 AND w.pending IS NULL AND w.started_at IS NULL
      AND w.clear_key=advertising_observation_private.pending_key($1,$2)
      AND w.retry_at>floor(extract(epoch FROM clock_timestamp())*1000)::bigint
  `,[parent,check,targetHash,expiresAt]);
  return extended.rowCount===1 && await invalidatePriorClear(client,expiresAt);
}

export async function finishLookup(client,parent,check,outcome,delayMs,expiresAt) {
  if (!['failed','interrupted','clear','threat'].includes(outcome) ||
      !Number.isInteger(delayMs) || delayMs<0 || delayMs>3600000 ||
      (outcome==='threat' && !validExpiry(expiresAt)))
    return false;
  if (outcome==='threat') await lockDestination(client);
  // A failure remains reportable during a pause, even after expiry/revocation
  // of the parent. Do not reapply a failure or clear one on a duplicate reply.
  const guard = await client.query(`
    SELECT 1 FROM advertising_link_safety_private.provider_state WHERE singleton FOR UPDATE
  `);
  if (guard.rowCount !== 1) return false;
  const [entry] = (await client.query(`
    SELECT started_at FROM advertising_observation_private.lookup_window
    WHERE destination_sha256=$1 AND pending=advertising_observation_private.pending_key($2,$3)
      AND started_at IS NOT NULL AND retry_at>floor(extract(epoch FROM clock_timestamp())*1000)::bigint
    FOR UPDATE
  `,[targetHash,parent,check])).rows;
  if (!entry) return false;
  const settled = await client.query(`
    UPDATE advertising_observation_private.lookup_window
    SET clear_key=CASE WHEN $3::boolean THEN pending ELSE NULL END,
        started_at=NULL,pending=NULL,retry_at=greatest(retry_at,$2::bigint)
    WHERE destination_sha256=$1
  `,[targetHash,outcome==='threat' ? expiresAt : 0,outcome==='clear']);
  if (settled.rowCount !== 1) return false;
  if (outcome==='threat' && !await invalidatePriorClear(client,expiresAt)) return false;
  if (outcome==='failed') {
    await client.query(`
      SELECT advertising_link_safety_private.backoff(
        floor(extract(epoch FROM clock_timestamp())*1000)::bigint,$1)
    `,[delayMs]);
  } else if (outcome!=='interrupted') {
    await client.query(`
      UPDATE advertising_link_safety_private.provider_state SET failures=0,blocked_until=0
      WHERE singleton AND last_failure_at<$1
    `,[entry.started_at]);
    if (outcome==='clear') {
      await client.query(`
        UPDATE advertising_observation_private.fixture_redirect SET is_clear=true
        WHERE parent_id=$1 AND check_id=$2 AND NOT revoked
      `,[parent,check]);
    }
  }
  return true;
}
