"""Deterministic, fail-closed installer SQL. No database or credentials are read."""
from pathlib import Path
import hashlib,json,re
ROOT=Path(__file__).resolve().parent
FILES=('00_core.sql','01_centers.sql','02_horse_location.sql','03_projection.sql','04_readers.sql','05_search.sql')
PRIOR='1d7f986e84b2748fe7ddfb168643ddd720eb89a2820530c50f88dc52ebd8e5a5'
FORMAT='selqiro-discovery-location-v1'
MANIFEST=json.loads((ROOT/'target-manifest.json').read_text())
def sha(x): return hashlib.sha256(x if isinstance(x,bytes) else x.encode()).hexdigest()
def lit(s): return "'"+s.replace("'","''")+"'"
def js(x): return lit(json.dumps(x,separators=(',',':'),ensure_ascii=False))+'::jsonb'
for row in MANIFEST['sources']:
 assert sha((ROOT/row['path']).read_bytes())==row['sha256'],row['path']
old={
 'public.get_my_offer_location_binding_v1',
 'offer_location_private.resolve_location','offer_location_private.bind_location'}
new=[r for r in MANIFEST['functions'] if r['name'] not in old]
newnames=[r['name'] for r in new]
newsignatures=[r['signature'] for r in new]
tables=[r['name'] for r in MANIFEST['tables']]
triggers=MANIFEST['triggers']
errors={k:'P0001' for k in ('context_unrecognized','before_catalog_changed','partial_installation','cube_unavailable',
 'bootstrap_capacity','catalog_changed_before_apply','authority_changed','target_inventory_changed',
 'private_access_changed','installation_receipt_changed','after_catalog_changed',
 'cube_configuration_unrecognized','cube_owner_changed','cube_default_version_unrecognized')}
contract={'format':FORMAT,'accepted_base_commit':'04bf9e0f686424bd7b20eeec42f9c969e831dc95',
 'accepted_before_catalog':PRIOR,'bootstrap_limit':10000,'cube_version':'1.5',
 'guard_sqlstate':errors,'guard_prefix':'discovery_location_release_',
 'sources':[{'path':p,'sha256':sha((ROOT/p).read_bytes())} for p in FILES],
 'manifest_sha256':sha((ROOT/'target-manifest.json').read_bytes()),
 'cube_context_sha256':sha((ROOT/'cube-installation-context.sql').read_bytes()),
 'cube_owner_contract':'one owner predicted from registered configuration; native caller or delegated bootstrap OID 10',
 'cube_version_contract':'explicit 1.5; off or warn only; warn requires observed control default exactly 1.5; default bound into configuration fingerprint',
 'parser_template_sha256':sha((ROOT/'sql_contract.py.in').read_bytes()),
 'catalog_source':'supabase/releases/table-privilege-repair-v1/catalog-query.sql',
 'catalog_sha256':sha((ROOT.parent/'table-privilege-repair-v1/catalog-query.sql').read_bytes()),
 'preserved':'all prior catalog fields except three horse helper bodies, one kind constraint and the ten exact added triggers',
 'provider_managed_defaults':'unchanged'}
