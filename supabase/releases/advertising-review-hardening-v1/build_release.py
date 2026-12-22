"""Seal terminal advertising conflicts from isolated PostgreSQL catalog evidence.

No hosted database, provider, credentials or advertiser content is accessed.
Only the native capture may regenerate the reviewed definitions and catalogs.
"""
from pathlib import Path
import hashlib
import json

HERE = Path(__file__).resolve().parent
OLD = HERE.parent / 'advertising-link-safety-v1'
BASE = 'fb7d78a9ca809661063f0ed7e4cf33693ad234c9'


def read(name):
    return (HERE / name).read_text()


def sha(value):
    return hashlib.sha256(value.encode()).hexdigest()


def quote(value):
    return "'" + value.replace("'", "''") + "'"


def build():
    pins = json.loads(read('catalog-pins.json'))
    before, after = pins['baseline_sha256'], pins['installed_sha256']
    old_contract = json.loads((OLD / 'expected-contract.json').read_text())
    if (pins['source_base_commit'] != BASE or before != old_contract['installed_sha256']
            or pins['retained_catalog_sha256'] != before or before == after):
        raise ValueError('ADVERTISING_REVIEW_HARDENING_BASELINE_INVALID')
    if json.loads(read('before-catalog.json')) != json.loads((OLD / 'after-catalog.json').read_text()):
        raise ValueError('ADVERTISING_REVIEW_HARDENING_RETAINED_CATALOG_CHANGED')
    for digest in (before, after):
        if len(digest) != 64 or any(c not in '0123456789abcdef' for c in digest):
            raise ValueError('ADVERTISING_REVIEW_HARDENING_CATALOG_PIN_INVALID')
    for path, digest in pins['retained_source_sha256'].items():
        if sha((HERE.parents[2] / path).read_text()) != digest:
            raise ValueError('ADVERTISING_REVIEW_HARDENING_RETAINED_SOURCE_CHANGED:' + path)
    inventory = json.loads(read('function-replacements.json'))
    if (len(inventory) != 14 or sum(item['conflict_sites'] for item in inventory) != 22
            or sorted(item['signature'] for item in inventory) != pins['changed_functions']
            or any(item['from_sqlstate'] != '40001' or item['to_sqlstate'] != 'PT409' for item in inventory)
            or read('changes.sql') != read('00_terminal_conflicts.sql')):
        raise ValueError('ADVERTISING_REVIEW_HARDENING_CHANGE_SCOPE_INVALID')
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
        return ("DO $advertising_review_hardening_guard$ DECLARE observed text; BEGIN\n SELECT digest INTO observed FROM (\n"
                + observation + '\n) q;\n IF observed IS DISTINCT FROM ' + quote(digest)
                + ' THEN RAISE EXCEPTION ' + quote(message) + " USING ERRCODE='55000'; END IF;\nEND; $advertising_review_hardening_guard$;\n")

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

    for stage in ('preflight', 'verify'):
        (HERE / (stage + '.sql')).write_text('BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;\n'
                                            + settings + authority + receipt(stage) + 'ROLLBACK;\n')
    locks = """DO $advertising_review_hardening_lock$ BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-drafts-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-review-decision-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-review-ai-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-mobile-image-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-link-safety-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-review-hardening-v1',0));
END; $advertising_review_hardening_lock$;
"""
    apply = ('BEGIN ISOLATION LEVEL READ COMMITTED;\n' + settings + authority + locks
             + guard(before, 'ADVERTISING_REVIEW_HARDENING_BASELINE_CHANGED') + read('changes.sql') + '\n'
             + guard(after, 'ADVERTISING_REVIEW_HARDENING_VERIFICATION_FAILED'))
    apply += "COMMIT;\n\n-- ACK only after commit; the installer requires independent catalog readback.\n"
    apply += ('BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;\n' + settings + authority
              + guard(after, 'ADVERTISING_REVIEW_HARDENING_VERIFICATION_FAILED') + receipt('apply') + 'ROLLBACK;\n')
    (HERE / 'apply.sql').write_text(apply)
    inputs = ('catalog-query.sql', 'execution-prerequisite.sql', 'changes.sql', 'catalog-pins.json',
              'before-catalog.json', 'after-catalog.json', 'function-replacements.json', '00_terminal_conflicts.sql')
    contract = {
        'format': 'selqiro-profile-news-release-contract-v1',
        'baseline_sha256': before, 'installed_sha256': after, 'source_base_commit': BASE,
        'sql_sha256': {name: sha(read(name)) for name in ('preflight.sql', 'apply.sql', 'verify.sql')},
        'source_sha256': {name: sha(read(name)) for name in inputs},
        'retained_source_sha256': pins['retained_source_sha256'],
        'receipt_keys': ['format', 'run_nonce', 'stage', 'state', 'recognized', 'news_verified',
                         'authority_verified', 'read_only', 'baseline_sha256', 'installed_sha256'],
        'new_provider_resources': False, 'installer_deletes_user_content': False,
        'public_advertising': 'closed', 'paid_activation': 'closed', 'manual_review_only': True,
        'ai_can_decide': False, 'ai_can_publish': False, 'link_check_can_publish': False,
        'data_backfill': False, 'storage_change': False, 'new_private_tables': 0, 'new_service_rpc_count': 0,
        'changed_functions': pins['changed_functions'], 'terminal_conflict_sites': 22,
        'terminal_conflict_sqlstate': 'PT409', 'terminal_conflict_http_status': 409,
        'exact_version_guards_retained': True, 'current_snapshot_guards_retained': True,
        'permissions_unchanged': True, 'data_rows_unchanged': True, 'automatic_retry': False,
        'retained_catalog_sha256': pins['retained_catalog_sha256'],
        'catalog_source': 'Exact installed link-safety catalog; only 22 intentional business-conflict SQLSTATE literals in 14 existing advertising functions change from 40001 to PT409. Entire definitions compared in isolated PostgreSQL 17.6; grants, guards, tables, Storage, jobs and review records are retained.',
        'historical_receipt_field': 'news_verified means this exact advertising catalog is installed; the retained receipt parser is unchanged.',
    }
    (HERE / 'expected-contract.json').write_text(json.dumps(contract, indent=2) + '\n')
    (HERE / 'cli-pin.json').write_bytes((OLD / 'cli-pin.json').read_bytes())
    for stage in ('preflight', 'apply', 'verify'):
        text = read(stage + '.sql')
        if text.count('__RUN_NONCE__') != 1 or len(text.encode()) > 2 * 1024 * 1024:
            raise ValueError('ADVERTISING_REVIEW_HARDENING_SQL_ENVELOPE_INVALID')
    print(json.dumps({key: contract[key] for key in ('format', 'baseline_sha256', 'installed_sha256')}))


if __name__ == '__main__':
    build()
