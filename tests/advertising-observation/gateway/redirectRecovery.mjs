// Disposable issuer for known fixture routes. A recheck is never
// a navigation, a second socket grant, a direct ad lookup or a cache hit.
import {createHash} from 'node:crypto';
import helpers from '../../helpers/jobs-public-loader.cjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {actionDeadline,lockedAction,reviewAuthority} from './redirectReview.mjs';
import {recoveryCases} from './pairedRecovery.mjs';
import {lockedBudget,charged} from './chargeReceipt.mjs';
import {redirectUrl,targetHash,lockDestination,providerAvailable,recordAvailability} from './redirectProvider.mjs';

const load = helpers.loader();
const {adDraftRecord,adDraftUuid} = load('src/entities/advertising-draft/model/protocol.ts');
const {parseAdLinkSafetyResult,AD_LINK_SAFETY_POLICY_VERSION} =
  load('src/entities/advertising-link-safety/model/protocol.ts');
const {MAX_TRACE_AGE_MS,nextAdRedirect} = load('src/server/advertising-destination/policy.ts');
const {CONFIRMATION_WINDOW_MS} = load('src/entities/advertising-observation/model/confirmation.ts');
const sourceKeys = ['user','identity','reviewId','reviewVersion','draftRevision','checkId','redirectId'];
const keys = [...sourceKeys,'requestId'];

const hash = url => createHash('sha256').update(url,'utf8').digest('hex');
const otherOrigin = 'https://store.example.com/offer';
const otherUrl = 'https://store.example.com/final';
const otherHash = hash(otherUrl);

export function routeSchema(sql) {
  if (nextAdRedirect([fixture.first],302,'/final').next!==redirectUrl ||
      nextAdRedirect([otherOrigin],302,'/final').next!==otherUrl ||
      AD_LINK_SAFETY_POLICY_VERSION!=='web-risk-lookup-v1' || !Number.isSafeInteger(MAX_TRACE_AGE_MS))
    throw Error('unexpected_fixture_route');
  return sql.replaceAll('__SOURCE__',hash(fixture.first)).replaceAll('__TARGET__',targetHash)
    .replaceAll('__OTHER_SOURCE__',hash(otherOrigin)).replaceAll('__OTHER_TARGET__',otherHash)
    .replaceAll('__TRACE_MS__',String(MAX_TRACE_AGE_MS))
    .replaceAll('__RECEIPT_MS__',String(CONFIRMATION_WINDOW_MS));
}

function command(input) {
  const c = Object.freeze(adDraftRecord(structuredClone(input),keys));
  if (!Object.values(c).every(adDraftUuid) || new Set(Object.values(c)).size!==keys.length)
    throw Error('invalid_recheck');
  return Object.freeze({...c,targetHash});
}

async function current(client,c) {
  // Mirror the disposable observation bridge. No role, URL or result input.
  await client.query("SET LOCAL ROLE service_role; SET LOCAL request.jwt.claim.role='service_role'");
  const checked = await client.query(
    'SELECT public.observation_redirect_source($1,$2,$3,$4,$5,$6,$7) AS ok',sourceKeys.map(key => c[key]));
  await client.query('SET LOCAL ROLE NONE');
  if (checked.rows[0]?.ok!==true) return false;
  // Match the exact destination locked by SQL, even for the older
  // command API which is restricted to the original fixture route.
  const bound = await client.query(`
    SELECT 1 FROM advertising_link_safety_private.jobs j
    JOIN advertising_observation_private.destination_hold h
      ON h.destination_sha256=advertising_observation_private.recovery_target(j.destination_sha256)
    WHERE h.destination_sha256=$1 AND j.id=$2 AND j.review_id=$4
      AND h.case_source=$2 AND h.case_hop=$3
  `,[c.targetHash,c.checkId,c.redirectId,c.reviewId]);
  return bound.rowCount===1;
}

async function transaction(db,c,operation,settling=false) {
  const client = await db.connect();
  try {
    await client.query("BEGIN ISOLATION LEVEL READ COMMITTED; SET LOCAL lock_timeout='2s'; SET LOCAL statement_timeout='10s'");
    if (settling) await lockDestination(client,c.targetHash);
    const value = (settling || await current(client,c)) && await operation(client);
    await client.query(value ? 'COMMIT' : 'ROLLBACK');
    return value;
  } catch {
    await client.query('ROLLBACK').catch(() => {});
    return false;
  } finally {await client.end();}
}

async function retired(client,c) {
  const result = await client.query('SELECT advertising_observation_private.retire_clear($1) AS ok',[c.targetHash]);
  return result.rows[0]?.ok===true;
}

