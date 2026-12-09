"""Compose sealed SQL wrappers/receipt parser. No database or application access."""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sources = ('contract.json','guards.sql','execution-prerequisite.sql','changes.sql',
           'assert-installed.sql','inventory-query.sql','fingerprints-query.sql',
           'sql_contract.py.in','build_release.py')
source_hashes = {name: hashlib.sha256((ROOT / name).read_bytes()).hexdigest() for name in sources}
base = hashlib.sha256(json.dumps(source_hashes,sort_keys=True,separators=(',',':')).encode()).hexdigest()
contract = json.loads((ROOT / 'contract.json').read_text())
guard = (ROOT / 'guards.sql').read_text()
for name in ['managed','retired']:
    raw = json.dumps(contract[name + '_functions'],separators=(',',':')).replace("'","''")
    guard = guard.replace('__' + name.upper() + '__',"'" + raw + "'::jsonb")
prefix = "SET LOCAL search_path=pg_catalog,pg_temp;\nSET LOCAL lock_timeout='2s';\nSET LOCAL statement_timeout='15s';\n"
nonce = """SET LOCAL selqiro_retirement.run_nonce='__SELQIRO_QUERY_NONCE__';
DO $nonce$ BEGIN
 IF current_setting('selqiro_retirement.run_nonce') !~ '^[0-9a-f]{32}$' THEN
  RAISE EXCEPTION 'legacy_retirement_unbound_nonce'; END IF;
END $nonce$;
"""
inventory = (ROOT / 'inventory-query.sql').read_text().strip().removesuffix(';')
fingerprints = (ROOT / 'fingerprints-query.sql').read_text().replace('__CATALOG__',inventory).strip().removesuffix(';')
installed = (ROOT / 'assert-installed.sql').read_text()
optional_installed = installed.replace('BEGIN\n',"BEGIN\n IF NOT EXISTS(SELECT 1 FROM pg_policy WHERE polrelid='public.messages'::regclass AND polname='legacy_browser_retired_v1') THEN RETURN; END IF;\n",1)
authority = (ROOT / 'execution-prerequisite.sql').read_text()
state = "CASE WHEN EXISTS(SELECT 1 FROM pg_policy WHERE polrelid='public.messages'::regclass AND polname='legacy_browser_retired_v1') THEN 'after' ELSE 'before' END"
def receipt(stage, source, run_nonce="current_setting('selqiro_retirement.run_nonce')"):
    return f"""SELECT jsonb_build_object(
 'format','selqiro-legacy-v1-retirement-v1','stage','{stage}',
 'state',{state if stage == 'preflight' else "'after'"},'recognized',true,
 'read_only',true,'context_verified',true,'authority_verified',true,
 'base_fingerprint','{base}','target_fingerprint',f.target_fingerprint,
 'authority_fingerprint',f.authority_fingerprint,
 'account_rows_read',false,'account_rows_exported',false,
 'apply_committed',{'true' if stage == 'apply' else 'false'},'run_nonce',{run_nonce}
) AS result FROM ({source}) f;\n"""
(ROOT / 'inventory.sql').write_text('BEGIN READ ONLY;\n' + prefix + inventory + ';\nCOMMIT;\n')
(ROOT / 'preflight.sql').write_text('BEGIN READ ONLY;\n' + prefix + nonce + authority + guard + optional_installed + receipt('preflight',fingerprints) + 'COMMIT;\n')
(ROOT / 'verify.sql').write_text('BEGIN READ ONLY;\n' + prefix + nonce + authority + guard + installed + receipt('verify',fingerprints) + 'COMMIT;\n')
locks = 'LOCK TABLE public.messages,public.conversations,public.conversation_participants,storage.objects,storage.buckets IN SHARE ROW EXCLUSIVE MODE;\n'
bind = """DO $bound$ BEGIN
 IF '__SELQIRO_AUTHORITY_FINGERPRINT__' IS DISTINCT FROM (SELECT authority_fingerprint FROM retirement_before)
 OR '__SELQIRO_TARGET_FINGERPRINT__' IS DISTINCT FROM (SELECT target_fingerprint FROM retirement_before) THEN
  RAISE EXCEPTION 'legacy_retirement_catalog_changed_before_apply'; END IF;
END $bound$;
"""
preserved = """DO $preserved$ BEGIN
 IF (SELECT authority_fingerprint FROM retirement_after) IS DISTINCT FROM
    (SELECT authority_fingerprint FROM retirement_before) THEN
  RAISE EXCEPTION 'legacy_retirement_unrelated_metadata_changed'; END IF;
END $preserved$;
"""
(ROOT / 'apply.sql').write_text('BEGIN;\n' + prefix + nonce + authority + locks + guard + optional_installed +
 'CREATE TEMP TABLE retirement_before ON COMMIT DROP AS '+ fingerprints + ';\n' + bind +
 (ROOT / 'changes.sql').read_text() + guard + installed +
 'CREATE TEMP TABLE retirement_after ON COMMIT DROP AS SELECT f.*,current_setting(\'selqiro_retirement.run_nonce\') run_nonce FROM ('+ fingerprints + ') f;\n'+ preserved +
 "DO $receipt$ DECLARE value jsonb; BEGIN SELECT result INTO value FROM ("+receipt('apply','SELECT target_fingerprint,authority_fingerprint,run_nonce FROM pg_temp.retirement_after','f.run_nonce').strip().removesuffix(';')+") r; PERFORM set_config('selqiro_retirement.committed_receipt',value::text,false); END $receipt$;\n"+
 '-- No success receipt is emitted before COMMIT. A lost response requires independent readback.\nCOMMIT;\n'+
 "SELECT current_setting('selqiro_retirement.committed_receipt')::jsonb AS result;\n")
(ROOT / 'sql_contract.py').write_text((ROOT / 'sql_contract.py.in').read_text().replace('__BASE_FINGERPRINT__',base))
(ROOT / 'fingerprints.json').write_text(json.dumps({'format':'selqiro-legacy-v1-retirement-build-v1','base_fingerprint':base,'source_hashes':source_hashes},indent=2)+'\n')
print('Generated sealed inventory/preflight/apply/verify SQL and receipt parser.')
