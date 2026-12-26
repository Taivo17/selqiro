// The trusted broker supplies the session and test provider. No private
// identifiers, action result, destination or provider data from the UI.
import {randomUUID} from 'node:crypto';
import helpers from '../../helpers/jobs-public-loader.cjs';
import {confirmationResult,reviewRedirectCase} from './redirectStatus.mjs';
import {targetHash} from './redirectProvider.mjs';

const load = helpers.loader();
const {readCaseAction} = load('src/entities/advertising-observation/model/redirectReview.ts');

const {isOperationId} = load('src/entities/advertising-observation/model/confirmation.ts');
const lifetime = 60000;

export function actionDeadline(c) {
  return c.action ? c.action.issuedAt+lifetime : null;
}

// Resolve privately only after a new authorized read. Match BOTH snapshots
// to the same row. The subsequent transaction validates it again under lock.
async function resolve(db,session,input,kind,scope) {
  const action = readCaseAction(input);
  if (!action || action.kind!==kind || !session || typeof session!=='object' ||
      Reflect.ownKeys(session).length!==2) return null;
  const actor = Object.freeze(structuredClone(session));
  const now = await reviewRedirectCase(db,actor,scope);
  if (now?.action?.kind!==kind || action.issuedAt>now.action.issuedAt ||
      now.action.issuedAt-action.issuedAt>=lifetime) return null;
  const {user,identity} = actor;
  const result = await db.query(`
    SELECT h.destination_sha256 AS "targetHash",advertising_observation_private.held_key($2,$3,h) AS "caseKey",
      j.review_id AS "reviewId",r.version AS "reviewVersion",j.draft_revision AS "draftRevision",
      h.case_source AS "checkId",h.case_hop AS "redirectId",a.request_key AS "receipt"
    FROM advertising_observation_private.destination_hold h
    JOIN advertising_link_safety_private.jobs j ON j.id=h.case_source
    JOIN advertising_review_private.reviews r ON r.id=j.review_id
    LEFT JOIN advertising_observation_private.fixture_recheck a ON $4='confirm' AND a.state='clear'
      AND a.destination_sha256=h.destination_sha256 AND h.recovery=advertising_observation_private.recheck_key(a.check_id)
    WHERE h.case_hop IS NOT NULL AND h.witness IS NOT NULL
      AND (CASE WHEN $1::text IS NULL THEN h.destination_sha256=$9
           ELSE advertising_observation_private.held_key($2,$3,h)=$1 END)
      AND advertising_observation_private.case_proof($2,$3,h,$4,$5)=$6
      AND advertising_observation_private.case_proof($2,$3,h,$4,$7)=$8
  `,[scope ?? null,user,identity,kind,action.issuedAt,action.proof,now.action.issuedAt,now.action.proof,targetHash]);
  if (result.rowCount!==1) return null;
  const row = result.rows[0];
  if (!row.caseKey || (kind==='confirm' && row.receipt?.length!==32)) return null;
  return Object.freeze({...row,user,identity,action,requestId:kind==='recheck' ? randomUUID() : null});
}

// Called after the normal mutation authorization and hold lock, immediately
// before the debit or removal. A second worker that waited loses its turn.
export async function lockedAction(client,c,kind) {
  if (!c.action) return true; // Existing exact-command entry point.
  if (c.action.kind!==kind) return false;
  const result = await client.query(`
    WITH moment AS (SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint AS n)
    SELECT 1 FROM advertising_observation_private.destination_hold h,moment
    WHERE h.destination_sha256=$1 AND h.case_source=$2 AND h.case_hop=$3
      AND advertising_observation_private.held_key($4,$5,h)=$10
      AND $7::bigint<=n AND n<$9::bigint
      AND advertising_observation_private.case_proof($4,$5,h,$6,$7)=$8
  `,[c.targetHash,c.checkId,c.redirectId,c.user,c.identity,kind,c.action.issuedAt,c.action.proof,actionDeadline(c),c.caseKey]);
  return result.rowCount===1;
}

export function reviewAuthority(db,recheck,confirm,scope) {
  return {
    reviewRedirectCase:actor => reviewRedirectCase(db,actor,scope),
    async recheckCase(actor,input,provider,signal=new AbortController().signal) {
      try {
        if (!(signal instanceof AbortSignal) || signal.aborted || typeof provider?.check!=='function') return false;
        const c = await resolve(db,actor,input,'recheck',scope);
        return !!c && !signal.aborted && await recheck(c,provider,signal);
      } catch {return false;}
    },
    confirmationResult:(actor,input) => confirmationResult(db,actor,input,scope),
    async confirmCase(actor,input,signal=new AbortController().signal,operationId=randomUUID()) {
      try {
        if (!(signal instanceof AbortSignal) || signal.aborted || !isOperationId(operationId)) return false;
        const c = await resolve(db,actor,input,'confirm',scope);
        return !!c && !Object.values(c).includes(operationId) && !signal.aborted &&
          await confirm(Object.freeze({...c,operationId}),signal);
      } catch {return false;}
    },
  };
}
