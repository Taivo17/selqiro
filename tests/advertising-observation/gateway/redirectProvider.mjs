// Only the issuer knows the synthetic next hop. The gateway cannot choose
// a URL, a policy, a digest or a delay for the database.
import {createHash} from 'node:crypto';
import fixture from '../../advertising-destination/lease-fixture.cjs';

export const redirectUrl = fixture.next;
export const targetHash = createHash('sha256').update(redirectUrl,'utf8').digest('hex');

// Use the same URL lock name and lock order as the direct claim. These are
// short transactions. No network request is performed while holding a lock.
export async function lockTarget(client) {
  await client.query(`
    SELECT pg_advisory_xact_lock(hashtextextended(
      'advertising-link-safety-url:'||$1::text||':web-risk-lookup-v1',0))
  `,[targetHash]);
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

export async function finishLookup(client,parent,check,outcome,delayMs,expiresAt) {
  if (!['failed','interrupted','clear','threat'].includes(outcome) ||
      !Number.isInteger(delayMs) || delayMs<0 || delayMs>3600000 ||
      (outcome==='threat' && (!Number.isSafeInteger(expiresAt) || expiresAt<=0 || expiresAt>8640000000000000)))
    return false;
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
    SET started_at=NULL,pending=NULL,retry_at=greatest(retry_at,$2::bigint)
    WHERE destination_sha256=$1
  `,[targetHash,outcome==='threat' ? expiresAt : 0]);
  if (settled.rowCount !== 1) return false;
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
