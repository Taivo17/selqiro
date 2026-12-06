"""Refresh exact ACL catalogs and a narrow API gate in a fresh native fixture.

This corrects authority omitted by the older minimal cleanup fixture. Product
SQL and retained function bodies are unchanged; the 84-case behavior run is not
repeated. No production cluster, credential, network, or socket is used.
"""
import argparse
import json
from pathlib import Path
import re
import subprocess
import tempfile

from fixture import build_fixture, catalog_sql
from native_status_single import CHANGED, DEPS, export, parse, sha

HERE=Path(__file__).resolve().parent

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--postgres-bin',type=Path,required=True)
    p.add_argument('--source-root',type=Path,required=True)
    p.add_argument('--output-dir',type=Path,required=True)
    args=p.parse_args();args.output_dir.mkdir(parents=True,exist_ok=True)
    run=Path(tempfile.mkdtemp(prefix='authority-',dir=args.output_dir));data=run/'data';commands=[]
    def execute(label,sql=None,init=False):
        argv=([args.postgres_bin/'initdb','-D',data,'-U','postgres','--encoding=UTF8','--locale=C','--auth-local=reject','--auth-host=reject'] if init else
          [args.postgres_bin/'postgres','--single','-D',data,'-j','postgres'])
        r=subprocess.run([str(x) for x in argv],input=None if sql is None else sql.encode(),capture_output=True,timeout=20)
        for suffix,raw in [('stdout',r.stdout),('stderr',r.stderr)]: (run/(label+'.'+suffix)).write_bytes(raw)
        if sql is not None:(run/(label+'.sql')).write_text(sql)
        commands.append({'label':label,'exit_code':r.returncode,'sql_sha256':None if sql is None else sha(sql),
          'stdout_sha256':sha(r.stdout),'stderr_sha256':sha(r.stderr)})
        if r.returncode or re.search(rb'(?:ERROR|FATAL|PANIC):',r.stderr):raise RuntimeError(label+': '+r.stderr.decode()[-5000:])
        return r.stdout
    fixture,provenance,_=build_fixture(args.source_root,include_seed=False)
    receipt=(HERE.parent/'01_receipt.sql').read_text();actor=(HERE.parent/'02_status_actor.sql').read_text()
    execute('initdb',init=True);execute('setup',fixture)
    before=parse(execute('catalog-before',export(catalog_sql(),'catalog','STATUS_CATALOG:')),'STATUS_CATALOG:')
    execute('install-reviewed-target',receipt+'\n'+actor)
    after=parse(execute('catalog-after',export(catalog_sql(),'catalog','STATUS_CATALOG:')),'STATUS_CATALOG:')
    bmap={x['signature']:x for x in before};amap={x['signature']:x for x in after}
    assert {k:v for k,v in bmap.items() if k not in CHANGED}=={k:v for k,v in amap.items() if k not in CHANGED}
    for sig in [CHANGED[0],CHANGED[2]]:
        assert all(amap[sig][k]==v for k,v in bmap[sig].items() if k not in ('body_sha256','configuration','definition_sha256'))
    execute('narrow-authenticated-gate','''
SET request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';
SET ROLE authenticated;
SELECT public.get_my_listing_publication_journey_with_terms_v1(
 '00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000099999');
RESET ROLE;
DO $test$
DECLARE r text;denied boolean;
BEGIN
 FOREACH r IN ARRAY ARRAY['anon','authenticated','service_role'] LOOP
  denied:=false;
  BEGIN
   EXECUTE 'SET LOCAL ROLE '||quote_ident(r);
   PERFORM listing_publication_private.require_status_actor_v1('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000011');
  EXCEPTION WHEN insufficient_privilege THEN denied:=true;END;
  IF NOT denied THEN RAISE EXCEPTION 'new helper exposed to API'; END IF;
 END LOOP;
END $test$;
''')
    modules={name:sha((HERE.parent/name).read_bytes()) for name in ['01_receipt.sql','02_status_actor.sql']}
    record={'before':[bmap.get(s,{'signature':s,'exists':False}) for s in CHANGED],
      'after':[amap[s] for s in CHANGED],
      'dependencies_before':[x for x in before if x['signature'].split('(')[0] in DEPS],
      'dependencies_after':[x for x in after if x['signature'].split('(')[0] in DEPS],
      'full_catalog_before':before,'full_catalog_after':after,'module_sha256':modules,
      'authority_scope':'Corrected exact retained authority from tests/authority.sql; supersedes minimal-fixture catalogs. Product modules and function bodies unchanged.'}
    (args.output_dir/'native-status-catalog.json').write_text(json.dumps(record,indent=2)+'\n')
    (args.output_dir/'native-authority-correction.json').write_text(json.dumps({
      'format':'selqiro-status-native-authority-correction-v1','passed':True,
      'reason':'The older minimal cleanup fixture omitted retained helper ACL closures and grants; source-authoritative ACLs restored in test setup before constructing installer contracts.',
      'authority_sql_sha256':sha((HERE/'authority.sql').read_bytes()),'module_sha256':modules,
      'commands':commands,'run_directory':str(run),'product_source_changed':False,'retained_dependency_bodies_unchanged':True,
      'behavior_suite_repeated':False,'native_api_gates':'Authenticated wrapper reaches owner-only helper; anon/authenticated/service-role direct helper calls denied.',
      'production_access':False,'credential_reads':0,'external_network_requests':0,'server_or_socket_started':False,
      'authority_sources':['supabase/releases/listing-publication-hosted-preview-v1/release.sql generated close and contact grants',
        'supabase/releases/listing-publication-hosted-preview-v1/60_preview_authority.sql',
        'supabase/repairs/20261108_horse_publication/05_authority.sql',
        'supabase/repairs/20261108_service_publication/08_authority.sql']},indent=2)+'\n')
    print(json.dumps({'passed':True,'catalog':str(args.output_dir/'native-status-catalog.json')}))

if __name__=='__main__':main()
