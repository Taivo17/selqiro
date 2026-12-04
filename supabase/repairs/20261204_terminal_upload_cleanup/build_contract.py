"""Assemble a bounded, fail-closed installer from reviewed SQL and native facts."""
import argparse
import base64
import json
from pathlib import Path
from source_pins import declarations, retained, retained_views, public_manifest, sha, COMMIT

HERE=Path(__file__).resolve().parent
FINALITY='listing_publication_private.multipart_object_fully_deleted(uuid)'
RECEIPT='listing_publication_private.terminal_web_cleanup_receipts_v1'
MODULES=('01_terminal_proof.sql','02_terminal_worker.sql','03_authority.sql')


def literal(value):
    return "'"+value.replace("'","''")+"'"


def compact(value):
    return json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(',',':'))


def dependency_query(deps):
    values=[]
    for d in deps:
        if d['signature']==FINALITY:
            continue
        values.append('('+','.join([literal(d['signature']),literal(d['prosrc_sha256']),literal(d['owner']),
            literal(d['language']),str(d['security_definer']).lower(),literal(d['volatility']),
            literal(compact(d['configuration']))+'::jsonb'])+')')
    return '''WITH e(signature,body,owner,language,definer,volatility,config) AS (VALUES
'''+',\n'.join(values)+''')
SELECT coalesce(bool_and(coalesce(p.oid IS NOT NULL AND p.prokind='f' AND NOT p.proisstrict AND NOT p.proleakproof
 AND p.proparallel='u' AND encode(sha256(convert_to(p.prosrc,'UTF8')),'hex')=e.body
 AND pg_get_userbyid(p.proowner)=e.owner AND l.lanname=e.language AND p.prosecdef=e.definer
 AND p.provolatile::text=e.volatility AND to_jsonb(p.proconfig)=e.config,false)),false)
FROM e LEFT JOIN pg_proc p ON p.oid=to_regprocedure(e.signature) LEFT JOIN pg_language l ON l.oid=p.prolang'''


def authority_query():
    # Existing protected ledger and tombstone triggers are dependencies, not edits.
    triples=[('attempts','protect_attempt','protect_attempt'),('slots','protect_slot','protect_slot'),
     ('objects','protect_object','protect_object'),('cleanup','protect_cleanup','protect_cleanup'),
     ('web_images','protect_web_image','protect_web_image'),('publications','protect_publication','protect_publication'),
     ('multipart_sessions','protect_multipart_session','protect_multipart_session'),
     ('managed_image_additions_v1','protect_managed_image_addition_v1','protect_managed_image_addition_v1')]
    trigger_values=',\n'.join('('+','.join(literal(x) for x in ('listing_publication_private.'+table,name,'listing_publication_private.'+fn+'()'))+
       ','+str(31 if table in ('multipart_sessions','managed_image_additions_v1') else 27)+')' for table,name,fn in triples)
    relations=['attempts','slots','objects','cleanup','web_images','publications','multipart_attempts',
     'multipart_sessions','managed_image_additions_v1','write_settlements','source_no_release','source_recorded_no_release']
    table_values=','.join('('+literal('listing_publication_private.'+x)+')' for x in relations)
    return '''WITH expected_triggers(relation_name,name,function_name,type) AS (VALUES
'''+trigger_values+'''), expected_tables(name) AS (VALUES '''+table_values+''')
SELECT
 current_user='postgres' AND session_user='postgres'
 AND current_setting('server_version_num')::integer >=170000
 AND EXISTS(SELECT 1 FROM pg_roles WHERE rolname='postgres' AND NOT rolsuper AND rolcreaterole AND rolbypassrls)
 AND EXISTS(SELECT 1 FROM pg_roles WHERE rolname='selqiro_listing_final_writer_v1'
  AND NOT rolcanlogin AND NOT rolsuper AND NOT rolcreatedb AND NOT rolcreaterole
  AND NOT rolinherit AND NOT rolreplication AND NOT rolbypassrls)
 AND pg_has_role('postgres','selqiro_listing_final_writer_v1','USAGE')
 AND pg_has_role('postgres','selqiro_listing_final_writer_v1','SET')
 AND NOT has_schema_privilege('selqiro_listing_final_writer_v1','public','CREATE')
 AND NOT EXISTS(SELECT 1 FROM pg_roles r WHERE r.rolname IN('anon','authenticated','service_role','authenticator')
  AND (pg_has_role(r.oid,'postgres','MEMBER') OR pg_has_role(r.oid,'selqiro_listing_final_writer_v1','MEMBER')))
 AND NOT EXISTS(SELECT 1 FROM pg_roles r WHERE r.rolname IN('anon','authenticated','service_role')
  AND (has_schema_privilege(r.oid,'listing_publication_private','USAGE')
   OR has_schema_privilege(r.oid,'listing_publication_private','CREATE')
   OR has_function_privilege(r.oid,'public.record_listing_cleanup_v1(uuid,uuid,text)','EXECUTE')
   OR has_function_privilege(r.oid,'jobs_private.require_available_accounts_v1(uuid,uuid)','EXECUTE')))
 AND (SELECT coalesce(bool_and(c.oid IS NOT NULL AND c.relkind='r' AND c.relrowsecurity
  AND pg_get_userbyid(c.relowner)='postgres'),false)
  FROM expected_tables e LEFT JOIN pg_class c ON c.oid=to_regclass(e.name))
 AND (SELECT coalesce(bool_and(t.oid IS NOT NULL AND t.tgenabled='O' AND NOT t.tgisinternal
  AND t.tgfoid=to_regprocedure(e.function_name) AND t.tgqual IS NULL AND t.tgtype=e.type
  AND t.tgattr=''::int2vector AND t.tgnargs=0 AND octet_length(t.tgargs)=0 AND t.tgconstraint=0),false)
  FROM expected_triggers e LEFT JOIN pg_trigger t ON t.tgrelid=to_regclass(e.relation_name) AND t.tgname=e.name)
 AND (SELECT count(*)=1 FROM listing_publication_private.hosted_preview_settings)
 AND EXISTS(SELECT 1 FROM listing_publication_private.hosted_preview_settings
  WHERE singleton AND project_ref='vyjletlmwoiwxsnsunlm'
   AND instance_id='2d088814-0900-448a-a9d1-7b05470cb1d2'::uuid
   AND release_id='listing-publication-hosted-preview-v1' AND enabled AND release_ready
   AND storage_authority_version='source-part-rfc3986-v1')
 AND listing_publication_private.hosted_storage_contract_ready()'''


