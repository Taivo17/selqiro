"""Receipt/auth/catalog proof using a new single-user PostgreSQL fixture.

The environment rejects even a private Unix socket. Concurrency is explicitly
not executed here; the separate two-session harness is retained for a capable
environment. This runner never retries socket creation or uses a live DB.
"""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import re
import subprocess
import tempfile
import time

from fixture import build_fixture, catalog_sql

HERE = Path(__file__).resolve().parent
CHANGED = ['listing_publication_private.final_receipt(uuid)',
 'listing_publication_private.require_status_actor_v1(uuid, uuid)',
 'public.get_my_listing_publication_journey_v2(uuid, uuid, uuid)']
DEPS = ['listing_publication_private.require_actor','public.lock_listing_creation_actor_v1',
 'public.listing_actor_uid_hosted_v1','listing_publication_private.assert_hosted_preview_actor',
 'listing_publication_private.hosted_storage_contract_ready','public.current_user_has_identity_access',
 'listing_publication_private.snapshot','listing_publication_private.assert_non_horse_attempt_v1',
 'listing_publication_private.managed_image_family_v1','listing_publication_private.multipart_object_fully_deleted',
 'listing_publication_private.hosted_retired_web_deleted_v1','listing_publication_private.hosted_completed_source_deleted_v1',
 'horse_publication_private.retired_web_deleted','service_publication_private.retired_web_deleted',
 'public.get_my_listing_publication_journey_with_terms_v1','listing_terms_private.enrich_snapshot',
 'listing_publication_private.managed_image_root_v1','listing_publication_private.managed_image_origins_v1',
 'listing_terms_private.project_terms']

def sha(x):
    return hashlib.sha256(x if isinstance(x,bytes) else x.encode()).hexdigest()

def export(query, column, marker):
    return "SELECT '"+marker+"'||replace(encode(convert_to("+column+"::text,'UTF8'),'base64'),E'\\n','') AS result FROM ("+query.rstrip().rstrip(';')+") x;\n"

