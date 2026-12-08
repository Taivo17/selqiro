// Exact source-derived dependency pins and a metadata-only one-function installer.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {fnFacts,quote,array,hash,context} from '../../20261122_job_owner_read_lock/generator/core.mjs';
import {authoritySql,lockRelations} from './authority.mjs';
import {sha,declaration,corroborate} from './dependencies.mjs';
export {context};
export const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const repo=path.resolve(root,'../../..');
export const format='selqiro-atomic-source-claim-20261208-v1';
export const target='public.record_listing_multipart_source_claim_v1(uuid,uuid,uuid,uuid,uuid,text,integer)';
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const dependencyPins=JSON.parse(read('dependency-pins.json'));
export const dependencies=dependencyPins.functions;
corroborate(repo,dependencies);
export function pgJson(v){
 if(Array.isArray(v))return '['+v.map(pgJson).join(', ')+']';
 if(v&&typeof v==='object')return '{'+Object.keys(v).sort((a,b)=>Buffer.byteLength(a)-Buffer.byteLength(b)||Buffer.compare(Buffer.from(a),Buffer.from(b)))
  .map(k=>JSON.stringify(k)+': '+pgJson(v[k])).join(', ')+'}';
 return JSON.stringify(v);
}
const changes=read('01_atomic_source_claim.sql');
const next={signature:target,owner:'postgres',language:'plpgsql',definer:false,volatility:'v',strict:false,
 leakproof:false,parallel:'u',result:'jsonb',arguments:['p_expected_user_id','p_expected_identity_id','p_attempt_id',
 'p_slot_id','p_request_key','p_observed_sha256','p_observed_bytes'],defaults:null,
 config:['search_path=pg_catalog, pg_temp','lock_timeout=2s','TimeZone=UTC'],
 body:sha(declaration(changes,target.split('(')[0]).body),acl:['postgres','service_role'].map(grantee=>({
 grantor:'postgres',grantee,privilege:'EXECUTE',grantable:false}))};
export const pins={format,context,base:{functions:dependencies,auth_uid:dependencyPins.auth_uid},
 before:{functions:[]},after:{functions:[next]}};
pins.fingerprints=Object.fromEntries(['base','before','after'].map(k=>[k,sha(pgJson(pins[k]))]));
const names=[...new Set([...dependencies,next].map(f=>f.signature.split('(')[0]))].sort();
function authUidSql(){return `(SELECT coalesce(jsonb_agg(jsonb_build_object(
 'name',n.nspname||'.'||p.proname,'owner',pg_get_userbyid(p.proowner),
 'grants',(SELECT coalesce(jsonb_agg(jsonb_build_object('role',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'grantable',x.is_grantable,'privilege',x.privilege_type) ORDER BY (CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type),'[]'::jsonb)
 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x),
 'result',pg_get_function_result(p.oid),'strict',p.proisstrict,'definer',p.prosecdef,'defaults',p.pronargdefaults>0,
 'language',l.lanname,'parallel',p.proparallel,'arguments',coalesce(to_jsonb(p.proargnames),'[]'::jsonb),
 'leakproof',p.proleakproof,'volatility',p.provolatile,'body_sha256',${hash('p.prosrc')},
 'config_sha256',CASE WHEN p.proconfig IS NULL THEN NULL ELSE ${hash('to_jsonb(p.proconfig)')} END,
 'definition_sha256',${hash('pg_get_functiondef(p.oid)')}) ORDER BY p.oid::regprocedure::text COLLATE "C"),'[]'::jsonb)
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang
 WHERE n.nspname='auth' AND p.proname='uid')`;}
export function catalogSql(){return `WITH functions AS MATERIALIZED (
 SELECT n.nspname||'.'||p.proname name,p.oid::regprocedure::text signature,${fnFacts} facts
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang
 WHERE n.nspname||'.'||p.proname=ANY(${array(names)})
),observed AS MATERIALIZED (
 SELECT jsonb_build_object('functions',(SELECT coalesce(jsonb_agg(facts ORDER BY signature COLLATE "C"),'[]'::jsonb)
 FROM functions WHERE name<>${quote(target.split('(')[0])}),'auth_uid',${authUidSql()}) b,
 jsonb_build_object('functions',(SELECT coalesce(jsonb_agg(facts ORDER BY signature COLLATE "C"),'[]'::jsonb)
 FROM functions WHERE name=${quote(target.split('(')[0])})) t
),authority AS MATERIALIZED (${authoritySql(target)}),measured AS MATERIALIZED (
 SELECT observed.*,authority.*,${hash('b')} base_fingerprint,${hash('t')} target_fingerprint,
 EXISTS(SELECT 1 FROM listing_publication_private.hosted_preview_settings s WHERE singleton
 AND s.project_ref=${quote(context.project_ref)} AND s.instance_id=${quote(context.instance_id)}::uuid
 AND s.release_id=${quote(context.release_id)} AND s.enabled AND s.release_ready
 AND s.storage_authority_version='source-part-rfc3986-v1') context_ready
 FROM observed CROSS JOIN authority
)`;}
export function query(stage,expected=pins){return catalogSql()+`,checked AS (
 SELECT *,CASE WHEN authority_contract_ready AND context_ready AND base_fingerprint=${quote(expected.fingerprints.base)}
 AND target_fingerprint=${quote(expected.fingerprints.before)} THEN 'before'
 WHEN authority_contract_ready AND context_ready AND base_fingerprint=${quote(expected.fingerprints.base)}
 AND target_fingerprint=${quote(expected.fingerprints.after)} THEN 'after' ELSE 'unknown' END state FROM measured)
 SELECT jsonb_build_object('format',${quote(format)},'stage',${quote(stage)},'state',state,
 'run_nonce','__SELQIRO_QUERY_NONCE__','recognized',state<>'unknown',
 'read_only',current_setting('transaction_read_only')='on','context_verified',context_ready,
 'authority_verified',authority_contract_ready,'base_fingerprint',base_fingerprint,
 'target_fingerprint',target_fingerprint,'authority_fingerprint',authority_sha256,
 'account_rows_read',false,'account_rows_exported',false,'apply_committed',${stage==='apply'?'true':'false'}) result FROM checked`;}
