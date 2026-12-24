"""Generate pinned Web Risk budget release templates with no network or credentials."""
from pathlib import Path
import hashlib
import json

HERE = Path(__file__).resolve().parent
OLD = HERE.parent / 'advertising-review-hardening-v1'
BASE = '33703174114fd1538df1f6568942acddc037e697'
BEFORE = 'f14d41133e26f23ba65f83f0b69a8fa6b2f79a30d2fca495b258c10fd86508f2'
AFTER = '73ab925de5054add0fa1eaaef926bf7cb66153845d3d7b09069d350c9200e1bf'
CHANGE = '131e11020b18ee87a24b34dee7f0492a7c5b5ae7db3dfb8d9255c831e037e7e6'
OLD_PINS = {
    'expected-contract.json': '662cbb70e718136532307be2f9e743e13ea2b17ed6eb5439a677e8f5235c88ce',
    'cli-pin.json': '9b4e2d9968d49ec10338d13d6009840d2bf6d4c4028985704e0f4c076639e7bf',
    'catalog-query.sql': '0428759bc1b38dc5e6e3c402746631c1c2ccafce648a0ab5aa1188f50d158488',
    'execution-prerequisite.sql': '1e8d16cd3de153a9cc53a789a3bbca09140906b7e0ffd5843fc9fb09dce522f6',
    'after-catalog.json': '746e20945c8a4d75a7f31300d5677efd571fec16ebec4378080bb72980b4df36',
}
SETTINGS = """SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL datestyle='ISO, MDY';
SET LOCAL jit=off;
SET LOCAL statement_timeout='25s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='30s';
"""
LOCKS = """DO $lookup_budget_lock$ BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-drafts-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-review-decision-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-review-ai-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-mobile-image-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-link-safety-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-review-hardening-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-lookup-budget-v1',0));
END; $lookup_budget_lock$;
"""
CLAIM = 'public.claim_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid,uuid,text)'


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def load_inputs():
    retained = {}
    for name, digest in OLD_PINS.items():
        path = OLD / name
        if sha(path.read_bytes()) != digest:
            raise ValueError('LOOKUP_BUDGET_RETAINED_INPUT_CHANGED:' + name)
        retained[path.relative_to(HERE.parents[2]).as_posix()] = digest
    old = json.loads((OLD / 'expected-contract.json').read_bytes())
    if (old['installed_sha256'] != BEFORE or CLAIM not in old['changed_functions']
            or any(old['source_sha256'][name] != digest for name, digest in OLD_PINS.items()
                   if name in old['source_sha256'])):
        raise ValueError('LOOKUP_BUDGET_RETAINED_CONTRACT_CHANGED')
    if sha((HERE / 'changes.sql').read_bytes()) != CHANGE:
        raise ValueError('LOOKUP_BUDGET_CHANGE_NOT_REVIEWED')
    return retained, old['receipt_keys']


def guard(observation, required=None, initial=False):
    # The catalog query includes RLS, ACLs, definitions, and the trigger. Read
    # mutable state only on a trusted catalog. PL/pgSQL defers name resolution
    # for the new table until the installed branch is actually taken.
    check = ''
    if required:
        reason = 'BASELINE_CHANGED' if required == BEFORE else 'VERIFICATION_FAILED'
        check = f""" IF observed IS DISTINCT FROM '{required}' THEN
  RAISE EXCEPTION 'LOOKUP_BUDGET_{reason}' USING ERRCODE='55000';
 END IF;
"""
    # On first install, with writes blocked, the seed must be exact. Later the
    # surviving jobs may be fewer after a legitimate cascade, but never more.
    compare = '=' if initial else '>='
    return f"""DO $lookup_budget_guard$
DECLARE observed text;
BEGIN
 SELECT digest INTO STRICT observed FROM (
{observation}
 ) q;
{check} IF observed IN ('{BEFORE}','{AFTER}') THEN
  IF NOT EXISTS (SELECT 1 FROM advertising_link_safety_private.provider_state WHERE singleton) THEN
   RAISE EXCEPTION 'LOOKUP_BUDGET_PROVIDER_STATE_MISSING' USING ERRCODE='55000';
  END IF;
 END IF;
 IF observed = '{AFTER}' THEN
  IF NOT EXISTS (
   SELECT 1 FROM advertising_link_safety_private.lookup_budget b
   WHERE b.singleton AND b.utc_day <= (clock_timestamp() AT TIME ZONE 'UTC')::date
    AND b.reservations BETWEEN 0 AND 500
    AND b.reservations {compare} (
     SELECT count(*) FROM advertising_link_safety_private.jobs j
     WHERE j.source='lookup' AND j.created_at >= (b.utc_day - DATE '1970-01-01')::bigint * 86400000)
    AND NOT EXISTS (
     SELECT 1 FROM advertising_link_safety_private.jobs j
     WHERE j.source='lookup' AND j.created_at >= (b.utc_day - DATE '1970-01-01' + 1)::bigint * 86400000)
  ) THEN RAISE EXCEPTION 'LOOKUP_BUDGET_STATE_INVALID' USING ERRCODE='55000'; END IF;
 END IF;
 -- Local to this transaction. The receipt uses the checked observation once.
 PERFORM set_config('selqiro.lookup_budget_digest',observed,true);
END;
$lookup_budget_guard$;
"""