def build(source_root,native_catalog):
    deps=retained(source_root)
    if public_manifest(deps)!=json.loads((HERE/'dependency-pins.json').read_text())['functions']:
        raise ValueError('Dependency source drift')
    target=json.loads(Path(native_catalog).read_text())
    parsed={d['name']:d for file in MODULES for d in declarations((HERE/file).read_text())}
    for f in target['functions']:
        declared=parsed[f['signature'].split('(')[0]]
        for field in ('prosrc_sha256','configuration','security_definer','volatility','language'):
            if declared[field]!=f[field]:
                raise ValueError('Native target declaration drift: '+f['signature']+'/'+field)
    if len(target['functions'])!=len(parsed) or len(parsed)!=10:
        raise ValueError('Target function inventory mismatch')
    # Mechanically retain the entire prior expression after the one new OR.
    old=next(x for x in deps if x['signature']==FINALITY)
    updated=parsed[FINALITY.split('(')[0]]['body']
    prefix='\n SELECT listing_publication_private.hosted_terminal_web_deleted_v1(p_id) OR\n '
    if not updated.startswith(prefix) or '\n SELECT '+updated[len(prefix):]!=old['body']:
        raise ValueError('Original finality alternatives changed')
    dep_sql=dependency_query(deps)
    auth_sql=authority_query()
    catalog_sql=(HERE/'catalog.sql').read_text().rstrip().rstrip(';')
    wanted=literal(compact(target))+'::jsonb'
    names=[f['signature'].split('(')[0] for f in target['functions'] if f['signature']!=FINALITY]
    name_list='ARRAY['+','.join(literal(x) for x in names)+']::text[]'
    collision="(SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname||'.'||p.proname=ANY("+name_list+"))"
    prior_finality=next(f.copy() for f in target['functions'] if f['signature']==FINALITY)
    for field in ('prosrc_sha256','configuration','security_definer','volatility','language','owner'):
        prior_finality[field]=old[field]
    # This is the one retained function whose body changes. Match its full old
    # catalog contract on the fresh path, not merely its old body hash.
    absent_base="to_regclass('"+RECEIPT+"') IS NULL AND "+collision+"=0 AND "
    prior_facts=literal(compact(prior_finality))+'::jsonb'
    def prior_exact(record):
        return "(SELECT f FROM jsonb_array_elements("+record+"->'functions') f WHERE f->>'signature'="+literal(FINALITY)+") = "+prior_facts
    absent=absent_base+prior_exact('contract')
    fresh=absent_base+prior_exact('actual')
    manifest={'source_commit':COMMIT,'target':target,'dependencies':public_manifest(deps),
      'retained_metadata_view_sources':[{k:v for k,v in x.items() if k!='definition'} for x in retained_views(source_root)],
      'source_modules':{name:sha((HERE/name).read_bytes()) for name in MODULES}}
    contract_hash=sha(compact(manifest))
    expected={'format':'selqiro-terminal-upload-cleanup-install-v1','status':'ok',
      'release':'terminal-upload-cleanup-20261204','contract_sha256':contract_hash,
      'installed':True,'functions_verified':True,'authority_verified':True,'cleanup_dispatched':False}
    select='''WITH actual AS ('''+catalog_sql+'''), assessed AS (
 SELECT contract,('''+dep_sql+''') AS dependencies_ok,('''+auth_sql+''') AS base_authority_ok,
 '''+wanted+''' AS expected FROM actual
), checked AS (SELECT *,coalesce(dependencies_ok AND contract->'functions'=expected->'functions',false) AS functions_ok,
 coalesce(base_authority_ok AND contract->'receipt'=expected->'receipt' AND contract->'metadata_views'=expected->'metadata_views'
 AND '''+collision+'''=9,false) AS authority_ok FROM assessed)
SELECT jsonb_build_object('format','selqiro-terminal-upload-cleanup-install-v1',
 'status',CASE WHEN functions_ok AND authority_ok THEN 'ok' ELSE 'unknown' END,
 'release','terminal-upload-cleanup-20261204','contract_sha256',CASE WHEN functions_ok AND authority_ok THEN '''+literal(contract_hash)+''' END,
 'observed_at',to_char(clock_timestamp() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
 'installed',functions_ok AND authority_ok,'functions_verified',functions_ok,'authority_verified',authority_ok,
 'cleanup_dispatched',false) AS result FROM checked;'''
    preflight='''BEGIN READ ONLY;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='15s';
WITH actual AS ('''+catalog_sql+''') SELECT jsonb_build_object(
 'format','selqiro-terminal-upload-cleanup-preflight-v1','dependencies_verified',('''+dep_sql+'''),
 'authority_verified',('''+auth_sql+'''),'absent',('''+absent+'''),
 'installed',contract='''+wanted+''') AS result FROM actual;
COMMIT;
'''
    guarded='''-- One bounded, atomic installation. No cleanup/provider work occurs here.
BEGIN ISOLATION LEVEL READ COMMITTED;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='20s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='25s';
SET LOCAL check_function_bodies=on;
DO $install$
DECLARE actual jsonb; wanted constant jsonb:='''+wanted+'''; fresh boolean;
BEGIN
 IF current_setting('transaction_read_only')<>'off' OR ('''+dep_sql+''') IS DISTINCT FROM true
  OR ('''+auth_sql+''') IS DISTINCT FROM true THEN RAISE EXCEPTION 'terminal_cleanup_dependency_contract' USING ERRCODE='55000'; END IF;
 SELECT contract INTO actual FROM ('''+catalog_sql+''') q;
 IF actual->'metadata_views' IS DISTINCT FROM wanted->'metadata_views' THEN
  RAISE EXCEPTION 'terminal_cleanup_metadata_contract' USING ERRCODE='55000'; END IF;
 fresh:=('''+fresh+''');
 IF fresh THEN
'''
    for name in MODULES:
        body=(HERE/name).read_text()
        # Preserve every byte of the reviewed module, including function body
        # whitespace, independently of SQL dollar quoting and transport framing.
        encoded=base64.b64encode(body.encode()).decode()
        guarded+="  EXECUTE convert_from(decode('"+encoded+"','base64'),'UTF8');\n"
    guarded+=''' ELSIF actual IS DISTINCT FROM wanted OR '''+collision+'''<>9 THEN
  RAISE EXCEPTION 'terminal_cleanup_unrecognized_installation' USING ERRCODE='55000';
 END IF;
 SELECT contract INTO actual FROM ('''+catalog_sql+''') q;
 IF actual IS DISTINCT FROM wanted OR '''+collision+'''<>9 THEN
  RAISE EXCEPTION 'terminal_cleanup_target_contract' USING ERRCODE='55000'; END IF;
 IF fresh AND EXISTS(SELECT 1 FROM listing_publication_private.terminal_web_cleanup_receipts_v1) THEN
  RAISE EXCEPTION 'terminal_cleanup_receipt_must_start_empty' USING ERRCODE='55000'; END IF;
END $install$;
NOTIFY pgrst, 'reload schema';
COMMIT;
-- Report only after COMMIT; all success fields are derived from fresh catalog checks.
BEGIN READ ONLY;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='15s';
'''+select+'\nCOMMIT;\n'
    if len(guarded.encode())>128*1024:
        raise ValueError('Installer exceeds fixed 128 KiB dispatch bound')
    (HERE/'apply.sql').write_text(guarded)
    (HERE/'preflight.sql').write_text(preflight)
    (HERE/'verify.sql').write_text("BEGIN READ ONLY;\nSET LOCAL search_path=pg_catalog,pg_temp;\nSET LOCAL statement_timeout='15s';\n"+select+'\nCOMMIT;\n')
    contract={'format':'selqiro-terminal-upload-cleanup-database-contract-v1','expected_result':expected,
      'contract_sha256':contract_hash,'manifest':manifest,
      'files':{x:sha((HERE/x).read_bytes()) for x in ('apply.sql','preflight.sql','verify.sql','catalog.sql')},
      'installer_query_bytes':len(guarded.encode()),'only_new_receipt_table_and_scoped_functions':True,
      'existing_finality_alternatives_preserved_verbatim':True,'runtime_concurrency_tested':False}
    (HERE/'database-contract.json').write_text(json.dumps(contract,indent=2,sort_keys=True)+'\n')
    print(json.dumps({'installer_query_bytes':len(guarded.encode()),'contract_sha256':contract_hash,'functions':len(parsed)}))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-root',type=Path,required=True)
    parser.add_argument('--native-catalog',type=Path,required=True)
    args=parser.parse_args()
    build(args.source_root,args.native_catalog)
