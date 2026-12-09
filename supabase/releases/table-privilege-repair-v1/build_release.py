"""Deterministic SQL and receipt contract generation. No connection or executor.

Actual reviewed ACL tuples and policy/column fingerprints come from contract.json.
Only the expressly authorized four privilege types can be removed; the generator
also validates that every after ACL is exactly that set subtraction.
"""
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SOURCES = ('contract.json', 'guards.sql', 'repair.sql', 'catalog-query.sql',
           'fingerprints-query.sql', 'sql_contract.py.in', 'build_release.py')
source_hashes = {name: hashlib.sha256((ROOT / name).read_bytes()).hexdigest()
                 for name in SOURCES}
base = hashlib.sha256(json.dumps(source_hashes, sort_keys=True, separators=(',', ':')).encode()).hexdigest()
contract = json.loads((ROOT / 'contract.json').read_text())
assert contract['format'] == 'selqiro-table-privilege-repair-contract-v1'
assert contract['provider_managed_defaults'] == 'unchanged'
assert contract['source_commit'] == 'daca1d1c7282481e0cb4ea0e508758500395f776'
assert {r['name'] for r in contract['relations']} == {'public.listings','public.listing_images','public.user_blocks'}
assert {(d['owner'],d['namespace'],d['type']) for d in contract['defaults']} == {
    ('postgres','public','r'),('supabase_admin','public','r')}
assert contract['global_defaults_must_be_absent'] == ['postgres','supabase_admin']
assert contract['removed_grantees'] == ['anon','authenticated']
assert contract['removed_privileges'] == ['TRUNCATE','TRIGGER','REFERENCES','MAINTAIN']

def removed(grant):
    return (grant['grantee'] in contract['removed_grantees'] and
            grant['privilege'] in contract['removed_privileges'])

removed_counts = {'tables':0,'postgres_defaults':0}
for row in contract['relations'] + contract['defaults']:
    editable = 'name' in row or row['owner'] == 'postgres'
    intended = [grant for grant in row['before_acl'] if not (editable and removed(grant))]
    assert row['after_acl'] == intended
    key = 'tables' if 'name' in row else 'postgres_defaults'
    removed_counts[key] += len(row['before_acl']) - len(row['after_acl'])
assert removed_counts == {'tables':20,'postgres_defaults':8}

literal = "'" + json.dumps(contract, ensure_ascii=False, separators=(',', ':')).replace("'", "''") + "'::jsonb"
guard = (ROOT / 'guards.sql').read_text().replace('__CONTRACT__', literal)
catalog = (ROOT / 'catalog-query.sql').read_text().strip().removesuffix(';')
fingerprints = (ROOT / 'fingerprints-query.sql').read_text().replace('__CATALOG__', catalog).strip().removesuffix(';')

# public is included after pg_catalog so pg_get_expr uses the same canonical
# names as the accepted catalog report. Both public/extensions schema ACLs are
# pinned; all executable guard functions use pg_catalog or explicit schemas.
prefix = """SET LOCAL search_path=pg_catalog,public,extensions,pg_temp;
SET LOCAL lock_timeout='2s';
SET LOCAL statement_timeout='15s';
SET LOCAL idle_in_transaction_session_timeout='20s';
SET LOCAL transaction_timeout='45s';
SET LOCAL TimeZone='UTC';
SET LOCAL selqiro_privilege_repair.run_nonce='__SELQIRO_QUERY_NONCE__';
DO $nonce$ BEGIN
 IF current_setting('selqiro_privilege_repair.run_nonce') !~ '^[0-9a-f]{32}$' THEN
  RAISE EXCEPTION 'table_privilege_repair_unbound_nonce'; END IF;
END $nonce$;
"""

def receipt(stage, source, run_nonce="current_setting('selqiro_privilege_repair.run_nonce')"):
    state = "current_setting('selqiro_privilege_repair.state')" if stage == 'preflight' else "'after'"
    return f"""SELECT jsonb_build_object(
 'format','selqiro-table-privilege-repair-v1','stage','{stage}',
 'state',{state},'recognized',true,
 'read_only',{'false' if stage == 'apply' else 'true'},'context_verified',true,'authority_verified',true,
 'base_fingerprint','{base}','target_fingerprint',f.target_fingerprint,
 'authority_fingerprint',f.authority_fingerprint,
 'account_rows_read',false,'account_rows_exported',false,
 'apply_committed',{'true' if stage == 'apply' else 'false'},'run_nonce',{run_nonce},
 'provider_managed_defaults','unchanged'
) AS result FROM ({source}) f;\n"""