async function reserve(client,c,signal) {
  const allowed = await client.query(`
    WITH moment AS (SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint AS n)
    SELECT 1 FROM advertising_observation_private.destination_hold h,moment
    WHERE h.destination_sha256=$1 AND h.recover_after<=n AND NOT EXISTS (
      SELECT 1 FROM advertising_observation_private.fixture_recheck a
      WHERE a.request_key=sha256(uuid_send($2::uuid)) OR (a.destination_sha256=h.destination_sha256
        AND a.expires_at>n AND h.recovery=advertising_observation_private.recheck_key(a.check_id)
        AND (a.state<>'clear' OR a.started_at>=advertising_observation_private.warning_until(h.destination_sha256)))
    ) AND NOT EXISTS (SELECT 1 FROM advertising_link_safety_private.jobs WHERE id=$2)
  `,[c.targetHash,c.requestId]);
  if (allowed.rowCount!==1 || !await providerAvailable(client,c.targetHash) || !await retired(client,c)) return false;
  const budget = await lockedBudget(client);
  if (!budget || !await lockedAction(client,c,'recheck') || signal.aborted) return false;
  const [row] = (await client.query(`
    INSERT INTO advertising_observation_private.fixture_recheck
      (destination_sha256,request_key,actor_user_id,created_at)
    VALUES ($1,sha256(uuid_send($2::uuid)),$3,floor(extract(epoch FROM clock_timestamp())*1000)::bigint)
    RETURNING check_id,created_at
  `,[c.targetHash,c.requestId,c.user])).rows;
  if (!row || !adDraftUuid(row.check_id) || Object.values(c).includes(row.check_id) ||
      !await charged(client,budget,row,'fixture_recheck')) return false;
  // Attribute the debit inside this transaction without retaining the actor.
  const scrubbed = await client.query(`
    UPDATE advertising_observation_private.fixture_recheck SET actor_user_id=NULL
    WHERE check_id=$1 AND actor_user_id=$2 AND state='reserved' RETURNING actor_user_id
  `,[row.check_id,c.user]);
  if (scrubbed.rows[0]?.actor_user_id!==null) return false;
  const bound = await client.query(`
    UPDATE advertising_observation_private.destination_hold h
    SET recovery=w.pending,ticket=NULL,written_in=NULL,recover_after=w.retry_at
    FROM advertising_observation_private.lookup_window w
    WHERE h.destination_sha256=$1 AND w.destination_sha256=h.destination_sha256
      AND w.pending=advertising_observation_private.recheck_key($2) AND w.started_at IS NULL
      AND w.retry_at>floor(extract(epoch FROM clock_timestamp())*1000)::bigint
    RETURNING h.recovery=w.pending AND h.ticket IS NULL AND h.written_in IS NULL AS ok
  `,[c.targetHash,row.check_id]);
  return bound.rows[0]?.ok===true && row.check_id;
}

async function start(client,c,id) {
  if (!await providerAvailable(client,c.targetHash)) return false;
  const started = await client.query(`
    WITH moment AS (SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint AS n)
    UPDATE advertising_observation_private.lookup_window w SET started_at=n,retry_at=n+60000
    FROM advertising_observation_private.destination_hold h,moment
    WHERE h.destination_sha256=$1 AND w.destination_sha256=h.destination_sha256
      AND h.recovery=w.pending AND w.pending=advertising_observation_private.recheck_key($2)
      AND w.started_at IS NULL AND w.retry_at>n AND h.written_in IS NULL
    RETURNING w.started_at
  `,[c.targetHash,id]);
  const time = started.rows[0]?.started_at;
  if (!time) return false;
  const running = await client.query(`
    UPDATE advertising_observation_private.fixture_recheck SET state='running',started_at=$3
    WHERE check_id=$1 AND request_key=sha256(uuid_send($2::uuid)) AND state='reserved' AND actor_user_id IS NULL
    RETURNING state='running' AND started_at=$3 AS ok
  `,[id,c.requestId,time]);
  return running.rows[0]?.ok===true && await current(client,c) && Number(time);
}

// Re-read after the start commit. A delayed acknowledgement, a new pause
// or a revoked source must not cause a dispatch against a stale claim.
async function ready(client,c,id,started) {
  if (!await providerAvailable(client,c.targetHash)) return false;
  const [row] = (await client.query(`
    SELECT least(w.retry_at,h.observed_at+$5::bigint,(j.result->>'expiresAt')::bigint) AS deadline
    FROM advertising_observation_private.fixture_recheck a
    JOIN advertising_observation_private.destination_hold h USING (destination_sha256)
    JOIN advertising_observation_private.lookup_window w USING (destination_sha256)
    JOIN advertising_link_safety_private.jobs j ON j.id=$4
    WHERE a.check_id=$1 AND a.request_key=sha256(uuid_send($2::uuid)) AND a.state='running'
      AND a.started_at=$3 AND w.started_at=$3 AND h.written_in IS NULL
      AND w.pending=h.recovery AND w.pending=advertising_observation_private.recheck_key(a.check_id)
  `,[id,c.requestId,started,c.checkId,MAX_TRACE_AGE_MS])).rows;
  return row && Math.min(Number(row.deadline),actionDeadline(c) ?? Infinity);
}

