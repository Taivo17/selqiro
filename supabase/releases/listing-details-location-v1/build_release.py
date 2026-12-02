"""Build a new additive release from exact accepted source and native catalog captures.

This program prepares files only. It never connects to a database. The retained
offer-location release remains byte-for-byte unchanged; its entire installed
contract is a prerequisite of this separate owner-edit extension.
"""
import argparse
import hashlib
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
PRIOR = HERE.parent / 'offer-location-v1'
BASE = '8ff620783c73a57d48eb9631282a2d00c140b605'
PRIVATE = ['lock_listing_details_v1', 'listing_details_snapshot_v1', 'apply_listing_detail_changes_v1']
PUBLIC = ['get_my_listing_details_v1', 'save_my_listing_details_v1']
DEPENDENCIES = ['lock_my_listing_basics_v1', 'public_listing_detail_field_spec_v1', 'listing_basics_search_text_v1']
COLUMNS = ['category', 'subcategory', 'details', 'manufacturer', 'part_number', 'oem_number',
           'vehicle_brand', 'vehicle_model', 'vehicle_year', 'engine', 'search_text', 'updated_by_user_id']
SOURCE_FILES = ['supabase/migrations/20260722173530_baseline_20260722.sql',
 'supabase/releases/listing-publication-hosted-preview-v1/10_price_core.sql',
 'supabase/releases/listing-publication-hosted-preview-v1/40_read_models_and_owner.sql']


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def pg_json(value):
    if isinstance(value, dict):
        keys = sorted(value, key=lambda key: (len(key.encode()), key.encode()))
        return '{' + ', '.join(json.dumps(key, ensure_ascii=False) + ': ' + pg_json(value[key]) for key in keys) + '}'
    if isinstance(value, list):
        return '[' + ', '.join(map(pg_json, value)) + ']'
    return json.dumps(value, ensure_ascii=False, allow_nan=False)


