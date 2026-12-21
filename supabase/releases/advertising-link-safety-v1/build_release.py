"""Seal additive private destination-link lookup evidence from native PostgreSQL.

Run the isolated native capture first. This builder never contacts a project,
provider, user destination, or external database.
"""
from pathlib import Path
import hashlib
import json

HERE = Path(__file__).resolve().parent
OLD = HERE.parent / 'advertising-mobile-image-v1'
BASE = '9ae50564df32eb14239a2e6f09f3aedf5c70ee01'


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
    if pins['retained_catalog_sha256'] != old_contract['installed_sha256'] or before == after:
        raise ValueError('ADVERTISING_LINK_SAFETY_BASELINE_INVALID')
    old_catalog = json.loads(read('before-catalog.json'))
    empty = old_catalog.pop('linkSafety')
    if old_catalog != json.loads((OLD / 'after-catalog.json').read_text()) or empty['schema'] is not None or empty['functions'] or empty['relations']:
        raise ValueError('ADVERTISING_LINK_SAFETY_RETAINED_CATALOG_CHANGED')
    for digest in (before, after):
        if len(digest) != 64 or any(c not in '0123456789abcdef' for c in digest):
            raise ValueError('ADVERTISING_LINK_SAFETY_CATALOG_PIN_INVALID')
    for path, digest in pins['retained_source_sha256'].items():
        if sha((HERE.parents[2] / path).read_text()) != digest:
            raise ValueError('ADVERTISING_LINK_SAFETY_RETAINED_SOURCE_CHANGED:' + path)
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
        return ("DO $advertising_link_safety_guard$ DECLARE observed text; BEGIN\n SELECT digest INTO observed FROM (\n"
                + observation + '\n) q;\n IF observed IS DISTINCT FROM ' + quote(digest)
                + ' THEN RAISE EXCEPTION ' + quote(message) + " USING ERRCODE='55000'; END IF;\nEND; $advertising_link_safety_guard$;\n")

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
    locks = """DO $advertising_link_safety_lock$ BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-drafts-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-review-decision-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-review-ai-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-mobile-image-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-link-safety-v1',0));
END; $advertising_link_safety_lock$;
"""
    apply = ('BEGIN ISOLATION LEVEL READ COMMITTED;\n' + settings + authority + locks
             + guard(before, 'ADVERTISING_LINK_SAFETY_BASELINE_CHANGED') + read('changes.sql') + '\n'
             + guard(after, 'ADVERTISING_LINK_SAFETY_VERIFICATION_FAILED'))
    apply += "COMMIT;\n\n-- ACK only after commit; the installer requires independent catalog readback.\n"
    apply += ('BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;\n' + settings + authority
              + guard(after, 'ADVERTISING_LINK_SAFETY_VERIFICATION_FAILED') + receipt('apply') + 'ROLLBACK;\n')
    (HERE / 'apply.sql').write_text(apply)
    inputs = ('catalog-query.sql', 'execution-prerequisite.sql', 'changes.sql', 'catalog-pins.json',
              'before-catalog.json', 'after-catalog.json', '00_schema.sql', '01_helpers.sql', '02_claim.sql', '03_finish_read.sql')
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
        'data_backfill': False, 'storage_change': False, 'new_private_tables': 2, 'new_service_rpc_count': 3,
        'new_service_rpcs': pins['new_service_rpcs'], 'old_definitions_unchanged': True,
        'retained_catalog_sha256': pins['retained_catalog_sha256'],
        'external_link_safety': 'configured_separately_google_web_risk_lookup_submitted_url_only',
        'link_policy': {'version': 'web-risk-lookup-v1', 'no_match_valid_ms': 3600000,
                        'positive_expiry': 'exact_provider_expireTime', 'follow_redirects': False,
                        'target_fetch': False, 'review_snapshot_binding': True, 'approval_preserves_binding': True,
                        'owner_recheck_pending_or_approved': True, 'automatic_unknown_retry': False},
        'provider_admission': {'global_per_utc_day': 500, 'actor_per_utc_day': 20,
                               'all_reservations_including_unknown_count': True, 'single_running_per_url_policy': True,
                               'minimum_url_cooldown_ms': 60000, 'exponential_shared_backoff_max_ms': 3600000,
                               'global_bookkeeping_per_utc_day': 2000, 'actor_bookkeeping_per_utc_day': 100},
        'catalog_source': 'Exact installed optional-phone-image release plus a new private schema, two RLS tables and three service-only RPCs. All retained functions, tables, grants and Storage objects are unchanged; measured in isolated PostgreSQL 17.6.',
        'historical_receipt_field': 'news_verified means this exact additive catalog is installed; the retained receipt parser is unchanged.',
    }
    (HERE / 'expected-contract.json').write_text(json.dumps(contract, indent=2) + '\n')
    (HERE / 'cli-pin.json').write_bytes((OLD / 'cli-pin.json').read_bytes())
    for stage in ('preflight', 'apply', 'verify'):
        text = read(stage + '.sql')
        if text.count('__RUN_NONCE__') != 1 or len(text.encode()) > 2 * 1024 * 1024:
            raise ValueError('ADVERTISING_LINK_SAFETY_SQL_ENVELOPE_INVALID')
    print(json.dumps({key: contract[key] for key in ('format', 'baseline_sha256', 'installed_sha256')}))


if __name__ == '__main__':
    build()
