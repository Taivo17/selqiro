import {findRedirectCase,redirectStatus,readReviewHold} from './redirectStatus.mjs';
import {enableRenewal} from './redirectRenewal.mjs';
import {lockedBudget,charged} from './chargeReceipt.mjs';
import {readFileSync} from 'node:fs';
import {consumeTransition} from './redirectIssuer.mjs';
import {recheckAuthority,routeSchema} from './redirectRecovery.mjs';
import {holdAuthority} from './holdAuthority.mjs';
import {lockTarget,lockDestination,targetHash} from './redirectProvider.mjs';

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

async function reserveSlot(client,parent,key) {
  const seen = key===undefined ? null : consumeTransition(key,parent);
  if (key!==undefined && !seen) return null;
  const budget = await lockedBudget(client);
  if (!budget) return null;
  const [row] = (await client.query(`
    INSERT INTO advertising_observation_private.fixture_redirect(parent_id,created_at)
    SELECT $1::uuid,floor(extract(epoch FROM statement_timestamp())*1000)::bigint
    WHERE NOT EXISTS (SELECT 1 FROM advertising_observation_private.fixture_renewal WHERE reservation_id=$1)
    ON CONFLICT (parent_id) DO NOTHING RETURNING check_id,created_at
  `,[parent])).rows;
  if (!row) return null;
  if (seen) {
    // Bind the witness to the real PG lease, not to values supplied by the
    // gateway. Its timestamp must be inside the lease that produced it.
    const attached = await client.query(`
      UPDATE advertising_observation_private.fixture_redirect f
      SET observed_at=$3, response_status=$4,
          witness=advertising_observation_private.route_seal(r.binding,f.check_id,$3,$4,f.destination_sha256)
      FROM advertising_observation_private.reservations r
      WHERE f.parent_id=$1 AND f.check_id=$2 AND r.reservation_id=f.parent_id AND r.check_id=$5
        AND $3>=floor(extract(epoch FROM r.issued_at)*1000)::bigint
        AND $3<floor(extract(epoch FROM r.expires_at)*1000)::bigint AND $3<=f.created_at
      RETURNING f.witness
    `,[parent,row.check_id,seen.at,seen.status,seen.source]);
    if (attached.rows[0]?.witness?.length!==32) return null;
  }
  return await charged(client,budget,row,'fixture_redirect') ? row.check_id : null;
}

async function claimGrant(client,parent,check) {
  const [row] = (await client.query(`
    UPDATE advertising_observation_private.fixture_redirect SET grant_id = gen_random_uuid()
    WHERE parent_id=$1 AND check_id=$2 AND is_clear AND NOT revoked AND grant_id IS NULL
      AND NOT EXISTS (SELECT 1 FROM advertising_observation_private.destination_hold h
        WHERE h.destination_sha256=fixture_redirect.destination_sha256)
    RETURNING grant_id
  `,[parent,check])).rows;
  return row?.grant_id ?? null;
}

async function requireFixture(db) {
  // Accept only this fixture's local Unix socket, never a generic pathname
  // or an ambiguous endpoint. The original TCP checks remain independent.
  if (Object.hasOwn(db,'socketPath')) {
    if (Object.hasOwn(db,'port') || typeof db.socketPath!=='string' ||
        !/^\/tmp\/selqiro-advertising-fixture-[A-Za-z0-9]{6}\/\.s\.PGSQL\.5432$/.test(db.socketPath))
      throw Error('disposable_fixture_required');
    const local = await db.query(`
      SELECT 1 WHERE inet_server_addr() IS NULL AND inet_client_addr() IS NULL
        AND current_setting('listen_addresses')=''
        AND current_setting('port')='5432'
        AND current_setting('unix_socket_directories')=$1
        AND current_setting('data_directory')=($1 || '/data')
    `,[db.socketPath.slice(0,db.socketPath.lastIndexOf('/'))]);
    if (local.rowCount !== 1) throw Error('disposable_fixture_required');
    return;
  }
  const local = await db.query(`
    SELECT 1 WHERE inet_server_addr() = inet '127.0.0.1' AND inet_server_port() = $1
      AND current_setting('data_directory') ~ '/selqiro-advertising-fixture-[a-zA-Z0-9]+/data$'
  `,[db.port]);
  if (local.rowCount !== 1) throw Error('disposable_fixture_required');
}

export async function redirectBudget(db) {
  await requireFixture(db);
  const account = readFileSync(new URL('./accountBudget.sql',import.meta.url),'utf8');
  const windowSql = readFileSync(new URL('./lookupWindow.sql',import.meta.url),'utf8');
  const hold = readFileSync(new URL('./destinationHold.sql',import.meta.url),'utf8');
  const independent = readFileSync(new URL('./independentCheck.sql',import.meta.url),'utf8');
  const route = routeSchema(readFileSync(new URL('./redirectRecovery.sql',import.meta.url),'utf8'));
  const reviewHold = readFileSync(new URL('./reviewHold.sql',import.meta.url),'utf8');
  const cases = routeSchema(readFileSync(new URL('./redirectCase.sql',import.meta.url),'utf8'));
  const renewal = routeSchema(readFileSync(new URL('./redirectRenewal.sql',import.meta.url),'utf8'));
  const review = routeSchema(readFileSync(new URL('./redirectReview.sql',import.meta.url),'utf8'));
  const receipts = routeSchema(readFileSync(new URL('./confirmation.sql',import.meta.url),'utf8'));
  const limits = readFileSync(new URL('./statusLimits.sql',import.meta.url),'utf8');
  const status = routeSchema(readFileSync(new URL('./redirectStatus.sql',import.meta.url),'utf8'));
  try {
    await db.exec('BEGIN ISOLATION LEVEL READ COMMITTED;\n'+setup+account+windowSql+hold+route+limits+status+cases+reviewHold+independent+renewal+review+receipts+'\nCOMMIT;');
  } catch (error) {
    await db.exec('ROLLBACK');
    throw error;
  }

  return enableRenewal(db,issuer(db));
}

