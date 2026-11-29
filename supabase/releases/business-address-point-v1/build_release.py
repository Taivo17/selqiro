"""Offline release assembly. Reads accepted receipts; never connects to a DB."""
from pathlib import Path
import hashlib
import importlib.util
import json
import sys

HERE = Path(__file__).resolve().parent
PREVIOUS = HERE.parent / 'public-profile-map-v1'
ACCEPTED_COMMIT = 'ae2f51c8528ffcd5642c19b90cbc43d3d246bce4'
def sha(value): return hashlib.sha256(value).hexdigest()
def quoted(value): return "'" + value.replace("'", "''") + "'"
def read_json(path): return json.loads(Path(path).read_text())

previous = read_json(PREVIOUS / 'expected-contract.json')
for name in ['baseline-query.sql', 'new-catalog-query.sql']:
    assert sha((PREVIOUS / name).read_bytes()) == previous['sql_sha256'][name]

# The new triggers are captured in full by this release's new catalog. Only
# those exact additions are excluded from the preserved old metadata view.
old_query = (PREVIOUS / 'baseline-query.sql').read_text().strip().removesuffix(';')
text_trigger = "AND NOT (t.tgname='profile_location_text_changed_v1' AND t.tgrelid=to_regclass('public.identity_profiles'))"
assert old_query.count(text_trigger) == 1
old_query = old_query.replace(text_trigger, text_trigger + " AND NOT (t.tgname='business_address_text_changed_v1' AND t.tgrelid=to_regclass('public.identity_profiles'))")
location_trigger_count = '(SELECT count(*) FROM pg_trigger WHERE tgrelid IN (SELECT oid FROM tables) AND NOT tgisinternal)'
assert old_query.count(location_trigger_count) == 1
old_query = old_query.replace(location_trigger_count, location_trigger_count[:-1] + " AND NOT (tgname='business_address_location_changed_v1' AND tgrelid=to_regclass('profile_location_private.profile_locations')))")
map_query = (PREVIOUS / 'new-catalog-query.sql').read_text().strip().removesuffix(';')
baseline_facts = {'map_base': previous['baseline_sha256'], 'profile_map': previous['contract_sha256']}
# Fixed ASCII keys in PostgreSQL jsonb's length-then-byte order.
baseline = sha(json.dumps(baseline_facts, separators=(', ', ': ')).encode())
query = """-- Metadata only. Existing bodies/ACLs remain pinned; only the two new,
-- separately pinned invalidation triggers are excluded from retained scopes.
WITH prior AS MATERIALIZED (
""" + old_query + """
), prior_map AS MATERIALIZED (
""" + map_query + """
), gathered AS (
 SELECT jsonb_build_object('map_base',prior.result->>'baseline_sha256',
  'profile_map',prior_map.result->>'sha256') facts,prior.result->>'coverage' coverage
 FROM prior CROSS JOIN prior_map
)
SELECT jsonb_build_object('format','selqiro-business-address-baseline-v1',
 'coverage',coverage,'facts',facts,
 'baseline_sha256',encode(sha256(convert_to(facts::text,'UTF8')),'hex')) AS result FROM gathered
"""
(HERE / 'baseline-query.sql').write_text(query + ';\n')
if sys.argv[1:] == ['--sources']:
    print(json.dumps({'baseline_sha256': baseline, 'baseline_query_sha256': sha((query + ';\n').encode())}))
    raise SystemExit(0)
if len(sys.argv) != 3:
    raise SystemExit('usage: build_release.py --sources | ACCEPTED_MAP_INSTALL_REPORT ISOLATED_NEW_CONTRACT')
report_path, native_path = map(Path, sys.argv[1:])
report, native = read_json(report_path), read_json(native_path)
spec = importlib.util.spec_from_file_location('accepted_map_receipts', PREVIOUS / 'sql_contract.py')
parser = importlib.util.module_from_spec(spec)
spec.loader.exec_module(parser)
assert report['stage'] == 'complete' and report['commit'] == ACCEPTED_COMMIT and report['push'] == 'verified'
assert report['database_apply_acknowledged'] is True and report['database_apply_count'] == 1
for key, stage in [('database_apply_result', 'applied'), ('database_verified', 'after')]:
    parser.parse_result(json.dumps([{'result': report[key]}]).encode(), stage)