# The builder and receipt semantics are release inputs, never a self-reported flag.
contract['builder_sha256']=sha(Path(__file__).read_bytes())
BASE=sha(json.dumps(contract,sort_keys=True,separators=(',',':')))
contract['base_fingerprint']=BASE
(ROOT/'contract.json').write_text(json.dumps(contract,indent=2,ensure_ascii=False)+'\n')
catalog=(ROOT.parent/'table-privilege-repair-v1/catalog-query.sql').read_text().strip().removesuffix(';')
(ROOT/'catalog-query.sql').write_text((ROOT.parent/'table-privilege-repair-v1/catalog-query.sql').read_text())
prefix="""SET LOCAL search_path=pg_catalog,public,extensions,pg_temp;
SET LOCAL lock_timeout='2s';
SET LOCAL statement_timeout='25s';
SET LOCAL transaction_timeout='30s';
SET LOCAL idle_in_transaction_session_timeout='30s';
"""
declare="""v_catalog jsonb;v_authority jsonb;v_aux jsonb;v_target text;v_authority_hash text;v_state text;
v_relation jsonb;v_function jsonb;v_item jsonb;v_new_relations jsonb;v_new_functions jsonb;v_rows bigint;
v_install record;v_role text;v_oid oid;v_expected jsonb;v_found bigint;v_match boolean;
v_cube_settings jsonb;v_cube_configuration jsonb;v_cube_context jsonb;v_cube_overrides jsonb;
v_cube_provider_loaded boolean;v_cube_caller_oid oid;v_cube_caller_super boolean;
v_cube_owner_oid oid;v_cube_bootstrap_name text;v_cube_mode text;v_cube_privileged boolean;v_cube_allowed boolean;
v_cube_superuser text;v_cube_privileged_role text;v_cube_privileged_oid oid;v_cube_allowlist text;v_cube_override_text text;v_cube_default_version text;
"""
cube_context=(ROOT/'cube-installation-context.sql').read_text()
def fail(reason): return "RAISE EXCEPTION 'discovery_location_release_"+reason+"';"
context="""IF current_user<>'postgres' OR current_database()<>'postgres'
 OR current_setting('server_version_num')::integer/10000<>17
 OR NOT has_database_privilege(current_user,current_database(),'CREATE') THEN
 """+fail('context_unrecognized')+" END IF;\n"
