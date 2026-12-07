// Deterministic additive repair. Reads retained accepted metadata, never a service.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {fnFacts, quote, array, hash, context} from '../../20261122_job_owner_read_lock/generator/core.mjs';
import {authoritySql, authorityRelations} from '../../20261122_job_owner_read_lock/generator/authority.mjs';
export {context};

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const repo = path.resolve(root, '../../..');
export const format = 'selqiro-job-policy-read-lock-20261207-v1';
export const target = 'public.get_my_job_policies_v1(uuid,uuid)';
const read = p => fs.readFileSync(path.join(repo, p), 'utf8');
const json = p => JSON.parse(read(p));
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const body = text => text.split('AS $f$')[1].split('$f$;')[0];
function pgJson(v) {
  if (Array.isArray(v)) return '[' + v.map(pgJson).join(', ') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort((a,b) => Buffer.byteLength(a)-Buffer.byteLength(b) || Buffer.compare(Buffer.from(a),Buffer.from(b)))
    .map(k => JSON.stringify(k) + ': ' + pgJson(v[k])).join(', ') + '}';
  return JSON.stringify(v);
}
const beforeSource = 'supabase/repairs/20261122_job_owner_read_lock/catalog-pins.json';
const writeSource = 'supabase/releases/account-job-write-fence-v1/expected-contract.json';
const latestJobSource = 'supabase/releases/offer-location-v1/job-baseline-expected.json';
const accepted = json(beforeSource).after_facts.functions;
const writePins = json(writeSource);
const names = new Set([
  'jobs_private.require_actor', 'jobs_private.current_policies', 'jobs_private.accept_policies',
  'listing_publication_private.require_actor', 'listing_publication_private.assert_hosted_preview_actor',
  'listing_publication_private.hosted_storage_contract_ready', 'public.listing_actor_uid_hosted_v1',
  'public.lock_listing_creation_actor_v1', 'public.current_user_has_identity_access',
]);
const dependencies = accepted.filter(f => names.has(f.signature.split('(')[0]));
assert.equal(dependencies.length, names.size);
// Current account admission was added later at the mutation callsite, not in
// require_actor. Retain its exact installed helper and mutation definition.
dependencies.push(...writePins.after.functions);
dependencies.sort((a,b) => a.signature.localeCompare(b.signature, 'en'));
const old = accepted.find(f => f.signature === target);
assert(old); assert.equal(old.body, 'f24b497a7d625e17d162578d6601ec1d8ef5a5e665890bef570c4ea80c778260');
for (const prior of writePins.base.dependencies) {
  const expected = [...dependencies, old].find(f => f.signature === prior.signature);
  if (expected) assert.deepEqual(expected, prior, 'later accepted write release retains policy authority: ' + prior.signature);
}
const latestJobFunctions = new Map(json(latestJobSource).functions.map(f=>[f.signature,f]));
for (const expected of [...dependencies,old]) assert.deepEqual(latestJobFunctions.get(expected.signature),expected,
  'later accepted offer-location baseline retains exact policy/write dependency: '+expected.signature);
const changes = fs.readFileSync(path.join(root, '01_policy_read.sql'), 'utf8');
const next = {...old, body: sha(body(changes)), volatility: 's'};
export const pins = {format, context, base: {functions: dependencies}, before: {functions: [old]}, after: {functions: [next]}};
pins.fingerprints = Object.fromEntries(['base','before','after'].map(k => [k,sha(pgJson(pins[k]))]));

const allNames = [...new Set([...dependencies, old].map(f => f.signature.split('(')[0]))].sort();
const extraRelations = ['public.publication_policy_documents', 'public.user_publication_policy_acceptances',
  'auth.users', 'account_lifecycle_private.account_states'];
const actualRelations = [...authorityRelations, ...extraRelations];
const policyColumns = [['id','uuid'],['policy_key','text'],['policy_version','text'],['content_hash','text'],
  ['title','text'],['body_text','text'],['locale','text'],['status','text'],['country_code','text'],
  ['applies_to_content_types','text[]'],['requires_user_acceptance','boolean'],
  ['effective_from','timestamp with time zone'],['effective_until','timestamp with time zone']];