assert native['catalog']['format'] == 'selqiro-business-address-point-catalog-v1'
assert native['catalog']['counts']['schemas'] == 1
assert native['catalog']['counts']['tables'] == 2
assert native['catalog']['counts']['functions'] == 8
assert len(native['catalog']['invalidation_triggers']) == 2
new_query = (HERE / 'new-catalog-query.sql').read_text().strip().removesuffix(';')
changes = (HERE / 'changes.sql').read_text()
release, contract = sha(changes.encode()), native['sha256']
settings = """SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL statement_timeout='20s';
SET LOCAL lock_timeout='3s';
SET LOCAL idle_in_transaction_session_timeout='25s';
"""
authority = """DO $address_authority$
DECLARE relation_name text;
BEGIN
 IF current_user<>'postgres' OR current_setting('server_version_num')::integer<>170006 THEN
  RAISE EXCEPTION 'BUSINESS_ADDRESS_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501'; END IF;
 FOREACH relation_name IN ARRAY ARRAY['auth.users','public.profiles','public.identities',
  'public.identity_profiles','public.business_accounts','public.business_members','public.user_blocks',
  'account_lifecycle_private.account_states','profile_location_private.profile_locations'] LOOP
  IF NOT coalesce(has_schema_privilege('postgres',split_part(relation_name,'.',1),'USAGE'),false)
   OR NOT coalesce(has_table_privilege('postgres',relation_name,'SELECT'),false)
   OR coalesce(row_security_active(relation_name::regclass),true) THEN
   RAISE EXCEPTION 'BUSINESS_ADDRESS_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501'; END IF;
 END LOOP;
 IF NOT has_function_privilege('postgres','public.get_store_by_slug(text)','EXECUTE')
  OR NOT has_function_privilege('postgres','public.save_my_profile_editor_v2(uuid,uuid,uuid,jsonb,jsonb)','EXECUTE')
  OR NOT has_function_privilege('postgres','profile_location_private.lock_owner(uuid,uuid)','EXECUTE') THEN
  RAISE EXCEPTION 'BUSINESS_ADDRESS_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501'; END IF;
END;
$address_authority$;
"""
baseline_guard = """DO $address_baseline$
DECLARE observed jsonb;
BEGIN
 SELECT q.result INTO observed FROM (
""" + query + """
 ) q;
 IF observed->>'coverage' IS DISTINCT FROM 'complete'
  OR observed->>'baseline_sha256' IS DISTINCT FROM """ + quoted(baseline) + """ THEN
  RAISE EXCEPTION 'BUSINESS_ADDRESS_BASELINE_MISMATCH' USING ERRCODE='55000'; END IF;
END;
$address_baseline$;
"""
presence = """EXISTS(SELECT 1 FROM pg_namespace WHERE nspname='profile_address_private')
 OR EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public'
  AND p.proname IN ('prepare_profile_address_point_v1','get_my_profile_editor_v3','save_my_profile_editor_v3','get_public_profile_location_v2'))
 OR EXISTS(SELECT 1 FROM pg_trigger WHERE tgname IN ('business_address_text_changed_v1','business_address_location_changed_v1') AND NOT tgisinternal)"""
absence_guard = 'DO $address_absence$\nBEGIN\n IF ' + presence + " THEN\n  RAISE EXCEPTION 'BUSINESS_ADDRESS_PARTIAL_OR_EXISTING_RELEASE' USING ERRCODE='55000';\n END IF;\nEND;\n$address_absence$;\n"
after_check = ' SELECT q.result INTO observed FROM (\n' + new_query + '\n ) q;\n IF observed->>\'sha256\' IS DISTINCT FROM ' + quoted(contract) + " THEN\n  RAISE EXCEPTION 'BUSINESS_ADDRESS_AFTER_MISMATCH' USING ERRCODE='55000';\n END IF;\n"
after_guard = 'DO $address_after$\nDECLARE observed jsonb;\nBEGIN\n' + after_check + 'END;\n$address_after$;\n'
before_guard = 'DO $address_before$\nDECLARE observed jsonb;\nBEGIN\n IF ' + presence + ' THEN\n' + after_check + ' END IF;\nEND;\n$address_before$;\n'
def receipt(stage, before=False):
    expected = ('CASE WHEN ' + presence + ' THEN ' + quoted(contract) + ' ELSE NULL END') if before else quoted(contract)
    return ("SELECT jsonb_build_object('format','selqiro-business-address-point-v1','stage'," + quoted(stage)
        + ",\n 'baseline_sha256'," + quoted(baseline) + ",\n 'release_sha256'," + quoted(release)
        + ",\n 'contract_sha256'," + expected + ",'no_user_rows_exported',true) AS result;\n")
preflight = '-- Read-only exact absence or installed state; unknown state stops.\nBEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;\n' + settings + authority + baseline_guard + before_guard + receipt('before', True) + 'ROLLBACK;\n'
apply = '-- At most one mutation; acknowledgement occurs only after COMMIT.\nBEGIN ISOLATION LEVEL READ COMMITTED;\n' + settings + authority + baseline_guard + absence_guard + changes + '\n' + baseline_guard + after_guard + 'COMMIT;\n\nBEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;\n' + settings + authority + baseline_guard + after_guard + receipt('applied') + 'ROLLBACK;\n'
verify = '-- Independent read-only verification; no mutation retry.\nBEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;\n' + settings + authority + baseline_guard + after_guard + receipt('after') + 'ROLLBACK;\n'
for name, value in [('preflight.sql',preflight),('apply.sql',apply),('verify.sql',verify),('execution-prerequisite.sql',authority)]:
    (HERE / name).write_text(value)
old_parser = (PREVIOUS / 'sql_contract.py').read_text()
new_parser = old_parser.replace('public profile map SQL receipts','business address point SQL receipts').replace(
    parser.BASELINE_SHA256,baseline).replace(parser.RELEASE_SHA256,release).replace(parser.CONTRACT_SHA256,contract).replace(
    'selqiro-public-profile-map-v1','selqiro-business-address-point-v1')
(HERE / 'sql_contract.py').write_text(new_parser)
expected = {'format':'selqiro-business-address-point-expected-contract-v1','baseline_sha256':baseline,
    'preserved_baseline_facts':baseline_facts,'release_sha256':release,'contract_sha256':contract,
    'accepted_report_sha256':sha(report_path.read_bytes()),'accepted_source_commit':ACCEPTED_COMMIT,
    'accepted_evidence_boundary':'Uploaded 2026-11-28 map installation receipt; no new live database observation.',
    'new_catalog':native['catalog'],'sql_sha256':{name:sha((HERE/name).read_bytes()) for name in [
    'baseline-query.sql','new-catalog-query.sql','changes.sql','preflight.sql','apply.sql','verify.sql',
    'execution-prerequisite.sql','sql_contract.py']}}
(HERE/'expected-contract.json').write_text(json.dumps(expected,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:expected[k] for k in ['baseline_sha256','release_sha256','contract_sha256','sql_sha256']},indent=2))