load="SELECT result INTO STRICT v_catalog FROM (\n"+catalog+"\n) observed;\n"
# Exact old metadata is the authority boundary. Only explicitly changed fields
# are removed from comparison; new objects are separately fully pinned below.
normalize="""v_authority:=v_catalog;
v_authority:=jsonb_set(v_authority,'{namespaces}',(SELECT coalesce(jsonb_agg(x ORDER BY ord),'[]'::jsonb)
 FROM jsonb_array_elements(v_catalog->'namespaces') WITH ORDINALITY e(x,ord)
 WHERE x->>'name' NOT IN('discovery_private','discovery_geo_private')));
v_authority:=jsonb_set(v_authority,'{extensions}',(SELECT coalesce(jsonb_agg(x ORDER BY ord),'[]'::jsonb)
 FROM jsonb_array_elements(v_catalog->'extensions') WITH ORDINALITY e(x,ord) WHERE x->>'name'<>'cube'));
v_new_relations:='[]'::jsonb;
FOR v_relation IN SELECT value FROM jsonb_array_elements(v_catalog->'relations') LOOP
 IF v_relation->>'name'=ANY(ARRAY["""+','.join(lit(t) for t in tables)+"""]) THEN CONTINUE; END IF;
 IF v_relation->>'name'='offer_location_private.command_locations' THEN
  v_relation:=jsonb_set(v_relation,'{constraints}',(SELECT jsonb_agg(CASE WHEN x->>'name'='command_locations_offer_kind_check'
   THEN jsonb_set(x,'{definition}','"reviewed_horse_kind_constraint"'::jsonb) ELSE x END ORDER BY ord)
   FROM jsonb_array_elements(v_relation->'constraints') WITH ORDINALITY e(x,ord)));
 END IF;
 v_relation:=jsonb_set(v_relation,'{triggers}',(SELECT coalesce(jsonb_agg(x ORDER BY ord),'[]'::jsonb)
  FROM jsonb_array_elements(v_relation->'triggers') WITH ORDINALITY e(x,ord)
  WHERE NOT EXISTS(SELECT 1 FROM jsonb_array_elements("""+js(triggers)+""") z
   WHERE z->>'relation'=v_relation->>'name' AND z->>'name'=x->>'name')));
 v_new_relations:=v_new_relations||jsonb_build_array(v_relation);
END LOOP;
v_authority:=jsonb_set(v_authority,'{relations}',v_new_relations);
v_new_functions:='[]'::jsonb;
FOR v_function IN SELECT value FROM jsonb_array_elements(v_catalog->'functions') LOOP
 IF v_function->>'signature'=ANY(ARRAY["""+','.join(lit(t) for t in newsignatures)+"""]) THEN CONTINUE; END IF;
 IF split_part(v_function->>'signature','(',1)=ANY(ARRAY["""+','.join(lit(t) for t in sorted(old))+"""]) THEN
  v_function:=jsonb_set(jsonb_set(v_function,'{body_sha256}','"reviewed_horse_kind_body"'::jsonb),
    '{definition_sha256}','"reviewed_horse_kind_definition"'::jsonb);
 END IF;
 v_new_functions:=v_new_functions||jsonb_build_array(v_function);
END LOOP;
v_authority:=jsonb_set(v_authority,'{functions}',v_new_functions);
v_authority_hash:=encode(sha256(convert_to(v_authority::text,'UTF8')),'hex');
"""
aux="""SELECT jsonb_build_object(
 'types',(SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.oid),'[]'::jsonb) FROM pg_type t JOIN pg_namespace n ON n.oid=t.typnamespace WHERE n.nspname='discovery_geo_private'),
 'operators',(SELECT coalesce(jsonb_agg(to_jsonb(o) ORDER BY o.oid),'[]'::jsonb) FROM pg_operator o JOIN pg_namespace n ON n.oid=o.oprnamespace WHERE n.nspname='discovery_geo_private'),
 'classes',(SELECT coalesce(jsonb_agg(to_jsonb(o) ORDER BY o.oid),'[]'::jsonb) FROM pg_opclass o JOIN pg_namespace n ON n.oid=o.opcnamespace WHERE n.nspname='discovery_geo_private'),
 'families',(SELECT coalesce(jsonb_agg(to_jsonb(o) ORDER BY o.oid),'[]'::jsonb) FROM pg_opfamily o JOIN pg_namespace n ON n.oid=o.opfnamespace WHERE n.nspname='discovery_geo_private'),
 'amops',(SELECT coalesce(jsonb_agg(to_jsonb(o) ORDER BY o.oid),'[]'::jsonb) FROM pg_amop o JOIN pg_opfamily f ON f.oid=o.amopfamily JOIN pg_namespace n ON n.oid=f.opfnamespace WHERE n.nspname='discovery_geo_private'),
 'amprocs',(SELECT coalesce(jsonb_agg(to_jsonb(o) ORDER BY o.oid),'[]'::jsonb) FROM pg_amproc o JOIN pg_opfamily f ON f.oid=o.amprocfamily JOIN pg_namespace n ON n.oid=f.opfnamespace WHERE n.nspname='discovery_geo_private'),
 'members',(SELECT coalesce(jsonb_agg(to_jsonb(d) ORDER BY d.classid,d.objid,d.objsubid),'[]'::jsonb) FROM pg_depend d JOIN pg_extension e ON e.oid=d.refobjid AND d.refclassid='pg_extension'::regclass WHERE e.extname='cube' AND d.deptype='e')
) INTO v_aux;
v_target:=encode(sha256(convert_to(jsonb_build_object('catalog',v_catalog,'cube_auxiliary',v_aux,'cube_installation',v_cube_context)::text,'UTF8')),'hex');
"""
capacity="""SELECT coalesce(sum(n),0) INTO v_rows FROM (
 SELECT count(*) n FROM(SELECT 1 FROM public.listings LIMIT 10001) x
 UNION ALL SELECT count(*) FROM(SELECT 1 FROM public.horse_offers LIMIT 10001) x
 UNION ALL SELECT count(*) FROM(SELECT 1 FROM public.services LIMIT 10001) x
 UNION ALL SELECT count(*) FROM(SELECT 1 FROM public.jobs LIMIT 10001) x) bounded;
IF v_rows>10000 THEN """+fail('bootstrap_capacity')+" END IF;\n"
before="""v_target:=encode(sha256(convert_to(v_catalog::text,'UTF8')),'hex');
IF v_target<>"""+lit(PRIOR)+" THEN "+fail('before_catalog_changed')+""" END IF;
IF to_regnamespace('discovery_private') IS NOT NULL OR to_regnamespace('discovery_geo_private') IS NOT NULL
 OR EXISTS(SELECT 1 FROM pg_extension WHERE extname='cube') THEN """+fail('partial_installation')+""" END IF;
IF NOT EXISTS(SELECT 1 FROM pg_available_extension_versions WHERE name='cube' AND version='1.5'
 AND installed=false AND trusted AND relocatable AND schema IS NULL AND requires IS NULL)
 OR NOT EXISTS(SELECT 1 FROM pg_roles WHERE oid=10 AND rolsuper) THEN """+fail('cube_unavailable')+" END IF;\n"+capacity