async function lookup(c,id,started,until,provider,signal) {
  const sentAt = Date.now();
  if (!Number.isSafeInteger(until) || sentAt<started || sentAt>=until || signal.aborted)
    return {state:'interrupted',expiry:null,delay:0};
  const destinationUrl = c.targetHash===targetHash ? redirectUrl : c.targetHash===otherHash ? otherUrl : null;
  if (!destinationUrl) return {state:'interrupted',expiry:null,delay:0};
  const request = Object.freeze({checkId:id,fromCheckId:c.checkId,destinationUrl});
  const stop = AbortSignal.any([signal,AbortSignal.timeout(4000)]);
  const cancelled = Promise.withResolvers();
  const abort = () => cancelled.resolve(null);
  stop.addEventListener('abort',abort,{once:true});
  const deadline = performance.now()+4000;
  let delay = 60000;
  try {
    if (!stop.aborted) {
      const raw = await Promise.race([provider.check(request,stop),cancelled.promise]);
      const proof = adDraftRecord(structuredClone(raw),['checkId','fromCheckId','destinationUrl','policyVersion','result']);
      const result = parseAdLinkSafetyResult(proof.result);
      const now = Date.now();
      if (proof.checkId===id && proof.fromCheckId===c.checkId && proof.destinationUrl===destinationUrl &&
          proof.policyVersion===AD_LINK_SAFETY_POLICY_VERSION && result.checkedAt>=sentAt &&
          result.checkedAt<=now && result.expiresAt>now && !stop.aborted && performance.now()<deadline)
        return {state:result.verdict==='threat_detected' ? 'threat' : 'clear',expiry:result.expiresAt,delay};
    }
  } catch (error) {
    try {
      const hint = error?.retryAfterMs;
      if (Number.isSafeInteger(hint) && hint>=0) delay=Math.min(3600000,hint);
    } catch { /* Invalid hints must still settle with the standard delay. */ }
  } finally {stop.removeEventListener('abort',abort);}
  return {state:signal.aborted ? 'interrupted' : 'failed',expiry:null,delay};
}

// Settle even if authority has changed while the provider was working.
// Recording a warning must not depend on continued admin availability.
async function settle(client,c,id,started,{state,expiry,delay}) {
  const guard = await client.query('SELECT 1 FROM advertising_link_safety_private.provider_state WHERE singleton FOR UPDATE');
  if (guard.rowCount!==1) return false;
  const window = await client.query(`
    UPDATE advertising_observation_private.lookup_window SET pending=NULL,started_at=NULL,
      retry_at=greatest(retry_at,$4::bigint)
    WHERE destination_sha256=$1 AND pending=advertising_observation_private.recheck_key($2)
      AND started_at=$3 AND retry_at>floor(extract(epoch FROM clock_timestamp())*1000)::bigint
    RETURNING retry_at
  `,[c.targetHash,id,started,state==='threat' ? expiry : 0]);
  if (window.rowCount!==1) return false;
  const stored = await client.query(`
    UPDATE advertising_observation_private.fixture_recheck
    SET state=$2,expires_at=$3,finished_at=floor(extract(epoch FROM clock_timestamp())*1000)::bigint
    WHERE check_id=$1 AND state='running' AND started_at=$4
    RETURNING state=$2 AND expires_at IS NOT DISTINCT FROM $3 AS ok
  `,[id,state,expiry,started]);
  if (stored.rows[0]?.ok!==true) return false;
  const held = await client.query(`
    UPDATE advertising_observation_private.destination_hold
    SET recover_after=greatest(recover_after,$3::bigint),
        written_in=CASE WHEN $4::boolean THEN pg_current_xact_id() END
    WHERE destination_sha256=$1 AND recovery=advertising_observation_private.recheck_key($2)
      AND written_in IS NULL AND ticket IS NULL
    RETURNING recover_after>=$3 AND (written_in IS NOT NULL)=$4 AS ok
  `,[c.targetHash,id,window.rows[0].retry_at,state==='clear']);
  if (held.rows[0]?.ok!==true) return false;
  await recordAvailability(client,state,delay,started);
  return true;
}

