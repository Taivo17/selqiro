"""Render one additive private advertising-draft release with exact metadata guards.

Run the native capture harness first. Existing owner/account/location definitions
must match retained accepted pins; only the new namespace is captured natively.
No hosted database is contacted by this builder.
"""
from pathlib import Path
import hashlib
import json

HERE = Path(__file__).resolve().parent
PARTS = ('00_schema.sql', '01_context.sql', '02_draft.sql', '03_media.sql', '04_cleanup.sql')
BASE = 'ca488b7b37bb7d4e1ad4b68bd37ddebd3853b0d8'


def read(name):
    return (HERE / name).read_text()


def sha(value):
    return hashlib.sha256(value.encode()).hexdigest()


def quote(value):
    return "'" + value.replace("'", "''") + "'"


def build_catalog():
    dependency = read('dependency-query.sql').strip().removesuffix(';')
    private = read('new-catalog-query.sql').strip().removesuffix(';')
    query = ('-- Exact retained dependencies and the entire additive private draft surface.\n'
             'WITH dependencies AS (\n' + dependency + '\n), advertising AS (\n' + private
             + "\n) SELECT jsonb_build_object('dependencies',dependencies.result,'advertising',advertising.result) AS result FROM dependencies,advertising;\n")
    (HERE / 'catalog-query.sql').write_text(query)


def build():
    build_catalog()
    pins = json.loads(read('catalog-pins.json'))
    before, after = pins['baseline_sha256'], pins['installed_sha256']
    for digest in (before, after):
        if len(digest) != 64 or any(c not in '0123456789abcdef' for c in digest):
            raise ValueError('ADVERTISING_DRAFTS_CATALOG_PIN_INVALID')
    catalog = read('catalog-query.sql').strip().removesuffix(';')
    observation = ('WITH catalog AS (\n' + catalog
                   + "\n) SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') AS digest FROM catalog")
    settings = """SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL statement_timeout='25s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='30s';
"""
    authority = read('execution-prerequisite.sql')

    def guard(digest, message):
        return ("DO $advertising_drafts_guard$ DECLARE observed text; BEGIN\n SELECT digest INTO observed FROM (\n"
                + observation + '\n) q;\n IF observed IS DISTINCT FROM ' + quote(digest)
                + ' THEN RAISE EXCEPTION ' + quote(message) + " USING ERRCODE='55000'; END IF;\nEND; $advertising_drafts_guard$;\n")

    def receipt(stage):
        return ('WITH observed AS (\n' + observation + '\n), state AS (SELECT digest,CASE WHEN digest='
                + quote(before) + " THEN 'before' WHEN digest=" + quote(after)
                + " THEN 'after' ELSE 'unknown' END AS state FROM observed)\n"
                + "SELECT jsonb_build_object('format','selqiro-profile-news-release-v1',\n"
                + " 'run_nonce','__RUN_NONCE__','stage'," + quote(stage) + ",'state',state,\n"
                + " 'recognized',state IN('before','after'),'news_verified',state='after','authority_verified',state='after',\n"
                + " 'read_only'," + ('false' if stage == 'apply' else 'true')
                + ",'baseline_sha256'," + quote(before)
                + ",\n 'installed_sha256',CASE WHEN state='before' THEN NULL ELSE digest END) AS result FROM state;\n")

    changes = ('-- Additive private server drafts and a restrictive Storage prefix policy.\n'
               '-- No campaign activation, payment, Energy change, provider purchase or user-data backfill.\n'
               + '\n'.join(read(name) for name in PARTS))
    (HERE / 'changes.sql').write_text(changes)
    for stage in ('preflight', 'verify'):
        (HERE / (stage + '.sql')).write_text('BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;\n'
                                            + settings + authority + receipt(stage) + 'ROLLBACK;\n')
    locks = """DO $advertising_drafts_lock$ BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-drafts-v1',0));
END; $advertising_drafts_lock$;
LOCK TABLE storage.objects IN SHARE ROW EXCLUSIVE MODE;
DO $advertising_drafts_bucket$ BEGIN
 PERFORM 1 FROM storage.buckets WHERE id='listing-publication-private' FOR SHARE;
END; $advertising_drafts_bucket$;
"""
    apply = ('BEGIN ISOLATION LEVEL READ COMMITTED;\n' + settings + authority + locks
             + guard(before, 'ADVERTISING_DRAFTS_BASELINE_CHANGED') + changes + '\n'
             + guard(after, 'ADVERTISING_DRAFTS_VERIFICATION_FAILED'))
    apply += "NOTIFY pgrst,'reload schema';\nCOMMIT;\n\n-- ACK only after commit; the installer still performs a separate readback.\n"
    apply += ('BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;\n' + settings + authority
              + guard(after, 'ADVERTISING_DRAFTS_VERIFICATION_FAILED') + receipt('apply') + 'ROLLBACK;\n')
    (HERE / 'apply.sql').write_text(apply)
    inputs = (*PARTS, 'dependency-contract.json', 'dependency-query.sql', 'new-catalog-query.sql',
              'catalog-query.sql', 'execution-prerequisite.sql', 'changes.sql', 'catalog-pins.json',
              'before-catalog.json', 'after-catalog.json')
    contract = {
        'format': 'selqiro-profile-news-release-contract-v1',
        'baseline_sha256': before, 'installed_sha256': after, 'source_base_commit': BASE,
        'sql_sha256': {name: sha(read(name)) for name in ('preflight.sql', 'apply.sql', 'verify.sql')},
        'source_sha256': {name: sha(read(name)) for name in inputs},
        'retained_source_sha256': pins['retained_source_sha256'],
        'receipt_keys': ['format', 'run_nonce', 'stage', 'state', 'recognized', 'news_verified',
                         'authority_verified', 'read_only', 'baseline_sha256', 'installed_sha256'],
        'new_provider_resources': False, 'installer_deletes_user_content': False,
        'public_advertising': 'closed', 'paid_activation': 'closed',
        'private_storage_bucket': 'listing-publication-private',
        'catalog_source': 'Accepted profile-location/Auth definition pins and verified discovery-center DDL, independently matched in isolated PostgreSQL 17.6; complete additive schema, functions, grants and Storage policy captured natively. Hosted metadata is checked before any write.',
        'application_reads_use': 'Server verifies the caller through Auth.getUser, then scoped service RPCs recheck account and active-profile ownership. No browser direct private-table or Storage namespace access.',
        'historical_receipt_field': 'news_verified means the entire private advertising installation matches its sealed catalog; retained receipt parser is unchanged.',
    }
    (HERE / 'expected-contract.json').write_text(json.dumps(contract, indent=2) + '\n')
    for stage in ('preflight', 'apply', 'verify'):
        text = read(stage + '.sql')
        if text.count('__RUN_NONCE__') != 1 or len(text.encode()) > 2 * 1024 * 1024:
            raise ValueError('ADVERTISING_DRAFTS_SQL_ENVELOPE_INVALID')
    print(json.dumps({key: contract[key] for key in ('format', 'baseline_sha256', 'installed_sha256')}))


if __name__ == '__main__':
    import sys
    build_catalog() if sys.argv[1:] == ['--catalog-only'] else build()