# New surfaces must match actual native-compiled source, independent of any
# installation row. Standard cube objects keep their bootstrap ownership/ACLs.
check="""IF NOT EXISTS(SELECT 1 FROM pg_extension e JOIN pg_namespace n ON n.oid=e.extnamespace
 WHERE e.extname='cube' AND e.extversion='1.5' 
 AND n.nspname='discovery_geo_private' AND e.extrelocatable AND e.extconfig IS NULL AND e.extcondition IS NULL) THEN
 """+fail('target_inventory_changed')+""" END IF;
IF NOT EXISTS(SELECT 1 FROM pg_extension WHERE extname='cube' AND extowner=v_cube_owner_oid) THEN
 """+fail('cube_owner_changed')+""" END IF;
FOR v_expected IN SELECT value FROM jsonb_array_elements("""+js(MANIFEST['functions'])+""") LOOP
 SELECT count(*),bool_and(encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex')=v_expected->>'definition_sha256'
  AND p.proowner=CASE WHEN v_expected->>'owner'='bootstrap' THEN 10 ELSE (SELECT oid FROM pg_roles WHERE rolname='postgres') END)
 INTO v_found,v_match FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')'=v_expected->>'signature';
 IF v_found<>1 OR v_match IS DISTINCT FROM true THEN """+fail('target_inventory_changed')+""" END IF;
END LOOP;
IF (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname IN('discovery_private','discovery_geo_private'))<>"""+str(sum(r['name'].startswith(('discovery_private.','discovery_geo_private.')) for r in MANIFEST['functions']))+" THEN "+fail('target_inventory_changed')+""" END IF;
FOR v_expected IN SELECT value FROM jsonb_array_elements("""+js(triggers)+""") LOOP
 IF NOT EXISTS(SELECT 1 FROM pg_trigger t WHERE t.tgrelid=to_regclass(v_expected->>'relation')
  AND t.tgname=v_expected->>'name' AND t.tgenabled=(v_expected->>'enabled')::\"char\"
  AND pg_get_triggerdef(t.oid)=v_expected->>'definition') THEN """+fail('target_inventory_changed')+""" END IF;
END LOOP;
IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='offer_location_private.command_locations'::regclass
 AND conname='command_locations_offer_kind_check' AND convalidated
 AND pg_get_constraintdef(oid)="""+lit(MANIFEST['constraints'][0]['definition'])+") THEN "+fail('target_inventory_changed')+""" END IF;
IF (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='discovery_private' AND c.relkind IN('r','p','v','m','S','f'))<>7 THEN
 """+fail('target_inventory_changed')+""" END IF;
FOREACH v_role IN ARRAY ARRAY['anon','authenticated','service_role','selqiro_listing_contact_writer_v1'] LOOP
 IF has_schema_privilege(v_role,'discovery_private','USAGE') OR has_schema_privilege(v_role,'discovery_private','CREATE')
 OR has_schema_privilege(v_role,'discovery_geo_private','USAGE') OR has_schema_privilege(v_role,'discovery_geo_private','CREATE') THEN
 """+fail('private_access_changed')+""" END IF;
END LOOP;
FOR v_item IN SELECT to_jsonb(x) FROM unnest(ARRAY["""+','.join(lit(t) for t in tables)+"""]) x LOOP
 v_oid:=to_regclass(v_item#>>'{}');
 IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=v_oid AND relowner=(SELECT oid FROM pg_roles WHERE rolname='postgres')
 AND relkind='r' AND relrowsecurity AND NOT relforcerowsecurity)
 OR EXISTS(SELECT 1 FROM pg_policy WHERE polrelid=v_oid)
 OR EXISTS(SELECT 1 FROM pg_attribute WHERE attrelid=v_oid AND attacl IS NOT NULL AND cardinality(attacl)>0)
 OR EXISTS(SELECT 1 FROM pg_class c CROSS JOIN LATERAL aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a
  WHERE c.oid=v_oid AND (a.grantee<>c.relowner OR a.grantor<>c.relowner)) THEN
 """+fail('private_access_changed')+""" END IF;
 FOREACH v_role IN ARRAY ARRAY['anon','authenticated','service_role','selqiro_listing_contact_writer_v1'] LOOP
  IF has_table_privilege(v_role,v_oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') THEN
   """+fail('private_access_changed')+""" END IF;
 END LOOP;
END LOOP;
"""
allowed={
 'public.reserve_discovery_location_lookup_v1':['service_role'],
 'public.complete_discovery_location_lookup_v1':['service_role'],
 'public.select_discovery_location_center_v1':['service_role'],
 'public.get_public_discovery_center_v1':['anon','authenticated','service_role'],
 'public.search_public_marketplace_location_v1':['anon','authenticated'],
 'public.search_public_services_location_v1':['anon','authenticated'],
 'public.search_public_jobs_location_v1':['anon','authenticated'],
 'public.prepare_my_horse_publication_with_location_v1':['authenticated'],
 'public.get_my_horse_offer_location_v1':['authenticated']}