// Only a successful manual case confirmation produces a receipt. It must
// survive readback before the same transaction can commit the removal.
async function recordConfirmation(client,c) {
  const values = [c.operationId,c.user,c.identity,c.reviewId,c.reviewVersion,c.draftRevision,
    c.targetHash,c.redirectId,c.caseKey];
  await client.query(`
    DELETE FROM advertising_observation_private.confirmation_receipt
    WHERE confirmed_at<=floor(extract(epoch FROM statement_timestamp())*1000)::bigint-$1::bigint
  `,[CONFIRMATION_WINDOW_MS]);
  const inserted = await client.query(`
    INSERT INTO advertising_observation_private.confirmation_receipt
      (operation_key,reviewer_key,review_id,review_version,draft_revision,destination_sha256,incident_key,scope_key,confirmed_at)
    VALUES (sha256(uuid_send($1)),sha256(uuid_send($1)||uuid_send($2)||uuid_send($3)),
      $4,$5,$6,$7,advertising_observation_private.incident($8),$9,floor(extract(epoch FROM statement_timestamp())*1000)::bigint)
    ON CONFLICT DO NOTHING
  `,values);
  if (inserted.rowCount!==1) return false;
  const persisted = await client.query(`
    SELECT 1 FROM advertising_observation_private.confirmation_receipt
    WHERE operation_key=sha256(uuid_send($1))
      AND reviewer_key=sha256(uuid_send($1)||uuid_send($2)||uuid_send($3))
      AND review_id=$4 AND review_version=$5 AND draft_revision=$6
      AND destination_sha256=$7 AND incident_key=advertising_observation_private.incident($8) AND scope_key=$9
      AND confirmed_at BETWEEN floor(extract(epoch FROM transaction_timestamp())*1000)::bigint
        AND floor(extract(epoch FROM statement_timestamp())*1000)::bigint
  `,values);
  return persisted.rowCount===1;
}

async function confirm(client,c,signal) {
  if (!await providerAvailable(client,c.targetHash) || !await retired(client,c) || !await current(client,c)) return false;
  if (!await lockedAction(client,c,'confirm') || signal.aborted) return false;
  const removed = await client.query(`
    WITH moment AS (SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint AS n)
    DELETE FROM advertising_observation_private.destination_hold h
    USING advertising_observation_private.fixture_recheck a,moment
    WHERE h.destination_sha256=$1 AND a.destination_sha256=h.destination_sha256
      AND ($4::bigint IS NULL OR n<$4::bigint)
      AND a.request_key=coalesce(sha256(uuid_send($2::uuid)),$3::bytea)
      AND a.state='clear' AND a.actor_user_id IS NULL
      AND a.started_at>=advertising_observation_private.warning_until(h.destination_sha256)
      AND a.finished_at<=n AND a.expires_at>n AND h.recovery=advertising_observation_private.recheck_key(a.check_id)
      AND h.ticket IS NULL AND h.written_in IS NOT NULL AND h.written_in<>pg_current_xact_id()
      AND NOT EXISTS (SELECT 1 FROM advertising_observation_private.lookup_window w
        WHERE w.destination_sha256=h.destination_sha256 AND (w.pending IS NOT NULL OR w.clear_key IS NOT NULL))
  `,[c.targetHash,c.requestId,c.receipt ?? null,actionDeadline(c)]);
  if (removed.rowCount!==1 || signal.aborted) return false;
  if (c.action && !await recordConfirmation(client,c)) return false;
  const remaining = await client.query(`
    SELECT 1 FROM advertising_observation_private.destination_hold WHERE destination_sha256=$1
    UNION ALL SELECT 1 FROM advertising_observation_private.fixture_recheck WHERE destination_sha256=$1
  `,[c.targetHash]);
  return remaining.rowCount===0 && !signal.aborted;
}

export function recheckAuthority(db) {
  async function recheck(c,provider,signal) {
    if (typeof provider?.check!=='function' || !(signal instanceof AbortSignal) || signal.aborted) return false;
    const id = await transaction(db,c,client => !signal.aborted && reserve(client,c,signal));
    if (!id || signal.aborted) return false;
    const started = await transaction(db,c,client => !signal.aborted && start(client,c,id));
    if (!started) return false;
    const until = await transaction(db,c,client => !signal.aborted && ready(client,c,id,started));
    const outcome = await lookup(c,id,started,until,provider,signal);
    const saved = await transaction(db,c,client => settle(client,c,id,started,outcome),true);
    return saved===true && outcome.state==='clear';
  }

  const complete = (c,signal) => transaction(db,c,client => confirm(client,c,signal));
  return {
    ...reviewAuthority(db,recheck,complete),
    recoveryCases:(session,provider) => recoveryCases(db,session,provider,
      scope => reviewAuthority(db,recheck,complete,scope)),
    async recheckRedirect(input,provider,signal=new AbortController().signal) {
      try {return await recheck(command(input),provider,signal);}
      catch {return false;}
    },
    async confirmRedirect(input) {
      try {return await complete(command(input),new AbortController().signal)===true;}
      catch {return false;}
    },
  };
}
