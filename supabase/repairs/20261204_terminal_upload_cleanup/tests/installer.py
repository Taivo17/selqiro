"""Execute the exact guarded installer and concrete drift gates on disposable PG.

No server/socket, credentials, hosted database or provider operation is used.
The second successful install is an isolated idempotency test, never a production
retry. Each rejected exact installer is followed by executable state checks.
"""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile

from native import build_sql
from source_pins import sha

HERE=Path(__file__).resolve().parent
REPAIR=HERE.parent


def preparation():
    tables=('attempts','slots','objects','cleanup','web_images','publications',
      'multipart_attempts','multipart_sessions','managed_image_additions_v1',
      'write_settlements','source_no_release','source_recorded_no_release')
    triples=(('attempts','protect_attempt'),('slots','protect_slot'),
      ('objects','protect_object'),('web_images','protect_web_image'),
      ('publications','protect_publication'),('multipart_sessions','protect_multipart_session'),
      ('managed_image_additions_v1','protect_managed_image_addition_v1'))
    sql='\n'.join('ALTER TABLE listing_publication_private.'+t+' ENABLE ROW LEVEL SECURITY;' for t in tables)
    for table,trigger in triples:
        events='INSERT OR UPDATE OR DELETE' if table in ('multipart_sessions','managed_image_additions_v1') else 'UPDATE OR DELETE'
        sql+='\nCREATE TRIGGER '+trigger+' BEFORE '+events+' ON listing_publication_private.'+table+' FOR EACH ROW EXECUTE FUNCTION listing_publication_private.'+trigger+'();'
    return sql+'\n'