for f in new:
 if f['name'].startswith('discovery_geo_private.'): continue
 check+="v_oid:=to_regprocedure("+lit(f['signature'])+");\n"
 for role in ('anon','authenticated','service_role','selqiro_listing_contact_writer_v1'):
  check+='IF has_function_privilege('+lit(role)+',v_oid,\'EXECUTE\') IS DISTINCT FROM '+('true' if role in allowed.get(f['name'],[]) else 'false')+' THEN '+fail('private_access_changed')+' END IF;\n'
 # Direct PUBLIC and unknown grants are refused, not merely effective roles.
 grantnames=['postgres']+allowed.get(f['name'],[])
 check+="IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY["+','.join(lit(x) for x in grantnames)+"]) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN "+fail('private_access_changed')+' END IF;\n'
after=check+aux+"""SELECT * INTO v_install FROM discovery_private.installation WHERE singleton;
IF NOT FOUND OR (SELECT count(*) FROM discovery_private.installation)<>1
 OR v_install.release_fingerprint<>"""+lit(BASE)+" THEN "+fail('installation_receipt_changed')+""" END IF;
IF v_authority_hash<>v_install.authority_fingerprint THEN """+fail('authority_changed')+""" END IF;
IF v_target<>v_install.target_fingerprint THEN """+fail('after_catalog_changed')+" END IF;\n"
def receipt(stage):
 return """PERFORM set_config('selqiro.discovery_release_receipt',jsonb_build_object(
 'format',"""+lit(FORMAT)+",'stage',"+lit(stage)+",'state',v_state,'recognized',true,'read_only',"+('false' if stage=='apply' else 'true')+""",
 'context_verified',true,'authority_verified',true,'base_fingerprint',"""+lit(BASE)+""",
 'target_fingerprint',v_target,'authority_fingerprint',v_authority_hash,
 'account_rows_read',false,'account_rows_exported',false,'offer_rows_read',"""+("true" if stage=='apply' else "v_state='before'")+""",'offer_rows_exported',false,
 'apply_committed',"""+('true' if stage=='apply' else 'false')+",'run_nonce',current_setting('selqiro.discovery_query_nonce'),"+"""
 'provider_managed_defaults','unchanged','cube_version','1.5','bootstrap_limit',10000,
 'visibility_contract','retained','cube_installation',v_cube_context)::text,true);
"""
def read_template(stage):
 body=context+load+normalize
 if stage=='preflight':
  body+="IF to_regnamespace('discovery_private') IS NULL AND to_regnamespace('discovery_geo_private') IS NULL THEN\n"+before+cube_context+"v_state:='before';\nELSE\n"
 body+="IF to_regclass('discovery_private.installation') IS NULL THEN "+fail('partial_installation')+' END IF;\n'+cube_context+after+"v_state:='after';\n"
 if stage=='preflight':body+='END IF;\n'
 body+=receipt(stage)
 return "BEGIN READ ONLY;\n"+prefix+"SET LOCAL selqiro.discovery_query_nonce='__SELQIRO_QUERY_NONCE__';\nDO $guard$\nDECLARE "+declare+'BEGIN\n'+body+'END $guard$;\nSELECT current_setting(\'selqiro.discovery_release_receipt\')::jsonb AS result;\nCOMMIT;\n'
