import helpers from '../../helpers/jobs-public-loader.cjs';

const load = helpers.loader();
const {adDraftRecord,adDraftUuid} = load('src/entities/advertising-draft/model/protocol.ts');
const {readRedirectStatus} = load('src/entities/advertising-observation/model/redirectStatus.ts');
const {readRedirectCase} = load('src/entities/advertising-observation/model/redirectCase.ts');
const {readCaseReview} = load('src/entities/advertising-observation/model/redirectReview.ts');
const {isOperationId,readConfirmationResult} = load('src/entities/advertising-observation/model/confirmation.ts');
const actor = ['user','identity'];
const context = [...actor,'reviewId','reviewVersion','draftRevision','checkId','redirectId'];

// Trusted test issuer only. All reads use the same transaction boundary.
// The authenticated session supplies actor and identity, never the browser.
async function read(db,input,keys,sql,parse) {
  let client;
  try {
    if (!input || typeof input!=='object' || Reflect.ownKeys(input).length!==keys.length) return null;
    const c = adDraftRecord(structuredClone(input),keys);
    const args = keys.map(key => c[key]);
    if (!args.every(adDraftUuid) || new Set(args).size!==keys.length) return null;
    client = await db.connect();
    await client.query("BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY; SET LOCAL statement_timeout='4s'");
    await client.query("SET LOCAL ROLE service_role; SET LOCAL request.jwt.claim.role='service_role'");
    const {rows} = await client.query(sql,args);
    return rows.length===1 ? parse(rows[0].snapshot) : null;
  } catch {return null;}
  finally {
    if (client) {
      await client.query('ROLLBACK').catch(() => {});
      await client.end().catch(() => {});
    }
  }
}

export function redirectStatus(db,input) {
  return read(db,input,context,
    'SELECT public.observation_redirect_status($1,$2,$3,$4,$5,$6,$7) AS snapshot',readRedirectStatus);
}

export function findRedirectCase(db,input) {
  return read(db,input,actor,'SELECT public.observation_find_redirect_case($1,$2) AS snapshot',readRedirectCase);
}

export function reviewRedirectCase(db,input) {
  return read(db,input,actor,'SELECT public.observation_review_redirect_case($1,$2) AS snapshot',readCaseReview);
}

// Separate read path. No confirmation proof, target or provider is accepted.
export async function confirmationResult(db,session,input) {
  try {
    if (!session || typeof session!=='object' || Reflect.ownKeys(session).length!==2 ||
        !input || typeof input!=='object' || Reflect.ownKeys(input).length!==1) return null;
    const principal = adDraftRecord(structuredClone(session),actor);
    const {operationId} = adDraftRecord(structuredClone(input),['operationId']);
    if (!isOperationId(operationId)) return null;
    return await read(db,{...principal,operationId},[...actor,'operationId'],
      'SELECT public.observation_confirmation_result($1,$2,$3) AS snapshot',
      value => readConfirmationResult(value,operationId));
  } catch {return null;}
}