def receipt(stage):
    readonly = 'false' if stage == 'apply' else 'true'
    return f"""WITH observed AS (SELECT current_setting('selqiro.lookup_budget_digest') AS digest),
 state AS (SELECT digest,CASE WHEN digest='{BEFORE}' THEN 'before'
 WHEN digest='{AFTER}' THEN 'after' ELSE 'unknown' END AS state FROM observed)
SELECT jsonb_build_object('format','selqiro-profile-news-release-v1',
 'run_nonce','__RUN_NONCE__','stage','{stage}','state',state,
 'recognized',state IN('before','after'),'news_verified',state='after','authority_verified',state='after',
 'read_only',{readonly},'baseline_sha256','{BEFORE}',
 'installed_sha256',CASE WHEN state='before' THEN NULL ELSE digest END) AS result FROM state;
"""


def build():
    retained, keys = load_inputs()
    query = (OLD / 'catalog-query.sql').read_text(encoding='utf-8').strip().removesuffix(';')
    observation = ('WITH catalog AS (\n' + query
                   + "\n) SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') AS digest FROM catalog")
    settings = SETTINGS + (OLD / 'execution-prerequisite.sql').read_text(encoding='utf-8')
    read = 'BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;\n' + settings
    sql = {stage + '.sql': read + guard(observation) + receipt(stage) + 'ROLLBACK;\n'
           for stage in ('preflight', 'verify')}
    sql['apply.sql'] = (
        'BEGIN ISOLATION LEVEL READ COMMITTED;\n' + settings + LOCKS
        + guard(observation, BEFORE) + (HERE / 'changes.sql').read_text(encoding='utf-8')
        + guard(observation, AFTER, initial=True)
        + 'COMMIT;\n\n-- ACK only after commit. A separate verify.sql readback is still required.\n'
        + read + guard(observation, AFTER) + receipt('apply') + 'ROLLBACK;\n')
    for name, text in sql.items():
        data = text.encode('utf-8')
        if text.count('__RUN_NONCE__') != 1 or len(data) > 2 * 1024 * 1024 or b'\0' in data:
            raise ValueError('LOOKUP_BUDGET_SQL_ENVELOPE_INVALID')
        (HERE / name).write_bytes(data)
    contract = {
        'format': 'selqiro-profile-news-release-contract-v1',
        'source_base_commit': BASE, 'baseline_sha256': BEFORE, 'installed_sha256': AFTER,
        'sql_sha256': {name: sha(sql[name].encode('utf-8')) for name in ('preflight.sql', 'apply.sql', 'verify.sql')},
        'source_sha256': {'changes.sql': CHANGE}, 'retained_source_sha256': retained,
        'retained_catalog_sha256': BEFORE, 'receipt_keys': keys,
        'new_provider_resources': False, 'installer_deletes_user_content': False,
        'public_advertising': 'closed', 'paid_activation': 'closed', 'manual_review_only': True,
        'ai_can_decide': False, 'ai_can_publish': False, 'link_check_can_publish': False,
        'storage_change': False, 'new_private_tables': 1, 'new_service_rpc_count': 0,
        'changed_functions': [CLAIM], 'new_private_functions': ['advertising_link_safety_private.charge_lookup()'],
        'new_trigger': 'advertising_lookup_budget', 'global_limit': 500, 'retained_actor_limit': 20,
        'clock': 'UTC', 'initial_count': 'Existing lookup reservations for the current UTC day',
        'automatic_retry': False, 'exact_version_guards_retained': True, 'current_snapshot_guards_retained': True,
        'catalog_source': 'PostgreSQL 17.6 with the exact advertising-review-hardening-v1 catalog query.',
        'historical_receipt_field': 'news_verified denotes this exact advertising release and valid budget state.',
    }
    (HERE / 'expected-contract.json').write_bytes((json.dumps(contract, indent=2) + '\n').encode())
    (HERE / 'cli-pin.json').write_bytes((OLD / 'cli-pin.json').read_bytes())
    print(json.dumps({key: contract[key] for key in ('format', 'baseline_sha256', 'installed_sha256')}))


if __name__ == '__main__':
    build()
