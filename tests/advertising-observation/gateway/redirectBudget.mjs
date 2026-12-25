import {readFileSync} from 'node:fs';
import {lockTarget,startLookup,finishLookup,warnLookup,targetHash} from './redirectProvider.mjs';

// Disposable fixture only. The caller rechecks review authority and the exact
// synthetic Lookup result. This table records spending, never the target URL.
const setup = `
  CREATE TABLE advertising_observation_private.fixture_redirect (
    parent_id uuid PRIMARY KEY
      REFERENCES advertising_observation_private.reservations(reservation_id) ON DELETE CASCADE,
    check_id uuid NOT NULL UNIQUE DEFAULT gen_random_uuid() CHECK (check_id <> parent_id),
    created_at bigint NOT NULL,
    destination_sha256 text NOT NULL DEFAULT '${targetHash}' CHECK (destination_sha256='${targetHash}'),
    is_clear boolean NOT NULL DEFAULT false,
    revoked boolean NOT NULL DEFAULT false,
    grant_id uuid UNIQUE CHECK (grant_id NOT IN (parent_id,check_id))
  );
  ALTER TABLE advertising_observation_private.fixture_redirect ENABLE ROW LEVEL SECURITY;
  REVOKE ALL ON advertising_observation_private.fixture_redirect
    FROM PUBLIC, anon, authenticated, service_role;
  CREATE TRIGGER fixture_redirect_charge AFTER INSERT
    ON advertising_observation_private.fixture_redirect FOR EACH ROW
    EXECUTE FUNCTION advertising_link_safety_private.charge_lookup();
`;

const validId = value => typeof value === 'string' &&
  /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(value);

async function reserveSlot(client,parent) {
  // Lock first, then sample the UTC day. The installed trigger charges the
  // same counter as direct requests and rejects a crossing of UTC midnight.
  const [budget] = (await client.query(`
    SELECT utc_day::text AS day, reservations AS used
    FROM advertising_link_safety_private.lookup_budget WHERE singleton FOR UPDATE
  `)).rows;
  if (!budget) return null;
  const [row] = (await client.query(`
    INSERT INTO advertising_observation_private.fixture_redirect(parent_id,created_at)
    VALUES ($1,floor(extract(epoch FROM statement_timestamp())*1000)::bigint)
    ON CONFLICT (parent_id) DO NOTHING RETURNING check_id,created_at
  `,[parent])).rows;
  if (!row) return null;
  // A disabled or missing trigger must not authorize even a simulated lookup.
  const receipt = await client.query(`
    SELECT 1 FROM advertising_link_safety_private.lookup_budget
    WHERE singleton AND utc_day = DATE '1970-01-01' + ($1::bigint / 86400000)::integer
      AND utc_day >= $2::date AND reservations = CASE WHEN utc_day = $2::date THEN $3::integer+1 ELSE 1 END
      AND advertising_observation_private.account_receipt('fixture_redirect',$4)
  `,[row.created_at,budget.day,budget.used,row.check_id]);
  return receipt.rowCount === 1 ? row.check_id : null;
}

async function claimGrant(client,parent,check) {
  const [row] = (await client.query(`
    UPDATE advertising_observation_private.fixture_redirect SET grant_id = gen_random_uuid()
    WHERE parent_id=$1 AND check_id=$2 AND is_clear AND NOT revoked AND grant_id IS NULL RETURNING grant_id
  `,[parent,check])).rows;
  return row?.grant_id ?? null;
}

