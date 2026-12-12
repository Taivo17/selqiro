"""Deterministic offline assembly; pins come from native PostgreSQL 17.6 fixture."""
from pathlib import Path
import hashlib,json
HERE=Path(__file__).resolve().parent
read=lambda n:(HERE/n).read_text()
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
q=lambda s:"'"+s.replace("'","''")+"'"
pins=json.loads(read('catalog-pins.json'))
baseline=read('baseline-query.sql').strip().removesuffix(';')
new=read('new-catalog-query.sql').strip().removesuffix(';')
observed='''WITH baseline AS (
'''+baseline+'''
), installed AS (
'''+new+'''
)
SELECT jsonb_build_object('baseline',encode(sha256(convert_to(b.result::text,'UTF8')),'hex'),
 'installed',encode(sha256(convert_to(i.result::text,'UTF8')),'hex'),
 'absent',i.result->'schema'='null'::jsonb AND i.result->'functions'='[]'::jsonb
  AND i.result->'relations'='[]'::jsonb AND i.result->>'extra_types'='0' AND i.result->'storage_policy'='null'::jsonb,
 'namespace_occupied',EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='listing-publication-private' AND name LIKE 'announcements-v1/%' LIMIT 1)) AS result
FROM baseline b CROSS JOIN installed i'''
(HERE/'state-query.sql').write_text(observed+';\n')
settings="""SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL statement_timeout='20s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='25s';
"""
authority="""DO $announcements_authority$
BEGIN
 IF current_user<>'postgres' OR current_setting('server_version_num')::integer<>170006
 OR NOT coalesce(has_schema_privilege('postgres','auth','USAGE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('auth.users'),'SELECT'),false)
 OR NOT coalesce(has_any_column_privilege('postgres',to_regclass('auth.users'),'UPDATE'),false)
 OR coalesce(row_security_active(to_regclass('auth.users')),true)
 OR NOT coalesce(has_schema_privilege('postgres','account_lifecycle_private','USAGE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('account_lifecycle_private.account_states'),'SELECT'),false)
 OR NOT coalesce(has_any_column_privilege('postgres',to_regclass('account_lifecycle_private.account_states'),'UPDATE'),false)
 OR coalesce(row_security_active(to_regclass('account_lifecycle_private.account_states')),true)
 OR NOT coalesce(has_schema_privilege('postgres','storage','USAGE'),false)
 OR NOT coalesce(pg_has_role('postgres','supabase_storage_admin','USAGE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('storage.objects'),'SELECT'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('storage.buckets'),'SELECT'),false)
 OR coalesce(row_security_active(to_regclass('storage.objects')),true)
 OR coalesce(row_security_active(to_regclass('storage.buckets')),true) THEN
  RAISE EXCEPTION 'PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501';
 END IF;
END;
$announcements_authority$;
"""
def state(value):
 return f"CASE WHEN {value}->>'baseline'={q(pins['baseline_sha256'])} AND ({value}->>'absent')::boolean AND NOT ({value}->>'namespace_occupied')::boolean THEN 'before' WHEN {value}->>'baseline'={q(pins['baseline_sha256'])} AND {value}->>'installed'={q(pins['installed_sha256'])} THEN 'after' ELSE 'unknown' END"
def guard(expected):
 return '''DO $announcements_guard$
DECLARE guard_snapshot jsonb; observed_state text;
BEGIN
 SELECT result INTO guard_snapshot FROM (
'''+observed+'''
 ) q;
 observed_state:='''+state('guard_snapshot')+''';
 IF observed_state IS DISTINCT FROM '''+q(expected)+''' THEN
  RAISE EXCEPTION 'PROFILE_ANNOUNCEMENTS_RELEASE_STATE_MISMATCH' USING ERRCODE='55000';
 END IF;
END;
$announcements_guard$;
'''
def receipt(stage,read_only):
 return '''WITH observation AS (
'''+observed+'''
), evaluation AS (SELECT result, '''+state('result')+''' AS state FROM observation)
SELECT jsonb_build_object('format','selqiro-profile-announcements-release-v1',
 'run_nonce','__RUN_NONCE__','stage','''+q(stage)+''','state',state,
 'recognized',state IN ('before','after'),'announcements_verified',state='after',
 'media_policy_verified',state='after','read_only','''+('true' if read_only else 'false')+''',
 'baseline_sha256','''+q(pins['baseline_sha256'])+''',
 'installed_sha256',CASE WHEN (result->>'absent')::boolean THEN NULL ELSE result->>'installed' END) AS result
FROM evaluation;
'''
parts=['01-state.sql','02-context.sql','03-post-rpc.sql','04-photo-rpc.sql','05-cleanup-rpc.sql']
changes='-- Generated from reviewed modules. No legacy content is adopted.\n'+'\n'.join(read(n) for n in parts)
(HERE/'changes.sql').write_text(changes)
for stage in ['preflight','verify']:
 (HERE/(stage+'.sql')).write_text('-- Read-only metadata, one private bucket configuration row and namespace-existence bit.\nBEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;\n'+settings+authority+receipt(stage,True)+'ROLLBACK;\n')
apply='''-- One guarded transaction. A lost acknowledgement permits independent readback only.
BEGIN ISOLATION LEVEL READ COMMITTED;
'''+settings+authority+"DO $announcements_lock$ BEGIN PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-profile-announcements-release-v1',0)); END $announcements_lock$;\nLOCK TABLE storage.objects IN SHARE ROW EXCLUSIVE MODE;\nDO $bucket_lock$ BEGIN PERFORM 1 FROM storage.buckets WHERE id='listing-publication-private' FOR SHARE; END $bucket_lock$;\n"+guard('before')+changes+'\n'+guard('after')+"NOTIFY pgrst,'reload schema';\nCOMMIT;\n\n-- Receipt exists only after COMMIT; the installer still requires independent verify.sql.\nBEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;\n"+settings+authority+guard('after')+receipt('apply',False)+'ROLLBACK;\n'
(HERE/'apply.sql').write_text(apply)
contract={'format':'selqiro-profile-announcements-release-contract-v1',**pins,
 'source_commit':'22a9e04f7ce51d81cfaa0fe457c567945ac03148','source_tree':'721043a84053fc0f846d70b8f876ae5e88da1b9c',
 'following_baseline_sha256':'dec0dbd1c126098657cafa897df3778ad9207de14e575c3eaa397b46b20fe71c',
 'following_installed_sha256':'10082dcacaca022875413d44db9914e42dfd4763e1e8019874ca30c66e6ba974',
 'changes_sha256':sha(changes),'sql_sha256':{n:sha(read(n)) for n in ['preflight.sql','apply.sql','verify.sql','state-query.sql','changes.sql','baseline-query.sql','new-catalog-query.sql',*parts]},
 'receipt_keys':['format','run_nonce','stage','state','recognized','announcements_verified','media_policy_verified','read_only','baseline_sha256','installed_sha256'],
 'storage_bucket':'listing-publication-private','storage_namespace':'announcements-v1/',
 'new_provider_resources':False,'cleanup_grace_hours':24,'cleanup_write_drain_minutes':10,'cleanup_claim_limit':2}
(HERE/'expected-contract.json').write_text(json.dumps(contract,indent=2)+'\n')
print(json.dumps({k:contract[k] for k in ['format','baseline_sha256','installed_sha256','changes_sha256']}))
