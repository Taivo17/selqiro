"""Focused native PostgreSQL proof, selection and planner tests.

Fresh disposable single-user cluster. No server/socket, live DB, credentials,
provider operations or actual cleanup deletion. Real retained proofs and queue
trigger execute; mutating claim tests roll back their synthetic transactions.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
import statistics
import subprocess
import sys
import tempfile
import time

HERE = Path(__file__).resolve().parent
DEFAULT_ROOT = HERE.parents[3]
OLD_TESTS = DEFAULT_ROOT/'supabase/repairs/20261204_terminal_upload_cleanup/tests'
sys.path.insert(0,str(OLD_TESTS))
import native as terminal_native
from source_pins import declarations, public_manifest

CLAIMS = {
 'source':'supabase/repairs/20261108_upload_capacity/02_account_source_cleanup.sql',
 'terminal':'supabase/repairs/20261204_terminal_upload_cleanup/02_terminal_worker.sql',
}
USER = '00000000-0000-4000-8000-000000000001'
IDENTITY = '00000000-0000-4000-8000-000000000011'

def sha(value):
    return hashlib.sha256(value if isinstance(value,bytes) else value.encode()).hexdigest()

def declaration(root,path,name):
    raw=(root/path).read_bytes()
    found=[x for x in declarations(raw.decode()) if x['name']==name]
    if not found: raise ValueError('Missing retained definition '+name)
    return found[-1],sha(raw)

def build_fixture(source_root,include_seed=True):
    """Return exact-baseline fixture SQL and retained dependency provenance.

    This never installs the new claim definitions. Installer tests can reuse it
    in a separate disposable cluster. include_seed=False loads no new row seed.
    """
    root=Path(source_root)
    sql,deps=terminal_native.build_sql(root,include_tests=False)
    manifest=public_manifest(deps)
    for path in ('01_terminal_proof.sql','02_terminal_worker.sql','03_authority.sql'):
        sql+='\n'+(root/'supabase/repairs/20261204_terminal_upload_cleanup'/path).read_text()+'\n'
    specs=[(CLAIMS['source'],'listing_publication_private.account_source_cleanup_eligible_v1'),
           ('supabase/repairs/20261108_service_publication/05_media_bridge.sql','listing_publication_private.lock_account_source_cleanup_context_v1'),
           (CLAIMS['source'],'public.claim_listing_account_source_cleanup_v1')]
    for path,name in specs:
        item,file_sha=declaration(root,path,name)
        sql+='\n'+item['definition']+'\n'
        manifest.append({'source':path,'source_sha256':file_sha,'name':name,
                         'prosrc_sha256':item['prosrc_sha256'],'configuration':item['configuration']})
    sql+='''
REVOKE ALL ON FUNCTION listing_publication_private.account_source_cleanup_eligible_v1(uuid,uuid),
 listing_publication_private.lock_account_source_cleanup_context_v1(uuid,uuid),
 public.claim_listing_account_source_cleanup_v1(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION listing_publication_private.account_source_cleanup_eligible_v1(uuid,uuid),
 listing_publication_private.lock_account_source_cleanup_context_v1(uuid,uuid) TO selqiro_listing_final_writer_v1;
GRANT CREATE ON SCHEMA public TO selqiro_listing_final_writer_v1;
ALTER FUNCTION public.claim_listing_account_source_cleanup_v1(uuid,uuid) OWNER TO selqiro_listing_final_writer_v1;
REVOKE CREATE ON SCHEMA public FROM selqiro_listing_final_writer_v1;
GRANT EXECUTE ON FUNCTION public.claim_listing_account_source_cleanup_v1(uuid,uuid) TO service_role;
'''
    sql+='\n'+(root/'supabase/repairs/20261206_cleanup_claim_planning/tests/fixture.sql').read_text()+'\n'
    if include_seed:
        sql+='''
SELECT test_terminal.make_published(200);
SELECT test_terminal.make_published(201,1,'horse');
SELECT test_terminal.make_published(202,1,'service');
SELECT test_terminal.make_published(203,1,'ordinary',200);
SELECT test_terminal.make_published(n,2) FROM generate_series(300,379) n;
SELECT test_terminal.make(500,'source');
SELECT test_terminal.make(501,'web');
ANALYZE;
'''
    return sql,manifest

def selector(body):
    found=re.search(r'FOR candidate IN\s*(.*?)\s*LOOP',body,re.S)
    if not found: raise ValueError('Selector not found')
    return re.sub(r'\bt\b','CURRENT_TIMESTAMP',found[1].replace('p_expected_user_id',"'"+USER+"'::uuid"))

def sql_result(raw,column='result'):
    text=raw.decode(); found=list(re.finditer(r'\d+: '+re.escape(column)+r' = "',text))
    if len(found)!=1: raise ValueError('Expected one '+column+' result')
    return json.JSONDecoder().raw_decode(text,found[0].end())[0]

def catalog_sql():
    return '''BEGIN READ ONLY;
SET LOCAL search_path=pg_catalog,pg_temp;
SELECT jsonb_agg(jsonb_build_object('signature',n.nspname||'.'||p.proname||'('||pg_get_function_identity_arguments(p.oid)||')',
 'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
 'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
 'owner',pg_get_userbyid(p.proowner),'configuration',p.proconfig,'language',l.lanname,
 'security_definer',p.prosecdef,'volatility',p.provolatile,'parallel',p.proparallel,
 'cost',p.procost,'strict',p.proisstrict,'leakproof',p.proleakproof,'return_type',p.prorettype::regtype::text,
 'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
 'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
 ORDER BY a.grantee,a.privilege_type) FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a))
 ORDER BY n.nspname,p.proname) AS result
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang
WHERE n.nspname IN ('listing_publication_private','horse_publication_private','service_publication_private','jobs_private')
 OR (n.nspname='public' AND p.proname LIKE 'claim_listing_account_%_cleanup_v1');
ROLLBACK;'''

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--postgres-bin',type=Path,required=True)
    ap.add_argument('--source-root',type=Path,default=DEFAULT_ROOT)
    ap.add_argument('--output-dir',type=Path,required=True)
    args=ap.parse_args();root=args.source_root.resolve();args.output_dir.mkdir(parents=True,exist_ok=True)
    run_dir=Path(tempfile.mkdtemp(prefix='native-claim-planning-',dir=args.output_dir));data=run_dir/'data'
    commands=[];cases=[];decoder=json.JSONDecoder()
    def run(label,content=None,init=False):
        argv=([str(args.postgres_bin/'initdb'),'-D',str(data),'-U','postgres','--encoding=UTF8','--locale=C','--auth-local=reject','--auth-host=reject'] if init else
              [str(args.postgres_bin/'postgres'),'--single','-D',str(data),'-j','postgres'])
        if content is not None:(run_dir/(label+'.sql')).write_text(content)
        started=time.perf_counter(); result=subprocess.run(argv,input=content.encode() if content else None,capture_output=True,timeout=60)
        (run_dir/(label+'.stdout')).write_bytes(result.stdout);(run_dir/(label+'.stderr')).write_bytes(result.stderr)
        commands.append({'label':label,'exit_code':result.returncode,'elapsed_ms':round((time.perf_counter()-started)*1000,3),
                         'sql_sha256':sha(content) if content else None,'stdout_sha256':sha(result.stdout),'stderr_sha256':sha(result.stderr)})
        if result.returncode or any(t in result.stderr for t in (b'ERROR:',b'FATAL:',b'PANIC:')):
            raise RuntimeError(label+': '+result.stderr.decode(errors='replace')[-10000:])
        return result
    old={};new={};pins=[]
    patch_path=root/'supabase/repairs/20261206_cleanup_claim_planning/01_claims.sql';patch=patch_path.read_text()
    for kind,path in CLAIMS.items():
        name='public.claim_listing_account_'+kind+'_cleanup_v1';old[kind],old_sha=declaration(root,path,name)
        new[kind]=[x for x in declarations(patch) if x['name']==name][-1]
        old_query=re.search(r'FOR candidate IN\s*(.*?)\s*LOOP',old[kind]['body'],re.S)[1]
        new_query=re.search(r'FOR candidate IN\s*(.*?)\s*LOOP',new[kind]['body'],re.S)[1]
        assert old[kind]['body'].replace(old_query,'<selector>')==new[kind]['body'].replace(new_query,'<selector>')
        assert new[kind]['configuration']==old[kind]['configuration']+['join_collapse_limit=1']
        assert all(new[kind][k]==old[kind][k] for k in ('language','volatility','security_definer','args'))
        assert 'MATERIALIZED' in new_query and new_query.count('LIMIT 20')==1
        assert new_query.index('LIMIT 20')>new_query.index('account_'+kind+'_cleanup_eligible_v1')
        pins.append({'name':name,'retained_source':path,'retained_source_sha256':old_sha,
                     'before_body_sha256':old[kind]['prosrc_sha256'],'after_body_sha256':new[kind]['prosrc_sha256']})
        cases.append(kind+'_body_outside_selector_and_authority_declaration_unchanged')
    eligible,_=declaration(root,CLAIMS['source'],'listing_publication_private.account_source_cleanup_eligible_v1')
    assert "a.actor_user_id=p_user AND a.state='published'" in eligible['body']
    cases.append('published_state_pruning_is_exact_retained_source_proof_conjunct')
    run('initdb',init=True);fixture,deps=build_fixture(root);run('setup',fixture)
    before=sql_result(run('catalog-before',catalog_sql()).stdout)
    timings=[]
    for round_index in range(2):
        for kind in ('source','terminal'):
            for variant,query,collapse in [('retained',selector(old[kind]['body']),8),('scoped_only',selector(new[kind]['body']),8),('scoped_and_planner',selector(new[kind]['body']),1)]:
                sql="BEGIN READ ONLY;\nSET LOCAL statement_timeout='8s';\nSET LOCAL lock_timeout='2s';\nSET LOCAL ROLE selqiro_listing_final_writer_v1;\nSET LOCAL join_collapse_limit="+str(collapse)+";\nEXPLAIN (ANALYZE, BUFFERS, SETTINGS, FORMAT JSON)\n"+query+';\nROLLBACK;\n'
                result=run('timing-%s-%s-%d'%(kind,variant,round_index),sql)
                text=result.stdout.decode();m=re.search(r'QUERY PLAN = "',text);plan=decoder.raw_decode(text,m.end())[0][0]
                timings.append({'kind':kind,'variant':variant,'round':round_index,'planning_ms':plan['Planning Time'],
                                'execution_ms':plan['Execution Time'],'rows':plan['Plan']['Actual Rows']})
    run('install-candidate',patch)
    after=sql_result(run('catalog-after',catalog_sql()).stdout)
    assert len(before)==len(after)
    for b,a in zip(before,after):
        if a['signature'].startswith('public.claim_listing_account_'):
            for k in b:
                if k not in ('body_sha256','definition_sha256','configuration'):assert a[k]==b[k],(k,a['signature'])
            assert a['configuration']==b['configuration']+['join_collapse_limit=1']
        else: assert a==b,a['signature']
    cases.append('all_helper_catalogs_owner_acl_and_all_other_claim_metadata_preserved')
    (run_dir/'catalog-comparison.json').write_text(json.dumps({'before':before,'after':after},indent=2)+'\n')

    # Actual new claim: separate nested-plan instrumentation, not a timing sample.
    instrumented="""LOAD 'auto_explain';
