"""Build a catalog-guarded additive News release from reviewed SQL modules.

Existing dependency function pins come from retained accepted catalogs. Native
PostgreSQL independently verifies them and captures the new private surface.
The hosted installer still checks the exact combined catalog before writing.
"""
from pathlib import Path
import hashlib
import json

HERE = Path(__file__).resolve().parent
PARTS = ('01-state.sql', '02-visibility.sql', '03-readers.sql', '04-backfill.sql', '05-publisher.sql')
BASE = '6fa50f80dd0f6ecb6221c08d3cc081eca3c189fc'


def read(name):
    return (HERE / name).read_text()


def sha(value):
    return hashlib.sha256(value.encode()).hexdigest()


def quote(value):
    return "'" + value.replace("'", "''") + "'"


def build_catalog():
    contract = json.loads(read('dependency-contract.json'))
    wanted = ',\n '.join('(' + quote(f['signature']) + ')' for f in contract['functions'])
    columns = ',\n '.join('(' + quote(c['relation']) + ',' + quote(c['name']) + ')'
                            for c in contract['columns'])
    triggers = ',\n '.join('(' + quote(t['relation']) + ',' + quote(t['name']) + ')' for t in contract['triggers'])
    dependency = """WITH wanted(signature) AS (VALUES
 __FUNCTIONS__
), required_columns(relation,name) AS (VALUES
 __COLUMNS__
), required_triggers(relation,name) AS (VALUES
 __TRIGGERS__
)
SELECT jsonb_build_object(
 'functions',(SELECT jsonb_agg(jsonb_build_object('signature',w.signature,
  'owner',pg_get_userbyid(p.proowner),
  'definition_sha256',CASE WHEN p.prokind='f' THEN encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex') END)
  ORDER BY w.signature COLLATE "C") FROM wanted w LEFT JOIN pg_proc p ON p.oid=to_regprocedure(w.signature)),
 'columns',(SELECT jsonb_agg(jsonb_build_object('relation',w.relation,'name',w.name,
  'type',format_type(a.atttypid,a.atttypmod)) ORDER BY w.relation COLLATE "C",w.name COLLATE "C")
  FROM required_columns w LEFT JOIN pg_attribute a ON a.attrelid=to_regclass(w.relation)
   AND a.attname=w.name AND a.attnum>0 AND NOT a.attisdropped),
 'triggers',(SELECT jsonb_agg(jsonb_build_object('relation',w.relation,'name',w.name,'enabled',t.tgenabled::text,
  'definition_sha256',CASE WHEN t.oid IS NOT NULL THEN encode(sha256(convert_to(pg_get_triggerdef(t.oid),'UTF8')),'hex') END)
  ORDER BY w.relation COLLATE "C",w.name COLLATE "C") FROM required_triggers w LEFT JOIN pg_trigger t ON t.tgrelid=to_regclass(w.relation) AND t.tgname=w.name AND NOT t.tgisinternal),
 'unexpected_overloads',(SELECT coalesce(jsonb_agg(n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')'
  ORDER BY n.nspname COLLATE "C",p.proname COLLATE "C",oidvectortypes(p.proargtypes) COLLATE "C"),'[]'::jsonb)
  FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE EXISTS(SELECT 1 FROM wanted w WHERE split_part(w.signature,'(',1)=n.nspname||'.'||p.proname)
   AND NOT EXISTS(SELECT 1 FROM wanted w WHERE p.oid=to_regprocedure(w.signature)))
) AS result""".replace('__FUNCTIONS__', wanted).replace('__COLUMNS__', columns).replace('__TRIGGERS__', triggers)
    (HERE / 'dependency-query.sql').write_text(dependency + ';\n')
    private = read('new-catalog-query.sql').strip().removesuffix(';')
    query = ('-- Metadata only. Accepted dependency pins plus the exact new News surface.\n'
             'WITH dependencies AS (\n' + dependency + '\n), news AS (\n' + private
             + "\n) SELECT jsonb_build_object('dependencies',dependencies.result,'news',news.result) AS result FROM dependencies,news;\n")
    (HERE / 'catalog-query.sql').write_text(query)


