"""Execute real PostgreSQL roles, functions, guards and transaction assertions.

Uses a fresh single-user cluster. No server/socket, provider, credentials or
existing database. Retained helpers are loaded verbatim from pinned source.
"""
import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent))
from source_pins import retained, retained_views, public_manifest, sha


def build_sql(source_root,include_tests=True):
    deps=retained(source_root)
    pins=json.loads((HERE.parent/'dependency-pins.json').read_text())['functions']
    if public_manifest(deps)!=pins:
        raise ValueError('Retained source provenance differs from accepted dependency-pins.json')
    blocks=[(HERE/'fixture.sql').read_text()]
    blocks += [v['definition'] for v in retained_views(source_root)]
    blocks += [d['definition'] for d in deps]
    blocks.append('''
GRANT SELECT ON ALL TABLES IN SCHEMA listing_publication_private,service_publication_private,horse_publication_private TO selqiro_listing_final_writer_v1;
GRANT UPDATE ON listing_publication_private.cleanup TO selqiro_listing_final_writer_v1;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA listing_publication_private,jobs_private FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA listing_publication_private TO selqiro_listing_final_writer_v1;
GRANT USAGE ON SCHEMA public TO service_role,anon,authenticated,selqiro_listing_final_writer_v1;
GRANT CREATE ON SCHEMA public TO selqiro_listing_final_writer_v1;
ALTER FUNCTION public.record_listing_cleanup_v1(uuid,uuid,text) OWNER TO selqiro_listing_final_writer_v1;
REVOKE CREATE ON SCHEMA public FROM selqiro_listing_final_writer_v1;
REVOKE ALL ON FUNCTION public.record_listing_cleanup_v1(uuid,uuid,text) FROM PUBLIC,anon,authenticated,service_role;
ALTER TABLE listing_publication_private.cleanup ENABLE ROW LEVEL SECURITY;
CREATE POLICY existing_cleanup_writer ON listing_publication_private.cleanup TO selqiro_listing_final_writer_v1 USING(true) WITH CHECK(true);
CREATE TRIGGER protect_cleanup BEFORE UPDATE OR DELETE ON listing_publication_private.cleanup
 FOR EACH ROW EXECUTE FUNCTION listing_publication_private.protect_cleanup();
GRANT USAGE ON SCHEMA test_terminal TO service_role,anon,authenticated,selqiro_listing_final_writer_v1;
GRANT INSERT ON test_terminal.checks TO service_role,anon,authenticated,selqiro_listing_final_writer_v1;
''')
    if not include_tests:
        return '\n\n'.join(blocks)+'\n\n',deps
    blocks += [(HERE.parent/name).read_text() for name in ('01_terminal_proof.sql','02_terminal_worker.sql','03_authority.sql')]
    blocks += [(HERE/name).read_text() for name in ('behavior.sql','negative.sql','preservation.sql') if (HERE/name).exists()]
    blocks.append('''
DO $finish$ BEGIN
 IF (SELECT count(*) FROM test_terminal.checks)<50 THEN RAISE EXCEPTION 'TEST_SUITE_INCOMPLETE'; END IF;
END $finish$;
SELECT 'SELQIRO_TERMINAL_NATIVE_PASSED:'||count(*)::text AS result FROM test_terminal.checks;
SELECT 'SELQIRO_TERMINAL_CASES:'||jsonb_agg(name ORDER BY name)::text AS result FROM test_terminal.checks;
''')
    catalog=(HERE.parent/'catalog.sql').read_text().rstrip().rstrip(';')
    blocks.append("SET search_path=pg_catalog,pg_temp;\nSELECT 'SELQIRO_TERMINAL_CATALOG:'||replace(encode(convert_to(contract::text,'UTF8'),'base64'),E'\\n','') AS result FROM ("+catalog+") q;")
    return '\n\n'.join(blocks)+'\n\n',deps


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--postgres-bin',type=Path,required=True)
    parser.add_argument('--source-root',type=Path,required=True)
    parser.add_argument('--output-dir',type=Path,required=True)
    args=parser.parse_args()
    if os.geteuid()==0:
        raise SystemExit('Run the disposable PostgreSQL fixture as a non-root user.')
    args.output_dir.mkdir(parents=True,exist_ok=True)
    run_dir=Path(tempfile.mkdtemp(prefix='native-terminal-',dir=args.output_dir)).resolve()
    commands=[]
    def run(argv,label,sql=None):
        result=subprocess.run([str(x) for x in argv],input=sql,capture_output=True,timeout=60)
        (run_dir/(label+'.stdout')).write_bytes(result.stdout)
        (run_dir/(label+'.stderr')).write_bytes(result.stderr)
        commands.append({'label':label,'exit_code':result.returncode,'stdout_sha256':sha(result.stdout),'stderr_sha256':sha(result.stderr)})
        if result.returncode or any(x in result.stderr for x in (b'ERROR:',b'FATAL:',b'PANIC:')):
            print(result.stderr.decode(errors='replace')[-16000:])
            raise RuntimeError('Synthetic PostgreSQL execution failed: '+label)
        return result
    run([args.postgres_bin/'initdb','-D',run_dir/'data','-U','postgres','--encoding=UTF8','--locale=C','--auth-local=reject','--auth-host=reject'],'initdb')
    sql,deps=build_sql(args.source_root)
    (run_dir/'fixture-and-tests.sql').write_text(sql)
    result=run([args.postgres_bin/'postgres','--single','-D',run_dir/'data','-j','postgres'],'suite',sql.encode())
    matches=re.findall(rb'SELQIRO_TERMINAL_NATIVE_PASSED:(\d+)',result.stdout)
    if len(matches)!=1 or int(matches[0])<50:
        raise RuntimeError('Missing exact successful executable-suite marker')
    catalog=re.findall(rb'SELQIRO_TERMINAL_CATALOG:([A-Za-z0-9+/=]+)',result.stdout)
    if len(catalog)!=1:
        raise RuntimeError('Missing exact executable catalog contract')
    (args.output_dir/'native-catalog.json').write_text(json.dumps(json.loads(base64.b64decode(catalog[0])),indent=2,sort_keys=True)+'\n')
    report={'format':'selqiro-terminal-cleanup-native-sql-tests-v1','passed':True,
        'postgres_version':'17.6','test_cases':int(matches[0]),'sql_sha256':sha(sql),
        'run_directory':str(run_dir),'commands':commands,'dependency_functions':len(deps),
        'tests_executed':True,'real_roles_and_transactions':True,'retained_cleanup_trigger_executed':True,
        'real_concurrency_tested':False,'concurrency_limit':'Single-user runtime; no simultaneous sessions.',
        'server_or_socket_started':False,'production_or_existing_cluster_used':False,'credential_reads':0,'external_network_requests':0}
    (args.output_dir/'native-report.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report,indent=2))


if __name__=='__main__':
    main()