export function preservationSql() {
  return authoritySql().replaceAll(array(authorityRelations), array(actualRelations))
    .replaceAll('public.get_my_jobs_v1(uuid,uuid,integer,jsonb)', target)
    .replace("AND current_user='postgres'", `AND current_user='postgres'
 AND NOT EXISTS(SELECT 1 FROM (VALUES ${policyColumns.map(r=>'('+r.map(quote).join(',')+')').join(',')}) e(name,type_name)
 WHERE NOT EXISTS(SELECT 1 FROM pg_attribute a WHERE a.attrelid=to_regclass('public.publication_policy_documents')
 AND a.attname=e.name AND a.atttypid=to_regtype(e.type_name) AND a.attnum>0 AND NOT a.attisdropped))
 AND EXISTS(SELECT 1 FROM pg_attribute a JOIN pg_index i ON i.indrelid=a.attrelid
 WHERE a.attrelid=to_regclass('public.publication_policy_documents') AND a.attname='id' AND a.attnotnull
 AND i.indisunique AND i.indisvalid AND i.indisready AND i.indnkeyatts=1 AND i.indkey[0]=a.attnum
 AND i.indexprs IS NULL AND i.indpred IS NULL)`);
}
export function catalogSql() {
  return `WITH functions AS MATERIALIZED (
 SELECT n.nspname||'.'||p.proname name,p.oid::regprocedure::text signature,${fnFacts} facts
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang
 WHERE n.nspname||'.'||p.proname=ANY(${array(allNames)})
), observed AS MATERIALIZED (
 SELECT jsonb_build_object('functions',(SELECT coalesce(jsonb_agg(facts ORDER BY signature COLLATE "C"),'[]'::jsonb)
 FROM functions WHERE name<>${quote(target.split('(')[0])})) b,
 jsonb_build_object('functions',(SELECT coalesce(jsonb_agg(facts ORDER BY signature COLLATE "C"),'[]'::jsonb)
 FROM functions WHERE name=${quote(target.split('(')[0])})) t
), authority AS MATERIALIZED (${preservationSql()}), measured AS MATERIALIZED (
 SELECT observed.*,authority.*,${hash('b')} base_fingerprint,${hash('t')} target_fingerprint,
 EXISTS(SELECT 1 FROM listing_publication_private.hosted_preview_settings s WHERE singleton
 AND s.project_ref=${quote(context.project_ref)} AND s.instance_id=${quote(context.instance_id)}::uuid
 AND s.release_id=${quote(context.release_id)} AND s.enabled AND s.release_ready
 AND s.storage_authority_version='source-part-rfc3986-v1') context_ready
 FROM observed CROSS JOIN authority
)`;
}
const literal = v => quote(JSON.stringify(v)) + '::jsonb';
export function query(stage, expected = pins) {
  return catalogSql() + `, expected AS (SELECT ${literal(expected.base)} b,${literal(expected.before)} before_t,${literal(expected.after)} after_t),
 checked AS (SELECT measured.*,CASE WHEN authority_contract_ready AND context_ready AND measured.b=expected.b
 AND measured.t=expected.before_t THEN 'before' WHEN authority_contract_ready AND context_ready AND measured.b=expected.b
 AND measured.t=expected.after_t THEN 'after' ELSE 'unknown' END state FROM measured CROSS JOIN expected)
 SELECT jsonb_build_object('format',${quote(format)},'stage',${quote(stage)},'state',state,
 'run_nonce','__SELQIRO_QUERY_NONCE__',
 'recognized',state<>'unknown','read_only',current_setting('transaction_read_only')='on',
 'context_verified',context_ready,'authority_verified',authority_contract_ready,
 'base_fingerprint',base_fingerprint,'target_fingerprint',target_fingerprint,'authority_fingerprint',authority_sha256,
 'account_rows_read',false,'account_rows_exported',false,'apply_committed',${stage === 'apply' ? 'true' : 'false'}) result FROM checked`;
}
export function compose(expected = pins) {
  const settings = `SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL lock_timeout='3s';`;
  const read = stage => `BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;
${settings}
SET LOCAL statement_timeout='20s';
${query(stage, expected)};
COMMIT;
`;
  // Protect relation definitions while allowing ordinary account/content rows
  // to change. No row reads or write-level table locks are needed for this DDL.
  const locks = actualRelations.map(name => 'LOCK TABLE ' + name + ' IN ACCESS SHARE MODE;').join('\n');
  const apply = `BEGIN ISOLATION LEVEL READ COMMITTED READ WRITE;
${settings}
SET LOCAL statement_timeout='45s';
SET LOCAL idle_in_transaction_session_timeout='10s';
SET LOCAL transaction_timeout='60s';
DO $serial$ BEGIN PERFORM pg_advisory_xact_lock(hashtextextended('selqiro:job-policy-read:20261207',0)); END $serial$;
${locks}
CREATE TEMP TABLE job_policy_before ON COMMIT DROP AS ${catalogSql()} SELECT * FROM measured;
DO $before$ DECLARE b record; BEGIN
 SELECT * INTO STRICT b FROM pg_temp.job_policy_before;
 IF NOT b.authority_contract_ready OR NOT b.context_ready OR b.b IS DISTINCT FROM ${literal(expected.base)}
 OR b.t IS DISTINCT FROM ${literal(expected.before)} THEN
 RAISE EXCEPTION 'JOB_POLICY_READ_BEFORE_STATE_MISMATCH' USING ERRCODE='55000'; END IF;
END $before$;
${changes}
CREATE TEMP TABLE job_policy_after ON COMMIT DROP AS ${catalogSql()} SELECT * FROM measured;
DO $after$ DECLARE b record; a record; BEGIN
 SELECT * INTO STRICT b FROM pg_temp.job_policy_before;
 SELECT * INTO STRICT a FROM pg_temp.job_policy_after;
 IF NOT a.authority_contract_ready OR NOT a.context_ready OR a.b IS DISTINCT FROM b.b
 OR a.t IS DISTINCT FROM ${literal(expected.after)} OR a.authority_facts IS DISTINCT FROM b.authority_facts THEN
 RAISE EXCEPTION 'JOB_POLICY_READ_AFTER_STATE_MISMATCH' USING ERRCODE='55000'; END IF;
END $after$;
NOTIFY pgrst,'reload schema';
COMMIT;
-- Receipt is emitted only after the schema transaction committed.
${read('apply')}`;
  return {preflight: read('preflight'), apply, verify: read('verify')};
}
export function build() {
  for (const [name,text] of Object.entries(compose())) fs.writeFileSync(path.join(root,name+'.sql'),text);
  fs.writeFileSync(path.join(root,'catalog-query.sql'),catalogSql()+' SELECT b,t,base_fingerprint,target_fingerprint,authority_contract_ready,context_ready,authority_sha256 FROM measured;\n');
  fs.writeFileSync(path.join(root,'expected-contract.json'),JSON.stringify(pins,null,2)+'\n');
  const sources = [beforeSource,writeSource,latestJobSource,
    'supabase/repairs/20261122_job_owner_read_lock/generator/core.mjs',
    'supabase/repairs/20261122_job_owner_read_lock/generator/authority.mjs',
    'supabase/repairs/20261122_job_owner_read_lock/01_owner_read.sql',
    'supabase/repairs/20261116_jobs_public/02_context.sql'];
  fs.writeFileSync(path.join(root,'source-pins.json'),JSON.stringify({format,source_commit:'bfbdeadde71b2e0a4bcdf3ffd769b950c5097b32',
    target,changed_properties:['body','volatility'],retained_sources:sources.map(p=>({path:p,sha256:sha(read(p))})),
    files:Object.fromEntries(['01_policy_read.sql','generator/build.mjs','catalog-query.sql','expected-contract.json','preflight.sql','apply.sql','verify.sql','sql_contract.py','tests/native.mjs','tests/test_sql_contract.py']
      .map(p=>[p,sha(fs.readFileSync(path.join(root,p)))]))},null,2)+'\n');
  return pins;
}
if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  build(); console.log(JSON.stringify({format,fingerprints:pins.fingerprints}));
}
