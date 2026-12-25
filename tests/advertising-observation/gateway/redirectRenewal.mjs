// Test broker only. Keep the existing observation and lookup counters.
// No new lookup, caller-supplied URL, browser verdict or second connection.
import {isDeepStrictEqual} from 'node:util';
import helpers from '../../helpers/jobs-public-loader.cjs';
import {registerRenewal} from './gateway.mjs';
import {redirectUrl,targetHash} from './redirectProvider.mjs';

const load = helpers.loader();
const {adDraftRecord,adDraftUuid} = load('src/entities/advertising-draft/model/protocol.ts');
const {currentLease} = load('src/server/advertising-destination/authority.ts');
const {redirectTarget} = load('src/server/advertising-destination/redirectAuthority.ts');
const keys = ['user','identity','reviewId','reviewVersion','draftRevision','checkId','sourceId','redirectId'];

// Run the normal service check on every read. The final write uses that
// same transaction and its locks. Never keep a transaction open during TLS.
async function lease(db,c,signal,id,step) {
  if (signal.aborted) return null;
  const client = await db.connect();
  try {
    await client.query("BEGIN ISOLATION LEVEL READ COMMITTED; SET LOCAL lock_timeout='2s'; SET LOCAL statement_timeout='10s'");
    await client.query("SET LOCAL ROLE service_role; SET LOCAL request.jwt.claim.role='service_role'");
    const [row] = (await client.query(
      'SELECT public.observation_renewal_lease($1,$2,$3,$4,$5,$6,$7,$8,$9) AS plan',
      [...keys.map(key => c[key]),id])).rows;
    await client.query('SET LOCAL ROLE NONE');
    const plan = currentLease(row?.plan,Date.now());
    const ok = !signal.aborted && plan && (!id || plan.reservationId===id) &&
      (!step || (isDeepStrictEqual(plan,step.parent) && await replaceWitness(client,c,step)));
    if (!ok || signal.aborted || Date.now()>=plan.expiresAt) {
      await client.query('ROLLBACK');
      return null;
    }
    await client.query('COMMIT');
    return plan;
  } catch {
    // On uncertain commit the original one-shot admission remains spent.
    await client.query('ROLLBACK').catch(() => {});
    return null;
  } finally {await client.end();}
}

async function replaceWitness(client,c,step) {
  // Rotate away from every previous settlement token, including an
  // unconfirmed clear. Do not delete the hold, advance its retry time or
  // make the refreshed proof itself eligible for confirmation.
  const args = [step.parent.reservationId,c.checkId,c.redirectId,step.observedAt,targetHash];
  const [before] = (await client.query(`
    SELECT recover_after FROM advertising_observation_private.destination_hold WHERE destination_sha256=$1 FOR UPDATE
  `,[targetHash])).rows;
  if (!before) return false;
  const changed = await client.query(`
    UPDATE advertising_observation_private.destination_hold h
    SET observed_at=$4,case_source=$2,
        witness=advertising_observation_private.route_seal(r.binding,$3,$4,302,h.destination_sha256),
        recovery=sha256(convert_to('renewed-v1','UTF8')||uuid_send(r.reservation_id)),
        ticket=NULL,written_in=NULL
    FROM advertising_observation_private.reservations r
    JOIN advertising_observation_private.fixture_renewal f USING (reservation_id)
    WHERE r.reservation_id=$1 AND r.check_id=$2 AND h.destination_sha256=$5
      AND f.hold_key=advertising_observation_private.renewal_key(h)
      AND h.observed_at<$4 AND h.response_status=302
      AND floor(extract(epoch FROM r.issued_at)*1000)::bigint<=$4
      AND $4<=floor(extract(epoch FROM clock_timestamp())*1000)::bigint
      AND r.expires_at>clock_timestamp()
  `,args);
  if (changed.rowCount!==1) return false;
  const checked = await client.query(`
    SELECT 1 FROM advertising_observation_private.destination_hold h
    JOIN advertising_observation_private.reservations r ON r.reservation_id=$1 AND r.check_id=$2
    WHERE h.destination_sha256=$5 AND h.observed_at=$4 AND h.response_status=302
      AND h.witness=advertising_observation_private.route_seal(r.binding,$3,$4,302,h.destination_sha256)
      AND h.case_source=$2 AND h.case_hop=$3
      AND h.recovery=sha256(convert_to('renewed-v1','UTF8')||uuid_send(r.reservation_id))
      AND h.ticket IS NULL AND h.written_in IS NULL AND h.recover_after=$6
      AND r.expires_at>clock_timestamp()
  `,[...args,before.recover_after]);
  return checked.rowCount===1;
}

function begin(db,input,signal) {
  const c = Object.freeze(adDraftRecord(structuredClone(input),keys));
  if (!Object.values(c).every(adDraftUuid) || new Set(Object.values(c)).size!==keys.length)
    throw Error('invalid_renewal');
  const {reviewId,reviewVersion,draftRevision,checkId} = c;
  const binding = Object.freeze({reviewId,reviewVersion,draftRevision,checkId});
  let claimed = false,issued;
  return Object.freeze({
    binding,
    async take() {
      if (claimed) return null;
      claimed = true;
      issued = await lease(db,c,signal,null);
      return issued;
    },
    read(id) {
      if (!issued || issued.reservationId!==id) return null;
      return lease(db,c,signal,id);
    },
    async save(witness) {
      const expected = issued;
      issued = null;
      const step = redirectTarget(witness,Date.now());
      if (!expected || !step || step.status!==302 || step.destinationUrl!==redirectUrl ||
          step.fromCheckId!==checkId || !isDeepStrictEqual(step.parent,expected)) return false;
      return !!await lease(db,c,signal,expected.reservationId,step);
    },
  });
}

export function enableRenewal(db,issuer) {
  return registerRenewal(issuer,(input,signal) => begin(db,input,signal));
}