SET auto_explain.log_min_duration=0;
SET auto_explain.log_analyze=on;
SET auto_explain.log_nested_statements=on;
SET auto_explain.log_format=json;
SET auto_explain.log_timing=off;
SET auto_explain.log_settings=on;
BEGIN;
SET LOCAL statement_timeout='8s';
SET LOCAL join_collapse_limit=8;
SET LOCAL ROLE service_role;
SELECT public.claim_listing_account_source_cleanup_v1('"""+USER+"','"+IDENTITY+"') AS result;\nSELECT current_setting('join_collapse_limit') AS restored;\nROLLBACK;\n"
    instrument=run('claim-nested-planner',instrumented)
    capability=sql_result(instrument.stdout)
    assert capability['object_id']=='00000000-0000-4000-8000-000000020002'
    assert re.search(r'restored = "8"',instrument.stdout.decode())
    entries=[];log=instrument.stderr.decode()
    for m in re.finditer(r'LOG:\s+duration: ([\d.]+) ms\s+plan:\s*',log):entries.append(decoder.raw_decode(log,m.end())[0])
    eligible_entries=[e for e in entries if e['Query Text'].strip()==eligible['body'].strip()]
    assert len(eligible_entries)==5, len(eligible_entries) # four own candidates plus final locked recheck
    assert all(e.get('Settings',{}).get('join_collapse_limit')=='1' for e in eligible_entries)
    cases+=['foreign_80_sources_not_evaluated_by_scoped_claim','nested_real_proofs_observe_claim_local_planner_setting','caller_planner_setting_restored_after_success']
    terminal_eligible,_=declaration(root,CLAIMS['terminal'],'listing_publication_private.account_terminal_cleanup_eligible_v1')
    terminal_instrument=run('terminal-claim-nested-planner',instrumented.replace('claim_listing_account_source_cleanup_v1','claim_listing_account_terminal_cleanup_v1'))
    terminal_capability=sql_result(terminal_instrument.stdout)
    assert terminal_capability['object_id']=='00000000-0000-4000-8000-000000005002'
    assert re.search(r'restored = "8"',terminal_instrument.stdout.decode())
    terminal_entries=[];terminal_log=terminal_instrument.stderr.decode()
    for m in re.finditer(r'LOG:\s+duration: ([\d.]+) ms\s+plan:\s*',terminal_log):terminal_entries.append(decoder.raw_decode(terminal_log,m.end())[0])
    terminal_eligible_entries=[e for e in terminal_entries if e['Query Text'].strip()==terminal_eligible['body'].strip()]
    assert len(terminal_eligible_entries)==3, len(terminal_eligible_entries) # two deleted candidates plus final locked recheck
    assert all(e.get('Settings',{}).get('join_collapse_limit')=='1' for e in terminal_eligible_entries)
    cases+=['terminal_nested_real_proofs_observe_claim_local_planner_setting','terminal_caller_planner_setting_restored_after_success']
    run('claim-behavior',(HERE/'behavior.sql').read_text())
    behavior=sql_result(run('behavior-results','SELECT jsonb_agg(name ORDER BY name) AS result FROM test_terminal.checks;').stdout)
    cases+=behavior

    negative_names=['missing_image','source_hash','source_bytes','source_problem','source_version','source_writer',
                    'missing_web','web_version','web_writer','canonical_url','deleted_attempt','prepared_attempt','open_attempt',
                    'web_dispatch','source_dispatch','source_path','queue_reason','queue_path','web_state','horse_event',
                    'service_hash','identity','source_state','web_bytes','web_intent','web_cleanup']
    seed=''
    for i,name in enumerate(negative_names,100):
        branch='horse' if name=='horse_event' else 'service' if name=='service_hash' else 'ordinary'
        seed+="SELECT test_terminal.make_published(%d,1,'%s',NULL,'%s');\n"%(i,branch,name)
    seed+='ANALYZE;\n';run('seed-proof-negatives',seed)
    proof_results=[]
    ids=list(range(100,126))+list(range(200,204))+[300]
    values=','.join('('+str(n)+')' for n in ids)
    for collapse in (8,1):
        sql="BEGIN READ ONLY;\nSET LOCAL statement_timeout='8s';\nSET LOCAL join_collapse_limit="+str(collapse)+";\nSELECT jsonb_agg(jsonb_build_object('n',v.n,'source',listing_publication_private.account_source_cleanup_eligible_v1(test_terminal.uid(v.n*100+2),'"+USER+"'),'web',listing_publication_private.upload_object_is_published_web_v1(test_terminal.uid(v.n*100+3))) ORDER BY v.n) AS result FROM (VALUES "+values+") v(n);\nROLLBACK;\n"
        proof_results.append(sql_result(run('proof-truth-'+str(collapse),sql).stdout))
    assert proof_results[0]==proof_results[1]
    assert all(x['source'] is False for x in proof_results[1] if x['n']<200 or x['n']==300)
    assert all(x['source'] is True and x['web'] is True for x in proof_results[1] if 200<=x['n']<=203)
    cases+=['ordinary_horse_service_and_attached_child_positive_truth_preserved','26_source_web_identity_writer_and_lineage_negatives_preserved','deleted_and_prepared_sources_rejected_before_and_after','foreign_actor_exact_proof_denied']
    (run_dir/'proof-truth-comparison.json').write_text(json.dumps({'default':proof_results[0],'claim_setting':proof_results[1]},indent=2)+'\n')
    # Twenty-five earlier cheap candidates fail a full terminal proof; later
    # eligible rows must still fill the post-proof twenty-result limit.
    extra="SELECT test_terminal.make_published(n) FROM generate_series(204,228) n;\n"
    extra+="SELECT test_terminal.make(n,CASE WHEN n%2=0 THEN 'source' ELSE 'web' END) FROM generate_series(40,64) n;\n"
    extra+="UPDATE listing_publication_private.multipart_sessions SET problem='incomplete' WHERE object_id IN(SELECT test_terminal.uid(n*10+2) FROM generate_series(40,64)n);\n"
    extra+="SELECT test_terminal.make(n,CASE WHEN n%2=0 THEN 'source' ELSE 'web' END) FROM generate_series(502,526) n;\nANALYZE;\n"
    run('seed-limit-cases',extra)
    selected={}
    for kind in ('source','terminal'):
        for label,definition in [('before',old[kind]),('after',new[kind])]:
            sql="BEGIN READ ONLY;\nSET LOCAL statement_timeout='8s';\nSET LOCAL join_collapse_limit=1;\nSET LOCAL ROLE selqiro_listing_final_writer_v1;\nSELECT jsonb_agg(id) AS result FROM ("+selector(definition['body'])+") q;\nROLLBACK;\n"
            selected[kind+'_'+label]=sql_result(run('selected-'+kind+'-'+label,sql).stdout)
        assert selected[kind+'_before']==selected[kind+'_after']
        assert len(selected[kind+'_after'])==20
        expected=['00000000-0000-4000-8000-'+str(n*(100 if kind=='source' else 10)+2).zfill(12) for n in range(200 if kind=='source' else 500,220 if kind=='source' else 520)]
        assert selected[kind+'_after']==expected,(kind,selected[kind+'_after'])
        cases.append(kind+'_more_than_20_ineligible_predecessors_do_not_starve_20_eligible_rows')
    (run_dir/'selected-equivalence.json').write_text(json.dumps(selected,indent=2)+'\n')
    final_catalog=sql_result(run('catalog-final',catalog_sql()).stdout);assert final_catalog==after
    cases.append('no_proof_or_claim_definition_drift_during_behavior_tests')
    report={'format':'selqiro-cleanup-claim-planning-native-tests-v1','passed':True,'postgres_version':'17.6',
            'candidate_sql_sha256':sha(patch),'source_changes':pins,'retained_dependencies':deps,
            'cases':cases,'case_count':len(cases),'timings':timings,
            'median_execution_ms':{kind:{v:statistics.median(t['execution_ms'] for t in timings if t['kind']==kind and t['variant']==v)
             for v in ('retained','scoped_only','scoped_and_planner')} for kind in ('source','terminal')},
            'nested_eligible_calls':len(eligible_entries),'terminal_nested_eligible_calls':len(terminal_eligible_entries),
            'commands':commands,'run_directory':str(run_dir),
            'claim_tests_rolled_back':True,'real_retained_actor_proofs_and_cleanup_trigger':True,
            'jit_available':False,'production_or_existing_cluster_used':False,'server_or_socket_started':False,
            'provider_io':False,'credential_reads':0,'network_requests':0,
            'limits':['Synthetic narrower schema and own statistics, not production timing or scalability proof.',
                      'Single-user runtime; no simultaneous-session SKIP LOCKED/lock-contention exercise.',
                      'Real unchanged lock statements and final recheck are verified by source identity.',
                      'No production claim execution or successful cleanup outcome inferred.']}
    (args.output_dir/'native-report.json').write_text(json.dumps(report,indent=2)+'\n')
    (args.output_dir/'native-catalog.json').write_text(json.dumps({'before':before,'after':after},indent=2)+'\n')
    print(json.dumps({k:report[k] for k in ('passed','case_count','median_execution_ms','nested_eligible_calls','terminal_nested_eligible_calls','run_directory')},indent=2))

if __name__=='__main__':main()