def parse(raw, marker):
    found = re.findall(re.escape(marker.encode())+rb'([A-Za-z0-9+/=]+)',raw)
    if len(found)!=1: raise ValueError('Missing unique output '+marker)
    return json.loads(base64.b64decode(found[0]))

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--postgres-bin',required=True,type=Path)
    p.add_argument('--source-root',required=True,type=Path)
    p.add_argument('--output-dir',required=True,type=Path)
    args=p.parse_args();args.output_dir.mkdir(parents=True,exist_ok=True)
    run=Path(tempfile.mkdtemp(prefix='status-single-',dir=args.output_dir));data=run/'data'
    commands=[];timings=[]
    def execute(label,sql=None,init=False):
        argv=([args.postgres_bin/'initdb','-D',data,'-U','postgres','--encoding=UTF8','--locale=C','--auth-local=reject','--auth-host=reject'] if init else
         [args.postgres_bin/'postgres','--single','-D',data,'-j','postgres'])
        started=time.perf_counter()
        result=subprocess.run([str(x) for x in argv],input=None if sql is None else sql.encode(),capture_output=True,timeout=60)
        (run/(label+'.stdout')).write_bytes(result.stdout);(run/(label+'.stderr')).write_bytes(result.stderr)
        if sql is not None:(run/(label+'.sql')).write_text(sql)
        commands.append({'label':label,'exit_code':result.returncode,'elapsed_ms':round((time.perf_counter()-started)*1000,3),
         'sql_sha256':None if sql is None else sha(sql),'stdout_sha256':sha(result.stdout),'stderr_sha256':sha(result.stderr)})
        if result.returncode or re.search(rb'(?:ERROR|FATAL|PANIC):',result.stderr):
            raise RuntimeError(label+': '+result.stderr.decode(errors='replace')[-7000:])
        print('PASS stage '+label,flush=True)
        return result.stdout
    fixture,provenance,defs=build_fixture(args.source_root)
    receipt=(HERE.parent/'01_receipt.sql').read_text();actor=(HERE.parent/'02_status_actor.sql').read_text()
    modules={'01_receipt.sql':sha(receipt),'02_status_actor.sql':sha(actor)}
    # Exact source replacement outside the call site and duplicated gate facts.
    old_journey=defs['public.get_my_listing_publication_journey_v2']['body']
    new_journey=re.findall(r'AS \$f\$(.*?)\$f\$;',actor,re.S)[-1]
    assert new_journey==old_journey.replace('listing_publication_private.require_actor(', 'listing_publication_private.require_status_actor_v1(')
    execute('initdb',init=True);execute('setup',fixture)
    before=parse(execute('catalog-before',export(catalog_sql(),'catalog','STATUS_CATALOG:')),'STATUS_CATALOG:')
    execute('baseline-behavior',(HERE/'behavior.sql').read_text())
    for variant,definition in [('retained',defs['listing_publication_private.final_receipt']['definition']),
      ('scoped_only',receipt.replace('SET join_collapse_limit=1 AS $f$','AS $f$')),
      ('scoped_and_local_planner',receipt)]:
        execute('install-'+variant,definition)
        for kind,n in [('receipt_ten',30000),('receipt_deleting',7000),('status_ten',30000)]:
            call=("public.get_my_listing_publication_journey_with_terms_v1(test_terminal.uid(1),test_terminal.uid(11),(SELECT request_key FROM listing_publication_private.attempts WHERE id=test_terminal.uid(%d)))"%n if kind=='status_ten' else 'listing_publication_private.final_receipt(test_terminal.uid(%d))'%n)
            q="WITH started AS MATERIALIZED(SELECT clock_timestamp() t),answer AS MATERIALIZED(SELECT "+call+" value FROM started) SELECT jsonb_build_object('elapsed_ms',extract(epoch FROM clock_timestamp()-started.t)*1000,'result',answer.value,'caller_planner',current_setting('join_collapse_limit')) AS observation FROM started CROSS JOIN answer"
            sql="BEGIN;SET LOCAL statement_timeout='8s';SET LOCAL join_collapse_limit=8;SET LOCAL request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';\n"+export(q,'observation','STATUS_TIMING:')+'ROLLBACK;'
            observation=parse(execute('timing-'+variant+'-'+kind,sql),'STATUS_TIMING:')
            assert observation['caller_planner']=='8'
            timings.append({'variant':variant,'kind':kind,**observation})
    for kind in ['receipt_ten','receipt_deleting','status_ten']:
        values=[x['result'] for x in timings if x['kind']==kind]
        assert all(x==values[0] for x in values)
    execute('install-status-actor',actor)
    after=parse(execute('catalog-after',export(catalog_sql(),'catalog','STATUS_CATALOG:')),'STATUS_CATALOG:')
    bmap={x['signature']:x for x in before};amap={x['signature']:x for x in after}
    assert {k:v for k,v in bmap.items() if k not in CHANGED}=={k:v for k,v in amap.items() if k not in CHANGED}
    for signature in (CHANGED[0],CHANGED[2]):
        assert all(amap[signature][k]==v for k,v in bmap[signature].items() if k not in ('body_sha256','definition_sha256','configuration'))
    assert amap[CHANGED[1]]['acl']==[{'grantee':'postgres','grantor':'postgres','privilege':'EXECUTE','grantable':False}]
    assert amap[CHANGED[0]]['configuration']==['search_path=pg_catalog, pg_temp','join_collapse_limit=1']
    dependencies_before=[x for x in before if x['signature'].split('(')[0] in DEPS]
    dependencies_after=[x for x in after if x['signature'].split('(')[0] in DEPS]
    assert len(dependencies_before)==19
    (args.output_dir/'native-status-catalog.json').write_text(json.dumps({
      'before':[bmap.get(s,{'signature':s,'exists':False}) for s in CHANGED],
      'after':[amap[s] for s in CHANGED],
      'dependencies_before':dependencies_before,'dependencies_after':dependencies_after,
      'full_catalog_before':before,'full_catalog_after':after,'module_sha256':modules,
      'authority_scope':'Retained declarations with exact scoped grants. Production catalog requires guarded verification.'},indent=2)+'\n')
    (args.output_dir/'retained-source-provenance.json').write_text(json.dumps(provenance,indent=2)+'\n')
    execute('candidate-behavior',(HERE/'after.sql').read_text())
    proof_definition=next(d['definition'] for d in __import__('source_pins').declarations((args.source_root/'supabase/repairs/20261204_terminal_upload_cleanup/01_terminal_proof.sql').read_text()) if d['name']=='listing_publication_private.multipart_object_fully_deleted')
    instrument="BEGIN;\n"+proof_definition.replace('listing_publication_private.multipart_object_fully_deleted','test_terminal.retained_deleted',1)+'\n'+(HERE/'proof_scope.sql').read_text()+'\nROLLBACK;'
    scope=parse(execute('instrumented-proof-scope',instrument),'STATUS_SCOPE:')
    assert scope['calls']==['00000000-0000-4000-8000-000000020002','00000000-0000-4000-8000-000000020102','00000000-0000-4000-8000-000000020202']
    assert scope['nested_planners']==['1'] and scope['caller_planner']=='8' and scope['deleting_calls']==1
    completed="BEGIN;\n"+(HERE/'completed_sources.sql').read_text()+'\n'+defs['listing_publication_private.final_receipt']['definition']+'''
CREATE TEMP TABLE before_complete AS SELECT public.get_my_listing_publication_journey_with_terms_v1(test_terminal.uid(1),test_terminal.uid(11),(SELECT request_key FROM listing_publication_private.attempts WHERE id=test_terminal.uid(30000))) AS value;
'''+receipt+'''
SELECT test_terminal.check('exact_ten_completed_sources',
 (SELECT value FROM before_complete)=public.get_my_listing_publication_journey_with_terms_v1(test_terminal.uid(1),test_terminal.uid(11),(SELECT request_key FROM listing_publication_private.attempts WHERE id=test_terminal.uid(30000)))
 AND ((SELECT value->'receipt'->>'files_remaining' FROM before_complete)::integer=0));
ROLLBACK;'''
    execute('completed-sources',completed)
    final_catalog=parse(execute('catalog-final',export(catalog_sql(),'catalog','STATUS_CATALOG:')),'STATUS_CATALOG:')
    assert final_catalog==after
    checks=parse(execute('checks',export('SELECT jsonb_agg(name ORDER BY name) AS checks FROM test_terminal.checks','checks','STATUS_CHECKS:')),'STATUS_CHECKS:')
    extras=['journey_body_only_gate_call_changed','all_retained_helpers_owner_acl_metadata_unchanged',
     'new_private_helper_owner_only','exact_three_variant_timing_results','scope_once_exact_family_and_planner_restore',
     'exact_ten_completed_sources','instrumentation_rolled_back_target_catalog_unchanged']
    report={'format':'selqiro-status-read-native-tests-v1','passed':True,'executed_checks':len(checks)+len(extras),
      'check_names':checks+extras,'module_sha256':modules,'postgres_version':'17.6','timings':timings,
      'scope_observation':scope,'commands':commands,'run_directory':str(run),
      'real_concurrent_sessions':False,'concurrency_execution':'blocked',
      'concurrency_block_reason':'Private Unix socket creation failed: Operation not permitted. No retry or TCP fallback.',
      'server_or_socket_started':False,'production_access':False,'credential_reads':0,'external_network_requests':0,
      'interpretation':'Exact retained functions on minimal synthetic tables. Relative cold-session timing only; not production-equivalent profiling or identification of a particular phone request/lock.'}
    (args.output_dir/'native-status-report.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps({'passed':True,'executed_checks':report['executed_checks'],'report':str(args.output_dir/'native-status-report.json')}))

if __name__=='__main__':main()
