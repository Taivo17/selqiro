import helpers from '../../helpers/jobs-public-loader.cjs';

const load = helpers.loader();
const {adDraftRecord,adDraftUuid} = load('src/entities/advertising-draft/model/protocol.ts');
const {readRedirectStatus} = load('src/entities/advertising-observation/model/redirectStatus.ts');
const keys = ['user','identity','reviewId','reviewVersion','draftRevision','checkId','redirectId'];

// Trusted test issuer only. Context comes from the authenticated review
// and its observation. No provider, origin, renewal or confirmation handle.
export async function redirectStatus(db,input) {
  let client;
  try {
    const c = adDraftRecord(structuredClone(input),keys);
    const args = keys.map(key => c[key]);
    if (!args.every(adDraftUuid) || new Set(args).size!==keys.length) return null;
    client = await db.connect();
    await client.query("BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY; SET LOCAL statement_timeout='4s'");
    await client.query("SET LOCAL ROLE service_role; SET LOCAL request.jwt.claim.role='service_role'");
    const {rows} = await client.query(
      'SELECT public.observation_redirect_status($1,$2,$3,$4,$5,$6,$7) AS snapshot',args);
    return rows.length===1 ? readRedirectStatus(rows[0].snapshot) : null;
  } catch {return null;}
  finally {
    if (client) {
      await client.query('ROLLBACK').catch(() => {});
      await client.end().catch(() => {});
    }
  }
}
