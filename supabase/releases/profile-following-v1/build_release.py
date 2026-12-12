"""Deterministic, offline assembly from accepted metadata and native PG17 pins."""
from pathlib import Path
import hashlib,json
HERE=Path(__file__).resolve().parent
read=lambda n:(HERE/n).read_text()
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
pins=json.loads(read('catalog-pins.json'))
q=lambda s:"'"+s.replace("'","''")+"'"
catalog=read('accepted-catalog-query.sql').strip().removesuffix(';')
projection=read('baseline-projection.sql').strip().removesuffix(';')
new=read('new-catalog-query.sql').strip().removesuffix(';')
observed='''WITH raw AS (
'''+catalog+'''
), projected AS (SELECT result AS observed FROM raw), baseline AS (
'''+projection+''' FROM projected
), installed AS (
'''+new+'''
)
SELECT jsonb_build_object('baseline',encode(sha256(convert_to(b.result::text,'UTF8')),'hex'),
 'installed',encode(sha256(convert_to(i.result::text,'UTF8')),'hex'),
 'absent',i.result->'schema'='null'::jsonb AND i.result->'functions'='[]'::jsonb
  AND i.result->'relations'='[]'::jsonb AND i.result->>'extra_types'='0') AS result
FROM baseline b CROSS JOIN installed i'''
(HERE/'state-query.sql').write_text(observed+';\n')
settings="""SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL statement_timeout='20s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='25s';
"""
authority="""DO $following_authority$
BEGIN
 IF current_user<>'postgres' OR current_setting('server_version_num')::integer<>170006
 OR NOT coalesce(has_schema_privilege('postgres','auth','USAGE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('auth.users'),'SELECT'),false)
 OR NOT coalesce(has_any_column_privilege('postgres',to_regclass('auth.users'),'UPDATE'),false)
 OR coalesce(row_security_active(to_regclass('auth.users')),true)
 OR NOT coalesce(has_schema_privilege('postgres','account_lifecycle_private','USAGE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('account_lifecycle_private.account_states'),'SELECT'),false)
 OR NOT coalesce(has_any_column_privilege('postgres',to_regclass('account_lifecycle_private.account_states'),'UPDATE'),false)
 OR coalesce(row_security_active(to_regclass('account_lifecycle_private.account_states')),true) THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501';
 END IF;
END;
$following_authority$;
"""
def state_expression(value):
 return f"CASE WHEN {value}->>'baseline'={q(pins['baseline_sha256'])} AND ({value}->>'absent')::boolean THEN 'before' WHEN {value}->>'baseline'={q(pins['retired_sha256'])} AND {value}->>'installed'={q(pins['installed_sha256'])} THEN 'after' ELSE 'unknown' END"
def guard(expected):
 return '''DO $following_guard$
DECLARE guard_snapshot jsonb; observed_state text;
BEGIN
 SELECT result INTO guard_snapshot FROM (
'''+observed+'''
 ) q;
 observed_state:='''+state_expression('guard_snapshot')+''';
 IF observed_state IS DISTINCT FROM '''+q(expected)+''' THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_RELEASE_STATE_MISMATCH' USING ERRCODE='55000';
 END IF;
END;
$following_guard$;
'''
def receipt(stage,read_only):
 return '''WITH observation AS (
'''+observed+'''
), evaluation AS (SELECT result, '''+state_expression('result')+''' AS state FROM observation)
SELECT jsonb_build_object('format','selqiro-profile-following-release-v1',
 'run_nonce','__RUN_NONCE__','stage','''+q(stage)+''','state',state,
 'recognized',state IN ('before','after'),'following_verified',state='after',
 'legacy_closed',state='after','read_only','''+('true' if read_only else 'false')+''',
 'baseline_sha256','''+q(pins['baseline_sha256'])+''',
 'installed_sha256',CASE WHEN (result->>'absent')::boolean THEN NULL ELSE result->>'installed' END) AS result
FROM evaluation;
'''
parts=['01-state.sql','02-context.sql','03-rpc.sql','04-retire.sql']
changes='-- Generated from the four reviewed small SQL modules. No user rows are copied.\n'+'\n'.join(read(n) for n in parts)
(HERE/'changes.sql').write_text(changes)
for stage in ['preflight','verify']:
 (HERE/(stage+'.sql')).write_text('-- Catalog-only observation, never function execution or user rows.\nBEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;\n'+settings+authority+receipt(stage,True)+'ROLLBACK;\n')
apply='''-- One guarded transaction. A lost acknowledgement permits readback only.
BEGIN ISOLATION LEVEL READ COMMITTED;
'''+settings+authority+"DO $following_lock$ BEGIN PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-profile-following-release-v1',0)); END $following_lock$;\nLOCK TABLE public.store_follows IN ACCESS EXCLUSIVE MODE;\n"+guard('before')+changes+'\n'+guard('after')+"NOTIFY pgrst,'reload schema';\nCOMMIT;\n\n-- Receipt exists only after COMMIT; the Mac runner still requires independent verify.sql.\nBEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;\n"+settings+authority+guard('after')+receipt('apply',False)+'ROLLBACK;\n'
(HERE/'apply.sql').write_text(apply)
contract={'format':'selqiro-profile-following-release-contract-v1',**pins,
 'accepted_report_sha256':'2a2da7dc59dfb6c58a1ca326b7d8bde663e8d045a054194f6247d65b9ab2592d',
 'source_commit':'1dacd60d804ad59947a2abb4ccc723617a03bd96',
 'source_tree':'a05568e846962d3d1e970433738017285cd1f577',
 'changes_sha256':sha(changes),'sql_sha256':{n:sha(read(n)) for n in ['preflight.sql','apply.sql','verify.sql','state-query.sql','changes.sql',*parts]},
 'receipt_keys':['format','run_nonce','stage','state','recognized','following_verified','legacy_closed','read_only','baseline_sha256','installed_sha256']}
(HERE/'expected-contract.json').write_text(json.dumps(contract,indent=2)+'\n')
print(json.dumps({k:contract[k] for k in ['format','baseline_sha256','retired_sha256','installed_sha256','changes_sha256']}))