// A new issuer cannot inherit or re-create a previous settlement ticket.
// Reopening an existing fixture never reruns schema or accounting setup.
export async function resumeRedirectBudget(db) {
  await requireFixture(db);
  const installed = await db.query(`
    SELECT 1 WHERE to_regclass('advertising_observation_private.destination_hold') IS NOT NULL
      AND to_regclass('advertising_observation_private.fixture_redirect') IS NOT NULL
      AND to_regclass('advertising_observation_private.fixture_recheck') IS NOT NULL
      AND to_regclass('advertising_observation_private.fixture_renewal') IS NOT NULL
      AND to_regprocedure('advertising_observation_private.warning_until(text)') IS NOT NULL
      AND to_regprocedure('advertising_observation_private.direct_hold(advertising_observation_private.destination_hold,uuid,uuid)') IS NOT NULL
      AND to_regprocedure('public.observation_find_redirect_case(uuid,uuid)') IS NOT NULL
      AND to_regprocedure('public.observation_read_review_hold(uuid,uuid,uuid,uuid,uuid)') IS NOT NULL
      AND to_regprocedure('public.observation_review_redirect_case(uuid,uuid)') IS NOT NULL
      AND to_regprocedure('public.observation_confirmation_result(uuid,uuid,uuid)') IS NOT NULL
  `);
  if (installed.rowCount!==1) throw Error('fixture_not_initialized');
  return enableRenewal(db,issuer(db));
}

function issuer(db) {
  // Independent sessions arbitrate through PostgreSQL. No retries, including
  // when COMMIT may have succeeded but its acknowledgement was lost.
  async function attempt(parent,operation,stage) {
    if (!validId(parent)) return null;
    const client = await db.connect();
    try {
      await client.query("BEGIN ISOLATION LEVEL READ COMMITTED; SET LOCAL lock_timeout='2s'");
      if (stage==='read' || stage==='grant') await lockDestination(client);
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
  const {dispatching,...guarded} = holdAuthority(attempt,validId);
  return Object.freeze({
    ...guarded,
    ...recheckAuthority(db),
    redirectStatus:input => redirectStatus(db,input),
    findRedirectCase:input => findRedirectCase(db,input),
    readReviewHold:(session,selection) => readReviewHold(db,session,selection),
    async ready(parent,check) {
      if (!dispatching(parent,check)) return false;
      const current = await db.query(`
        WITH moment AS (SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint AS n)
        SELECT 1 FROM advertising_observation_private.fixture_redirect f
        JOIN advertising_observation_private.reservations r ON r.reservation_id=f.parent_id
        JOIN advertising_observation_private.lookup_window w USING (destination_sha256)
        JOIN advertising_observation_private.destination_hold h USING (destination_sha256)
        CROSS JOIN advertising_link_safety_private.provider_state p CROSS JOIN moment
        WHERE current_setting('transaction_isolation')='read committed'
          AND f.parent_id=$1 AND f.check_id=$2 AND NOT f.revoked AND p.singleton AND p.blocked_until<=n
          AND h.ticket IS NOT NULL AND w.pending=advertising_observation_private.pending_key(f.parent_id,f.check_id)
          AND w.started_at<=n AND w.retry_at>n
          AND r.issued_at<=clock_timestamp() AND r.expires_at>clock_timestamp()
      `,[parent,check]);
      return current.rowCount === 1 && dispatching(parent,check);
    },
    async active(parent,check,grant) {
      if (![parent,check,grant].every(validId)) return false;
      const live = await db.query(`
        SELECT 1 FROM advertising_observation_private.fixture_redirect f
        JOIN advertising_observation_private.reservations r ON r.reservation_id=f.parent_id
        WHERE current_setting('transaction_isolation')='read committed'
          AND parent_id=$1 AND f.check_id=$2 AND grant_id=$3 AND f.is_clear AND NOT f.revoked
          AND NOT EXISTS (SELECT 1 FROM advertising_observation_private.destination_hold h
                          WHERE h.destination_sha256=f.destination_sha256)
          AND r.issued_at<=clock_timestamp() AND r.expires_at>clock_timestamp()
      `,[parent,check,grant]);
      return live.rowCount === 1;
    },
    reserve:(parent,key) => attempt(parent, client => reserveSlot(client,parent,key),'admit'),
    claim:async (parent,check) => validId(check) ? attempt(parent, client => claimGrant(client,parent,check),'grant') : null,
  });
}
