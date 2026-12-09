"""Compose sealed metadata-only SQL guards and the one-function repair.

No database connection, credential access, storage operation or executor.
Generated outputs are deterministic and bind these exact input bytes.
"""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SOURCES = ('contract.json', 'guards.sql', 'profile-marketplace-v2.sql',
           'catalog-query.sql', 'fingerprints-query.sql', 'sql_contract.py.in',
           'build_release.py')
source_hashes = {name: hashlib.sha256((ROOT / name).read_bytes()).hexdigest()
                 for name in SOURCES}
base = hashlib.sha256(json.dumps(source_hashes, sort_keys=True, separators=(',', ':')).encode()).hexdigest()
contract = json.loads((ROOT / 'contract.json').read_text())
replacements = {
    '__TARGET_SIGNATURE__': contract['signature'],
    '__BEFORE_DEFINITION__': contract['before_definition_sha256'],
    '__AFTER_DEFINITION__': contract['after_definition_sha256'],
    '__BEFORE_BODY__': contract['before_body_sha256'],
    '__AFTER_BODY__': contract['after_body_sha256'],
    '__MEDIA_HELPERS__': "'" + json.dumps(contract['unchanged_media_helpers'], separators=(',', ':')).replace("'", "''") + "'::jsonb",
}


def substitute(value):
    for token, replacement in replacements.items():
        value = value.replace(token, replacement)
    return value


guard = substitute((ROOT / 'guards.sql').read_text())
catalog = (ROOT / 'catalog-query.sql').read_text().strip().removesuffix(';')
fingerprints = substitute((ROOT / 'fingerprints-query.sql').read_text()).replace('__CATALOG__', catalog).strip().removesuffix(';')
prefix = """SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL lock_timeout='2s';
SET LOCAL statement_timeout='15s';
SET LOCAL idle_in_transaction_session_timeout='20s';
SET LOCAL transaction_timeout='45s';
SET LOCAL TimeZone='UTC';
SET LOCAL selqiro_profile_reliability.run_nonce='__SELQIRO_QUERY_NONCE__';
DO $nonce$ BEGIN
 IF current_setting('selqiro_profile_reliability.run_nonce') !~ '^[0-9a-f]{32}$' THEN
  RAISE EXCEPTION 'public_profile_reliability_unbound_nonce'; END IF;
END $nonce$;
"""
state = "CASE WHEN encode(sha256(convert_to(pg_get_functiondef('__TARGET_SIGNATURE__'::regprocedure),'UTF8')),'hex')='__AFTER_DEFINITION__' THEN 'after' ELSE 'before' END"
state = substitute(state)


def receipt(stage, source, run_nonce="current_setting('selqiro_profile_reliability.run_nonce')"):
    return f"""SELECT jsonb_build_object(
 'format','selqiro-public-profile-marketplace-reliability-v1','stage','{stage}',
 'state',{state if stage == 'preflight' else "'after'"},'recognized',true,
 'read_only',true,'context_verified',true,'authority_verified',true,
 'base_fingerprint','{base}','target_fingerprint',f.target_fingerprint,
 'authority_fingerprint',f.authority_fingerprint,
 'account_rows_read',false,'account_rows_exported',false,
 'apply_committed',{'true' if stage == 'apply' else 'false'},'run_nonce',{run_nonce}
) AS result FROM ({source}) f;\n"""


before = substitute("""DO $before$ BEGIN
 IF encode(sha256(convert_to(pg_get_functiondef('__TARGET_SIGNATURE__'::regprocedure),'UTF8')),'hex')<>'__BEFORE_DEFINITION__' THEN
  RAISE EXCEPTION 'public_profile_reliability_apply_requires_before'; END IF;
 IF NOT pg_try_advisory_xact_lock(20261209,9914) THEN
  RAISE EXCEPTION 'public_profile_reliability_apply_busy' USING ERRCODE='55P03'; END IF;
END $before$;
""")
after = substitute("""DO $after$ BEGIN
 IF encode(sha256(convert_to(pg_get_functiondef('__TARGET_SIGNATURE__'::regprocedure),'UTF8')),'hex')<>'__AFTER_DEFINITION__' THEN
  RAISE EXCEPTION 'public_profile_reliability_after_missing'; END IF;
END $after$;
""")
bind = """DO $bound$ BEGIN
 IF '__SELQIRO_AUTHORITY_FINGERPRINT__' IS DISTINCT FROM (SELECT authority_fingerprint FROM pg_temp.profile_reliability_before)
  OR '__SELQIRO_TARGET_FINGERPRINT__' IS DISTINCT FROM (SELECT target_fingerprint FROM pg_temp.profile_reliability_before) THEN
  RAISE EXCEPTION 'public_profile_reliability_catalog_changed_before_apply'; END IF;
END $bound$;
"""
preserved = """DO $preserved$ BEGIN
 IF (SELECT authority_fingerprint FROM pg_temp.profile_reliability_after) IS DISTINCT FROM
    (SELECT authority_fingerprint FROM pg_temp.profile_reliability_before) THEN
  RAISE EXCEPTION 'public_profile_reliability_unrelated_metadata_changed'; END IF;
END $preserved$;
"""
(ROOT / 'preflight.sql').write_text('BEGIN READ ONLY;\n' + prefix + guard + receipt('preflight', fingerprints) + 'COMMIT;\n')
(ROOT / 'verify.sql').write_text('BEGIN READ ONLY;\n' + prefix + guard + after + receipt('verify', fingerprints) + 'COMMIT;\n')
(ROOT / 'apply.sql').write_text('BEGIN;\n' + prefix + guard + before +
    'CREATE TEMP TABLE profile_reliability_before ON COMMIT DROP AS ' + fingerprints + ';\n' + bind +
    (ROOT / 'profile-marketplace-v2.sql').read_text() + guard + after +
    "CREATE TEMP TABLE profile_reliability_after ON COMMIT DROP AS SELECT f.*,current_setting('selqiro_profile_reliability.run_nonce') run_nonce FROM (" + fingerprints + ') f;\n' + preserved +
    'DO $receipt$ DECLARE value jsonb; BEGIN SELECT result INTO value FROM (' +
    receipt('apply', 'SELECT target_fingerprint,authority_fingerprint,run_nonce FROM pg_temp.profile_reliability_after', 'f.run_nonce').strip().removesuffix(';') +
    ") r; PERFORM set_config('selqiro_profile_reliability.committed_receipt',value::text,false); END $receipt$;\n" +
    '-- Emit success only after commit; a lost response requires independent readback.\nCOMMIT;\n' +
    "SELECT current_setting('selqiro_profile_reliability.committed_receipt')::jsonb AS result;\n")
(ROOT / 'sql_contract.py').write_text((ROOT / 'sql_contract.py.in').read_text().replace('__BASE_FINGERPRINT__', base))
(ROOT / 'fingerprints.json').write_text(json.dumps({
    'format': 'selqiro-public-profile-marketplace-reliability-build-v1',
    'base_fingerprint': base, 'source_hashes': source_hashes,
}, indent=2) + '\n')
print('Generated sealed public profile preflight/apply/verify and receipt parser.')