export async function redirectBudget(db) {
  const local = await db.query(`
    SELECT 1 WHERE inet_server_addr() = inet '127.0.0.1' AND inet_server_port() = $1
      AND current_setting('data_directory') ~ '/selqiro-advertising-fixture-[a-zA-Z0-9]+/data$'
  `,[db.port]);
  if (local.rowCount !== 1) throw Error('disposable_fixture_required');
  const account = readFileSync(new URL('./accountBudget.sql',import.meta.url),'utf8');
  const windowSql = readFileSync(new URL('./lookupWindow.sql',import.meta.url),'utf8');
  try {
    await db.exec('BEGIN ISOLATION LEVEL READ COMMITTED;\n'+setup+account+windowSql+'\nCOMMIT;');
  } catch (error) {
    await db.exec('ROLLBACK');
    throw error;
  }

  // Independent sessions arbitrate through PostgreSQL. No retries, including
  // when COMMIT may have succeeded but its acknowledgement was lost.
  async function attempt(parent,operation,stage) {
    if (!validId(parent)) return null;
    const client = await db.connect();
    try {
      await client.query("BEGIN ISOLATION LEVEL READ COMMITTED; SET LOCAL lock_timeout='2s'");
      const admitted = stage!=='admit' || await lockTarget(client);
      const live = async () => stage==='settle' || (await client.query(`
        SELECT 1 FROM advertising_observation_private.reservations
        WHERE reservation_id=$1 AND issued_at<=clock_timestamp() AND expires_at>clock_timestamp()
        FOR UPDATE
      `,[parent])).rowCount === 1;
      const id = admitted && await live() && await operation(client);
      if (!id || !await live()) {
        await client.query('ROLLBACK');
        return null;
      }
      await client.query('COMMIT');
      return id;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      if (error.code === 'P2060' && error.message === 'LOOKUP_URL_LIMIT') return null;
      if (error.code === 'P2020' && error.message === 'LOOKUP_ACCOUNT_LIMIT') return null;
      if (error.code === '55000' && error.message === 'AD_LINK_SAFETY_UNAVAILABLE') return null;
      throw error;
    } finally {await client.end();}
  }
  return Object.freeze({
    async ready(parent,check) {
      if (![parent,check].every(validId)) return false;
      const current = await db.query(`
        WITH moment AS (SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint AS n)
        SELECT 1 FROM advertising_observation_private.fixture_redirect f
        JOIN advertising_observation_private.reservations r ON r.reservation_id=f.parent_id
        JOIN advertising_observation_private.lookup_window w USING (destination_sha256)
        CROSS JOIN advertising_link_safety_private.provider_state p CROSS JOIN moment
        WHERE f.parent_id=$1 AND f.check_id=$2 AND NOT f.revoked AND p.singleton AND p.blocked_until<=n
          AND w.pending=advertising_observation_private.pending_key(f.parent_id,f.check_id)
          AND w.started_at<=n AND w.retry_at>n
          AND r.issued_at<=clock_timestamp() AND r.expires_at>clock_timestamp()
      `,[parent,check]);
      return current.rowCount === 1;
    },
    async active(parent,check,grant) {
      if (![parent,check,grant].every(validId)) return false;
      const live = await db.query(`
        SELECT 1 FROM advertising_observation_private.fixture_redirect f
        JOIN advertising_observation_private.reservations r ON r.reservation_id=f.parent_id
        WHERE parent_id=$1 AND f.check_id=$2 AND grant_id=$3 AND f.is_clear AND NOT f.revoked
          AND r.issued_at<=clock_timestamp() AND r.expires_at>clock_timestamp()
      `,[parent,check,grant]);
      return live.rowCount === 1;
    },
    reserve:parent => attempt(parent, client => reserveSlot(client,parent),'admit'),
    begin:async (parent,check) => validId(check) &&
      await attempt(parent,client => startLookup(client,parent,check),'admit') === true,
    finish:async (parent,check,outcome,delayMs=60000,expiresAt) => validId(check) &&
      await attempt(parent,client => finishLookup(client,parent,check,outcome,delayMs,expiresAt),'settle') === true,
    warn:async (parent,check,expiresAt) => validId(check) &&
      await attempt(parent,client => warnLookup(client,parent,check,expiresAt),'settle') === true,
    claim:async (parent,check) => validId(check) ? attempt(parent, client => claimGrant(client,parent,check)) : null,
  });
}