def results(stdout):
    records=re.findall(r'^\s*1: result = "(.*)"\s+\(typeid = ',stdout.decode(),re.M)
    return [json.loads(x) for x in records]


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--postgres-bin',type=Path,required=True)
    p.add_argument('--source-root',type=Path,required=True)
    p.add_argument('--output-dir',type=Path,required=True)
    args=p.parse_args()
    if os.geteuid()==0:
        raise SystemExit('Run this disposable fixture as a non-root user.')
    args.output_dir.mkdir(parents=True,exist_ok=True)
    run_dir=Path(tempfile.mkdtemp(prefix='installer-terminal-',dir=args.output_dir)).resolve()
    commands=[]
    def run(label,sql=None,expected_error=None,initialize=False,bootstrap=False):
        # A separate synthetic bootstrap role lets postgres have the exact
        # hosted non-superuser attributes without changing the engine bootstrap.
        payload=sql
        if sql is not None and not bootstrap:
            sql='SET SESSION AUTHORIZATION postgres;\n\n'+sql
        argv=([args.postgres_bin/'initdb','-D',run_dir/'data','-U','terminal_fixture_bootstrap','--encoding=UTF8','--locale=C','--auth-local=reject','--auth-host=reject']
          if initialize else [args.postgres_bin/'postgres','--single','-D',run_dir/'data','-j','postgres'])
        if sql is not None:
            (run_dir/(label+'.sql')).write_text(sql)
        result=subprocess.run([str(x) for x in argv],input=None if sql is None else sql.encode(),capture_output=True,timeout=60)
        (run_dir/(label+'.stdout')).write_bytes(result.stdout)
        (run_dir/(label+'.stderr')).write_bytes(result.stderr)
        errors=re.findall(r'\b(ERROR|FATAL|PANIC):\s+([^\n]*)',result.stderr.decode())
        commands.append({'label':label,'exit_code':result.returncode,'sql_sha256':None if sql is None else sha(sql),
            'payload_sql_sha256':None if payload is None else sha(payload),
            'stdout_sha256':sha(result.stdout),'stderr_sha256':sha(result.stderr),'observed_errors':errors})
        if result.returncode or (errors!=[('ERROR',expected_error)] if expected_error else bool(errors)):
            print(json.dumps({'label':label,'errors':errors,'stderr_file':str(run_dir/(label+'.stderr'))}))
            raise RuntimeError('Unexpected native installer result: '+label)
        return result
    def output(label,sql):
        values=results(run(label,sql).stdout)
        if len(values)!=1:
            raise RuntimeError('Expected exactly one native JSON result: '+label)
        return values[0]
    def preflight(label,dependencies=True,authority=True,absent=True,installed=False):
        value=output(label,(REPAIR/'preflight.sql').read_text())
        expected={'format':'selqiro-terminal-upload-cleanup-preflight-v1','dependencies_verified':dependencies,
          'authority_verified':authority,'absent':absent,'installed':installed}
        if value!=expected:
            raise RuntimeError('Preflight mismatch: '+label+' '+json.dumps(value))
    def exact_installed(label):
        value=output(label,(REPAIR/'apply.sql').read_text())
        stamp=value.pop('observed_at',None)
        if value!=contract['expected_result'] or not isinstance(stamp,str) or not re.fullmatch(r'\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z',stamp):
            raise RuntimeError('Installer receipt mismatch: '+label+' '+json.dumps(value))

    contract=json.loads((REPAIR/'database-contract.json').read_text())
    for name,pin in contract['files'].items():
        if sha((REPAIR/name).read_bytes())!=pin:
            raise RuntimeError('Installer input file changed: '+name)
    run('initdb',initialize=True)
    run('create-synthetic-owner','CREATE ROLE postgres NOSUPERUSER CREATEROLE BYPASSRLS;\nALTER DATABASE postgres OWNER TO postgres;\n',bootstrap=True)
    baseline,deps=build_sql(args.source_root,include_tests=False)
    run('baseline',baseline+preparation())
    preflight('pristine-preflight')

    dependency=next(x for x in deps if x['signature']=='listing_publication_private.lock_account_upload_actor_v1(uuid,uuid)')
    run('inject-null-config','ALTER FUNCTION '+dependency['signature']+' RESET ALL;\n')
    preflight('null-config-preflight',dependencies=False)
    run('null-config-rejected',(REPAIR/'apply.sql').read_text(),expected_error='terminal_cleanup_dependency_contract')
    preflight('null-config-still-absent',dependencies=False)
    restored=re.sub(r'\bCREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\b','CREATE OR REPLACE FUNCTION',dependency['definition'],count=1,flags=re.I)
    run('restore-config',restored+'\n')
    preflight('config-restored')

    run('inject-wrong-events','DROP TRIGGER protect_attempt ON listing_publication_private.attempts;\n'
      'CREATE TRIGGER protect_attempt BEFORE INSERT ON listing_publication_private.attempts '
      'FOR EACH ROW EXECUTE FUNCTION listing_publication_private.protect_attempt();\n')
    preflight('wrong-events-preflight',authority=False)
    run('wrong-events-rejected',(REPAIR/'apply.sql').read_text(),expected_error='terminal_cleanup_dependency_contract')
    preflight('wrong-events-still-absent',authority=False)
    run('restore-events','DROP TRIGGER protect_attempt ON listing_publication_private.attempts;\n'
      'CREATE TRIGGER protect_attempt BEFORE UPDATE OR DELETE ON listing_publication_private.attempts '
      'FOR EACH ROW EXECUTE FUNCTION listing_publication_private.protect_attempt();\n')
    preflight('events-restored')

    run('inject-prior-finality-drift','ALTER FUNCTION listing_publication_private.multipart_object_fully_deleted(uuid) SECURITY DEFINER;\n')
    preflight('prior-finality-drift-preflight',absent=False)
    run('prior-finality-drift-rejected',(REPAIR/'apply.sql').read_text(),expected_error='terminal_cleanup_unrecognized_installation')
    prior_drift=output('prior-finality-drift-preserved',"SELECT jsonb_build_object('definer',prosecdef,'receipt_absent',to_regclass('listing_publication_private.terminal_web_cleanup_receipts_v1') IS NULL) AS result FROM pg_proc WHERE oid='listing_publication_private.multipart_object_fully_deleted(uuid)'::regprocedure;\n")
    if prior_drift!={'definer':True,'receipt_absent':True}:
        raise RuntimeError('Rejected installer changed the unrecognized prior finality contract')
    run('restore-prior-finality','ALTER FUNCTION listing_publication_private.multipart_object_fully_deleted(uuid) SECURITY INVOKER;\n')
    preflight('prior-finality-restored')

    run('inject-prior-finality-extra-grant','GRANT EXECUTE ON FUNCTION listing_publication_private.multipart_object_fully_deleted(uuid) TO service_role;\n')
    preflight('prior-finality-extra-grant-preflight',absent=False)
    run('prior-finality-extra-grant-rejected',(REPAIR/'apply.sql').read_text(),expected_error='terminal_cleanup_unrecognized_installation')
    extra_grant=output('prior-finality-extra-grant-preserved',"SELECT jsonb_build_object('extra_grant',has_function_privilege('service_role','listing_publication_private.multipart_object_fully_deleted(uuid)','EXECUTE'),'receipt_absent',to_regclass('listing_publication_private.terminal_web_cleanup_receipts_v1') IS NULL) AS result;\n")
    if extra_grant!={'extra_grant':True,'receipt_absent':True}:
        raise RuntimeError('Rejected installer changed the unrecognized prior ACL')
    run('restore-prior-finality-acl','REVOKE EXECUTE ON FUNCTION listing_publication_private.multipart_object_fully_deleted(uuid) FROM service_role;\n')
    preflight('prior-finality-acl-restored')

    exact_installed('fresh-install')
    preflight('installed-preflight',absent=False,installed=True)
    exact_installed('recognized-installed-noop')
    counts=output('no-work-dispatched',"SELECT jsonb_build_object('receipts',(SELECT count(*) FROM listing_publication_private.terminal_web_cleanup_receipts_v1),"
      "'cleanup',(SELECT count(*) FROM listing_publication_private.cleanup),'objects',(SELECT count(*) FROM listing_publication_private.objects)) AS result;\n")
    if counts!={'receipts':0,'cleanup':0,'objects':0}:
        raise RuntimeError('Installer dispatched or fabricated work')

    drift="CREATE OR REPLACE FUNCTION listing_publication_private.terminal_upload_absent_v1(p_object uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$ SELECT false $$;\n"
    run('inject-installed-body-drift',drift)
    preflight('installed-body-drift-preflight',absent=False)
    run('installed-body-drift-rejected',(REPAIR/'apply.sql').read_text(),expected_error='terminal_cleanup_unrecognized_installation')
    drift_check=output('body-drift-preserved',"SELECT jsonb_build_object('body',prosrc,'receipts',(SELECT count(*) FROM listing_publication_private.terminal_web_cleanup_receipts_v1)) AS result FROM pg_proc WHERE oid='listing_publication_private.terminal_upload_absent_v1(uuid)'::regprocedure;\n")
    if drift_check!={'body':' SELECT false ','receipts':0}:
        raise RuntimeError('Rejected installer changed the unrecognized installation')

    report={'format':'selqiro-terminal-cleanup-native-installer-tests-v1','passed':True,
      'postgres_version':'17.6','test_gates':10,'run_directory':str(run_dir),'commands':commands,
      'contract_sha256':contract['contract_sha256'],'apply_sql_sha256':contract['files']['apply.sql'],
      'gates':['pristine-preflight','NULL-dependency-config-refused-with-no-DDL','wrong-trigger-events-refused-with-no-DDL',
        'prior-finality-full-contract-drift-refused','prior-finality-extra-ACL-refused',
        'fresh-install-and-derived-post-COMMIT-receipt','exact-installed-noop','zero-cleanup-dispatched',
        'installed-body-drift-refused','unrecognized-body-preserved'],
      'real_roles_and_transactions':True,'server_or_socket_started':False,'production_or_existing_cluster_used':False,
      'credential_reads':0,'external_network_requests':0,'real_concurrency_tested':False}
    (args.output_dir/'installer-report.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps({k:v for k,v in report.items() if k!='commands'},indent=2))


if __name__=='__main__':
    main()