before = """DO $before$ BEGIN
 IF current_setting('selqiro_privilege_repair.state')<>'before' THEN
  RAISE EXCEPTION 'table_privilege_repair_apply_requires_before'; END IF;
 IF NOT pg_try_advisory_xact_lock(20261209,9915) THEN
  RAISE EXCEPTION 'table_privilege_repair_apply_busy' USING ERRCODE='55P03'; END IF;
END $before$;
-- Fail promptly if these three tables are busy. Prevent concurrent table DDL
-- while binding and checking this short atomic privilege-only transaction.
LOCK TABLE public.listing_images,public.listings,public.user_blocks IN ACCESS EXCLUSIVE MODE;
"""
after = """DO $after$ BEGIN
 IF current_setting('selqiro_privilege_repair.state')<>'after' THEN
  RAISE EXCEPTION 'table_privilege_repair_after_missing'; END IF;
END $after$;
"""
bind = """DO $bound$ BEGIN
 IF '__SELQIRO_AUTHORITY_FINGERPRINT__' IS DISTINCT FROM (SELECT authority_fingerprint FROM pg_temp.privilege_repair_before)
  OR '__SELQIRO_TARGET_FINGERPRINT__' IS DISTINCT FROM (SELECT target_fingerprint FROM pg_temp.privilege_repair_before) THEN
  RAISE EXCEPTION 'table_privilege_repair_catalog_changed_before_apply'; END IF;
END $bound$;
"""
preserved = """DO $preserved$ BEGIN
 IF (SELECT authority_fingerprint FROM pg_temp.privilege_repair_after) IS DISTINCT FROM
    (SELECT authority_fingerprint FROM pg_temp.privilege_repair_before) THEN
  RAISE EXCEPTION 'table_privilege_repair_unrelated_metadata_changed'; END IF;
 IF (SELECT target_fingerprint FROM pg_temp.privilege_repair_after) IS NOT DISTINCT FROM
    (SELECT target_fingerprint FROM pg_temp.privilege_repair_before) THEN
  RAISE EXCEPTION 'table_privilege_repair_expected_metadata_change_missing'; END IF;
END $preserved$;
"""
(ROOT / 'preflight.sql').write_text('BEGIN READ ONLY;\n' + prefix + guard + receipt('preflight', fingerprints) + 'COMMIT;\n')
(ROOT / 'verify.sql').write_text('BEGIN READ ONLY;\n' + prefix + guard + after + receipt('verify', fingerprints) + 'COMMIT;\n')
(ROOT / 'apply.sql').write_text('BEGIN;\n' + prefix + guard + before + guard +
    'CREATE TEMP TABLE privilege_repair_before ON COMMIT DROP AS ' + fingerprints + ';\n' + bind +
    (ROOT / 'repair.sql').read_text() + guard + after +
    "CREATE TEMP TABLE privilege_repair_after ON COMMIT DROP AS SELECT f.*,current_setting('selqiro_privilege_repair.run_nonce') run_nonce FROM (" + fingerprints + ') f;\n' + preserved +
    'DO $receipt$ DECLARE value jsonb; BEGIN SELECT result INTO value FROM (' +
    receipt('apply', 'SELECT target_fingerprint,authority_fingerprint,run_nonce FROM pg_temp.privilege_repair_after', 'f.run_nonce').strip().removesuffix(';') +
    ") r; PERFORM set_config('selqiro_privilege_repair.committed_receipt',value::text,false); END $receipt$;\n" +
    '-- A success receipt is emitted only after commit; a lost response needs readback.\nCOMMIT;\n' +
    "SELECT current_setting('selqiro_privilege_repair.committed_receipt')::jsonb AS result;\n")
(ROOT / 'sql_contract.py').write_text((ROOT / 'sql_contract.py.in').read_text().replace('__BASE_FINGERPRINT__', base))
errors = sorted(set(re.findall(r"RAISE EXCEPTION '(table_privilege_repair_[a-z_]+)'", guard+prefix+before+after+bind+preserved)))
(ROOT / 'fingerprints.json').write_text(json.dumps({
    'format':'selqiro-table-privilege-repair-build-v1','base_fingerprint':base,
    'source_hashes':source_hashes,'removed_acl_tuples':removed_counts,
    'guard_sqlstate':{name:('55P03' if name.endswith('_apply_busy') else 'P0001') for name in errors},
},indent=2)+'\n')
print('Generated sealed table privilege preflight, apply, independent verify and receipt parser.')
