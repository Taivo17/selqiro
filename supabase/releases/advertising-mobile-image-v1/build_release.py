"""Seal one optional phone image in the retained private advertising workflow.

Run the isolated native capture first. Historical releases remain untouched.
No linked project, user data or remote service is contacted here.
"""
from pathlib import Path
import hashlib
import json

HERE = Path(__file__).resolve().parent
OLD = HERE.parent / 'advertising-review-ai-v1'
BASE = '170733a13a095105e0bdb7d586971a7bfe875b70'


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
    if pins['retained_catalog_sha256'] != old_contract['installed_sha256'] or before != old_contract['installed_sha256'] or before == after:
        raise ValueError('ADVERTISING_MOBILE_IMAGE_BASELINE_INVALID')
    for digest in (before, after):
        if len(digest) != 64 or any(c not in '0123456789abcdef' for c in digest):
            raise ValueError('ADVERTISING_MOBILE_IMAGE_CATALOG_PIN_INVALID')
    for path, digest in pins['retained_source_sha256'].items():
        if sha((HERE.parents[2] / path).read_text()) != digest:
            raise ValueError('ADVERTISING_MOBILE_IMAGE_RETAINED_SOURCE_CHANGED:' + path)
    catalog = read('catalog-query.sql').strip().removesuffix(';')
    (HERE / 'catalog-query.sql').write_text(catalog + ';\n')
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
        return ("DO $advertising_mobile_image_guard$ DECLARE observed text; BEGIN\n SELECT digest INTO observed FROM (\n"
                + observation + '\n) q;\n IF observed IS DISTINCT FROM ' + quote(digest)
                + ' THEN RAISE EXCEPTION ' + quote(message) + " USING ERRCODE='55000'; END IF;\nEND; $advertising_mobile_image_guard$;\n")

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
    locks = """DO $advertising_mobile_image_lock$ BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-drafts-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-review-decision-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-review-ai-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-mobile-image-v1',0));
END; $advertising_mobile_image_lock$;
"""
    apply = ('BEGIN ISOLATION LEVEL READ COMMITTED;\n' + settings + authority + locks
             + guard(before, 'ADVERTISING_MOBILE_IMAGE_BASELINE_CHANGED') + read('changes.sql') + '\n'
             + guard(after, 'ADVERTISING_MOBILE_IMAGE_VERIFICATION_FAILED'))
    apply += "COMMIT;\n\n-- ACK only after commit; the installer performs an independent catalog readback.\n"
    apply += ('BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;\n' + settings + authority
              + guard(after, 'ADVERTISING_MOBILE_IMAGE_VERIFICATION_FAILED') + receipt('apply') + 'ROLLBACK;\n')
    (HERE / 'apply.sql').write_text(apply)
    inputs = ('catalog-query.sql', 'execution-prerequisite.sql', 'changes.sql', 'catalog-pins.json',
              'before-catalog.json', 'after-catalog.json',
              '00_schema.sql','01_drafts.sql','02_media.sql','03_review.sql','04_ai_validation.sql')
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
        'changed_functions': pins['changed_functions'],
        'changed_constraints': ['advertising_drafts_private.drafts.advertising_draft_mobile_photo_role'],
        'added_columns': ['advertising_drafts_private.drafts.mobile_photo_id'],
        'added_indexes': ['advertising_drafts_private.advertising_draft_mobile_photo_ref'],
        'decision_reason': {'approved': 'null', 'needs_changes': 'required_10_to_1000_utf16_exact_source_and_recipient'},
        'manual_review_only': True, 'external_link_safety': 'not_configured',
        'data_backfill': False, 'new_private_tables': 0, 'new_service_rpc_count': 0,
        'optional_phone_image': {'absent': 'main_image_fallback', 'legacy_omitted_save': 'retain_existing_phone',
                                 'explicit_null_save': 'remove_phone', 'requires_main': True, 'same_draft_version': True,
                                 'desktop_ratio': '5:1', 'phone_ratio': '2:1', 'formats': ['card', 'banner']},
        'storage_change': False, 'unchanged_catalog_except_allowlist': True,
        'legacy_single_image_snapshot_unchanged': True, 'retained_catalog_sha256': pins['retained_catalog_sha256'],
        'ai_can_decide': False, 'ai_can_publish': False,
        'provider_admission': {'global_per_utc_day':100,'actor_per_utc_day':20,'analysis_per_review_version_policy':2,'composition_per_review_actor':10,'unknown_outcome_reclaim':False},
        'catalog_source': 'Exact installed AI review release plus one nullable draft column, its role constraint and reference index, and eleven allowlisted function-body replacements, measured in isolated PostgreSQL 17.6. Historical releases and all API privileges are unchanged.',
        'historical_receipt_field': 'news_verified means the retained private draft and manual review installation match the sealed catalog; retained receipt parser is unchanged.',
    }
    (HERE / 'expected-contract.json').write_text(json.dumps(contract, indent=2) + '\n')
    (HERE / 'cli-pin.json').write_bytes((OLD / 'cli-pin.json').read_bytes())
    for stage in ('preflight', 'apply', 'verify'):
        text = read(stage + '.sql')
        if text.count('__RUN_NONCE__') != 1 or len(text.encode()) > 2 * 1024 * 1024:
            raise ValueError('ADVERTISING_MOBILE_IMAGE_SQL_ENVELOPE_INVALID')
    print(json.dumps({key: contract[key] for key in ('format', 'baseline_sha256', 'installed_sha256')}))


if __name__ == '__main__':
    build()