def build():
    build_catalog()
    pins = json.loads(read('catalog-pins.json'))
    before, after = pins['baseline_sha256'], pins['installed_sha256']
    for digest in (before, after):
        if len(digest) != 64 or any(c not in '0123456789abcdef' for c in digest):
            raise ValueError('NEWS_CATALOG_PIN_INVALID')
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
    authority = """DO $news_authority$
BEGIN
 IF current_user<>'postgres' OR NOT has_database_privilege(current_user,current_database(),'CREATE')
  OR NOT has_schema_privilege(current_user,'public','CREATE') THEN
  RAISE EXCEPTION 'NEWS_INSTALLER_AUTHORITY_REQUIRED' USING ERRCODE='42501'; END IF;
END;
$news_authority$;
"""
    (HERE / 'execution-prerequisite.sql').write_text(authority)

    def guard(digest):
        return ("DO $news_guard$ DECLARE observed text; BEGIN\n SELECT digest INTO observed FROM (\n"
                + observation + '\n) q;\n IF observed IS DISTINCT FROM ' + quote(digest)
                + " THEN RAISE EXCEPTION 'NEWS_CATALOG_CHANGED' USING ERRCODE='55000'; END IF;\nEND; $news_guard$;\n")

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

    changes = ('-- Reviewed additive release: separate job ledger, v3 readers and canonical managed publisher avatars.\n'
               '-- Existing content, follows, publication receipts and Storage objects are not rewritten.\n'
               + '\n'.join(read(name) for name in PARTS))
    (HERE / 'changes.sql').write_text(changes)
    for stage in ('preflight', 'verify'):
        (HERE / (stage + '.sql')).write_text('BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;\n'
                                            + settings + authority + receipt(stage) + 'ROLLBACK;\n')
    locks = """DO $news_lock$ BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-profile-news-jobs-release-v1',0));
END; $news_lock$;
-- Close the capture/backfill boundary against concurrent source writes.
LOCK TABLE public.jobs,jobs_private.requests IN SHARE ROW EXCLUSIVE MODE;
"""
    apply = ('BEGIN ISOLATION LEVEL READ COMMITTED;\n' + settings + authority + locks
             + guard(before) + changes + '\n' + guard(after))
    apply += "NOTIFY pgrst,'reload schema';\nCOMMIT;\n\n-- ACK only after commit; the runner still requires its separate readback.\n"
    apply += ('BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;\n' + settings + authority
              + guard(after) + receipt('apply') + 'ROLLBACK;\n')
    (HERE / 'apply.sql').write_text(apply)
    contract = {
        'format': 'selqiro-profile-news-release-contract-v1',
        'baseline_sha256': before, 'installed_sha256': after, 'source_base_commit': BASE,
        'sql_sha256': {name: sha(read(name)) for name in ('preflight.sql', 'apply.sql', 'verify.sql')},
        'source_sha256': {name: sha(read(name)) for name in (*PARTS, 'dependency-contract.json', 'job-dependency-basis.json',
            'dependency-query.sql', 'new-catalog-query.sql', 'catalog-query.sql',
            'execution-prerequisite.sql', 'changes.sql')},
        'receipt_keys': ['format', 'run_nonce', 'stage', 'state', 'recognized', 'news_verified',
                         'authority_verified', 'read_only', 'baseline_sha256', 'installed_sha256'],
        'new_provider_resources': False, 'installer_deletes_user_content': False,
        'catalog_source': 'Retained accepted dependency catalogs, accepted job function bodies/callable metadata and declared source column requirements, independently matched in isolated PostgreSQL 17.6; accepted v1/v2 readers preserved with one intentional publisher helper correction; additive job News metadata captured natively. Hosted metadata is checked before any write.',
        'application_reads_use': 'captured viewer JWT and public API key; no service-role News path',
    }
    (HERE / 'expected-contract.json').write_text(json.dumps(contract, indent=2) + '\n')
    for stage in ('preflight', 'apply', 'verify'):
        text = read(stage + '.sql')
        if text.count('__RUN_NONCE__') != 1 or len(text.encode()) > 2 * 1024 * 1024:
            raise ValueError('NEWS_SQL_ENVELOPE_INVALID')
    print(json.dumps({key: contract[key] for key in ('format', 'baseline_sha256', 'installed_sha256')}))


if __name__ == '__main__':
    import sys
    build_catalog() if sys.argv[1:] == ['--catalog-only'] else build()