for stage in ('preflight','verify'):(ROOT/(stage+'.sql')).write_text(read_template(stage))
locks="""LOCK TABLE offer_location_private.command_locations,public.listings,public.horse_offers,public.services,public.jobs,
 offer_location_private.listing_locations,offer_location_private.service_locations,offer_location_private.job_locations,
 horse_publication_private.commands IN SHARE ROW EXCLUSIVE MODE;
"""
pre=context+load+normalize+before+cube_context+"""IF v_authority_hash<>'__SELQIRO_AUTHORITY_FINGERPRINT__' OR v_target<>'__SELQIRO_TARGET_FINGERPRINT__' THEN
 """+fail('catalog_changed_before_apply')+""" END IF;
PERFORM set_config('selqiro.discovery_prior_authority',v_authority_hash,true);
"""
post=context+load+normalize+cube_context+check+aux+"""IF v_authority_hash<>current_setting('selqiro.discovery_prior_authority') THEN
 """+fail('authority_changed')+""" END IF;
INSERT INTO discovery_private.installation(singleton,release_fingerprint,authority_fingerprint,target_fingerprint)
 VALUES(true,"""+lit(BASE)+",v_authority_hash,v_target);\nv_state:='after';\n"+receipt('apply')
apply='BEGIN;\n'+prefix+"SET LOCAL selqiro.discovery_query_nonce='__SELQIRO_QUERY_NONCE__';\n"+locks+'DO $before$\nDECLARE '+declare+'BEGIN\n'+pre+'END $before$;\n'
apply+='\n'.join((ROOT/p).read_text() for p in FILES)+'\n'
apply+='DO $after$\nDECLARE '+declare+'BEGIN\n'+post+"END $after$;\nSELECT current_setting('selqiro.discovery_release_receipt')::jsonb AS result;\nCOMMIT;\n"
(ROOT/'apply.sql').write_text(apply)
for name in ('preflight','apply','verify'):
 s=(ROOT/(name+'.sql')).read_text();assert len(s.encode())<=262144,(name,len(s.encode()))
 assert s.count('__SELQIRO_QUERY_NONCE__')==1
 assert s.count('__SELQIRO_AUTHORITY_FINGERPRINT__')==(1 if name=='apply' else 0)
 assert s.count('__SELQIRO_TARGET_FINGERPRINT__')==(1 if name=='apply' else 0)
# Keep runner and repo parsers byte-identical. Only BASE is generated.
parser=(ROOT/'sql_contract.py.in').read_text().replace('__BASE__',BASE).replace('__PRIOR__',PRIOR)
(ROOT/'sql_contract.py').write_text(parser)
print(json.dumps({'base_fingerprint':BASE,'bytes':{n:(ROOT/(n+'.sql')).stat().st_size for n in ('preflight','apply','verify')}}))
