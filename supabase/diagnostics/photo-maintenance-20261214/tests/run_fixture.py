"""Focused SQL diagnostic proof in a fresh single-user PG17 cluster only."""
import argparse
import hashlib
import importlib.util
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time

sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[3]
NONCE='0123456789abcdef0123456789abcdef'


def load(name,path):
    spec=importlib.util.spec_from_file_location(name,path)
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
    return module


def parse(raw):
    matches=list(re.finditer(rb'\d+: result = "',raw))
    if len(matches)!=1:raise AssertionError('Expected exactly one result')
    return json.JSONDecoder().raw_decode(raw.decode(),matches[0].end())[0]


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--postgres-bin',type=Path,required=True)
    parser.add_argument('--output-dir',type=Path,required=True)
    parser.add_argument('--case',choices=['all','missing-function'],default='all')
    args=parser.parse_args();args.output_dir.mkdir(parents=True,exist_ok=True)
    run=Path(tempfile.mkdtemp(prefix='photo-readonly-',dir=args.output_dir));data=run/'data'
    cases=[];commands=[]
    def execute(label,sql=None,init=False):
        cmd=([args.postgres_bin/'initdb','-D',data,'-U','postgres','--encoding=UTF8','--locale=C','--auth-local=reject','--auth-host=reject'] if init
          else [args.postgres_bin/'postgres','--single','-D',data,'-j','postgres'])
        started=time.monotonic()
        p=subprocess.run([str(x) for x in cmd],input=None if sql is None else sql.encode(),capture_output=True,timeout=40)
        (run/(label+'.stdout')).write_bytes(p.stdout);(run/(label+'.stderr')).write_bytes(p.stderr)
        commands.append({'stage':label,'exit_code':p.returncode,'elapsed_ms':round((time.monotonic()-started)*1000),
          'stdout_sha256':hashlib.sha256(p.stdout).hexdigest(),'stderr_sha256':hashlib.sha256(p.stderr).hexdigest()})
        if p.returncode or re.search(rb'(ERROR|PANIC|FATAL):',p.stderr):
            raise AssertionError(label+': '+p.stderr.decode()[-4000:])
        return p.stdout
    def check(name,condition):
        if not condition:raise AssertionError(name)
        cases.append(name)
    def report(synthetic_faults):
        result={'format':'selqiro-photo-diagnostic-native-proof-v1','passed':True,'checks':cases,'check_count':len(cases),
          'postgres_version':'17.6','query_sha256':hashlib.sha256((HERE.parent/'diagnostic.sql').read_bytes()).hexdigest(),
          'synthetic_faults':synthetic_faults,'real_retained_sql_bodies':True,'single_user_only':True,
          'application_gateway_tested':False,'production_access':False,'network_requests':0,'commands':commands}
        target=args.output_dir/('native-report.json' if args.case=='all' else 'native-missing-function-report.json')
        target.write_text(json.dumps(result,indent=2)+'\n')
        print(json.dumps({'passed':True,'checks':len(cases),'report':str(target)}))
    builder=load('diagnostic_builder',HERE.parent/'build.py')
    retained=load('diagnostic_retained_fixture',ROOT/'supabase/repairs/20261206_cleanup_claim_planning/tests/native.py')
    sql,provenance=retained.build_fixture(ROOT,include_seed=False)
    declarations=builder.declarations()
    for item in declarations:
        sql+='\n'+item['definition'].replace('CREATE FUNCTION','CREATE OR REPLACE FUNCTION',1)+'\n'
    sql+='''
REVOKE ALL ON FUNCTION public.get_my_listing_cleanup_summary_v1(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_my_listing_cleanup_summary_v1(uuid,uuid) TO authenticated;
INSERT INTO public.identities VALUES(test_terminal.uid(31),'private',test_terminal.uid(3),NULL,'active');
INSERT INTO public.profiles VALUES(test_terminal.uid(3),test_terminal.uid(31));
ALTER ROLE authenticator SET statement_timeout='8s';
ALTER ROLE authenticator SET lock_timeout='8s';
SELECT test_terminal.make_published(200,1);
SELECT test_terminal.make_published(201,2);
-- Unknown account objects must never enter one of the selected scopes.
INSERT INTO public.identities VALUES(test_terminal.uid(41),'private',test_terminal.uid(4),NULL,'active');
INSERT INTO public.profiles VALUES(test_terminal.uid(4),test_terminal.uid(41));
INSERT INTO listing_publication_private.attempts VALUES(test_terminal.uid(90000),test_terminal.uid(4),test_terminal.uid(41),gen_random_uuid(),NULL,NULL,'{}','published',now(),now(),now());
INSERT INTO listing_publication_private.objects VALUES(test_terminal.uid(90001),test_terminal.uid(90000),test_terminal.uid(90002),'source','listing-publication-private','NEVER_EXPORT_SECRET_PATH',999,NULL,NULL);
ANALYZE;
'''
    execute('init',init=True);execute('fixture',sql)
    diagnostic=(HERE.parent/'diagnostic.sql').read_text().replace('__RUN_NONCE__',NONCE)
    def observe(label,override=None):
        value=parse(execute(label,diagnostic if override is None else override))
        check(label+'_readonly',value['transaction']['read_only'] and value['transaction']['isolation']=='read committed')
        text=json.dumps(value)
        check(label+'_no_identifiers',not re.search(r'[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}',text))
        check(label+'_no_content','NEVER_EXPORT_SECRET_PATH' not in text and 'SQLERRM' not in text)
        (args.output_dir/(label+'.json')).write_text(json.dumps(value,indent=2)+'\n')
        return value
    if args.case=='missing-function':
        execute('missing_function_setup','DROP FUNCTION public.get_my_listing_cleanup_summary_v1(uuid,uuid);')
        missing=observe('missing_function')
        item=next(f for f in missing['catalog']['functions'] if f['signature']==builder.SPECS[0][0])
        check('missing_function_metadata_complete',missing['settings']['metadata_status']=='ok' and len(missing['catalog']['functions'])==16)
        check('missing_function_catalog_nullable',item['exists'] is False and all(item[k] is None for k in
            ['owner','language','security_definer','volatility','body_sha256','configuration_sha256']))
        check('missing_function_effective_privileges_unknown',all(v is None for v in item['effective_execute'].values()) and item['acl']==[])
        check('missing_function_skips_aggregate',not missing['scope']['definitions_match'] and
            missing['scope']['selected_profile_count']==0 and all(x['status']=='skipped' for x in missing['observations']))
        contract=json.loads((HERE.parent/'expected-contract.json').read_text())
        fields=contract['result_schema']['properties']['catalog']['properties']['functions']['items']['properties']
        check('nullable_enums_accept_missing_metadata',all('null' in fields[k]['type'] and None in fields[k]['enum']
            for k in ['owner','language','volatility']))
        report(['missing_summary_function'])
        return
    good=observe('baseline')
    check('complete_metadata',good['settings']['metadata_status']=='ok' and len(good['catalog']['functions'])==16)
    check('exact_retained_catalog',good['scope']['definitions_match'])
    check('bounded_three_profiles',good['scope']['allowed_actor_count']==3 and good['scope']['selected_profile_count']==3)
    check('every_profile_observed',[x['status'] for x in good['observations']]==['ok']*3)
    check('exact_scoped_counts',[x['summary']['pending'] for x in good['observations']]==[1,1,0])
    check('no_foreign_bytes',good['observations'][2]['summary']['reserved_bytes']==0)
    check('role_timeout_evidence',{'role':'authenticator','database_scope':'all','name':'statement_timeout','value':'8s'} in good['settings']['role_overrides'])
    execute('over_limit_setup','INSERT INTO listing_publication_private.hosted_preview_actors VALUES(test_terminal.uid(4));')
    over=observe('over_limit')
    check('over_limit_skips',over['scope']['limit_exceeded'] and over['scope']['selected_profile_count']==0 and all(x['status']=='skipped' for x in over['observations']))
    execute('over_limit_restore','DELETE FROM listing_publication_private.hosted_preview_actors WHERE actor_user_id=test_terminal.uid(4);')
    execute('drift_setup','ALTER FUNCTION listing_publication_private.multipart_object_fully_deleted(uuid) SET join_collapse_limit=1;')
    drift=observe('definition_drift')
    check('drift_skips',not drift['scope']['definitions_match'] and all(x['status']=='skipped' for x in drift['observations']))
    execute('drift_restore','ALTER FUNCTION listing_publication_private.multipart_object_fully_deleted(uuid) RESET join_collapse_limit;')
    execute('disabled_setup','UPDATE listing_publication_private.hosted_preview_settings SET enabled=false;')
    disabled=observe('disabled')
    check('disabled_observed',disabled['settings']['hosted']['enabled'] is False and all(x['status']=='skipped' for x in disabled['observations']))
    execute('disabled_restore','UPDATE listing_publication_private.hosted_preview_settings SET enabled=true;')
    # Fault injection is diagnostic-only synthetic SQL, not a released template.
    # It proves cancellation sanitization while keeping metadata and later slots.
    fault=diagnostic.replace('EXECUTE $summary$SELECT jsonb_build_object',
        "PERFORM pg_sleep(0.03); EXECUTE $summary$SELECT jsonb_build_object",1).replace("SET LOCAL statement_timeout='7s';","SET LOCAL statement_timeout='10ms';",1)
    canceled=observe('query_canceled',fault)
    check('timeout_caught',canceled['observations'][0]['status']=='query_canceled' and canceled['observations'][0]['sqlstate']=='57014')
    check('timeout_preserves_metadata_and_later',canceled['settings']['metadata_status']=='ok' and [x['status'] for x in canceled['observations'][1:]]==['ok','ok'])
    fault=diagnostic.replace('EXECUTE $summary$SELECT jsonb_build_object',
        "RAISE EXCEPTION 'NEVER_EXPORT_SECRET_PATH private raw detail' USING ERRCODE='42703'; EXECUTE $summary$SELECT jsonb_build_object",1)
    failed=observe('sql_error',fault)
    check('sqlstate_only',failed['observations'][0]['status']=='error' and failed['observations'][0]['sqlstate']=='42703')
    fault=diagnostic.replace('EXECUTE $summary$SELECT jsonb_build_object',
        "INSERT INTO test_terminal.checks VALUES('DIAGNOSTIC_MUST_NOT_WRITE'); EXECUTE $summary$SELECT jsonb_build_object",1)
    denied=observe('write_denied',fault)
    check('readonly_stops_injected_write',denied['observations'][0]['status']=='error' and denied['observations'][0]['sqlstate']=='25006')
    direct=parse(execute('direct_rpc_readonly',"BEGIN READ ONLY; SET LOCAL request.jwt.claim.sub='00000000-0000-4000-8000-000000000001'; DO $$BEGIN BEGIN PERFORM public.get_my_listing_cleanup_summary_v1(test_terminal.uid(1),test_terminal.uid(11)); EXCEPTION WHEN OTHERS THEN PERFORM set_config('diagnostic.caught',SQLSTATE,true);END;END$$; SELECT jsonb_build_object('sqlstate',current_setting('diagnostic.caught')) AS result; ROLLBACK;"))
    check('whole_rpc_not_readonly',direct['sqlstate']=='25006')
    preserved=parse(execute('preservation',"SELECT jsonb_build_object('objects',(SELECT count(*) FROM listing_publication_private.objects),'cleanup',(SELECT count(*) FROM listing_publication_private.cleanup),'writes',(SELECT count(*) FROM test_terminal.checks WHERE name='DIAGNOSTIC_MUST_NOT_WRITE'),'guc',nullif(current_setting('selqiro.photo_diagnostic_internal',true),'')) AS result;"))
    check('source_rows_preserved',preserved['objects']==5 and preserved['cleanup']==2 and preserved['writes']==0)
    check('internal_guc_not_persistent',preserved['guc'] is None)
    report(['cancel_first_aggregate','raise_private_error','attempt_write'])


if __name__=='__main__':main()