def json_bytes(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode()


def quote(value):
    return "'" + value.replace("'", "''") + "'"


def body(path):
    return path.read_text().strip().removesuffix(';')


def function_query(names, label, columns=()):
    pairs = ','.join('(' + quote(schema) + ',' + quote(name) + ')' for schema, name in names)
    column_sql = ''
    if columns:
        column_sql = ", 'columns',(SELECT jsonb_agg(jsonb_build_object('name',w.name,'present',a.attnum IS NOT NULL,\n" \
          " 'type',format_type(a.atttypid,a.atttypmod),'not_null',a.attnotnull,'identity',a.attidentity,\n" \
          " 'generated',a.attgenerated,'default',pg_get_expr(d.adbin,d.adrelid),'acl',to_jsonb(a.attacl)) ORDER BY w.name COLLATE \"C\")\n" \
          " FROM (VALUES " + ','.join('(' + quote(name) + ')' for name in columns) + ") w(name)\n" \
          " LEFT JOIN pg_attribute a ON a.attrelid='public.listings'::regclass AND a.attname=w.name AND a.attnum>0 AND NOT a.attisdropped\n" \
          " LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum)"
    return """-- Bounded catalog metadata only; no application rows or credentials.
WITH requested(schema,name) AS (VALUES %s),
 functions AS MATERIALIZED (SELECT p.*,n.nspname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN requested w ON (w.schema,w.name)=(n.nspname,p.proname)),
 roles AS MATERIALIZED (SELECT oid,rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')),
 facts AS (SELECT jsonb_build_object('format',%s,'function_count',(SELECT count(*) FROM functions),
  'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')' name,jsonb_build_object(
    'name',nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',
    'owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',l.lanname,
    'result',pg_get_function_result(p.oid),'arguments',pg_get_function_identity_arguments(p.oid),
    'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
    'config',to_jsonb(p.proconfig),'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
    'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
      ORDER BY r.rolname COLLATE "C") FROM roles r)) facts
   FROM functions p JOIN pg_language l ON l.oid=p.prolang ORDER BY nspname COLLATE "C",proname COLLATE "C",p.oid LIMIT 16
  ) x)%s
 ) catalog)
SELECT jsonb_build_object('catalog',catalog,'sha256',encode(sha256(convert_to(catalog::text,'UTF8')),'hex')) result FROM facts;
""" % (pairs, quote(label), column_sql)


def prepare_queries():
    prior = json.loads((PRIOR / 'expected-contract.json').read_text())
    for name in ['baseline-query.sql', 'new-catalog-query.sql', 'sql_contract.py']:
        assert sha((PRIOR / name).read_bytes()) == prior['sql_sha256'][name], 'Changed accepted input: ' + name
    installed = body(PRIOR / 'new-catalog-query.sql')
    needle = "WHERE n.nspname='offer_location_private' OR (n.nspname='public'"
    assert installed.count(needle) == 1
    installed = installed.replace(needle, "WHERE (n.nspname='offer_location_private' AND p.proname NOT IN (" +
        ','.join(map(quote, PRIVATE)) + ")) OR (n.nspname='public'")
    (HERE / 'retained-offer-query.sql').write_text(installed + ';\n')
    (HERE / 'dependency-query.sql').write_text(function_query([('public', name) for name in DEPENDENCIES],
        'selqiro-listing-details-dependencies-v1', COLUMNS))
    (HERE / 'new-catalog-query.sql').write_text(function_query(
        [('offer_location_private', name) for name in PRIVATE] + [('public', name) for name in PUBLIC],
        'selqiro-listing-details-catalog-v1'))
    return prior


def capture(path, count):
    value = json.loads(path.read_text())
    assert value['sha256'] == sha(pg_json(value['catalog']).encode())
    assert value['catalog']['function_count'] == len(value['catalog']['functions']) == count
    return value


def build(dependency_path, new_path):
    prior = prepare_queries()
    dependency, new = capture(dependency_path, 3), capture(new_path, 5)
    assert len(dependency['catalog']['columns']) == len(COLUMNS)
    assert all(row['present'] for row in dependency['catalog']['columns'])
    facts = {'accepted_offer_baseline': prior['baseline_sha256'],
             'accepted_offer_contract': prior['contract_sha256'], 'listing_edit_dependencies': dependency['sha256']}
    baseline = sha(pg_json(facts).encode())
    query = '''-- Exact accepted 8ff6207 database prerequisites; only the five new
-- function names are projected out and checked separately by the new contract.
WITH retained_base AS MATERIALIZED (
''' + body(PRIOR / 'baseline-query.sql') + '''
), retained_offer AS MATERIALIZED (
''' + body(HERE / 'retained-offer-query.sql') + '''
), edit_dependencies AS MATERIALIZED (
''' + body(HERE / 'dependency-query.sql') + '''
), facts AS (SELECT jsonb_build_object(
 'accepted_offer_baseline',retained_base.result->>'baseline_sha256',
 'accepted_offer_contract',retained_offer.result->>'sha256',
 'listing_edit_dependencies',edit_dependencies.result->>'sha256') value,
 retained_base.result->>'coverage' coverage
 FROM retained_base CROSS JOIN retained_offer CROSS JOIN edit_dependencies)
SELECT jsonb_build_object('coverage',coverage,'facts',value,
 'baseline_sha256',encode(sha256(convert_to(value::text,'UTF8')),'hex')) result FROM facts'''
    (HERE / 'baseline-query.sql').write_text(query + ';\n')
    release, contract = sha((HERE / 'changes.sql').read_bytes()), new['sha256']
    settings = "SET LOCAL search_path=pg_catalog;\nSET LOCAL timezone='UTC';\nSET LOCAL jit=off;\nSET LOCAL statement_timeout='20s';\nSET LOCAL lock_timeout='3s';\nSET LOCAL idle_in_transaction_session_timeout='25s';\n"
    authority = '''DO $listing_edit_authority$
BEGIN
 IF current_user<>'postgres' OR current_setting('server_version_num')::integer<>170006
  OR NOT has_schema_privilege('public','CREATE') OR NOT has_schema_privilege('offer_location_private','CREATE') THEN
  RAISE EXCEPTION 'LISTING_DETAILS_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501'; END IF;
END;
$listing_edit_authority$;
'''
    baseline_guard = 'DO $listing_edit_baseline$\nDECLARE observed jsonb;\nBEGIN\n SELECT q.result INTO observed FROM (\n' + query + '\n ) q;\n IF observed->>\'coverage\' IS DISTINCT FROM \'complete\' OR observed->>\'baseline_sha256\' IS DISTINCT FROM ' + quote(baseline) + " THEN\n  RAISE EXCEPTION 'LISTING_DETAILS_BASELINE_MISMATCH' USING ERRCODE='55000'; END IF;\nEND;\n$listing_edit_baseline$;\n"
    predicate = "(n.nspname='public' AND p.proname IN (" + ','.join(map(quote, PUBLIC)) + ")) OR (n.nspname='offer_location_private' AND p.proname IN (" + ','.join(map(quote, PRIVATE)) + '))'
    presence = 'EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE ' + predicate + ')'
    after_check = ' SELECT q.result INTO observed FROM (\n' + body(HERE / 'new-catalog-query.sql') + '\n ) q;\n IF observed->>\'sha256\' IS DISTINCT FROM ' + quote(contract) + " THEN\n  RAISE EXCEPTION 'LISTING_DETAILS_AFTER_MISMATCH' USING ERRCODE='55000'; END IF;\n"
    after_guard = 'DO $listing_edit_after$\nDECLARE observed jsonb;\nBEGIN\n' + after_check + 'END;\n$listing_edit_after$;\n'
    before_guard = 'DO $listing_edit_before$\nDECLARE observed jsonb;\nBEGIN\n IF ' + presence + ' THEN\n' + after_check + ' END IF;\nEND;\n$listing_edit_before$;\n'
    absence = 'DO $listing_edit_absence$\nBEGIN\n IF ' + presence + " THEN RAISE EXCEPTION 'LISTING_DETAILS_PARTIAL_OR_EXISTING_RELEASE' USING ERRCODE='55000'; END IF;\nEND;\n$listing_edit_absence$;\n"
    def receipt(stage, before=False):
        current = ('CASE WHEN ' + presence + ' THEN ' + quote(contract) + ' ELSE NULL END') if before else quote(contract)
        return "SELECT jsonb_build_object('format','selqiro-listing-details-location-v1','stage'," + quote(stage) + ",\n 'baseline_sha256'," + quote(baseline) + ",'release_sha256'," + quote(release) + ",\n 'contract_sha256'," + current + ",'no_user_rows_exported',true) result;\n"
    outputs = {
      'execution-prerequisite.sql': authority,
      'preflight.sql': 'BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;\n' + settings + authority + baseline_guard + before_guard + receipt('before', True) + 'ROLLBACK;\n',
      'apply.sql': '-- Exactly one additive mutation transaction; acknowledgement only after COMMIT.\nBEGIN ISOLATION LEVEL READ COMMITTED;\n' + settings + authority + baseline_guard + absence + (HERE / 'changes.sql').read_text() + "\nNOTIFY pgrst, 'reload schema';\n" + baseline_guard + after_guard + 'COMMIT;\n\nBEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;\n' + settings + authority + baseline_guard + after_guard + receipt('applied') + 'ROLLBACK;\n',
      'verify.sql': 'BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;\n' + settings + authority + baseline_guard + after_guard + receipt('after') + 'ROLLBACK;\n',
    }
    for name, text in outputs.items():
        assert len(text.encode()) < 512 * 1024, name
        (HERE / name).write_text(text)
    parser = (PRIOR / 'sql_contract.py').read_text().replace('offer location SQL receipts', 'listing details/location SQL receipts')
    for old, replacement in [(prior['baseline_sha256'], baseline), (prior['release_sha256'], release),
      (prior['contract_sha256'], contract), ('selqiro-offer-location-v1', 'selqiro-listing-details-location-v1')]:
        parser = parser.replace(old, replacement)
    (HERE / 'sql_contract.py').write_text(parser)
    (HERE / 'dependency-expected.json').write_bytes(json_bytes(dependency['catalog']))
    files = ['changes.sql', 'baseline-query.sql', 'retained-offer-query.sql', 'dependency-query.sql',
      'new-catalog-query.sql', 'execution-prerequisite.sql', 'preflight.sql', 'apply.sql', 'verify.sql', 'sql_contract.py']
    expected = {'format': 'selqiro-listing-details-location-expected-v1', 'accepted_source_commit': BASE,
      'baseline_sha256': baseline, 'release_sha256': release, 'contract_sha256': contract,
      'baseline_facts': facts, 'new_catalog': new['catalog'],
      'sql_sha256': {name: sha((HERE / name).read_bytes()) for name in files},
      'accepted_source_sha256': {name: sha((ROOT / name).read_bytes()) for name in SOURCE_FILES},
      'evidence_boundary': 'Native PostgreSQL 17.6 catalog of exact retained declarations plus new additive functions. Hosted installation must verify all prerequisite and new-object hashes before publication. No existing function, table or user row is changed by the installation.'}
    (HERE / 'expected-contract.json').write_bytes(json_bytes(expected))
    print(json.dumps({key: expected[key] for key in ['baseline_sha256', 'release_sha256', 'contract_sha256']}, indent=2))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--queries-only', action='store_true')
    parser.add_argument('captures', nargs='*', type=Path)
    args = parser.parse_args()
    if args.queries_only and not args.captures:
        prepare_queries()
    elif not args.queries_only and len(args.captures) == 2:
        build(*args.captures)
    else:
        parser.error('Use --queries-only or DEPENDENCY_CAPTURE NEW_CATALOG_CAPTURE.')
