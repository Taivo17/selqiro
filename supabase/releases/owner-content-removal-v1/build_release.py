"""Assemble exact catalog gates and one transaction from reviewed modules."""
from pathlib import Path
import hashlib
import json

HERE = Path(__file__).resolve().parent
PARTS = ('01-state.sql', '02-service.sql', '03-horse.sql', '04-job.sql', '05-rpc.sql', '06-legacy.sql')
read = lambda name: (HERE / name).read_text()
sha = lambda value: hashlib.sha256(value.encode()).hexdigest()
q = lambda value: "'" + value.replace("'", "''") + "'"


def build():
    pins = json.loads(read('catalog-pins.json'))
    before, after = pins['baseline_sha256'], pins['installed_sha256']
    for digest in (before, after):
        if len(digest) != 64 or any(c not in '0123456789abcdef' for c in digest):
            raise ValueError('CATALOG_PIN_INVALID')
    catalog = read('catalog-query.sql').strip().removesuffix(';')
    observation = "WITH catalog AS (\n" + catalog + "\n) SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') AS digest FROM catalog"
    settings = """SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL statement_timeout='25s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='30s';
"""
    authority = """DO $owner_removal_authority$
BEGIN
 IF current_user<>'postgres' OR NOT has_database_privilege(current_user,current_database(),'CREATE')
  OR NOT has_schema_privilege(current_user,'public','CREATE') THEN
  RAISE EXCEPTION 'OWNER_REMOVAL_INSTALLER_AUTHORITY_REQUIRED' USING ERRCODE='42501'; END IF;
END;
$owner_removal_authority$;
"""
    (HERE / 'execution-prerequisite.sql').write_text(authority)

    def guard(digest):
        return "DO $owner_removal_guard$ DECLARE observed text; BEGIN\n SELECT digest INTO observed FROM (\n" + observation + "\n) q;\n IF observed IS DISTINCT FROM " + q(digest) + " THEN RAISE EXCEPTION 'OWNER_REMOVAL_CATALOG_CHANGED' USING ERRCODE='55000'; END IF;\nEND; $owner_removal_guard$;\n"

    def receipt(stage):
        return "WITH observed AS (\n" + observation + "\n), state AS (SELECT digest,CASE WHEN digest=" + q(before) + " THEN 'before' WHEN digest=" + q(after) + " THEN 'after' ELSE 'unknown' END AS state FROM observed)\nSELECT jsonb_build_object('format','selqiro-owner-content-removal-release-v1',\n 'run_nonce','__RUN_NONCE__','stage'," + q(stage) + ",'state',state,\n 'recognized',state IN('before','after'),'removal_verified',state='after','authority_verified',state='after',\n 'read_only'," + ('false' if stage == 'apply' else 'true') + ",'baseline_sha256'," + q(before) + ",\n 'installed_sha256',CASE WHEN state='before' THEN NULL ELSE digest END) AS result FROM state;\n"

    changes = '-- Generated only from the reviewed modules. No user content is removed during installation.\n' + '\n'.join(read(name) for name in PARTS)
    (HERE / 'changes.sql').write_text(changes)
    for stage in ('preflight', 'verify'):
        (HERE / (stage + '.sql')).write_text('BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;\n' + settings + authority + receipt(stage) + 'ROLLBACK;\n')
    locks = """DO $owner_removal_lock$ BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-owner-content-removal-release-v1',0));
END; $owner_removal_lock$;
LOCK TABLE public.services,public.service_images,public.service_store_categories,
 service_publication_private.commands,service_publication_private.activity,
 public.horse_offers,public.horse_offer_images,horse_publication_private.commands,
public.horse_offer_publication_events,public.jobs,jobs_private.requests,
public.listings,public.listing_images IN SHARE ROW EXCLUSIVE MODE;
"""
    apply = 'BEGIN ISOLATION LEVEL READ COMMITTED;\n' + settings + authority + locks + guard(before) + changes + '\n' + guard(after)
    apply += "NOTIFY pgrst,'reload schema';\nCOMMIT;\n\n-- ACK only after commit; the runner still requires its separate readback.\n"
    apply += 'BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;\n' + settings + authority + guard(after) + receipt('apply') + 'ROLLBACK;\n'
    (HERE / 'apply.sql').write_text(apply)
    contract = {'format': 'selqiro-owner-content-removal-release-contract-v1', 'baseline_sha256': before,
        'installed_sha256': after, 'source_base_commit': 'a95f83b1c5ec3c902c53212fd9023d1c9dd6fb26',
        'sql_sha256': {name: sha(read(name)) for name in (*PARTS, 'catalog-query.sql', 'execution-prerequisite.sql',
            'changes.sql', 'preflight.sql', 'apply.sql', 'verify.sql')},
        'receipt_keys': ['format', 'run_nonce', 'stage', 'state', 'recognized', 'removal_verified',
            'authority_verified', 'read_only', 'baseline_sha256', 'installed_sha256'],
        'new_provider_resources': False, 'installer_deletes_user_content': False,
        'catalog_source': 'Exact retained application SQL in an isolated PostgreSQL 17.6 fixture; hosted metadata is independently checked before any write.'}
    (HERE / 'expected-contract.json').write_text(json.dumps(contract, indent=2) + '\n')
    print(json.dumps({key: contract[key] for key in ('format', 'baseline_sha256', 'installed_sha256')}))


if __name__ == '__main__':
    build()
