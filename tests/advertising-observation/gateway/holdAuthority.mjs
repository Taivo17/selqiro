// One fixed synthetic target per issuer. The durable decision lives in
// PostgreSQL. Only the ability to complete this particular attempt is local.
// Losing that ability leaves the target held, even on a different worker.
import {randomUUID} from 'node:crypto';
import {lockDestination,targetHash,startLookup,finishLookup,warnLookup} from './redirectProvider.mjs';

async function arm(client,parent,check,ticket,reading) {
  if (reading) {
    const current = await client.query(`
      SELECT 1 FROM advertising_observation_private.fixture_redirect f
      JOIN advertising_observation_private.lookup_window w USING (destination_sha256)
      WHERE f.parent_id=$1 AND f.check_id=$2 AND f.destination_sha256=$3 AND f.is_clear AND NOT f.revoked
        AND w.clear_key=advertising_observation_private.pending_key(f.parent_id,f.check_id)
        AND w.retry_at>floor(extract(epoch FROM clock_timestamp())*1000)::bigint
      FOR UPDATE OF f,w
    `,[parent,check,targetHash]);
    if (current.rowCount!==1) return false;
  } else if (!await startLookup(client,parent,check)) return false;
  const inserted = await client.query(`
    INSERT INTO advertising_observation_private.destination_hold
      (destination_sha256,ticket,recover_after,observed_at,response_status,witness,case_source,case_hop)
    SELECT f.destination_sha256,sha256(uuid_send($2::uuid)),
      floor(extract(epoch FROM clock_timestamp())*1000)::bigint+60000,
      f.observed_at,f.response_status,f.witness,
      CASE WHEN f.witness IS NOT NULL THEN r.check_id END,
      CASE WHEN f.witness IS NOT NULL THEN f.check_id END
    FROM advertising_observation_private.fixture_redirect f
    JOIN advertising_observation_private.reservations r ON r.reservation_id=f.parent_id
    WHERE f.destination_sha256=$1 AND f.parent_id=$3 AND f.check_id=$4 AND NOT f.revoked
    ON CONFLICT DO NOTHING
  `,[targetHash,ticket,parent,check]);
  if (inserted.rowCount!==1) return false;
  const proof = await client.query(`
    SELECT 1 FROM advertising_observation_private.destination_hold h
    JOIN advertising_observation_private.fixture_redirect f USING (destination_sha256)
    JOIN advertising_observation_private.reservations r ON r.reservation_id=f.parent_id
    WHERE h.destination_sha256=$1 AND h.ticket=sha256(uuid_send($2::uuid)) AND h.recovery IS NULL
      AND f.parent_id=$3 AND f.check_id=$4 AND h.witness IS NOT DISTINCT FROM f.witness
      AND ((f.witness IS NULL AND h.case_source IS NULL AND h.case_hop IS NULL) OR
           (f.witness IS NOT NULL AND h.case_source=r.check_id AND h.case_hop=f.check_id))
      AND h.observed_at IS NOT DISTINCT FROM f.observed_at AND h.response_status IS NOT DISTINCT FROM f.response_status
  `,[targetHash,ticket,parent,check]);
  return proof.rowCount===1;
}

// A confirmed warning consumes the ticket but keeps the original case.
// The parent may already be gone. Compare the binding on the hold itself
// before and after retiring old results, in this same locked transaction.
async function keepWarning(client,ticket,check,expiresAt,operation) {
  if (!Number.isSafeInteger(expiresAt) || expiresAt<=Date.now() || expiresAt>8640000000000000) return false;
  const bound = await client.query(`
    SELECT (to_jsonb(h)-ARRAY['ticket','warning_until','recover_after'])::text AS binding,
      greatest(warning_until,$4::bigint) AS warning, greatest(recover_after,warning_until,$4::bigint) AS gate
    FROM advertising_observation_private.destination_hold h
    WHERE destination_sha256=$1 AND ticket=sha256(uuid_send($2::uuid)) AND recovery IS NULL
      AND (case_hop IS NULL OR case_hop=$3) AND recover_after>floor(extract(epoch FROM clock_timestamp())*1000)::bigint
    FOR UPDATE
  `,[targetHash,ticket,check,expiresAt]);
  if (bound.rowCount!==1) return false;
  const {binding,warning,gate} = bound.rows[0];
  const replacement = randomUUID();
  const saved = await client.query(`
    UPDATE advertising_observation_private.destination_hold
    SET ticket=sha256(uuid_send($3::uuid)), warning_until=$4, recover_after=$5
    WHERE destination_sha256=$1 AND ticket=sha256(uuid_send($2::uuid)) AND recovery IS NULL
  `,[targetHash,ticket,replacement,warning,gate]);
  if (saved.rowCount!==1 || !await operation(client)) return false;
  const verified = await client.query(`
    SELECT 1 FROM advertising_observation_private.destination_hold h
    WHERE destination_sha256=$1 AND ticket=sha256(uuid_send($2::uuid))
      AND warning_until=$3 AND recover_after=$4
      AND to_jsonb(h)-ARRAY['ticket','warning_until','recover_after']=$5::jsonb
  `,[targetHash,replacement,warning,gate,binding]);
  return verified.rowCount===1;
}

export function holdAuthority(attempt,validId) {
  let current;
  async function begin(parent,check,reading) {
    if (!validId(check)) return false;
    const ticket = randomUUID();
    const ok = await attempt(parent,client => arm(client,parent,check,ticket,reading),reading ? 'read' : 'admit');
    if (ok!==true) return false;
    current = {parent,check,ticket,reading};
    return true;
  }
  function matches(parent,check,reading) {
    return !!current && current.parent===parent && current.check===check && current.reading===reading;
  }
  async function settle(parent,check,reading,operation,warning) {
    if (!matches(parent,check,reading)) return false;
    const {ticket} = current;
    // Consume permission BEFORE connect. Neither rollback, losing the reply
    // nor a repeated callback can turn a failed warning into a clean result.
    current = undefined;
    return await attempt(parent,async client => {
      await lockDestination(client);
      if (warning) return keepWarning(client,ticket,check,warning.expiresAt,operation);
      const deleted = await client.query(`
        DELETE FROM advertising_observation_private.destination_hold
        WHERE destination_sha256=$1 AND ticket=sha256(uuid_send($2::uuid)) AND recovery IS NULL
          AND recover_after>floor(extract(epoch FROM clock_timestamp())*1000)::bigint
      `,[targetHash,ticket]);
      if (deleted.rowCount!==1 || !await operation(client)) return false;
      const verified = await client.query(`
        SELECT 1 FROM advertising_observation_private.destination_hold WHERE destination_sha256=$1
      `,[targetHash]);
      return verified.rowCount===0;
    },'settle')===true;
  }
  return {
    dispatching:(parent,check) => matches(parent,check,false),
    begin:(parent,check) => begin(parent,check,false),
    beginRead:(parent,check) => begin(parent,check,true),
    endRead:(parent,check) => settle(parent,check,true,async () => true),
    finish:(parent,check,outcome,delayMs=60000,expiresAt) => settle(parent,check,false,
      client => finishLookup(client,parent,check,outcome,delayMs,expiresAt),outcome==='threat' ? {expiresAt} : null),
    warn:(parent,check,expiresAt) => settle(parent,check,true,
      client => warnLookup(client,parent,check,expiresAt),{expiresAt}),
  };
}