export function compose(expected=pins){
 const settings=`SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL lock_timeout='3s';`;
 const read=stage=>`BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;
${settings}
SET LOCAL statement_timeout='20s';
${query(stage,expected)};
COMMIT;
`;
 const apply=`BEGIN ISOLATION LEVEL READ COMMITTED READ WRITE;
${settings}
SET LOCAL statement_timeout='45s';
SET LOCAL idle_in_transaction_session_timeout='10s';
SET LOCAL transaction_timeout='60s';
DO $serial$ BEGIN PERFORM pg_advisory_xact_lock(hashtextextended('selqiro:atomic-source-claim:20261208',0)); END $serial$;
${lockRelations.map(name=>'LOCK TABLE '+name+' IN ACCESS SHARE MODE;').join('\n')}
CREATE TEMP TABLE atomic_source_claim_before ON COMMIT DROP AS ${catalogSql()} SELECT * FROM measured;
DO $before$ DECLARE b record; BEGIN
 SELECT * INTO STRICT b FROM pg_temp.atomic_source_claim_before;
 IF NOT b.authority_contract_ready OR NOT b.context_ready
 OR b.base_fingerprint IS DISTINCT FROM ${quote(expected.fingerprints.base)}
 OR b.target_fingerprint IS DISTINCT FROM ${quote(expected.fingerprints.before)}
 OR b.authority_sha256 IS DISTINCT FROM '__SELQIRO_AUTHORITY_FINGERPRINT__' THEN
 RAISE EXCEPTION 'ATOMIC_SOURCE_CLAIM_BEFORE_STATE_MISMATCH' USING ERRCODE='55000'; END IF;
END $before$;
${changes}
CREATE TEMP TABLE atomic_source_claim_after ON COMMIT DROP AS ${catalogSql()} SELECT * FROM measured;
DO $after$ DECLARE b record; a record; BEGIN
 SELECT * INTO STRICT b FROM pg_temp.atomic_source_claim_before;
 SELECT * INTO STRICT a FROM pg_temp.atomic_source_claim_after;
 IF NOT a.authority_contract_ready OR NOT a.context_ready OR a.b IS DISTINCT FROM b.b
 OR a.target_fingerprint IS DISTINCT FROM ${quote(expected.fingerprints.after)}
 OR a.authority_facts IS DISTINCT FROM b.authority_facts THEN
 RAISE EXCEPTION 'ATOMIC_SOURCE_CLAIM_AFTER_STATE_MISMATCH' USING ERRCODE='55000'; END IF;
END $after$;
NOTIFY pgrst,'reload schema';
COMMIT;
-- Receipt is emitted only after the new capability transaction committed.
${read('apply')}`;
 const result={preflight:read('preflight'),apply,verify:read('verify')};
 for(const [stage,text] of Object.entries(result)){
  assert(Buffer.byteLength(text)<=131072,'bounded SQL '+stage);
  assert.equal(text.split('__SELQIRO_QUERY_NONCE__').length,2,'one query nonce '+stage);
  assert.equal(text.split('__SELQIRO_AUTHORITY_FINGERPRINT__').length,stage==='apply'?2:1,'apply-only preservation binding '+stage);
 }
 return result;
}
export function build(){
 for(const [name,text] of Object.entries(compose()))fs.writeFileSync(path.join(root,name+'.sql'),text);
 fs.writeFileSync(path.join(root,'catalog-query.sql'),catalogSql()+' SELECT b,t,base_fingerprint,target_fingerprint,authority_contract_ready,context_ready,authority_sha256 FROM measured;\n');
 fs.writeFileSync(path.join(root,'expected-contract.json'),JSON.stringify(pins,null,2)+'\n');
 return pins;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 build();console.log(JSON.stringify({format,dependencies:dependencies.length,fingerprints:pins.fingerprints,
  sql_bytes:Object.fromEntries(Object.entries(compose()).map(([k,v])=>[k,Buffer.byteLength(v)]))}));
}
