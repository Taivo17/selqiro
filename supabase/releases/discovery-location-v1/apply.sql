BEGIN;
SET LOCAL search_path=pg_catalog,public,extensions,pg_temp;
SET LOCAL lock_timeout='2s';
SET LOCAL statement_timeout='25s';
SET LOCAL transaction_timeout='30s';
SET LOCAL idle_in_transaction_session_timeout='30s';
SET LOCAL selqiro.discovery_query_nonce='__SELQIRO_QUERY_NONCE__';
LOCK TABLE offer_location_private.command_locations,public.listings,public.horse_offers,public.services,public.jobs,
 offer_location_private.listing_locations,offer_location_private.service_locations,offer_location_private.job_locations,
 horse_publication_private.commands IN SHARE ROW EXCLUSIVE MODE;
DO $before$
DECLARE v_catalog jsonb;v_authority jsonb;v_aux jsonb;v_target text;v_authority_hash text;v_state text;
v_relation jsonb;v_function jsonb;v_item jsonb;v_new_relations jsonb;v_new_functions jsonb;v_rows bigint;
v_install record;v_role text;v_oid oid;v_expected jsonb;v_found bigint;v_match boolean;
v_cube_settings jsonb;v_cube_configuration jsonb;v_cube_context jsonb;v_cube_overrides jsonb;
v_cube_provider_loaded boolean;v_cube_caller_oid oid;v_cube_caller_super boolean;
v_cube_owner_oid oid;v_cube_bootstrap_name text;v_cube_mode text;v_cube_privileged boolean;v_cube_allowed boolean;
v_cube_superuser text;v_cube_privileged_role text;v_cube_privileged_oid oid;v_cube_allowlist text;v_cube_override_text text;v_cube_default_version text;
BEGIN
IF current_user<>'postgres' OR current_database()<>'postgres'
 OR current_setting('server_version_num')::integer/10000<>17
 OR NOT has_database_privilege(current_user,current_database(),'CREATE') THEN
 RAISE EXCEPTION 'discovery_location_release_context_unrecognized'; END IF;
SELECT result INTO STRICT v_catalog FROM (
-- Catalog metadata only. No application, account, bucket configuration or object rows.
-- All non-system function bodies are hashed, never returned as source text.
WITH namespaces AS (
 SELECT oid,nspname,nspowner,nspacl FROM pg_namespace
 WHERE nspname NOT IN ('pg_catalog','information_schema') AND nspname NOT LIKE 'pg_%'
), relations AS (
 SELECT c.*,n.nspname FROM pg_class c JOIN namespaces n ON n.oid=c.relnamespace
 WHERE c.relkind IN ('r','p','v','m','S','f')
)
SELECT jsonb_build_object(
 'format','selqiro-table-privilege-catalog-v1',
 'server_version_num',current_setting('server_version_num'),
 'database',(SELECT jsonb_build_object('name',datname,'owner',pg_get_userbyid(datdba),'acl',coalesce(datacl,acldefault('d',datdba))::text) FROM pg_database WHERE datname=current_database()),
 'roles',(SELECT jsonb_agg(jsonb_build_object('name',rolname,'super',rolsuper,'bypass_rls',rolbypassrls,'login',rolcanlogin,'inherit',rolinherit,'create_role',rolcreaterole,'create_db',rolcreatedb,'replication',rolreplication,'config_sha256',encode(sha256(convert_to(coalesce(rolconfig::text,''),'UTF8')),'hex')) ORDER BY rolname) FROM pg_roles),
 'membership',(SELECT coalesce(jsonb_agg(jsonb_build_object('role',pg_get_userbyid(roleid),'member',pg_get_userbyid(member),'grantor',pg_get_userbyid(grantor),'admin',admin_option,'inherit',inherit_option,'set',set_option) ORDER BY roleid,member),'[]'::jsonb) FROM pg_auth_members),
 'role_settings',(SELECT coalesce(jsonb_agg(jsonb_build_object('database',setdatabase::text,'role',setrole::text,'config_sha256',encode(sha256(convert_to(setconfig::text,'UTF8')),'hex')) ORDER BY setdatabase,setrole),'[]'::jsonb) FROM pg_db_role_setting),
 'storage_policy_authority',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',name,'context',context,'type',vartype,'value_sha256',encode(sha256(convert_to(setting,'UTF8')),'hex')) ORDER BY name),'[]'::jsonb) FROM pg_settings WHERE name='supautils.policy_grants'),
 'namespaces',(SELECT jsonb_agg(jsonb_build_object('name',nspname,'owner',pg_get_userbyid(nspowner),'acl',coalesce(nspacl,acldefault('n',nspowner))::text) ORDER BY nspname) FROM namespaces),
 'extensions',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',extname,'owner',pg_get_userbyid(extowner),'namespace',(SELECT nspname FROM pg_namespace WHERE oid=extnamespace),'version',extversion,'relocatable',extrelocatable,'config',extconfig,'condition',extcondition) ORDER BY extname),'[]'::jsonb) FROM pg_extension),
 'default_acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('owner',pg_get_userbyid(d.defaclrole),'namespace',n.nspname,'type',d.defaclobjtype,'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY a.grantee,a.grantor,a.privilege_type),'[]'::jsonb) FROM aclexplode(d.defaclacl) a)) ORDER BY d.defaclrole,d.defaclnamespace,d.defaclobjtype),'[]'::jsonb) FROM pg_default_acl d LEFT JOIN pg_namespace n ON n.oid=d.defaclnamespace),
 'relations',(SELECT jsonb_agg(jsonb_build_object(
  'name',c.nspname||'.'||c.relname,'owner',pg_get_userbyid(c.relowner),'kind',c.relkind,'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,'options',c.reloptions,
  'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY a.grantee,a.grantor,a.privilege_type),'[]'::jsonb) FROM aclexplode(coalesce(c.relacl,acldefault(CASE WHEN c.relkind='S' THEN 'S'::"char" ELSE 'r'::"char" END,c.relowner))) a),
  'columns',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',at.attname,'number',at.attnum,'type',format_type(at.atttypid,at.atttypmod),'not_null',at.attnotnull,'identity',at.attidentity,'generated',at.attgenerated,
   'default',pg_get_expr(ad.adbin,ad.adrelid),
   'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY a.grantee,a.grantor,a.privilege_type),'[]'::jsonb) FROM aclexplode(nullif(at.attacl,ARRAY[]::aclitem[])) a)) ORDER BY at.attnum),'[]'::jsonb)
   FROM pg_attribute at LEFT JOIN pg_attrdef ad ON ad.adrelid=at.attrelid AND ad.adnum=at.attnum WHERE at.attrelid=c.oid AND at.attnum>0 AND NOT at.attisdropped),
  'policies',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',p.polname,'command',p.polcmd,'permissive',p.polpermissive,'roles',ARRAY(SELECT CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END FROM unnest(p.polroles) x ORDER BY 1),'using',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY p.polname),'[]'::jsonb) FROM pg_policy p WHERE p.polrelid=c.oid),
  'constraints',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),'validated',convalidated) ORDER BY conname),'[]'::jsonb) FROM pg_constraint WHERE conrelid=c.oid),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',tgname,'enabled',tgenabled,'definition',pg_get_triggerdef(oid)) ORDER BY tgname),'[]'::jsonb) FROM pg_trigger WHERE tgrelid=c.oid AND NOT tgisinternal),
  'indexes',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',ic.relname,'definition',pg_get_indexdef(ix.indexrelid),'valid',ix.indisvalid,'ready',ix.indisready,'unique',ix.indisunique) ORDER BY ic.relname),'[]'::jsonb) FROM pg_index ix JOIN pg_class ic ON ic.oid=ix.indexrelid WHERE ix.indrelid=c.oid),
  'rules',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',rulename,'definition',pg_get_ruledef(oid)) ORDER BY rulename),'[]'::jsonb) FROM pg_rewrite WHERE ev_class=c.oid)
 ) ORDER BY c.nspname,c.relname) FROM relations c),
 'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object(
  'signature',n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')','owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',(SELECT lanname FROM pg_language WHERE oid=p.prolang),
  'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
  'cost',p.procost,'rows',p.prorows,'return_type',p.prorettype::regtype::text,'returns_set',p.proretset,
  'argnames',p.proargnames,'argmodes',p.proargmodes,'all_arg_types',p.proallargtypes,'arg_count',p.pronargs,'default_arg_count',p.pronargdefaults,
  'arg_defaults',pg_get_expr(p.proargdefaults,0),'variadic',p.provariadic::text,'support',p.prosupport::text,'transforms',p.protrftypes,
  'config_sha256',encode(sha256(convert_to(coalesce(p.proconfig::text,''),'UTF8')),'hex'),
  'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
  'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY a.grantee,a.grantor,a.privilege_type),'[]'::jsonb) FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
  'anon_execute',has_function_privilege('anon',p.oid,'EXECUTE'),'authenticated_execute',has_function_privilege('authenticated',p.oid,'EXECUTE'),
  'service_execute',has_function_privilege('service_role',p.oid,'EXECUTE'),'writer_execute',has_function_privilege('selqiro_listing_contact_writer_v1',p.oid,'EXECUTE')
 ) ORDER BY n.nspname,p.proname,oidvectortypes(p.proargtypes)),'[]'::jsonb) FROM pg_proc p JOIN namespaces n ON n.oid=p.pronamespace WHERE p.prokind IN ('f','p'))
) AS result
) observed;
v_authority:=v_catalog;
v_authority:=jsonb_set(v_authority,'{namespaces}',(SELECT coalesce(jsonb_agg(x ORDER BY ord),'[]'::jsonb)
 FROM jsonb_array_elements(v_catalog->'namespaces') WITH ORDINALITY e(x,ord)
 WHERE x->>'name' NOT IN('discovery_private','discovery_geo_private')));
v_authority:=jsonb_set(v_authority,'{extensions}',(SELECT coalesce(jsonb_agg(x ORDER BY ord),'[]'::jsonb)
 FROM jsonb_array_elements(v_catalog->'extensions') WITH ORDINALITY e(x,ord) WHERE x->>'name'<>'cube'));
v_new_relations:='[]'::jsonb;
FOR v_relation IN SELECT value FROM jsonb_array_elements(v_catalog->'relations') LOOP
 IF v_relation->>'name'=ANY(ARRAY['discovery_private.centers','discovery_private.countries','discovery_private.country_aliases','discovery_private.installation','discovery_private.lookup_admission','discovery_private.lookup_cache','discovery_private.offers','offer_location_private.horse_attempt_locations','offer_location_private.horse_locations']) THEN CONTINUE; END IF;
 IF v_relation->>'name'='offer_location_private.command_locations' THEN
  v_relation:=jsonb_set(v_relation,'{constraints}',(SELECT jsonb_agg(CASE WHEN x->>'name'='command_locations_offer_kind_check'
   THEN jsonb_set(x,'{definition}','"reviewed_horse_kind_constraint"'::jsonb) ELSE x END ORDER BY ord)
   FROM jsonb_array_elements(v_relation->'constraints') WITH ORDINALITY e(x,ord)));
 END IF;
 v_relation:=jsonb_set(v_relation,'{triggers}',(SELECT coalesce(jsonb_agg(x ORDER BY ord),'[]'::jsonb)
  FROM jsonb_array_elements(v_relation->'triggers') WITH ORDINALITY e(x,ord)
  WHERE NOT EXISTS(SELECT 1 FROM jsonb_array_elements('[{"relation":"horse_publication_private.commands","name":"attach_horse_offer_location","definition":"CREATE TRIGGER attach_horse_offer_location AFTER UPDATE OF state ON horse_publication_private.commands FOR EACH ROW WHEN (((new.state = ''published''::text) AND (old.state IS DISTINCT FROM new.state))) EXECUTE FUNCTION offer_location_private.attach_horse_location()","enabled":"O"},{"relation":"offer_location_private.horse_locations","name":"discovery_horse_binding","definition":"CREATE TRIGGER discovery_horse_binding AFTER INSERT OR DELETE OR UPDATE ON offer_location_private.horse_locations FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_binding(''horse_offer'', ''horse_offer_id'')","enabled":"O"},{"relation":"offer_location_private.job_locations","name":"discovery_job_binding","definition":"CREATE TRIGGER discovery_job_binding AFTER INSERT OR DELETE OR UPDATE ON offer_location_private.job_locations FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_binding(''job'', ''job_id'')","enabled":"O"},{"relation":"offer_location_private.listing_locations","name":"discovery_listing_binding","definition":"CREATE TRIGGER discovery_listing_binding AFTER INSERT OR DELETE OR UPDATE ON offer_location_private.listing_locations FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_binding(''listing'', ''listing_id'')","enabled":"O"},{"relation":"offer_location_private.service_locations","name":"discovery_service_binding","definition":"CREATE TRIGGER discovery_service_binding AFTER INSERT OR DELETE OR UPDATE ON offer_location_private.service_locations FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_binding(''service'', ''service_id'')","enabled":"O"},{"relation":"public.horse_offers","name":"invalidate_horse_offer_location","definition":"CREATE TRIGGER invalidate_horse_offer_location AFTER UPDATE OF market_country_code, horse_location_country_code, city, region, details, horse_lat, horse_lng, identity_id ON public.horse_offers FOR EACH ROW WHEN (((old.market_country_code IS DISTINCT FROM new.market_country_code) OR (old.horse_location_country_code IS DISTINCT FROM new.horse_location_country_code) OR (old.identity_id IS DISTINCT FROM new.identity_id) OR (old.city IS DISTINCT FROM new.city) OR (old.region IS DISTINCT FROM new.region) OR ((old.details #> ''{wanted,search_area}''::text[]) IS DISTINCT FROM (new.details #> ''{wanted,search_area}''::text[])) OR (old.horse_lat IS DISTINCT FROM new.horse_lat) OR (old.horse_lng IS DISTINCT FROM new.horse_lng))) EXECUTE FUNCTION offer_location_private.invalidate_horse_location()","enabled":"O"},{"relation":"public.horse_offers","name":"zz_discovery_horse_source","definition":"CREATE TRIGGER zz_discovery_horse_source AFTER INSERT OR DELETE OR UPDATE ON public.horse_offers FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_source(''horse_offer'')","enabled":"O"},{"relation":"public.jobs","name":"zz_discovery_job_source","definition":"CREATE TRIGGER zz_discovery_job_source AFTER INSERT OR DELETE OR UPDATE ON public.jobs FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_source(''job'')","enabled":"O"},{"relation":"public.listings","name":"zz_discovery_listing_source","definition":"CREATE TRIGGER zz_discovery_listing_source AFTER INSERT OR DELETE OR UPDATE ON public.listings FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_source(''listing'')","enabled":"O"},{"relation":"public.services","name":"zz_discovery_service_source","definition":"CREATE TRIGGER zz_discovery_service_source AFTER INSERT OR DELETE OR UPDATE ON public.services FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_source(''service'')","enabled":"O"}]'::jsonb) z
   WHERE z->>'relation'=v_relation->>'name' AND z->>'name'=x->>'name')));
 v_new_relations:=v_new_relations||jsonb_build_array(v_relation);
END LOOP;
v_authority:=jsonb_set(v_authority,'{relations}',v_new_relations);
v_new_functions:='[]'::jsonb;
FOR v_function IN SELECT value FROM jsonb_array_elements(v_catalog->'functions') LOOP
 IF v_function->>'signature'=ANY(ARRAY['discovery_geo_private.cube(discovery_geo_private.cube, double precision)','discovery_geo_private.cube(discovery_geo_private.cube, double precision, double precision)','discovery_geo_private.cube(double precision)','discovery_geo_private.cube(double precision, double precision)','discovery_geo_private.cube(double precision[])','discovery_geo_private.cube(double precision[], double precision[])','discovery_geo_private.cube_cmp(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_contained(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_contains(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_coord(discovery_geo_private.cube, integer)','discovery_geo_private.cube_coord_llur(discovery_geo_private.cube, integer)','discovery_geo_private.cube_dim(discovery_geo_private.cube)','discovery_geo_private.cube_distance(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_enlarge(discovery_geo_private.cube, double precision, integer)','discovery_geo_private.cube_eq(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_ge(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_gt(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_in(cstring)','discovery_geo_private.cube_inter(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_is_point(discovery_geo_private.cube)','discovery_geo_private.cube_le(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_ll_coord(discovery_geo_private.cube, integer)','discovery_geo_private.cube_lt(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_ne(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_out(discovery_geo_private.cube)','discovery_geo_private.cube_overlap(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_recv(internal)','discovery_geo_private.cube_send(discovery_geo_private.cube)','discovery_geo_private.cube_size(discovery_geo_private.cube)','discovery_geo_private.cube_subset(discovery_geo_private.cube, integer[])','discovery_geo_private.cube_union(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_ur_coord(discovery_geo_private.cube, integer)','discovery_geo_private.distance_chebyshev(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.distance_taxicab(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.g_cube_consistent(internal, discovery_geo_private.cube, smallint, oid, internal)','discovery_geo_private.g_cube_distance(internal, discovery_geo_private.cube, smallint, oid, internal)','discovery_geo_private.g_cube_penalty(internal, internal, internal)','discovery_geo_private.g_cube_picksplit(internal, internal)','discovery_geo_private.g_cube_same(discovery_geo_private.cube, discovery_geo_private.cube, internal)','discovery_geo_private.g_cube_union(internal, internal)','discovery_private.admit()','discovery_private.card(text, text)','discovery_private.country_box(text, text)','discovery_private.country_code(text)','discovery_private.eligible(text, text, jsonb, uuid)','discovery_private.filters(text, jsonb)','discovery_private.metres(double precision)','discovery_private.refresh(text, text)','discovery_private.refresh_binding()','discovery_private.refresh_source()','discovery_private.search(text, text, uuid, jsonb, integer, jsonb)','discovery_private.space_key(text, text)','discovery_private.sphere_point(text, text, double precision, double precision)','offer_location_private.attach_horse_location()','offer_location_private.horse_location_matches(horse_offers, jsonb)','offer_location_private.invalidate_horse_location()','public.complete_discovery_location_lookup_v1(uuid, jsonb)','public.get_my_horse_offer_location_v1(uuid, uuid, uuid)','public.get_public_discovery_center_v1(uuid, text)','public.prepare_my_horse_publication_with_location_v1(uuid, uuid, uuid, uuid, text, jsonb, jsonb, jsonb, jsonb, jsonb)','public.reserve_discovery_location_lookup_v1(text, text, text)','public.search_public_jobs_location_v1(text, uuid, jsonb, integer, jsonb)','public.search_public_marketplace_location_v1(text, uuid, jsonb, integer, jsonb)','public.search_public_services_location_v1(text, uuid, jsonb, integer, jsonb)','public.select_discovery_location_center_v1(jsonb)']) THEN CONTINUE; END IF;
 IF split_part(v_function->>'signature','(',1)=ANY(ARRAY['offer_location_private.bind_location','offer_location_private.resolve_location','public.get_my_offer_location_binding_v1']) THEN
  v_function:=jsonb_set(jsonb_set(v_function,'{body_sha256}','"reviewed_horse_kind_body"'::jsonb),
    '{definition_sha256}','"reviewed_horse_kind_definition"'::jsonb);
 END IF;
 v_new_functions:=v_new_functions||jsonb_build_array(v_function);
END LOOP;
v_authority:=jsonb_set(v_authority,'{functions}',v_new_functions);
v_authority_hash:=encode(sha256(convert_to(v_authority::text,'UTF8')),'hex');
v_target:=encode(sha256(convert_to(v_catalog::text,'UTF8')),'hex');
IF v_target<>'1d7f986e84b2748fe7ddfb168643ddd720eb89a2820530c50f88dc52ebd8e5a5' THEN RAISE EXCEPTION 'discovery_location_release_before_catalog_changed'; END IF;
IF to_regnamespace('discovery_private') IS NOT NULL OR to_regnamespace('discovery_geo_private') IS NOT NULL
 OR EXISTS(SELECT 1 FROM pg_extension WHERE extname='cube') THEN RAISE EXCEPTION 'discovery_location_release_partial_installation'; END IF;
IF NOT EXISTS(SELECT 1 FROM pg_available_extension_versions WHERE name='cube' AND version='1.5'
 AND installed=false AND trusted AND relocatable AND schema IS NULL AND requires IS NULL)
 OR NOT EXISTS(SELECT 1 FROM pg_roles WHERE oid=10 AND rolsuper) THEN RAISE EXCEPTION 'discovery_location_release_cube_unavailable'; END IF;
SELECT coalesce(sum(n),0) INTO v_rows FROM (
 SELECT count(*) n FROM(SELECT 1 FROM public.listings LIMIT 10001) x
 UNION ALL SELECT count(*) FROM(SELECT 1 FROM public.horse_offers LIMIT 10001) x
 UNION ALL SELECT count(*) FROM(SELECT 1 FROM public.services LIMIT 10001) x
 UNION ALL SELECT count(*) FROM(SELECT 1 FROM public.jobs LIMIT 10001) x) bounded;
IF v_rows>10000 THEN RAISE EXCEPTION 'discovery_location_release_bootstrap_capacity'; END IF;
-- Read-only guard fragment. Registered GUC metadata, never a custom-setting
-- placeholder, determines one expected extension owner before any DDL.
-- Source semantics: supabase/supautils f5f96758c728d88a61d8eb6f860f966745ee49b9,
-- src/extensions.c, src/pg_prelude.h, src/privileged_extensions.c and src/utils.c.
SELECT coalesce(jsonb_agg(jsonb_build_object('name',name,'context',context,
 'type',vartype,'value',setting) ORDER BY name),'[]'::jsonb) INTO v_cube_settings
FROM pg_catalog.pg_settings WHERE name=ANY(ARRAY[
 'supautils.privileged_extensions','supautils.privileged_role',
 'supautils.superuser','supautils.privileged_extensions_superuser',
 'supautils.extensions_parameter_overrides','supautils.extension_custom_scripts_path',
 'supautils.privileged_extensions_custom_scripts_path',
 'supautils.default_extension_install_schema','supautils.restrict_extension_versions',
 'supautils.version']);
SELECT EXISTS(SELECT 1 FROM pg_catalog.pg_settings WHERE name LIKE 'supautils.%') INTO v_cube_provider_loaded;
SELECT oid,rolsuper INTO STRICT v_cube_caller_oid,v_cube_caller_super FROM pg_roles WHERE rolname=current_user;
SELECT rolname INTO v_cube_bootstrap_name FROM pg_roles WHERE oid=10 AND rolsuper;
IF v_cube_bootstrap_name IS NULL OR v_cube_bootstrap_name !~ '^[a-z_][a-z0-9_]{0,62}$'
 OR (v_cube_caller_super AND v_cube_caller_oid<>10) THEN
 RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
END IF;
v_cube_owner_oid:=v_cube_caller_oid;
v_cube_mode:='caller';
v_cube_privileged:=false;
v_cube_allowed:=false;
-- Supautils warn removes VERSION before privilege elevation and uses this
-- control-file default. Bind the observation for every stage, including off.
SELECT default_version INTO v_cube_default_version
 FROM pg_catalog.pg_available_extensions WHERE name='cube';
IF v_cube_provider_loaded THEN
 IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(v_cube_settings) x WHERE x->>'name'='supautils.privileged_extensions')
  OR NOT EXISTS(SELECT 1 FROM jsonb_array_elements(v_cube_settings) x WHERE x->>'name'='supautils.privileged_role')
  OR NOT EXISTS(SELECT 1 FROM jsonb_array_elements(v_cube_settings) x WHERE x->>'name' IN('supautils.superuser','supautils.privileged_extensions_superuser')) THEN
  RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
 END IF;
 FOR v_item IN SELECT value FROM jsonb_array_elements(v_cube_settings) LOOP
  IF octet_length(coalesce(v_item->>'value',''))>65536 OR
   (CASE v_item->>'name'
    WHEN 'supautils.version' THEN v_item->>'context'<>'internal' OR v_item->>'type'<>'string'
    WHEN 'supautils.default_extension_install_schema' THEN v_item->>'context'<>'superuser' OR v_item->>'type'<>'string'
    WHEN 'supautils.restrict_extension_versions' THEN v_item->>'context'<>'superuser' OR v_item->>'type'<>'enum'
    ELSE v_item->>'context'<>'sighup' OR v_item->>'type'<>'string'
   END) THEN
   RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
  END IF;
 END LOOP;
 -- Current and deprecated aliases use the same provider pointer. Conflicting
 -- observations are not resolved by guessing which spelling takes priority.
 IF (SELECT count(DISTINCT coalesce(x->>'value','')) FROM jsonb_array_elements(v_cube_settings) x
  WHERE x->>'name' IN('supautils.superuser','supautils.privileged_extensions_superuser'))<>1
  OR (SELECT count(DISTINCT coalesce(x->>'value','')) FROM jsonb_array_elements(v_cube_settings) x
  WHERE x->>'name' IN('supautils.extension_custom_scripts_path','supautils.privileged_extensions_custom_scripts_path'))>1 THEN
  RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
 END IF;
 SELECT nullif(x->>'value','') INTO v_cube_superuser FROM jsonb_array_elements(v_cube_settings) x
  WHERE x->>'name' IN('supautils.superuser','supautils.privileged_extensions_superuser') LIMIT 1;
 IF v_cube_superuser IS NOT NULL AND NOT EXISTS(SELECT 1 FROM pg_roles
  WHERE rolname=v_cube_superuser AND oid=10 AND rolsuper) THEN
  RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
 END IF;
 SELECT nullif(x->>'value','') INTO v_cube_privileged_role FROM jsonb_array_elements(v_cube_settings) x
  WHERE x->>'name'='supautils.privileged_role';
 IF v_cube_privileged_role IS NOT NULL THEN
  SELECT oid INTO v_cube_privileged_oid FROM pg_roles WHERE rolname=v_cube_privileged_role;
  IF v_cube_privileged_oid IS NULL THEN
   RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
  END IF;
  v_cube_privileged:=pg_has_role(current_user,v_cube_privileged_oid,'USAGE');
 END IF;
 SELECT regexp_replace(coalesce(x->>'value',''),'^[[:space:]]+|[[:space:]]+$','','g') INTO v_cube_allowlist
  FROM jsonb_array_elements(v_cube_settings) x WHERE x->>'name'='supautils.privileged_extensions';
 -- Only unquoted, exact lower-case extension names are supported. Wildcards,
 -- quoted names or a malformed list stop before DDL rather than approximate
 -- Supautils' SplitIdentifierString and prefix matching.
 IF octet_length(v_cube_allowlist)>16384 OR (v_cube_allowlist<>'' AND
  v_cube_allowlist !~ '^[a-z_][a-z0-9_-]*([[:space:]]*,[[:space:]]*[a-z_][a-z0-9_-]*)*$') THEN
  RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
 END IF;
 v_cube_allowed:='cube'=ANY(regexp_split_to_array(v_cube_allowlist,'[[:space:]]*,[[:space:]]*'));
 SELECT nullif(x->>'value','') INTO v_cube_override_text FROM jsonb_array_elements(v_cube_settings) x
  WHERE x->>'name'='supautils.extensions_parameter_overrides';
 IF v_cube_override_text IS NOT NULL THEN
  BEGIN
   v_cube_overrides:=v_cube_override_text::jsonb;
  EXCEPTION WHEN invalid_text_representation THEN
   RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
  END;
  IF jsonb_typeof(v_cube_overrides)<>'object' OR v_cube_overrides?'cube' THEN
   RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
  END IF;
 END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(v_cube_settings) x
  WHERE x->>'name'='supautils.restrict_extension_versions' AND coalesce(x->>'value','') NOT IN('off','warn')) THEN
  RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
 END IF;
 -- A warning is not version pinning: the provider removes the explicit option
 -- before delegation. Accept that path only when its actual default is 1.5.
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(v_cube_settings) x
  WHERE x->>'name'='supautils.restrict_extension_versions' AND x->>'value'='warn')
  AND v_cube_default_version IS DISTINCT FROM '1.5' THEN
  RAISE EXCEPTION 'discovery_location_release_cube_default_version_unrecognized';
 END IF;
 IF v_cube_allowed AND (v_cube_privileged OR v_cube_caller_super) AND v_cube_caller_oid<>10 THEN
  v_cube_owner_oid:=10;
  v_cube_mode:='supautils_bootstrap';
 END IF;
END IF;
-- The standard native trusted-extension path and the recognized delegated
-- path both retain the same 40 bootstrap-owned C members. Provider scripts
-- are fingerprinted, not assumed harmless: exact post-DDL checks still apply.
v_cube_configuration:=jsonb_build_object('registered_settings',v_cube_settings,
 'provider_registered',v_cube_provider_loaded,'caller_oid',v_cube_caller_oid::bigint,
 'caller_superuser',v_cube_caller_super,'privileged_role_member',v_cube_privileged,
 'cube_allowlisted',v_cube_allowed,'bootstrap_name',v_cube_bootstrap_name,'bootstrap_oid',10,
 'cube_control_default_version',v_cube_default_version);
v_cube_context:=jsonb_build_object('mode',v_cube_mode,
 'extension_owner',(SELECT rolname FROM pg_roles WHERE oid=v_cube_owner_oid),
 'extension_owner_oid',v_cube_owner_oid::bigint,'member_owner_oid',10,
 'configuration_fingerprint',encode(sha256(convert_to(v_cube_configuration::text,'UTF8')),'hex'));
v_authority_hash:=encode(sha256(convert_to(jsonb_build_object(
 'catalog',v_authority,'cube_installation',v_cube_context)::text,'UTF8')),'hex');
IF v_authority_hash<>'__SELQIRO_AUTHORITY_FINGERPRINT__' OR v_target<>'__SELQIRO_TARGET_FINGERPRINT__' THEN
 RAISE EXCEPTION 'discovery_location_release_catalog_changed_before_apply'; END IF;
PERFORM set_config('selqiro.discovery_prior_authority',v_authority_hash,true);
END $before$;
-- Fresh, guarded release only. No PostGIS or legacy-coordinate migration.
CREATE SCHEMA discovery_private AUTHORIZATION postgres;
CREATE SCHEMA discovery_geo_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA discovery_private,discovery_geo_private FROM PUBLIC,anon,authenticated,service_role;
CREATE EXTENSION cube WITH SCHEMA discovery_geo_private VERSION '1.5';
-- A trusted extension's members belong to the bootstrap superuser.
-- Do not alter those member ACLs as postgres: the private schema denies access.
-- All public RPCs expose JSON only, never the cube type or its operators.

CREATE TABLE discovery_private.installation(
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 release_fingerprint text NOT NULL CHECK(release_fingerprint ~ '^[0-9a-f]{64}$'),
 authority_fingerprint text NOT NULL CHECK(authority_fingerprint ~ '^[0-9a-f]{64}$'),
 target_fingerprint text NOT NULL CHECK(target_fingerprint ~ '^[0-9a-f]{64}$')
);
ALTER TABLE discovery_private.installation ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE discovery_private.installation FROM PUBLIC,anon,authenticated,service_role;

CREATE TABLE discovery_private.countries(code text PRIMARY KEY CHECK(code ~ '^[A-Z]{2}$'),en text NOT NULL,et text NOT NULL);
CREATE TABLE discovery_private.country_aliases(alias text COLLATE "C" PRIMARY KEY,code text NOT NULL REFERENCES discovery_private.countries(code));
ALTER TABLE discovery_private.countries ENABLE ROW LEVEL SECURITY;
ALTER TABLE discovery_private.country_aliases ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE discovery_private.countries,discovery_private.country_aliases FROM PUBLIC,anon,authenticated,service_role;
INSERT INTO discovery_private.countries(code,en,et) VALUES
('AD','Andorra','Andorra'),
('AE','United Arab Emirates','Araabia Ühendemiraadid'),
('AF','Afghanistan','Afganistan'),
('AG','Antigua & Barbuda','Antigua ja Barbuda'),
('AI','Anguilla','Anguilla'),
('AL','Albania','Albaania'),
('AM','Armenia','Armeenia'),
('AO','Angola','Angola'),
('AQ','Antarctica','Antarktika'),
('AR','Argentina','Argentina'),
('AS','American Samoa','Ameerika Samoa'),
('AT','Austria','Austria'),
('AU','Australia','Austraalia'),
('AW','Aruba','Aruba'),
('AX','Åland Islands','Ahvenamaa'),
('AZ','Azerbaijan','Aserbaidžaan'),
('BA','Bosnia & Herzegovina','Bosnia ja Hertsegoviina'),
('BB','Barbados','Barbados'),
('BD','Bangladesh','Bangladesh'),
('BE','Belgium','Belgia'),
('BF','Burkina Faso','Burkina Faso'),
('BG','Bulgaria','Bulgaaria'),
('BH','Bahrain','Bahrein'),
('BI','Burundi','Burundi'),
('BJ','Benin','Benin'),
('BL','St. Barthélemy','Saint-Barthélemy'),
('BM','Bermuda','Bermuda'),
('BN','Brunei','Brunei'),
('BO','Bolivia','Boliivia'),
('BQ','Caribbean Netherlands','Kariibi Madalmaad'),
('BR','Brazil','Brasiilia'),
('BS','Bahamas','Bahama'),
('BT','Bhutan','Bhutan'),
('BV','Bouvet Island','Bouvet’ saar'),
('BW','Botswana','Botswana'),
('BY','Belarus','Valgevene'),
('BZ','Belize','Belize'),
('CA','Canada','Kanada'),
('CC','Cocos (Keeling) Islands','Kookossaared'),
('CD','Congo - Kinshasa','Kongo DV'),
('CF','Central African Republic','Kesk-Aafrika Vabariik'),
('CG','Congo - Brazzaville','Kongo Vabariik'),
('CH','Switzerland','Šveits'),
('CI','Côte d’Ivoire','Elevandiluurannik'),
('CK','Cook Islands','Cooki saared'),
('CL','Chile','Tšiili'),
('CM','Cameroon','Kamerun'),
('CN','China','Hiina'),
('CO','Colombia','Colombia'),
('CR','Costa Rica','Costa Rica'),
('CU','Cuba','Kuuba'),
('CV','Cape Verde','Roheneemesaared'),
('CW','Curaçao','Curaçao'),
('CX','Christmas Island','Jõulusaar'),
('CY','Cyprus','Küpros'),
('CZ','Czechia','Tšehhi'),
('DE','Germany','Saksamaa'),
('DJ','Djibouti','Djibouti'),
('DK','Denmark','Taani'),
('DM','Dominica','Dominica'),
('DO','Dominican Republic','Dominikaani Vabariik'),
('DZ','Algeria','Alžeeria'),
('EC','Ecuador','Ecuador'),
('EE','Estonia','Eesti'),
('EG','Egypt','Egiptus'),
('EH','Western Sahara','Lääne-Sahara'),
('ER','Eritrea','Eritrea'),
('ES','Spain','Hispaania'),
('ET','Ethiopia','Etioopia'),
('FI','Finland','Soome'),
('FJ','Fiji','Fidži'),
('FK','Falkland Islands','Falklandi saared'),
('FM','Micronesia','Mikroneesia'),
('FO','Faroe Islands','Fääri saared'),
('FR','France','Prantsusmaa'),
('GA','Gabon','Gabon'),
('GB','United Kingdom','Ühendkuningriik'),
('GD','Grenada','Grenada'),
('GE','Georgia','Gruusia'),
('GF','French Guiana','Prantsuse Guajaana'),
('GG','Guernsey','Guernsey'),
('GH','Ghana','Ghana'),
('GI','Gibraltar','Gibraltar'),
('GL','Greenland','Gröönimaa'),
('GM','Gambia','Gambia'),
('GN','Guinea','Guinea'),
('GP','Guadeloupe','Guadeloupe'),
('GQ','Equatorial Guinea','Ekvatoriaal-Guinea'),
('GR','Greece','Kreeka'),
('GS','South Georgia & South Sandwich Islands','Lõuna-Georgia ja Lõuna-Sandwichi saared'),
('GT','Guatemala','Guatemala'),
('GU','Guam','Guam'),
('GW','Guinea-Bissau','Guinea-Bissau'),
('GY','Guyana','Guyana'),
('HK','Hong Kong SAR China','Hongkongi erihalduspiirkond'),
('HM','Heard & McDonald Islands','Heardi ja McDonaldi saared'),
('HN','Honduras','Honduras'),
('HR','Croatia','Horvaatia'),
('HT','Haiti','Haiti'),
('HU','Hungary','Ungari'),
('ID','Indonesia','Indoneesia'),
('IE','Ireland','Iirimaa'),
('IL','Israel','Iisrael'),
('IM','Isle of Man','Mani saar'),
('IN','India','India'),
('IO','British Indian Ocean Territory','Briti India ookeani ala'),
('IQ','Iraq','Iraak'),
('IR','Iran','Iraan'),
('IS','Iceland','Island'),
('IT','Italy','Itaalia'),
('JE','Jersey','Jersey'),
('JM','Jamaica','Jamaica'),
('JO','Jordan','Jordaania'),
('JP','Japan','Jaapan'),
('KE','Kenya','Keenia'),
('KG','Kyrgyzstan','Kõrgõzstan'),
('KH','Cambodia','Kambodža'),
('KI','Kiribati','Kiribati'),
('KM','Comoros','Komoorid'),
('KN','St. Kitts & Nevis','Saint Kitts ja Nevis'),
('KP','North Korea','Põhja-Korea'),
('KR','South Korea','Lõuna-Korea'),
('KW','Kuwait','Kuveit'),
('KY','Cayman Islands','Kaimanisaared'),
('KZ','Kazakhstan','Kasahstan'),
('LA','Laos','Laos'),
('LB','Lebanon','Liibanon'),
('LC','St. Lucia','Saint Lucia'),
('LI','Liechtenstein','Liechtenstein'),
('LK','Sri Lanka','Sri Lanka'),
('LR','Liberia','Libeeria'),
('LS','Lesotho','Lesotho'),
('LT','Lithuania','Leedu'),
('LU','Luxembourg','Luksemburg'),
('LV','Latvia','Läti'),
('LY','Libya','Liibüa'),
('MA','Morocco','Maroko'),
('MC','Monaco','Monaco'),
('MD','Moldova','Moldova'),
('ME','Montenegro','Montenegro'),
('MF','St. Martin','Saint-Martin'),
('MG','Madagascar','Madagaskar'),
('MH','Marshall Islands','Marshalli Saared'),
('MK','North Macedonia','Põhja-Makedoonia'),
('ML','Mali','Mali'),
('MM','Myanmar (Burma)','Myanmar (Birma)'),
('MN','Mongolia','Mongoolia'),
('MO','Macao SAR China','Macau erihalduspiirkond'),
('MP','Northern Mariana Islands','Põhja-Mariaanid'),
('MQ','Martinique','Martinique'),
('MR','Mauritania','Mauritaania'),
('MS','Montserrat','Montserrat'),
('MT','Malta','Malta'),
('MU','Mauritius','Mauritius'),
('MV','Maldives','Maldiivid'),
('MW','Malawi','Malawi'),
('MX','Mexico','Mehhiko'),
('MY','Malaysia','Malaisia'),
('MZ','Mozambique','Mosambiik'),
('NA','Namibia','Namiibia'),
('NC','New Caledonia','Uus-Kaledoonia'),
('NE','Niger','Niger'),
('NF','Norfolk Island','Norfolk'),
('NG','Nigeria','Nigeeria'),
('NI','Nicaragua','Nicaragua'),
('NL','Netherlands','Holland'),
('NO','Norway','Norra'),
('NP','Nepal','Nepal'),
('NR','Nauru','Nauru'),
('NU','Niue','Niue'),
('NZ','New Zealand','Uus-Meremaa'),
('OM','Oman','Omaan'),
('PA','Panama','Panama'),
('PE','Peru','Peruu'),
('PF','French Polynesia','Prantsuse Polüneesia'),
('PG','Papua New Guinea','Paapua Uus-Guinea'),
('PH','Philippines','Filipiinid'),
('PK','Pakistan','Pakistan'),
('PL','Poland','Poola'),
('PM','St. Pierre & Miquelon','Saint-Pierre ja Miquelon'),
('PN','Pitcairn Islands','Pitcairni saared'),
('PR','Puerto Rico','Puerto Rico'),
('PS','Palestinian Territories','Palestiina alad'),
('PT','Portugal','Portugal'),
('PW','Palau','Belau'),
('PY','Paraguay','Paraguay'),
('QA','Qatar','Katar'),
('RE','Réunion','Réunion'),
('RO','Romania','Rumeenia'),
('RS','Serbia','Serbia'),
('RU','Russia','Venemaa'),
('RW','Rwanda','Rwanda'),
('SA','Saudi Arabia','Saudi Araabia'),
('SB','Solomon Islands','Saalomoni Saared'),
('SC','Seychelles','Seišellid'),
('SD','Sudan','Sudaan'),
('SE','Sweden','Rootsi'),
('SG','Singapore','Singapur'),
('SH','St. Helena','Saint Helena'),
('SI','Slovenia','Sloveenia'),
('SJ','Svalbard & Jan Mayen','Svalbard ja Jan Mayen'),
('SK','Slovakia','Slovakkia'),
('SL','Sierra Leone','Sierra Leone'),
('SM','San Marino','San Marino'),
('SN','Senegal','Senegal'),
('SO','Somalia','Somaalia'),
('SR','Suriname','Suriname'),
('SS','South Sudan','Lõuna-Sudaan'),
('ST','São Tomé & Príncipe','São Tomé ja Príncipe'),
('SV','El Salvador','El Salvador'),
('SX','Sint Maarten','Sint Maarten'),
('SY','Syria','Süüria'),
('SZ','Eswatini','Svaasimaa'),
('TC','Turks & Caicos Islands','Turks ja Caicos'),
('TD','Chad','Tšaad'),
('TF','French Southern Territories','Prantsuse Lõunaalad'),
('TG','Togo','Togo'),
('TH','Thailand','Tai'),
('TJ','Tajikistan','Tadžikistan'),
('TK','Tokelau','Tokelau'),
('TL','Timor-Leste','Ida-Timor'),
('TM','Turkmenistan','Türkmenistan'),
('TN','Tunisia','Tuneesia'),
('TO','Tonga','Tonga'),
('TR','Türkiye','Türgi'),
('TT','Trinidad & Tobago','Trinidad ja Tobago'),
('TV','Tuvalu','Tuvalu'),
('TW','Taiwan','Taiwan'),
('TZ','Tanzania','Tansaania'),
('UA','Ukraine','Ukraina'),
('UG','Uganda','Uganda'),
('UM','U.S. Outlying Islands','Ühendriikide hajasaared'),
('US','United States','Ameerika Ühendriigid'),
('UY','Uruguay','Uruguay'),
('UZ','Uzbekistan','Usbekistan'),
('VA','Vatican City','Vatikan'),
('VC','St. Vincent & Grenadines','Saint Vincent ja Grenadiinid'),
('VE','Venezuela','Venezuela'),
('VG','British Virgin Islands','Briti Neitsisaared'),
('VI','U.S. Virgin Islands','USA Neitsisaared'),
('VN','Vietnam','Vietnam'),
('VU','Vanuatu','Vanuatu'),
('WF','Wallis & Futuna','Wallis ja Futuna'),
('WS','Samoa','Samoa'),
('YE','Yemen','Jeemen'),
('YT','Mayotte','Mayotte'),
('ZA','South Africa','Lõuna-Aafrika Vabariik'),
('ZM','Zambia','Sambia'),
('ZW','Zimbabwe','Zimbabwe');
INSERT INTO discovery_private.country_aliases(alias,code) VALUES
('ad','AD'),
('ae','AE'),
('af','AF'),
('afganistan','AF'),
('afghanistan','AF'),
('ag','AG'),
('ahvenamaa','AX'),
('ai','AI'),
('al','AL'),
('albaania','AL'),
('albania','AL'),
('algeria','DZ'),
('alžeeria','DZ'),
('am','AM'),
('ameerika samoa','AS'),
('ameerika ühendriigid','US'),
('american samoa','AS'),
('andorra','AD'),
('angola','AO'),
('anguilla','AI'),
('antarctica','AQ'),
('antarktika','AQ'),
('antigua & barbuda','AG'),
('antigua ja barbuda','AG'),
('ao','AO'),
('aq','AQ'),
('ar','AR'),
('araabia ühendemiraadid','AE'),
('argentina','AR'),
('armeenia','AM'),
('armenia','AM'),
('aruba','AW'),
('as','AS'),
('aserbaidžaan','AZ'),
('at','AT'),
('au','AU'),
('austraalia','AU'),
('australia','AU'),
('austria','AT'),
('aw','AW'),
('ax','AX'),
('az','AZ'),
('azerbaijan','AZ'),
('ba','BA'),
('bahama','BS'),
('bahamas','BS'),
('bahrain','BH'),
('bahrein','BH'),
('bangladesh','BD'),
('barbados','BB'),
('bb','BB'),
('bd','BD'),
('be','BE'),
('belarus','BY'),
('belau','PW'),
('belgia','BE'),
('belgium','BE'),
('belize','BZ'),
('benin','BJ'),
('bermuda','BM'),
('bf','BF'),
('bg','BG'),
('bh','BH'),
('bhutan','BT'),
('bi','BI'),
('bj','BJ'),
('bl','BL'),
('bm','BM'),
('bn','BN'),
('bo','BO'),
('boliivia','BO'),
('bolivia','BO'),
('bosnia & herzegovina','BA'),
('bosnia ja hertsegoviina','BA'),
('botswana','BW'),
('bouvet island','BV'),
('bouvet’ saar','BV'),
('bq','BQ'),
('br','BR'),
('brasiilia','BR'),
('brazil','BR'),
('briti india ookeani ala','IO'),
('briti neitsisaared','VG'),
('british indian ocean territory','IO'),
('british virgin islands','VG'),
('brunei','BN'),
('bs','BS'),
('bt','BT'),
('bulgaaria','BG'),
('bulgaria','BG'),
('burkina faso','BF'),
('burundi','BI'),
('bv','BV'),
('bw','BW'),
('by','BY'),
('bz','BZ'),
('ca','CA'),
('cambodia','KH'),
('cameroon','CM'),
('canada','CA'),
('cape verde','CV'),
('caribbean netherlands','BQ'),
('cayman islands','KY'),
('cc','CC'),
('cd','CD'),
('central african republic','CF'),
('cf','CF'),
('cg','CG'),
('ch','CH'),
('chad','TD'),
('chile','CL'),
('china','CN'),
('christmas island','CX'),
('ci','CI'),
('ck','CK'),
('cl','CL'),
('cm','CM'),
('cn','CN'),
('co','CO'),
('cocos (keeling) islands','CC'),
('colombia','CO'),
('comoros','KM'),
('congo - brazzaville','CG'),
('congo - kinshasa','CD'),
('cook islands','CK'),
('cooki saared','CK'),
('costa rica','CR'),
('cr','CR'),
('croatia','HR'),
('cu','CU'),
('cuba','CU'),
('curaçao','CW'),
('cv','CV'),
('cw','CW'),
('cx','CX'),
('cy','CY'),
('cyprus','CY'),
('cz','CZ'),
('czechia','CZ'),
('côte d’ivoire','CI'),
('de','DE'),
('denmark','DK'),
('dj','DJ'),
('djibouti','DJ'),
('dk','DK'),
('dm','DM'),
('do','DO'),
('dominica','DM'),
('dominican republic','DO'),
('dominikaani vabariik','DO'),
('dz','DZ'),
('ec','EC'),
('ecuador','EC'),
('ee','EE'),
('eesti','EE'),
('eg','EG'),
('egiptus','EG'),
('egypt','EG'),
('eh','EH'),
('ekvatoriaal-guinea','GQ'),
('el salvador','SV'),
('elevandiluurannik','CI'),
('equatorial guinea','GQ'),
('er','ER'),
('eritrea','ER'),
('es','ES'),
('estonia','EE'),
('eswatini','SZ'),
('et','ET'),
('ethiopia','ET'),
('etioopia','ET'),
('falkland islands','FK'),
('falklandi saared','FK'),
('faroe islands','FO'),
('fi','FI'),
('fidži','FJ'),
('fiji','FJ'),
('filipiinid','PH'),
('finland','FI'),
('fj','FJ'),
('fk','FK'),
('fm','FM'),
('fo','FO'),
('fr','FR'),
('france','FR'),
('french guiana','GF'),
('french polynesia','PF'),
('french southern territories','TF'),
('fääri saared','FO'),
('ga','GA'),
('gabon','GA'),
('gambia','GM'),
('gb','GB'),
('gd','GD'),
('ge','GE'),
('georgia','GE'),
('germany','DE'),
('gf','GF'),
('gg','GG'),
('gh','GH'),
('ghana','GH'),
('gi','GI'),
('gibraltar','GI'),
('gl','GL'),
('gm','GM'),
('gn','GN'),
('gp','GP'),
('gq','GQ'),
('gr','GR'),
('greece','GR'),
('greenland','GL'),
('grenada','GD'),
('gruusia','GE'),
('gröönimaa','GL'),
('gs','GS'),
('gt','GT'),
('gu','GU'),
('guadeloupe','GP'),
('guam','GU'),
('guatemala','GT'),
('guernsey','GG'),
('guinea','GN'),
('guinea-bissau','GW'),
('guyana','GY'),
('gw','GW'),
('gy','GY'),
('haiti','HT'),
('heard & mcdonald islands','HM'),
('heardi ja mcdonaldi saared','HM'),
('hiina','CN'),
('hispaania','ES'),
('hk','HK'),
('hm','HM'),
('hn','HN'),
('holland','NL'),
('honduras','HN'),
('hong kong sar china','HK'),
('hongkongi erihalduspiirkond','HK'),
('horvaatia','HR'),
('hr','HR'),
('ht','HT'),
('hu','HU'),
('hungary','HU'),
('iceland','IS'),
('id','ID'),
('ida-timor','TL'),
('ie','IE'),
('iirimaa','IE'),
('iisrael','IL'),
('il','IL'),
('im','IM'),
('in','IN'),
('india','IN'),
('indoneesia','ID'),
('indonesia','ID'),
('io','IO'),
('iq','IQ'),
('ir','IR'),
('iraak','IQ'),
('iraan','IR'),
('iran','IR'),
('iraq','IQ'),
('ireland','IE'),
('is','IS'),
('island','IS'),
('isle of man','IM'),
('israel','IL'),
('it','IT'),
('itaalia','IT'),
('italy','IT'),
('jaapan','JP'),
('jamaica','JM'),
('japan','JP'),
('je','JE'),
('jeemen','YE'),
('jersey','JE'),
('jm','JM'),
('jo','JO'),
('jordaania','JO'),
('jordan','JO'),
('jp','JP'),
('jõulusaar','CX'),
('kaimanisaared','KY'),
('kambodža','KH'),
('kamerun','CM'),
('kanada','CA'),
('kariibi madalmaad','BQ'),
('kasahstan','KZ'),
('katar','QA'),
('kazakhstan','KZ'),
('ke','KE'),
('keenia','KE'),
('kenya','KE'),
('kesk-aafrika vabariik','CF'),
('kg','KG'),
('kh','KH'),
('ki','KI'),
('kiribati','KI'),
('km','KM'),
('kn','KN'),
('komoorid','KM'),
('kongo dv','CD'),
('kongo vabariik','CG'),
('kookossaared','CC'),
('kp','KP'),
('kr','KR'),
('kreeka','GR'),
('kuuba','CU'),
('kuveit','KW'),
('kuwait','KW'),
('kw','KW'),
('ky','KY'),
('kyrgyzstan','KG'),
('kz','KZ'),
('kõrgõzstan','KG'),
('küpros','CY'),
('la','LA'),
('laos','LA'),
('latvia','LV'),
('lb','LB'),
('lc','LC'),
('lebanon','LB'),
('leedu','LT'),
('lesotho','LS'),
('li','LI'),
('libeeria','LR'),
('liberia','LR'),
('libya','LY'),
('liechtenstein','LI'),
('liibanon','LB'),
('liibüa','LY'),
('lithuania','LT'),
('lk','LK'),
('lr','LR'),
('ls','LS'),
('lt','LT'),
('lu','LU'),
('luksemburg','LU'),
('luxembourg','LU'),
('lv','LV'),
('ly','LY'),
('läti','LV'),
('lääne-sahara','EH'),
('lõuna-aafrika vabariik','ZA'),
('lõuna-georgia ja lõuna-sandwichi saared','GS'),
('lõuna-korea','KR'),
('lõuna-sudaan','SS'),
('ma','MA'),
('macao sar china','MO'),
('macau erihalduspiirkond','MO'),
('madagascar','MG'),
('madagaskar','MG'),
('malaisia','MY'),
('malawi','MW'),
('malaysia','MY'),
('maldiivid','MV'),
('maldives','MV'),
('mali','ML'),
('malta','MT'),
('mani saar','IM'),
('maroko','MA'),
('marshall islands','MH'),
('marshalli saared','MH'),
('martinique','MQ'),
('mauritaania','MR'),
('mauritania','MR'),
('mauritius','MU'),
('mayotte','YT'),
('mc','MC'),
('md','MD'),
('me','ME'),
('mehhiko','MX'),
('mexico','MX'),
('mf','MF'),
('mg','MG'),
('mh','MH'),
('micronesia','FM'),
('mikroneesia','FM'),
('mk','MK'),
('ml','ML'),
('mm','MM'),
('mn','MN'),
('mo','MO'),
('moldova','MD'),
('monaco','MC'),
('mongolia','MN'),
('mongoolia','MN'),
('montenegro','ME'),
('montserrat','MS'),
('morocco','MA'),
('mosambiik','MZ'),
('mozambique','MZ'),
('mp','MP'),
('mq','MQ'),
('mr','MR'),
('ms','MS'),
('mt','MT'),
('mu','MU'),
('mv','MV'),
('mw','MW'),
('mx','MX'),
('my','MY'),
('myanmar (birma)','MM'),
('myanmar (burma)','MM'),
('mz','MZ'),
('na','NA'),
('namibia','NA'),
('namiibia','NA'),
('nauru','NR'),
('nc','NC'),
('ne','NE'),
('nepal','NP'),
('netherlands','NL'),
('new caledonia','NC'),
('new zealand','NZ'),
('nf','NF'),
('ng','NG'),
('ni','NI'),
('nicaragua','NI'),
('nigeeria','NG'),
('niger','NE'),
('nigeria','NG'),
('niue','NU'),
('nl','NL'),
('no','NO'),
('norfolk','NF'),
('norfolk island','NF'),
('norra','NO'),
('north korea','KP'),
('north macedonia','MK'),
('northern mariana islands','MP'),
('norway','NO'),
('np','NP'),
('nr','NR'),
('nu','NU'),
('nz','NZ'),
('om','OM'),
('omaan','OM'),
('oman','OM'),
('pa','PA'),
('paapua uus-guinea','PG'),
('pakistan','PK'),
('palau','PW'),
('palestiina alad','PS'),
('palestinian territories','PS'),
('panama','PA'),
('papua new guinea','PG'),
('paraguay','PY'),
('pe','PE'),
('peru','PE'),
('peruu','PE'),
('pf','PF'),
('pg','PG'),
('ph','PH'),
('philippines','PH'),
('pitcairn islands','PN'),
('pitcairni saared','PN'),
('pk','PK'),
('pl','PL'),
('pm','PM'),
('pn','PN'),
('poland','PL'),
('poola','PL'),
('portugal','PT'),
('pr','PR'),
('prantsuse guajaana','GF'),
('prantsuse lõunaalad','TF'),
('prantsuse polüneesia','PF'),
('prantsusmaa','FR'),
('ps','PS'),
('pt','PT'),
('puerto rico','PR'),
('pw','PW'),
('py','PY'),
('põhja-korea','KP'),
('põhja-makedoonia','MK'),
('põhja-mariaanid','MP'),
('qa','QA'),
('qatar','QA'),
('re','RE'),
('ro','RO'),
('roheneemesaared','CV'),
('romania','RO'),
('rootsi','SE'),
('rs','RS'),
('ru','RU'),
('rumeenia','RO'),
('russia','RU'),
('rw','RW'),
('rwanda','RW'),
('réunion','RE'),
('sa','SA'),
('saalomoni saared','SB'),
('saint helena','SH'),
('saint kitts ja nevis','KN'),
('saint lucia','LC'),
('saint vincent ja grenadiinid','VC'),
('saint-barthélemy','BL'),
('saint-martin','MF'),
('saint-pierre ja miquelon','PM'),
('saksamaa','DE'),
('sambia','ZM'),
('samoa','WS'),
('san marino','SM'),
('saudi araabia','SA'),
('saudi arabia','SA'),
('sb','SB'),
('sc','SC'),
('sd','SD'),
('se','SE'),
('seišellid','SC'),
('senegal','SN'),
('serbia','RS'),
('seychelles','SC'),
('sg','SG'),
('sh','SH'),
('si','SI'),
('sierra leone','SL'),
('singapore','SG'),
('singapur','SG'),
('sint maarten','SX'),
('sj','SJ'),
('sk','SK'),
('sl','SL'),
('slovakia','SK'),
('slovakkia','SK'),
('sloveenia','SI'),
('slovenia','SI'),
('sm','SM'),
('sn','SN'),
('so','SO'),
('solomon islands','SB'),
('somaalia','SO'),
('somalia','SO'),
('soome','FI'),
('south africa','ZA'),
('south georgia & south sandwich islands','GS'),
('south korea','KR'),
('south sudan','SS'),
('spain','ES'),
('sr','SR'),
('sri lanka','LK'),
('ss','SS'),
('st','ST'),
('st. barthélemy','BL'),
('st. helena','SH'),
('st. kitts & nevis','KN'),
('st. lucia','LC'),
('st. martin','MF'),
('st. pierre & miquelon','PM'),
('st. vincent & grenadines','VC'),
('sudaan','SD'),
('sudan','SD'),
('suriname','SR'),
('sv','SV'),
('svaasimaa','SZ'),
('svalbard & jan mayen','SJ'),
('svalbard ja jan mayen','SJ'),
('sweden','SE'),
('switzerland','CH'),
('sx','SX'),
('sy','SY'),
('syria','SY'),
('sz','SZ'),
('são tomé & príncipe','ST'),
('são tomé ja príncipe','ST'),
('süüria','SY'),
('taani','DK'),
('tadžikistan','TJ'),
('tai','TH'),
('taiwan','TW'),
('tajikistan','TJ'),
('tansaania','TZ'),
('tanzania','TZ'),
('tc','TC'),
('td','TD'),
('tf','TF'),
('tg','TG'),
('th','TH'),
('thailand','TH'),
('timor-leste','TL'),
('tj','TJ'),
('tk','TK'),
('tl','TL'),
('tm','TM'),
('tn','TN'),
('to','TO'),
('togo','TG'),
('tokelau','TK'),
('tonga','TO'),
('tr','TR'),
('trinidad & tobago','TT'),
('trinidad ja tobago','TT'),
('tt','TT'),
('tuneesia','TN'),
('tunisia','TN'),
('turkmenistan','TM'),
('turks & caicos islands','TC'),
('turks ja caicos','TC'),
('tuvalu','TV'),
('tv','TV'),
('tw','TW'),
('tz','TZ'),
('türgi','TR'),
('türkiye','TR'),
('türkmenistan','TM'),
('tšaad','TD'),
('tšehhi','CZ'),
('tšiili','CL'),
('u.s. outlying islands','UM'),
('u.s. virgin islands','VI'),
('ua','UA'),
('ug','UG'),
('uganda','UG'),
('ukraina','UA'),
('ukraine','UA'),
('um','UM'),
('ungari','HU'),
('united arab emirates','AE'),
('united kingdom','GB'),
('united states','US'),
('uruguay','UY'),
('us','US'),
('usa neitsisaared','VI'),
('usbekistan','UZ'),
('uus-kaledoonia','NC'),
('uus-meremaa','NZ'),
('uy','UY'),
('uz','UZ'),
('uzbekistan','UZ'),
('va','VA'),
('valgevene','BY'),
('vanuatu','VU'),
('vatican city','VA'),
('vatikan','VA'),
('vc','VC'),
('ve','VE'),
('venemaa','RU'),
('venezuela','VE'),
('vg','VG'),
('vi','VI'),
('vietnam','VN'),
('vn','VN'),
('vu','VU'),
('wallis & futuna','WF'),
('wallis ja futuna','WF'),
('western sahara','EH'),
('wf','WF'),
('ws','WS'),
('ye','YE'),
('yemen','YE'),
('yt','YT'),
('za','ZA'),
('zambia','ZM'),
('zimbabwe','ZW'),
('zm','ZM'),
('zw','ZW'),
('åland islands','AX'),
('ühendkuningriik','GB'),
('ühendriikide hajasaared','UM'),
('šveits','CH');

CREATE FUNCTION discovery_private.country_code(p_value text)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT a.code FROM discovery_private.country_aliases a WHERE a.alias=lower(btrim(p_value)) COLLATE "C"
$fn$;

-- A zero-volume 4-D cube: exact country/scope coordinate, then unit sphere XYZ.
-- Within the selected country/scope, Euclidean chord order is strictly monotonic
-- in spherical great-circle distance (including poles and the antimeridian).
CREATE FUNCTION discovery_private.space_key(p_country text,p_scope text)
RETURNS double precision LANGUAGE sql IMMUTABLE STRICT SET search_path=pg_catalog AS $fn$
 SELECT ((ascii(substr(p_country,1,1))-65)*26+(ascii(substr(p_country,2,1))-65))*4
   + CASE p_scope WHEN 'marketplace' THEN 0 WHEN 'services' THEN 1 WHEN 'jobs' THEN 2 END
$fn$;
CREATE FUNCTION discovery_private.sphere_point(p_country text,p_scope text,p_lat double precision,p_lon double precision)
RETURNS discovery_geo_private.cube LANGUAGE sql IMMUTABLE STRICT SET search_path=pg_catalog AS $fn$
 SELECT discovery_geo_private.cube(ARRAY[discovery_private.space_key(p_country,p_scope),
   cos(radians(p_lat))*cos(radians(p_lon)),cos(radians(p_lat))*sin(radians(p_lon)),sin(radians(p_lat))])
$fn$;
CREATE FUNCTION discovery_private.country_box(p_country text,p_scope text)
RETURNS discovery_geo_private.cube LANGUAGE sql IMMUTABLE STRICT SET search_path=pg_catalog AS $fn$
 SELECT discovery_geo_private.cube(ARRAY[discovery_private.space_key(p_country,p_scope),-1.0,-1.0,-1.0],
   ARRAY[discovery_private.space_key(p_country,p_scope),1.0,1.0,1.0])
$fn$;
CREATE FUNCTION discovery_private.metres(p_chord double precision)
RETURNS double precision LANGUAGE sql IMMUTABLE STRICT SET search_path=pg_catalog AS $fn$
 SELECT round(2.0*6371008.8*asin(least(1.0,greatest(0.0,p_chord/2.0))))::double precision
$fn$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA discovery_private FROM PUBLIC,anon,authenticated,service_role;

-- Public search centers contain only the existing normalized coarse location
-- shape. They are never populated from profile addresses, offer coordinates,
-- arbitrary browser JSON or provider raw responses.
CREATE TABLE discovery_private.centers (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 location jsonb NOT NULL CHECK(profile_location_private.valid_location(location)),
 location_hash bytea NOT NULL UNIQUE CHECK(octet_length(location_hash)=32),
 country_code text NOT NULL REFERENCES discovery_private.countries(code),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp() CHECK(isfinite(created_at)),
 CHECK(country_code=location->>'country_code'),
 CHECK(location_hash=sha256(convert_to(location::text,'UTF8')))
);
CREATE TABLE discovery_private.lookup_admission (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 attempts timestamptz[] NOT NULL DEFAULT ARRAY[]::timestamptz[] CHECK(cardinality(attempts)<=120),
 provider_attempts timestamptz[] NOT NULL DEFAULT ARRAY[]::timestamptz[] CHECK(cardinality(provider_attempts)<=1000),
 center_count integer NOT NULL DEFAULT 0 CHECK(center_count BETWEEN 0 AND 100000)
);
CREATE TABLE discovery_private.lookup_cache (
 country_code text NOT NULL REFERENCES discovery_private.countries(code),
 language text NOT NULL CHECK(language IN ('et','en')),
 query_hash text NOT NULL CHECK(query_hash ~ '^[0-9a-f]{64}$'),
 locations jsonb NOT NULL DEFAULT '[]'::jsonb CHECK(jsonb_typeof(locations)='array' AND jsonb_array_length(locations)<=8),
 lease_id uuid UNIQUE,
 lease_until timestamptz,
 expires_at timestamptz NOT NULL CHECK(isfinite(expires_at)),
 PRIMARY KEY(country_code,language,query_hash),
 CHECK((lease_id IS NULL)=(lease_until IS NULL)),
 CHECK(lease_until IS NULL OR isfinite(lease_until))
);
ALTER TABLE discovery_private.centers ENABLE ROW LEVEL SECURITY;
ALTER TABLE discovery_private.lookup_admission ENABLE ROW LEVEL SECURITY;
ALTER TABLE discovery_private.lookup_cache ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE discovery_private.centers,discovery_private.lookup_admission,discovery_private.lookup_cache
 FROM PUBLIC,anon,authenticated,service_role;
INSERT INTO discovery_private.lookup_admission(singleton) VALUES(true);

CREATE FUNCTION discovery_private.admit()
RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE v_times timestamptz[];v_now timestamptz:=clock_timestamp();
BEGIN
 SELECT attempts INTO v_times FROM discovery_private.lookup_admission WHERE singleton FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'DISCOVERY_LOCATION_UNAVAILABLE' USING ERRCODE='55000'; END IF;
 SELECT coalesce(array_agg(t ORDER BY t),ARRAY[]::timestamptz[]) INTO v_times
  FROM unnest(v_times)t WHERE t>v_now-interval '1 minute';
 IF cardinality(v_times)>=120 THEN RETURN false; END IF;
 UPDATE discovery_private.lookup_admission SET attempts=array_append(v_times,v_now) WHERE singleton;
 RETURN true;
END $fn$;

CREATE FUNCTION public.reserve_discovery_location_lookup_v1(p_country_code text,p_language text,p_query_hash text)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE v_now timestamptz;v_cache discovery_private.lookup_cache%ROWTYPE;
 v_global timestamptz[];v_public timestamptz[];v_next timestamptz;v_lease uuid;v_wait integer;
BEGIN
 IF p_country_code IS NULL OR NOT EXISTS(SELECT 1 FROM discovery_private.countries WHERE code=p_country_code)
  OR p_language IS NULL OR p_language NOT IN ('et','en') OR p_query_hash IS NULL OR p_query_hash !~ '^[0-9a-f]{64}$' THEN
  RAISE EXCEPTION 'DISCOVERY_LOCATION_INVALID' USING ERRCODE='22023'; END IF;
 IF NOT discovery_private.admit() THEN
  RETURN jsonb_build_object('state','limited','retry_after_seconds',60); END IF;
 v_now:=clock_timestamp();
 SELECT * INTO v_cache FROM discovery_private.lookup_cache
  WHERE country_code=p_country_code AND language=p_language AND query_hash=p_query_hash;
 IF FOUND AND v_cache.lease_id IS NULL AND v_cache.expires_at>v_now THEN
  RETURN jsonb_build_object('state','cached','locations',v_cache.locations); END IF;
 IF FOUND AND v_cache.lease_id IS NOT NULL AND v_cache.lease_until>v_now THEN
  RETURN jsonb_build_object('state','limited','retry_after_seconds',greatest(1,ceil(extract(epoch FROM v_cache.lease_until-v_now))::integer)); END IF;
 -- Same global provider row and spacing as authenticated profile lookup. Public
 -- admission is locked first; existing profile lookup never locks our row.
 SELECT attempts INTO v_global FROM profile_location_private.lookup_budget WHERE singleton FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'DISCOVERY_LOCATION_UNAVAILABLE' USING ERRCODE='55000'; END IF;
 SELECT provider_attempts INTO v_public FROM discovery_private.lookup_admission WHERE singleton;
 v_now:=clock_timestamp();
 SELECT coalesce(array_agg(t ORDER BY t),ARRAY[]::timestamptz[]) INTO v_global FROM unnest(v_global)t WHERE t>v_now-interval '24 hours';
 SELECT coalesce(array_agg(t ORDER BY t),ARRAY[]::timestamptz[]) INTO v_public FROM unnest(v_public)t WHERE t>v_now-interval '24 hours';
 v_next:=v_now;
 IF cardinality(v_global)>0 THEN v_next:=greatest(v_next,v_global[cardinality(v_global)]+interval '250 milliseconds'); END IF;
 IF cardinality(v_global)>=3000 THEN v_next:=greatest(v_next,v_global[1]+interval '24 hours'); END IF;
 IF cardinality(v_public)>=1000 THEN v_next:=greatest(v_next,v_public[1]+interval '24 hours'); END IF;
 IF v_next>v_now THEN
  v_wait:=least(86400,greatest(1,ceil(extract(epoch FROM v_next-v_now))::integer));
  RETURN jsonb_build_object('state','limited','retry_after_seconds',v_wait); END IF;
 -- A cache miss may reclaim only expired leases/results. No active entry is
 -- evicted to conceal uncertainty about an in-flight provider request.
 IF v_cache.country_code IS NULL AND (SELECT count(*) FROM discovery_private.lookup_cache)>=1024 THEN
  DELETE FROM discovery_private.lookup_cache WHERE expires_at<=v_now AND (lease_until IS NULL OR lease_until<=v_now);
  IF (SELECT count(*) FROM discovery_private.lookup_cache)>=1024 THEN
   RETURN jsonb_build_object('state','limited','retry_after_seconds',30); END IF;
 END IF;
 UPDATE profile_location_private.lookup_budget SET attempts=array_append(v_global,v_now) WHERE singleton;
 UPDATE discovery_private.lookup_admission SET provider_attempts=array_append(v_public,v_now) WHERE singleton;
 v_lease:=gen_random_uuid();
 INSERT INTO discovery_private.lookup_cache(country_code,language,query_hash,lease_id,lease_until,expires_at)
  VALUES(p_country_code,p_language,p_query_hash,v_lease,v_now+interval '30 seconds',v_now)
  ON CONFLICT(country_code,language,query_hash) DO UPDATE SET locations='[]',lease_id=excluded.lease_id,
   lease_until=excluded.lease_until,expires_at=excluded.expires_at;
 RETURN jsonb_build_object('state','claimed','lease_id',v_lease);
END $fn$;

CREATE FUNCTION public.complete_discovery_location_lookup_v1(p_lease_id uuid,p_locations jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE v_cache discovery_private.lookup_cache%ROWTYPE;v_location jsonb;v_name text;v_now timestamptz:=clock_timestamp();
BEGIN
 IF p_lease_id IS NULL OR p_locations IS NULL OR jsonb_typeof(p_locations) IS DISTINCT FROM 'array'
  OR octet_length(p_locations::text)>131072 OR jsonb_array_length(p_locations)>8 THEN
  RAISE EXCEPTION 'DISCOVERY_LOCATION_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO v_cache FROM discovery_private.lookup_cache WHERE lease_id=p_lease_id FOR UPDATE;
 v_now:=clock_timestamp();
 IF NOT FOUND OR v_cache.lease_until<=v_now THEN RAISE EXCEPTION 'DISCOVERY_LOCATION_INVALID' USING ERRCODE='22023'; END IF;
 SELECT CASE v_cache.language WHEN 'et' THEN et ELSE en END INTO v_name
  FROM discovery_private.countries WHERE code=v_cache.country_code;
 FOR v_location IN SELECT value FROM jsonb_array_elements(p_locations) LOOP
  IF NOT profile_location_private.valid_location(v_location)
   OR v_location->>'country_code' IS DISTINCT FROM v_cache.country_code
   OR v_location->>'country_name' IS DISTINCT FROM v_name THEN
   RAISE EXCEPTION 'DISCOVERY_LOCATION_INVALID' USING ERRCODE='22023'; END IF;
 END LOOP;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(p_locations) x GROUP BY x->>'source_id' HAVING count(*)>1) THEN
  RAISE EXCEPTION 'DISCOVERY_LOCATION_INVALID' USING ERRCODE='22023'; END IF;
 UPDATE discovery_private.lookup_cache SET locations=p_locations,lease_id=NULL,lease_until=NULL,
  expires_at=v_now+CASE WHEN jsonb_array_length(p_locations)=0 THEN interval '5 minutes' ELSE interval '24 hours' END
  WHERE country_code=v_cache.country_code AND language=v_cache.language AND query_hash=v_cache.query_hash;
 RETURN jsonb_build_object('stored',true);
END $fn$;

CREATE FUNCTION public.select_discovery_location_center_v1(p_location jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE v_center discovery_private.centers%ROWTYPE;v_hash bytea;v_count integer;
BEGIN
 IF NOT profile_location_private.valid_location(p_location) OR octet_length(p_location::text)>16384
  OR NOT EXISTS(SELECT 1 FROM discovery_private.countries WHERE code=p_location->>'country_code'
   AND p_location->>'country_name' IN (en,et)) THEN
  RAISE EXCEPTION 'DISCOVERY_LOCATION_INVALID' USING ERRCODE='22023'; END IF;
 IF NOT discovery_private.admit() THEN RAISE EXCEPTION 'DISCOVERY_LOCATION_RATE_LIMITED' USING ERRCODE='54000'; END IF;
 v_hash:=sha256(convert_to(p_location::text,'UTF8'));
 SELECT * INTO v_center FROM discovery_private.centers WHERE location_hash=v_hash;
 IF FOUND THEN
  IF v_center.location IS DISTINCT FROM p_location THEN RAISE EXCEPTION 'DISCOVERY_LOCATION_INVALID' USING ERRCODE='22023'; END IF;
 ELSE
  SELECT center_count INTO v_count FROM discovery_private.lookup_admission WHERE singleton;
  IF v_count>=100000 THEN RAISE EXCEPTION 'DISCOVERY_LOCATION_CAPACITY' USING ERRCODE='54000'; END IF;
  INSERT INTO discovery_private.centers(location,location_hash,country_code)
   VALUES(p_location,v_hash,p_location->>'country_code') RETURNING * INTO v_center;
  UPDATE discovery_private.lookup_admission SET center_count=center_count+1 WHERE singleton;
 END IF;
 RETURN jsonb_build_object('center',jsonb_build_object('id',v_center.id,'location',v_center.location));
END $fn$;

CREATE FUNCTION public.get_public_discovery_center_v1(p_center_id uuid,p_country_code text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v_center discovery_private.centers%ROWTYPE;
BEGIN
 IF p_center_id IS NULL OR p_country_code IS NULL OR NOT EXISTS(SELECT 1 FROM discovery_private.countries WHERE code=p_country_code) THEN
  RAISE EXCEPTION 'DISCOVERY_LOCATION_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO v_center FROM discovery_private.centers WHERE id=p_center_id AND country_code=p_country_code;
 IF NOT FOUND THEN RETURN NULL; END IF;
 RETURN jsonb_build_object('center',jsonb_build_object('id',v_center.id,'location',v_center.location));
END $fn$;

REVOKE ALL ON FUNCTION discovery_private.admit() FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.reserve_discovery_location_lookup_v1(text,text,text),
 public.complete_discovery_location_lookup_v1(uuid,jsonb),public.select_discovery_location_center_v1(jsonb),
 public.get_public_discovery_center_v1(uuid,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.reserve_discovery_location_lookup_v1(text,text,text),
 public.complete_discovery_location_lookup_v1(uuid,jsonb),public.select_discovery_location_center_v1(jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.get_public_discovery_center_v1(uuid,text) TO anon,authenticated,service_role;

-- Add coarse, explicitly selected horse locations without touching private
-- exact coordinates, existing events or the canonical publication functions.
-- The release preflight pins these three existing bodies and current ACLs.
ALTER TABLE offer_location_private.command_locations
 DROP CONSTRAINT command_locations_offer_kind_check;
ALTER TABLE offer_location_private.command_locations
 ADD CONSTRAINT command_locations_offer_kind_check
 CHECK(offer_kind IN ('listing','service','job','horse_offer'));

CREATE OR REPLACE FUNCTION public.get_my_offer_location_binding_v1(p_expected_user_id uuid,p_expected_identity_id uuid,
 p_offer_kind text,p_request_key uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $offer_binding_read$
DECLARE v_row offer_location_private.command_locations%ROWTYPE;
BEGIN
 IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_expected_user_id THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_AUTH_CHANGED' USING ERRCODE='42501'; END IF;
 IF p_offer_kind IS NULL OR p_offer_kind NOT IN ('listing','service','job','horse_offer') OR p_request_key IS NULL THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_INVALID_INPUT' USING ERRCODE='22023'; END IF;
 PERFORM profile_location_private.lock_owner(p_expected_user_id,p_expected_identity_id);
 SELECT * INTO v_row FROM offer_location_private.command_locations
  WHERE user_id=p_expected_user_id AND offer_kind=p_offer_kind AND request_key=p_request_key;
 IF NOT FOUND THEN RETURN jsonb_build_object('found',false,'location',NULL); END IF;
 IF v_row.identity_id IS DISTINCT FROM p_expected_identity_id THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_ACTOR_CHANGED' USING ERRCODE='42501'; END IF;
 RETURN jsonb_build_object('found',true,'location',v_row.location);
END;
$offer_binding_read$;

CREATE OR REPLACE FUNCTION offer_location_private.resolve_location(p_user uuid,p_identity uuid,p_kind text,p_request uuid,
 p_command jsonb,p_current jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $offer_resolve$
DECLARE v_action text; v_selection profile_location_private.selections%ROWTYPE;
 v_bound offer_location_private.command_locations%ROWTYPE; v_found boolean; v_location jsonb;
BEGIN
 IF p_user IS NULL OR p_identity IS NULL OR p_kind IS NULL OR p_kind NOT IN ('listing','service','job','horse_offer') OR p_request IS NULL
  OR jsonb_typeof(p_command) IS DISTINCT FROM 'object' OR jsonb_typeof(p_command->'action') IS DISTINCT FROM 'string'
  OR (p_current IS NOT NULL AND NOT profile_location_private.valid_location(p_current)) THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_INVALID_INPUT' USING ERRCODE='22023'; END IF;
 v_action:=p_command->>'action';
 SELECT * INTO v_bound FROM offer_location_private.command_locations
  WHERE user_id=p_user AND offer_kind=p_kind AND request_key=p_request FOR SHARE;
 v_found:=FOUND;
 IF v_found AND v_bound.identity_id IS DISTINCT FROM p_identity THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_ACTOR_CHANGED' USING ERRCODE='42501'; END IF;
 IF v_action IN ('keep','clear','replay') THEN
  IF (SELECT count(*) FROM jsonb_object_keys(p_command))<>1 THEN
   RAISE EXCEPTION 'PROFILE_EDITOR_INVALID_INPUT' USING ERRCODE='22023'; END IF;
  IF v_action='replay' THEN
   IF NOT v_found THEN RAISE EXCEPTION 'PROFILE_EDITOR_CONFLICT' USING ERRCODE='40001'; END IF;
   RETURN v_bound.location;
  END IF;
  v_location:=CASE WHEN v_action='keep' THEN p_current ELSE NULL END;
 ELSIF v_action='select' THEN
  IF (SELECT count(*) FROM jsonb_object_keys(p_command))<>2 OR NOT p_command ? 'selection_id'
   OR jsonb_typeof(p_command->'selection_id') IS DISTINCT FROM 'string'
   OR p_command->>'selection_id' !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
   RAISE EXCEPTION 'PROFILE_EDITOR_INVALID_INPUT' USING ERRCODE='22023'; END IF;
  SELECT * INTO v_selection FROM profile_location_private.selections
   WHERE selection_id=(p_command->>'selection_id')::uuid FOR UPDATE;
  IF NOT FOUND OR v_selection.expires_at<=clock_timestamp() THEN
   RAISE EXCEPTION 'LOCATION_SELECTION_EXPIRED' USING ERRCODE='22023'; END IF;
  IF v_selection.user_id IS DISTINCT FROM p_user OR v_selection.identity_id IS DISTINCT FROM p_identity THEN
   RAISE EXCEPTION 'PROFILE_EDITOR_FORBIDDEN' USING ERRCODE='42501'; END IF;
  v_location:=v_selection.location;
 ELSE RAISE EXCEPTION 'PROFILE_EDITOR_INVALID_INPUT' USING ERRCODE='22023'; END IF;
 IF v_found AND v_bound.location IS DISTINCT FROM v_location THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_CONFLICT' USING ERRCODE='40001'; END IF;
 RETURN v_location;
END;
$offer_resolve$;

CREATE OR REPLACE FUNCTION offer_location_private.bind_location(p_user uuid,p_identity uuid,p_kind text,p_request uuid,p_location jsonb)
RETURNS uuid LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $offer_bind$
DECLARE v_row offer_location_private.command_locations%ROWTYPE;
BEGIN
 IF p_user IS NULL OR p_identity IS NULL OR p_kind IS NULL OR p_kind NOT IN ('listing','service','job','horse_offer') OR p_request IS NULL
  OR (p_location IS NOT NULL AND NOT profile_location_private.valid_location(p_location)) THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_INVALID_INPUT' USING ERRCODE='22023'; END IF;
 INSERT INTO offer_location_private.command_locations(user_id,identity_id,offer_kind,request_key,location)
  VALUES(p_user,p_identity,p_kind,p_request,p_location)
  ON CONFLICT (user_id,offer_kind,request_key) DO NOTHING;
 SELECT * INTO STRICT v_row FROM offer_location_private.command_locations
  WHERE user_id=p_user AND offer_kind=p_kind AND request_key=p_request FOR SHARE;
 IF v_row.identity_id IS DISTINCT FROM p_identity OR v_row.location IS DISTINCT FROM p_location THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_CONFLICT' USING ERRCODE='40001'; END IF;
 RETURN v_row.binding_id;
END;
$offer_bind$;

CREATE TABLE offer_location_private.horse_attempt_locations (
 attempt_id uuid PRIMARY KEY REFERENCES horse_publication_private.commands(attempt_id) ON DELETE RESTRICT,
 binding_id uuid NOT NULL UNIQUE REFERENCES offer_location_private.command_locations(binding_id) ON DELETE RESTRICT
);
CREATE TABLE offer_location_private.horse_locations (
 horse_offer_id uuid PRIMARY KEY REFERENCES public.horse_offers(id) ON DELETE CASCADE,
 binding_id uuid NOT NULL REFERENCES offer_location_private.command_locations(binding_id) ON DELETE RESTRICT
);
ALTER TABLE offer_location_private.horse_attempt_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE offer_location_private.horse_locations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE offer_location_private.horse_attempt_locations,offer_location_private.horse_locations
 FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION offer_location_private.horse_location_matches(p_horse public.horse_offers,p_location jsonb)
RETURNS boolean LANGUAGE sql IMMUTABLE SECURITY DEFINER SET search_path=pg_catalog AS $horse_location_match$
 SELECT p_location IS NULL OR (
  profile_location_private.valid_location(p_location)
  AND p_location->>'country_code'='EE'
  AND p_horse.market_country_code='EE' AND p_horse.horse_location_country_code='EE'
  AND CASE WHEN p_horse.offer_type='wanted' THEN
   p_horse.details #>> '{wanted,search_area,city_or_municipality}' IS NOT DISTINCT FROM p_location->>'place_name'
   AND coalesce(p_horse.details #>> '{wanted,search_area,region}','')=p_location->>'region_name'
  ELSE p_horse.city IS NOT DISTINCT FROM p_location->>'place_name'
   AND coalesce(p_horse.region,'')=p_location->>'region_name' END
 );
$horse_location_match$;
REVOKE ALL ON FUNCTION offer_location_private.horse_location_matches(public.horse_offers,jsonb)
 FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION public.prepare_my_horse_publication_with_location_v1(
 p_expected_user_id uuid,p_expected_identity_id uuid,p_request_key uuid,p_offer_id uuid,p_expected_revision text,
 p_content jsonb,p_gallery jsonb,p_confirmations jsonb,p_policy_snapshot jsonb,p_location_command jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s'
AS $horse_location_prepare$
DECLARE v_attempt uuid; v_existing_binding uuid; v_binding uuid; v_current jsonb; v_location jsonb; v_result jsonb;
 v_horse public.horse_offers%ROWTYPE; v_proposed public.horse_offers%ROWTYPE;
BEGIN
 IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_expected_user_id THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_AUTH_CHANGED' USING ERRCODE='42501'; END IF;
 PERFORM profile_location_private.lock_owner(p_expected_user_id,p_expected_identity_id);
 SELECT a.id,b.binding_id,l.location INTO v_attempt,v_existing_binding,v_current
 FROM listing_publication_private.attempts a
 LEFT JOIN offer_location_private.horse_attempt_locations b ON b.attempt_id=a.id
 LEFT JOIN offer_location_private.command_locations l ON l.binding_id=b.binding_id
 WHERE a.actor_user_id=p_expected_user_id AND a.request_key=p_request_key FOR UPDATE OF a;
 IF v_attempt IS NOT NULL AND v_existing_binding IS NULL THEN
  RAISE EXCEPTION 'OFFER_LOCATION_LEGACY_REQUEST' USING ERRCODE='22023'; END IF;
 IF v_attempt IS NULL AND p_offer_id IS NOT NULL THEN
  SELECT h.* INTO v_horse FROM public.horse_offers h
   WHERE h.id=p_offer_id AND h.identity_id=p_expected_identity_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'horse_offer_unavailable' USING ERRCODE='42501'; END IF;
  SELECT l.location INTO v_current FROM offer_location_private.horse_locations b
   JOIN offer_location_private.command_locations l ON l.binding_id=b.binding_id
   WHERE b.horse_offer_id=p_offer_id AND l.user_id=p_expected_user_id
    AND l.identity_id=p_expected_identity_id AND l.offer_kind='horse_offer';
 END IF;
 v_location:=offer_location_private.resolve_location(p_expected_user_id,p_expected_identity_id,
  'horse_offer',p_request_key,p_location_command,v_current);
 -- Normalize with the canonical domain validator. No private horseLat/horseLng
 -- is copied to, replaced by, or used to derive this public locality.
 IF v_location IS NOT NULL THEN
  IF v_attempt IS NOT NULL THEN
   SELECT (jsonb_populate_record(NULL::public.horse_offers,c.proposed_content)).* INTO v_proposed
    FROM horse_publication_private.commands c WHERE c.attempt_id=v_attempt;
  ELSE v_proposed:=horse_publication_private.normalize_content(v_horse,p_content); END IF;
  IF NOT coalesce(offer_location_private.horse_location_matches(v_proposed,v_location),false) THEN
   RAISE EXCEPTION 'OFFER_LOCATION_CONTENT_MISMATCH' USING ERRCODE='22023'; END IF;
 END IF;
 v_binding:=offer_location_private.bind_location(p_expected_user_id,p_expected_identity_id,
  'horse_offer',p_request_key,v_location);
 -- Existing revision, policy, account, confirmation and gallery checks remain
 -- authoritative, including its exact input fingerprint on every retry.
 v_result:=public.prepare_my_horse_publication_v1(p_expected_user_id,p_expected_identity_id,p_request_key,
  p_offer_id,p_expected_revision,p_content,p_gallery,p_confirmations,p_policy_snapshot);
 v_attempt:=(v_result->>'attempt_id')::uuid;
 IF v_attempt IS NULL OR NOT EXISTS(SELECT 1 FROM horse_publication_private.commands c
  WHERE c.attempt_id=v_attempt AND c.actor_user_id=p_expected_user_id
   AND c.identity_id=p_expected_identity_id AND c.request_key=p_request_key) THEN
  RAISE EXCEPTION 'OFFER_LOCATION_ATTEMPT_MISMATCH' USING ERRCODE='55000'; END IF;
 INSERT INTO offer_location_private.horse_attempt_locations(attempt_id,binding_id)
  VALUES(v_attempt,v_binding) ON CONFLICT(attempt_id) DO NOTHING;
 IF NOT EXISTS(SELECT 1 FROM offer_location_private.horse_attempt_locations
  WHERE attempt_id=v_attempt AND binding_id=v_binding) THEN
  RAISE EXCEPTION 'OFFER_LOCATION_REQUEST_CONFLICT' USING ERRCODE='22023'; END IF;
 PERFORM offer_location_private.consume_selection(p_expected_user_id,p_expected_identity_id,p_location_command);
 RETURN v_result;
END;
$horse_location_prepare$;
REVOKE ALL ON FUNCTION public.prepare_my_horse_publication_with_location_v1(uuid,uuid,uuid,uuid,text,jsonb,jsonb,jsonb,jsonb,jsonb)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.prepare_my_horse_publication_with_location_v1(uuid,uuid,uuid,uuid,text,jsonb,jsonb,jsonb,jsonb,jsonb)
 TO authenticated;

CREATE FUNCTION offer_location_private.attach_horse_location()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $horse_location_attach$
DECLARE v_binding uuid; v_location jsonb; v_horse public.horse_offers%ROWTYPE;
BEGIN
 SELECT b.binding_id,l.location INTO v_binding,v_location
 FROM offer_location_private.horse_attempt_locations b
 JOIN offer_location_private.command_locations l ON l.binding_id=b.binding_id
  AND l.user_id=NEW.actor_user_id AND l.identity_id=NEW.identity_id
  AND l.offer_kind='horse_offer' AND l.request_key=NEW.request_key
 WHERE b.attempt_id=NEW.attempt_id;
 IF NOT FOUND THEN
  IF EXISTS(SELECT 1 FROM offer_location_private.horse_attempt_locations WHERE attempt_id=NEW.attempt_id) THEN
   RAISE EXCEPTION 'OFFER_LOCATION_BINDING_MISMATCH' USING ERRCODE='55000'; END IF;
  RETURN NEW;
 END IF;
 SELECT * INTO v_horse FROM public.horse_offers WHERE id=NEW.horse_offer_id AND identity_id=NEW.identity_id;
 IF NOT FOUND OR NEW.state IS DISTINCT FROM 'published'
  OR v_horse.current_publication_event_id IS DISTINCT FROM NEW.publication_event_id
  OR NOT coalesce(offer_location_private.horse_location_matches(v_horse,v_location),false) THEN
  RAISE EXCEPTION 'OFFER_LOCATION_CONTENT_MISMATCH' USING ERRCODE='55000'; END IF;
 INSERT INTO offer_location_private.horse_locations(horse_offer_id,binding_id)
  VALUES(NEW.horse_offer_id,v_binding) ON CONFLICT(horse_offer_id) DO UPDATE SET binding_id=excluded.binding_id;
 RETURN NEW;
END;
$horse_location_attach$;
REVOKE ALL ON FUNCTION offer_location_private.attach_horse_location() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER attach_horse_offer_location AFTER UPDATE OF state ON horse_publication_private.commands
 FOR EACH ROW WHEN(NEW.state='published' AND OLD.state IS DISTINCT FROM NEW.state)
 EXECUTE FUNCTION offer_location_private.attach_horse_location();

CREATE FUNCTION offer_location_private.invalidate_horse_location()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $horse_location_invalidate$
BEGIN
 DELETE FROM offer_location_private.horse_locations WHERE horse_offer_id=NEW.id;
 RETURN NEW;
END;
$horse_location_invalidate$;
REVOKE ALL ON FUNCTION offer_location_private.invalidate_horse_location() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER invalidate_horse_offer_location AFTER UPDATE OF market_country_code,horse_location_country_code,
 city,region,details,horse_lat,horse_lng,identity_id ON public.horse_offers FOR EACH ROW
 WHEN(OLD.market_country_code IS DISTINCT FROM NEW.market_country_code
  OR OLD.horse_location_country_code IS DISTINCT FROM NEW.horse_location_country_code
  OR OLD.identity_id IS DISTINCT FROM NEW.identity_id OR OLD.city IS DISTINCT FROM NEW.city OR OLD.region IS DISTINCT FROM NEW.region
  OR (OLD.details #> '{wanted,search_area}') IS DISTINCT FROM (NEW.details #> '{wanted,search_area}')
  OR OLD.horse_lat IS DISTINCT FROM NEW.horse_lat OR OLD.horse_lng IS DISTINCT FROM NEW.horse_lng)
 EXECUTE FUNCTION offer_location_private.invalidate_horse_location();

CREATE FUNCTION public.get_my_horse_offer_location_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_offer_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s'
AS $horse_location_read$
DECLARE v_location jsonb;
BEGIN
 IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_expected_user_id THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_AUTH_CHANGED' USING ERRCODE='42501'; END IF;
 PERFORM profile_location_private.lock_owner(p_expected_user_id,p_expected_identity_id);
 IF NOT EXISTS(SELECT 1 FROM public.horse_offers WHERE id=p_offer_id AND identity_id=p_expected_identity_id) THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_FORBIDDEN' USING ERRCODE='42501'; END IF;
 SELECT l.location INTO v_location FROM offer_location_private.horse_locations b
  JOIN offer_location_private.command_locations l ON l.binding_id=b.binding_id
  JOIN public.horse_offers h ON h.id=b.horse_offer_id
  WHERE b.horse_offer_id=p_offer_id AND l.identity_id=p_expected_identity_id AND l.offer_kind='horse_offer'
   AND offer_location_private.horse_location_matches(h,l.location);
 RETURN jsonb_build_object('location',v_location);
END;
$horse_location_read$;
REVOKE ALL ON FUNCTION public.get_my_horse_offer_location_v1(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_my_horse_offer_location_v1(uuid,uuid,uuid) TO authenticated;

-- A private read index only. Original rows and their current access predicates
-- remain authoritative; this table contains no card/body/media payload.
CREATE TABLE discovery_private.offers (
 kind text COLLATE "C" NOT NULL CHECK(kind IN ('listing','horse_offer','service','job')),
 offer_id text COLLATE "C" NOT NULL CHECK(length(offer_id) BETWEEN 1 AND 64),
 scope text NOT NULL CHECK(scope IN ('marketplace','services','jobs')),
 identity_id uuid NOT NULL,
 country_code text REFERENCES discovery_private.countries(code),
 sort_at timestamptz NOT NULL CHECK(isfinite(sort_at)),
 binding_id uuid REFERENCES offer_location_private.command_locations(binding_id) ON DELETE RESTRICT,
 precision text CHECK(precision IN ('locality','region')),
 point discovery_geo_private.cube,
 PRIMARY KEY(kind,offer_id),
 CHECK((point IS NULL)=(precision IS NULL)),
 CHECK(point IS NULL OR (binding_id IS NOT NULL AND country_code IS NOT NULL
  AND discovery_geo_private.cube_dim(point)=4 AND discovery_geo_private.cube_is_point(point))),
 CHECK(scope=CASE kind WHEN 'listing' THEN 'marketplace' WHEN 'horse_offer' THEN 'marketplace' WHEN 'service' THEN 'services' ELSE 'jobs' END)
);
ALTER TABLE discovery_private.offers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE discovery_private.offers FROM PUBLIC,anon,authenticated,service_role;
CREATE INDEX discovery_offers_country_newest ON discovery_private.offers(country_code,scope,sort_at DESC,kind,offer_id);
CREATE INDEX discovery_offers_point_gist ON discovery_private.offers USING gist(point) WHERE point IS NOT NULL;

CREATE FUNCTION discovery_private.refresh(p_kind text,p_id text)
RETURNS void LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v_identity uuid;v_sort timestamptz;v_country text;v_scope text;v_binding uuid;v_location jsonb;
 v_source_found boolean:=false;v_precision text;v_point discovery_geo_private.cube;
BEGIN
 IF p_kind='listing' THEN
  v_scope:='marketplace';
  SELECT l.identity_id,l.created_at,discovery_private.country_code(l.country) INTO v_identity,v_sort,v_country
   FROM public.listings l WHERE l.id=p_id::bigint;
  v_source_found:=FOUND;
  IF v_source_found THEN
   SELECT c.binding_id,c.location INTO v_binding,v_location FROM offer_location_private.listing_locations b
    JOIN offer_location_private.command_locations c ON c.binding_id=b.binding_id
    WHERE b.listing_id=p_id::bigint AND c.identity_id=v_identity AND c.offer_kind='listing';
  END IF;
 ELSIF p_kind='horse_offer' THEN
  v_scope:='marketplace';
  -- The existing public horse contract is Estonia-only, including wanted ads.
  SELECT h.identity_id,h.created_at,'EE' INTO v_identity,v_sort,v_country
   FROM public.horse_offers h WHERE h.id=p_id::uuid;
  v_source_found:=FOUND;
  IF v_source_found THEN
   SELECT c.binding_id,c.location INTO v_binding,v_location FROM offer_location_private.horse_locations b
    JOIN offer_location_private.command_locations c ON c.binding_id=b.binding_id
    WHERE b.horse_offer_id=p_id::uuid AND c.identity_id=v_identity AND c.offer_kind='horse_offer'
     AND c.location->>'country_code'='EE';
  END IF;
 ELSIF p_kind='service' THEN
  v_scope:='services';
  SELECT s.identity_id,coalesce(s.published_at,s.created_at),discovery_private.country_code(s.country)
   INTO v_identity,v_sort,v_country FROM public.services s WHERE s.id=p_id::uuid;
  v_source_found:=FOUND;
  IF v_source_found THEN
   SELECT c.binding_id,c.location INTO v_binding,v_location FROM offer_location_private.service_locations b
    JOIN offer_location_private.command_locations c ON c.binding_id=b.binding_id
    WHERE b.service_id=p_id::uuid AND c.identity_id=v_identity AND c.offer_kind='service';
  END IF;
 ELSIF p_kind='job' THEN
  v_scope:='jobs';
  SELECT j.identity_id,coalesce(j.published_at,j.created_at),discovery_private.country_code(j.country_code)
   INTO v_identity,v_sort,v_country FROM public.jobs j WHERE j.id=p_id::uuid;
  v_source_found:=FOUND;
  IF v_source_found THEN
   SELECT c.binding_id,c.location INTO v_binding,v_location FROM offer_location_private.job_locations b
    JOIN offer_location_private.command_locations c ON c.binding_id=b.binding_id
    WHERE b.job_id=p_id::uuid AND c.identity_id=v_identity AND c.offer_kind='job';
  END IF;
 ELSE RAISE EXCEPTION 'DISCOVERY_LOCATION_INVALID' USING ERRCODE='22023';
 END IF;
 IF NOT v_source_found THEN
  DELETE FROM discovery_private.offers WHERE kind=p_kind AND offer_id=p_id; RETURN;
 END IF;
 -- Malformed/incomplete legacy metadata cannot make an unrelated writer fail.
 -- It simply cannot acquire a searchable index entry until its own data is valid.
 IF v_identity IS NULL OR v_sort IS NULL OR NOT isfinite(v_sort) THEN
  DELETE FROM discovery_private.offers WHERE kind=p_kind AND offer_id=p_id; RETURN;
 END IF;
 IF v_location IS NOT NULL THEN
  IF NOT profile_location_private.valid_location(v_location) THEN
   RAISE EXCEPTION 'DISCOVERY_LOCATION_BINDING_INVALID' USING ERRCODE='23514'; END IF;
  v_country:=v_location->>'country_code';v_precision:=v_location->>'precision';
  v_point:=discovery_private.sphere_point(v_country,v_scope,(v_location->>'latitude')::double precision,(v_location->>'longitude')::double precision);
 END IF;
 INSERT INTO discovery_private.offers(kind,offer_id,scope,identity_id,country_code,sort_at,binding_id,precision,point)
 VALUES(p_kind,p_id,v_scope,v_identity,v_country,v_sort,v_binding,v_precision,v_point)
 ON CONFLICT(kind,offer_id) DO UPDATE SET scope=excluded.scope,identity_id=excluded.identity_id,
  country_code=excluded.country_code,sort_at=excluded.sort_at,binding_id=excluded.binding_id,
  precision=excluded.precision,point=excluded.point;
END $fn$;

CREATE FUNCTION discovery_private.refresh_source()
RETURNS trigger LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF TG_OP='DELETE' THEN PERFORM discovery_private.refresh(TG_ARGV[0],OLD.id::text); RETURN OLD; END IF;
 PERFORM discovery_private.refresh(TG_ARGV[0],NEW.id::text); RETURN NEW;
END $fn$;
CREATE FUNCTION discovery_private.refresh_binding()
RETURNS trigger LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v_id text;
BEGIN
 IF TG_OP='DELETE' THEN v_id:=to_jsonb(OLD)->>TG_ARGV[1];
 ELSE v_id:=to_jsonb(NEW)->>TG_ARGV[1]; END IF;
 PERFORM discovery_private.refresh(TG_ARGV[0],v_id);
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END $fn$;

CREATE TRIGGER zz_discovery_listing_source AFTER INSERT OR UPDATE OR DELETE ON public.listings
 FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_source('listing');
CREATE TRIGGER zz_discovery_horse_source AFTER INSERT OR UPDATE OR DELETE ON public.horse_offers
 FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_source('horse_offer');
CREATE TRIGGER zz_discovery_service_source AFTER INSERT OR UPDATE OR DELETE ON public.services
 FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_source('service');
CREATE TRIGGER zz_discovery_job_source AFTER INSERT OR UPDATE OR DELETE ON public.jobs
 FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_source('job');
CREATE TRIGGER discovery_listing_binding AFTER INSERT OR UPDATE OR DELETE ON offer_location_private.listing_locations
 FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_binding('listing','listing_id');
CREATE TRIGGER discovery_horse_binding AFTER INSERT OR UPDATE OR DELETE ON offer_location_private.horse_locations
 FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_binding('horse_offer','horse_offer_id');
CREATE TRIGGER discovery_service_binding AFTER INSERT OR UPDATE OR DELETE ON offer_location_private.service_locations
 FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_binding('service','service_id');
CREATE TRIGGER discovery_job_binding AFTER INSERT OR UPDATE OR DELETE ON offer_location_private.job_locations
 FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_binding('job','job_id');
REVOKE ALL ON FUNCTION discovery_private.refresh(text,text),discovery_private.refresh_source(),discovery_private.refresh_binding()
 FROM PUBLIC,anon,authenticated,service_role;

-- Rebuild the private projection from current source identities and current
-- accepted offer binding links. No command history, profile point or precise
-- latitude/longitude column participates. No public/application row is changed.
DO $seed$
DECLARE r record;
BEGIN
 FOR r IN SELECT 'listing'::text kind,id::text id FROM public.listings
  UNION ALL SELECT 'horse_offer',id::text FROM public.horse_offers
  UNION ALL SELECT 'service',id::text FROM public.services
  UNION ALL SELECT 'job',id::text FROM public.jobs LOOP
  PERFORM discovery_private.refresh(r.kind,r.id);
 END LOOP;
END $seed$;
ANALYZE discovery_private.offers;

-- Every existing status/account/provider/block predicate is retained. The
-- only location decision is now the selected ISO country and verified center.
CREATE FUNCTION discovery_private.eligible(p_kind text,p_id text,f jsonb,actor uuid)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog SET plan_cache_mode='force_custom_plan' AS $fn$
DECLARE q text:=f->>'query';cat text:=f->>'category';sub text:=f->>'subcategory';
 detail text:=f->>'detail_category';cond text:=f->>'condition';p_transaction_kind text:=f->>'transaction_kind';
 query tsquery:=plainto_tsquery('pg_catalog.simple'::regconfig,f->>'query');result boolean;
BEGIN
 IF p_kind='listing' THEN
 SELECT EXISTS(SELECT 1
  FROM public.listings l
  LEFT JOIN listing_terms_private.listing_terms terms ON terms.listing_id=l.id
  JOIN LATERAL (
   SELECT account_identity.* FROM public.identities account_identity
   LEFT JOIN public.business_accounts account_business ON account_business.id=account_identity.business_account_id
   WHERE account_identity.id=l.identity_id AND account_identity.status='active'
    AND account_identity.type IN ('private','business')
    AND account_lifecycle_private.account_is_available(
     CASE WHEN account_identity.type='private' THEN account_identity.user_id ELSE account_business.owner_user_id END)
   OFFSET 0
  ) i ON true
  JOIN public.identity_profiles ip ON ip.identity_id=i.id
 WHERE l.id=p_id::bigint AND NOT EXISTS(SELECT 1 FROM provider_controls_private.hidden_providers vh WHERE vh.viewer_user_id=actor AND vh.hidden_until>statement_timestamp() AND vh.provider_identity_id=l.identity_id) AND l.status='active' AND (l.active_until IS NULL OR l.active_until>now())
  
   AND (p_transaction_kind IS NULL OR terms.transaction_kind=p_transaction_kind)
   AND (q='' OR public.public_listing_search_document_v1(l.title,l.description,l.category,l.subcategory,l.details)@@query)
   AND (cat IS NULL OR l.category=cat) AND (sub IS NULL OR l.subcategory=sub)
   AND (detail IS NULL OR (jsonb_typeof(l.details->'detailCategory')='string' AND l.details->>'detailCategory'=detail))
   AND (cond IS NULL OR l.condition=cond)
   AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE actor IS NOT NULL AND
    ((b.blocker_id=actor AND b.blocked_id=l.user_id) OR (b.blocked_id=actor AND b.blocker_id=l.user_id)))) INTO result;
 ELSIF p_kind='horse_offer' THEN
 SELECT EXISTS(SELECT 1
  FROM public.horse_offers h JOIN LATERAL (
   SELECT account_identity.* FROM public.identities account_identity
   LEFT JOIN public.business_accounts account_business ON account_business.id=account_identity.business_account_id
   WHERE account_identity.id=h.identity_id AND account_identity.status='active'
    AND account_identity.type IN ('private','business')
    AND account_lifecycle_private.account_is_available(
     CASE WHEN account_identity.type='private' THEN account_identity.user_id ELSE account_business.owner_user_id END)
   OFFSET 0
  ) i ON true
  JOIN public.identity_profiles ip ON ip.identity_id=i.id
 WHERE h.id=p_id::uuid AND NOT EXISTS(SELECT 1 FROM provider_controls_private.hidden_providers vh WHERE vh.viewer_user_id=actor AND vh.hidden_until>statement_timestamp() AND vh.provider_identity_id=h.identity_id) AND horse_publication_private.is_public(h.id)
   AND (p_transaction_kind IS NULL OR
    CASE h.offer_type WHEN 'lease' THEN 'rent' WHEN 'sale' THEN 'sale' WHEN 'wanted' THEN 'wanted'
     WHEN 'free_transfer' THEN 'free_transfer' END=p_transaction_kind)
   AND (cat IS NULL OR cat='horses') AND (sub IS NULL OR h.offer_type=sub) AND detail IS NULL AND cond IS NULL
   AND (q='' OR to_tsvector('pg_catalog.simple'::regconfig,coalesce(h.title,'')||' '||coalesce(h.description,'')||' '||
    coalesce(h.breed,'')||' '||coalesce(h.discipline,'')||' '||coalesce(h.details#>>'{wanted,preferred_breed}',''))@@query)
   AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE actor IS NOT NULL AND
    ((b.blocker_id=actor AND b.blocked_id=h.created_by_user_id) OR (b.blocked_id=actor AND b.blocker_id=h.created_by_user_id)))) INTO result;
 ELSIF p_kind='service' THEN
 SELECT EXISTS(SELECT 1 FROM public.services s WHERE s.id=p_id::uuid
  AND NOT EXISTS(SELECT 1 FROM provider_controls_private.hidden_providers vh WHERE vh.viewer_user_id=actor
    AND vh.hidden_until>statement_timestamp() AND vh.provider_identity_id=s.identity_id)
  AND service_publication_private.is_public(s.id) AND service_publication_private.visible_to_viewer(s.id)
  AND (cat IS NULL OR s.category=cat) AND (sub IS NULL OR s.subcategory=sub)
  AND (q='' OR NOT EXISTS(SELECT 1 FROM regexp_split_to_table(lower(q),'\s+') token
   WHERE token<>'' AND position(token IN lower(concat_ws(' ',s.title,s.description,s.category,s.subcategory,s.country,s.city,s.location)))=0))) INTO result;
 ELSIF p_kind='job' THEN
 SELECT EXISTS(SELECT 1 FROM public.jobs j WHERE j.id=p_id::uuid AND j.status='published'
  AND jobs_private.is_public(j) AND jobs_private.visible_to_viewer(j.identity_id)
  AND NOT EXISTS(SELECT 1 FROM provider_controls_private.hidden_providers vh WHERE vh.viewer_user_id=actor
    AND vh.hidden_until>statement_timestamp() AND vh.provider_identity_id=j.identity_id)
  AND (cat IS NULL OR j.category=cat)
  AND (CASE WHEN f->>'view'='remote' THEN j.workplace_type='remote' ELSE j.workplace_type IN ('on_site','hybrid') END)
  AND (f->>'workplace_type' IS NULL OR j.workplace_type=f->>'workplace_type')
  AND (f->>'employment_type' IS NULL OR ((f->>'employment_type'='employment' AND j.employment_type IS DISTINCT FROM 'task') OR j.employment_type=f->>'employment_type'))
  AND (f->>'working_time' IS NULL OR j.working_time=f->>'working_time')
  AND (q='' OR jobs_private.search_document(j.title,j.description,j.category,j.city,j.country_code)@@query)) INTO result;
 ELSE RETURN false;
 END IF;
 RETURN coalesce(result,false);
END $fn$;

CREATE FUNCTION discovery_private.card(p_kind text,p_id text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC' AS $fn$
DECLARE result jsonb;
BEGIN
 IF p_kind='listing' THEN
  SELECT    jsonb_build_object('content_type','listing','content_id',l.id::text,'offer_type',NULL,
    'terms',listing_terms_private.project_terms(terms.transaction_kind,terms.rental_period),
    'title',l.title,'description_preview',left(l.description,280),
    'price',public.listing_price_read_model_v1(l.price_kind,l.price_amount,l.currency,l.price_revision,l.price),
    'category',l.category,'subcategory',l.subcategory,
    'detail_category',CASE WHEN jsonb_typeof(l.details->'detailCategory')='string' THEN l.details->>'detailCategory' END,
    'condition',l.condition,'country',l.country,'city',l.city,
    'image_url',coalesce(img.thumb_url,img.medium_url,img.original_url,l.image),
    'seller_name',ip.display_name,'seller_slug',ip.slug,'seller_avatar_url',CASE WHEN ip.avatar_url ~* '^[[:space:]]*data:' THEN NULL ELSE ip.avatar_url END,'seller_type',i.type,'created_at',l.created_at)
  INTO result FROM public.listings l
  LEFT JOIN listing_terms_private.listing_terms terms ON terms.listing_id=l.id
  JOIN LATERAL (
   SELECT account_identity.* FROM public.identities account_identity
   LEFT JOIN public.business_accounts account_business ON account_business.id=account_identity.business_account_id
   WHERE account_identity.id=l.identity_id AND account_identity.status='active'
    AND account_identity.type IN ('private','business')
    AND account_lifecycle_private.account_is_available(
     CASE WHEN account_identity.type='private' THEN account_identity.user_id ELSE account_business.owner_user_id END)
   OFFSET 0
  ) i ON true
  JOIN public.identity_profiles ip ON ip.identity_id=i.id
  LEFT JOIN LATERAL(SELECT li.thumb_url,li.medium_url,li.original_url FROM public.listing_images li WHERE li.listing_id=l.id
   ORDER BY li.is_primary DESC NULLS LAST,li.sort_order ASC NULLS LAST,li.created_at ASC NULLS LAST,li.id LIMIT 1) img ON true
  WHERE l.id=p_id::bigint;
 ELSIF p_kind='horse_offer' THEN
  SELECT    jsonb_build_object('content_type','horse_offer','content_id',h.id,'offer_type',h.offer_type,'terms',NULL,
    'title',h.title,'description_preview',left(h.description,280),'price',horse_publication_private.public_price(h),
    'category','horses','subcategory',h.offer_type,'detail_category',NULL,'condition',NULL,'country','EE',
    'city',CASE WHEN h.offer_type='wanted' THEN h.details#>>'{wanted,search_area,city_or_municipality}' ELSE h.city END,
    'image_url',img.original_url,'seller_name',ip.display_name,'seller_slug',ip.slug,
    'seller_avatar_url',CASE WHEN ip.avatar_url ~* '^[[:space:]]*data:' THEN NULL ELSE ip.avatar_url END,'seller_type',i.type,'created_at',h.created_at)
  INTO result FROM public.horse_offers h JOIN LATERAL (
   SELECT account_identity.* FROM public.identities account_identity
   LEFT JOIN public.business_accounts account_business ON account_business.id=account_identity.business_account_id
   WHERE account_identity.id=h.identity_id AND account_identity.status='active'
    AND account_identity.type IN ('private','business')
    AND account_lifecycle_private.account_is_available(
     CASE WHEN account_identity.type='private' THEN account_identity.user_id ELSE account_business.owner_user_id END)
   OFFSET 0
  ) i ON true
  JOIN public.identity_profiles ip ON ip.identity_id=i.id
  LEFT JOIN LATERAL(SELECT im.original_url FROM public.horse_offer_images im WHERE im.horse_offer_id=h.id
   ORDER BY im.is_primary DESC,im.sort_order,im.created_at,im.id LIMIT 1) img ON true
  WHERE h.id=p_id::uuid;
 ELSIF p_kind='service' THEN
  SELECT service_publication_private.public_fields(s) INTO result FROM public.services s WHERE s.id=p_id::uuid;
 ELSIF p_kind='job' THEN
  SELECT jobs_private.public_fields(j) INTO result FROM public.jobs j WHERE j.id=p_id::uuid;
 END IF;
 RETURN result;
END $fn$;

REVOKE ALL ON FUNCTION discovery_private.eligible(text,text,jsonb,uuid),discovery_private.card(text,text)
 FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION discovery_private.filters(p_scope text,p_filters jsonb)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE q text;cat text;sub text;detail text;cond text;transaction_kind text;
 workplace text;employment text;working text;v_view text;k text;allowed text[];
BEGIN
 IF p_filters IS NULL OR jsonb_typeof(p_filters) IS DISTINCT FROM 'object' OR octet_length(p_filters::text)>8192 THEN
  RAISE EXCEPTION 'DISCOVERY_SEARCH_INVALID' USING ERRCODE='22023'; END IF;
 allowed:=CASE p_scope WHEN 'marketplace' THEN ARRAY['query','category','subcategory','detail_category','condition','transaction_kind']
  WHEN 'services' THEN ARRAY['query','category','subcategory']
  WHEN 'jobs' THEN ARRAY['query','category','workplace_type','employment_type','working_time','view'] END;
 IF allowed IS NULL OR EXISTS(SELECT 1 FROM jsonb_object_keys(p_filters) x WHERE NOT x=ANY(allowed)) THEN
  RAISE EXCEPTION 'DISCOVERY_SEARCH_INVALID' USING ERRCODE='22023'; END IF;
 FOR k IN SELECT jsonb_object_keys(p_filters) LOOP
  IF jsonb_typeof(p_filters->k) NOT IN ('string','null') THEN RAISE EXCEPTION 'DISCOVERY_SEARCH_INVALID' USING ERRCODE='22023'; END IF;
 END LOOP;
 q:=btrim(coalesce(p_filters->>'query',''));cat:=nullif(btrim(p_filters->>'category'),'');
 sub:=nullif(btrim(p_filters->>'subcategory'),'');detail:=nullif(btrim(p_filters->>'detail_category'),'');
 cond:=nullif(btrim(p_filters->>'condition'),'');transaction_kind:=nullif(btrim(p_filters->>'transaction_kind'),'');
 IF char_length(q)>(CASE WHEN p_scope='marketplace' THEN 160 ELSE 300 END) OR char_length(cat)>120 OR char_length(sub)>160 THEN
  RAISE EXCEPTION 'DISCOVERY_SEARCH_INVALID' USING ERRCODE='22023'; END IF;
 IF p_scope='marketplace' THEN
  IF (cat IS NOT NULL AND cat!~'^[a-z][a-z0-9_]*$')
   OR (sub IS NOT NULL AND (sub!~'^[a-z][a-z0-9_]*$' OR cat IS NULL))
   OR (detail IS NOT NULL AND (char_length(detail)>160 OR detail!~'^[a-z][a-z0-9_]*$' OR sub IS NULL))
   OR (cond IS NOT NULL AND cond NOT IN ('new','used','damaged','property_new','property_renovated','property_good','property_needs_refresh','property_needs_renovation','property_unfinished'))
   OR (transaction_kind IS NOT NULL AND transaction_kind NOT IN ('sale','wanted','free_transfer','rent'))
   OR (cat='horses' AND (detail IS NOT NULL OR (sub IS NOT NULL AND sub NOT IN ('sale','free_transfer','lease','co_rider','wanted')))) THEN
   RAISE EXCEPTION 'DISCOVERY_SEARCH_INVALID' USING ERRCODE='22023'; END IF;
  RETURN jsonb_build_object('query',q,'category',cat,'subcategory',sub,'detail_category',detail,'condition',cond,'transaction_kind',transaction_kind);
 ELSIF p_scope='services' THEN
  RETURN jsonb_build_object('query',lower(q),'category',cat,'subcategory',sub);
 END IF;
 workplace:=nullif(btrim(p_filters->>'workplace_type'),'');employment:=nullif(btrim(p_filters->>'employment_type'),'');
 working:=nullif(btrim(p_filters->>'working_time'),'');v_view:=coalesce(nullif(p_filters->>'view',''),'local');
 IF (cat IS NOT NULL AND NOT EXISTS(SELECT 1 FROM jobs_private.categories WHERE code=cat))
  OR (workplace IS NOT NULL AND workplace NOT IN ('on_site','remote','hybrid'))
  OR (employment IS NOT NULL AND employment NOT IN ('permanent','fixed_term','contract','internship','other','task','employment'))
  OR (working IS NOT NULL AND working NOT IN ('full_time','part_time','flexible','other'))
  OR v_view NOT IN ('local','remote')
  OR (v_view='local' AND workplace='remote') OR (v_view='remote' AND workplace IS NOT NULL AND workplace<>'remote') THEN
  RAISE EXCEPTION 'DISCOVERY_SEARCH_INVALID' USING ERRCODE='22023'; END IF;
 IF v_view='remote' THEN workplace:='remote'; END IF;
 RETURN jsonb_build_object('query',q,'category',cat,'workplace_type',workplace,'employment_type',employment,'working_time',working,'view',v_view);
END $fn$;

CREATE FUNCTION discovery_private.search(p_scope text,p_country_code text,p_center_id uuid,p_filters jsonb,p_result_limit integer,p_cursor jsonb)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC'
 SET plan_cache_mode='force_custom_plan' SET enable_bitmapscan=off AS $fn$
DECLARE f jsonb;actor uuid:=public.listing_actor_uid_hosted_v1();v_center discovery_private.centers%ROWTYPE;
 v_point discovery_geo_private.cube;v_box discovery_geo_private.cube;v_sort text;v_view text;v_context text;
 v_time timestamptz;v_kind text;v_id text;v_chord double precision;result jsonb;v_has_cursor boolean:=p_cursor IS NOT NULL;
BEGIN
 IF p_country_code IS NULL OR NOT EXISTS(SELECT 1 FROM discovery_private.countries WHERE code=p_country_code)
  OR p_result_limit IS NULL OR p_result_limit NOT BETWEEN 1 AND 30 THEN
  RAISE EXCEPTION 'DISCOVERY_SEARCH_INVALID' USING ERRCODE='22023'; END IF;
 f:=discovery_private.filters(p_scope,p_filters);
 v_view:=CASE WHEN p_scope='jobs' THEN f->>'view' ELSE 'local' END;
 v_sort:=CASE WHEN p_center_id IS NULL THEN 'newest' ELSE 'nearest' END;
 IF v_view='remote' AND p_center_id IS NOT NULL THEN RAISE EXCEPTION 'DISCOVERY_SEARCH_INVALID' USING ERRCODE='22023'; END IF;
 IF p_center_id IS NOT NULL THEN
  SELECT * INTO v_center FROM discovery_private.centers WHERE id=p_center_id AND country_code=p_country_code;
  IF NOT FOUND THEN RAISE EXCEPTION 'DISCOVERY_CENTER_NOT_FOUND' USING ERRCODE='22023'; END IF;
  v_point:=discovery_private.sphere_point(p_country_code,p_scope,(v_center.location->>'latitude')::double precision,(v_center.location->>'longitude')::double precision);
  v_box:=discovery_private.country_box(p_country_code,p_scope);
 END IF;
 -- Context binding is a pagination consistency check, not an authorization
 -- token. Live publication/account/provider/block predicates apply on every read.
 v_context:=encode(sha256(convert_to(jsonb_build_object('version',1,'scope',p_scope,'country',p_country_code,
  'center',p_center_id,'location_hash',encode(v_center.location_hash,'hex'),'filters',f,'sort',v_sort,'view',v_view,
  'actor',actor,'limit',p_result_limit)::text,'UTF8')),'hex');
 IF v_has_cursor THEN
  IF jsonb_typeof(p_cursor) IS DISTINCT FROM 'object' OR octet_length(p_cursor::text)>16384
   OR (SELECT count(*) FROM jsonb_object_keys(p_cursor))<>6
   OR EXISTS(SELECT 1 FROM jsonb_object_keys(p_cursor) k WHERE k NOT IN ('version','context','chord','sort_at','kind','id'))
   OR p_cursor->'version' IS DISTINCT FROM '1'::jsonb OR p_cursor->>'context' IS DISTINCT FROM v_context
   OR jsonb_typeof(p_cursor->'sort_at') IS DISTINCT FROM 'string'
   OR jsonb_typeof(p_cursor->'kind') IS DISTINCT FROM 'string' OR jsonb_typeof(p_cursor->'id') IS DISTINCT FROM 'string'
   OR (v_sort='newest' AND p_cursor->'chord' IS DISTINCT FROM 'null'::jsonb)
   OR (v_sort='nearest' AND jsonb_typeof(p_cursor->'chord') IS DISTINCT FROM 'number') THEN
   RAISE EXCEPTION 'DISCOVERY_CURSOR_INVALID' USING ERRCODE='22023'; END IF;
  BEGIN
   v_time:=(p_cursor->>'sort_at')::timestamptz;v_chord:=(p_cursor->>'chord')::double precision;
  EXCEPTION WHEN invalid_text_representation OR invalid_datetime_format OR datetime_field_overflow OR numeric_value_out_of_range THEN
   RAISE EXCEPTION 'DISCOVERY_CURSOR_INVALID' USING ERRCODE='22023';
  END;
  v_kind:=p_cursor->>'kind';v_id:=p_cursor->>'id';
  IF NOT isfinite(v_time) OR char_length(v_id) NOT BETWEEN 1 AND 64
   OR (v_sort='nearest' AND (v_chord<0 OR v_chord>2.000000000001))
   OR NOT ((p_scope='marketplace' AND v_kind IN ('listing','horse_offer')) OR (p_scope='services' AND v_kind='service') OR (p_scope='jobs' AND v_kind='job'))
   OR (v_kind='listing' AND v_id!~'^[0-9]{1,19}$')
   OR (v_kind<>'listing' AND v_id!~'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$') THEN
   RAISE EXCEPTION 'DISCOVERY_CURSOR_INVALID' USING ERRCODE='22023'; END IF;
 END IF;
 IF v_sort='nearest' THEN
  WITH selected AS MATERIALIZED (
   SELECT o.kind,o.offer_id,o.sort_at,o.precision,o.point OPERATOR(discovery_geo_private.<->) v_point AS chord
   FROM discovery_private.offers o
   WHERE o.country_code=p_country_code AND o.scope=p_scope AND o.point IS NOT NULL
    AND o.point OPERATOR(discovery_geo_private.<@) v_box
    AND (NOT v_has_cursor OR o.point OPERATOR(discovery_geo_private.<->) v_point>v_chord
     OR (o.point OPERATOR(discovery_geo_private.<->) v_point=v_chord
      AND (o.sort_at<v_time OR (o.sort_at=v_time AND (o.kind,o.offer_id)>(v_kind COLLATE "C",v_id COLLATE "C")))))
    AND discovery_private.eligible(o.kind,o.offer_id,f,actor)
   ORDER BY o.point OPERATOR(discovery_geo_private.<->) v_point,o.sort_at DESC,o.kind,o.offer_id
   LIMIT p_result_limit+1
  ), page AS MATERIALIZED (SELECT * FROM selected ORDER BY chord,sort_at DESC,kind,offer_id LIMIT p_result_limit),
  last_row AS (SELECT * FROM page ORDER BY chord DESC,sort_at,kind DESC,offer_id DESC LIMIT 1)
  SELECT jsonb_build_object('schema_version',1,'scope',p_scope,'country_code',p_country_code,'center_id',p_center_id,
   'sort',v_sort,'view',v_view,'result_limit',p_result_limit,'read_at',statement_timestamp(),
   'items',coalesce((SELECT jsonb_agg(jsonb_build_object('card',discovery_private.card(kind,offer_id),
    'distance_m',discovery_private.metres(chord),'location_precision',precision) ORDER BY chord,sort_at DESC,kind,offer_id) FROM page),'[]'::jsonb),
   'has_more',(SELECT count(*) FROM selected)>p_result_limit,
   'next_cursor',CASE WHEN (SELECT count(*) FROM selected)>p_result_limit THEN
    (SELECT jsonb_build_object('version',1,'context',v_context,'chord',chord,'sort_at',sort_at,'kind',kind,'id',offer_id) FROM last_row) END)
  INTO result;
 ELSE
  WITH selected AS MATERIALIZED (
   SELECT o.kind,o.offer_id,o.sort_at,o.precision FROM discovery_private.offers o
   WHERE o.country_code=p_country_code AND o.scope=p_scope
    AND (NOT v_has_cursor OR o.sort_at<v_time OR (o.sort_at=v_time AND (o.kind,o.offer_id)>(v_kind COLLATE "C",v_id COLLATE "C")))
    AND discovery_private.eligible(o.kind,o.offer_id,f,actor)
   ORDER BY o.sort_at DESC,o.kind,o.offer_id LIMIT p_result_limit+1
  ), page AS MATERIALIZED (SELECT * FROM selected ORDER BY sort_at DESC,kind,offer_id LIMIT p_result_limit),
  last_row AS (SELECT * FROM page ORDER BY sort_at,kind DESC,offer_id DESC LIMIT 1)
  SELECT jsonb_build_object('schema_version',1,'scope',p_scope,'country_code',p_country_code,'center_id',p_center_id,
   'sort',v_sort,'view',v_view,'result_limit',p_result_limit,'read_at',statement_timestamp(),
   'items',coalesce((SELECT jsonb_agg(jsonb_build_object('card',discovery_private.card(kind,offer_id),
    'distance_m',NULL,'location_precision',precision) ORDER BY sort_at DESC,kind,offer_id) FROM page),'[]'::jsonb),
   'has_more',(SELECT count(*) FROM selected)>p_result_limit,
   'next_cursor',CASE WHEN (SELECT count(*) FROM selected)>p_result_limit THEN
    (SELECT jsonb_build_object('version',1,'context',v_context,'chord',NULL,'sort_at',sort_at,'kind',kind,'id',offer_id) FROM last_row) END)
  INTO result;
 END IF;
 RETURN result;
END $fn$;

CREATE FUNCTION public.search_public_marketplace_location_v1(p_country_code text,p_center_id uuid DEFAULT NULL,p_filters jsonb DEFAULT '{}'::jsonb,p_result_limit integer DEFAULT 30,p_cursor jsonb DEFAULT NULL)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT discovery_private.search('marketplace',p_country_code,p_center_id,p_filters,p_result_limit,p_cursor)
$fn$;
CREATE FUNCTION public.search_public_services_location_v1(p_country_code text,p_center_id uuid DEFAULT NULL,p_filters jsonb DEFAULT '{}'::jsonb,p_result_limit integer DEFAULT 30,p_cursor jsonb DEFAULT NULL)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT discovery_private.search('services',p_country_code,p_center_id,p_filters,p_result_limit,p_cursor)
$fn$;
CREATE FUNCTION public.search_public_jobs_location_v1(p_country_code text,p_center_id uuid DEFAULT NULL,p_filters jsonb DEFAULT '{}'::jsonb,p_result_limit integer DEFAULT 30,p_cursor jsonb DEFAULT NULL)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT discovery_private.search('jobs',p_country_code,p_center_id,p_filters,p_result_limit,p_cursor)
$fn$;
REVOKE ALL ON FUNCTION discovery_private.filters(text,jsonb),discovery_private.search(text,text,uuid,jsonb,integer,jsonb)
 FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.search_public_marketplace_location_v1(text,uuid,jsonb,integer,jsonb),
 public.search_public_services_location_v1(text,uuid,jsonb,integer,jsonb),public.search_public_jobs_location_v1(text,uuid,jsonb,integer,jsonb)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.search_public_marketplace_location_v1(text,uuid,jsonb,integer,jsonb),
 public.search_public_services_location_v1(text,uuid,jsonb,integer,jsonb),public.search_public_jobs_location_v1(text,uuid,jsonb,integer,jsonb)
 TO anon,authenticated;

DO $after$
DECLARE v_catalog jsonb;v_authority jsonb;v_aux jsonb;v_target text;v_authority_hash text;v_state text;
v_relation jsonb;v_function jsonb;v_item jsonb;v_new_relations jsonb;v_new_functions jsonb;v_rows bigint;
v_install record;v_role text;v_oid oid;v_expected jsonb;v_found bigint;v_match boolean;
v_cube_settings jsonb;v_cube_configuration jsonb;v_cube_context jsonb;v_cube_overrides jsonb;
v_cube_provider_loaded boolean;v_cube_caller_oid oid;v_cube_caller_super boolean;
v_cube_owner_oid oid;v_cube_bootstrap_name text;v_cube_mode text;v_cube_privileged boolean;v_cube_allowed boolean;
v_cube_superuser text;v_cube_privileged_role text;v_cube_privileged_oid oid;v_cube_allowlist text;v_cube_override_text text;v_cube_default_version text;
BEGIN
IF current_user<>'postgres' OR current_database()<>'postgres'
 OR current_setting('server_version_num')::integer/10000<>17
 OR NOT has_database_privilege(current_user,current_database(),'CREATE') THEN
 RAISE EXCEPTION 'discovery_location_release_context_unrecognized'; END IF;
SELECT result INTO STRICT v_catalog FROM (
-- Catalog metadata only. No application, account, bucket configuration or object rows.
-- All non-system function bodies are hashed, never returned as source text.
WITH namespaces AS (
 SELECT oid,nspname,nspowner,nspacl FROM pg_namespace
 WHERE nspname NOT IN ('pg_catalog','information_schema') AND nspname NOT LIKE 'pg_%'
), relations AS (
 SELECT c.*,n.nspname FROM pg_class c JOIN namespaces n ON n.oid=c.relnamespace
 WHERE c.relkind IN ('r','p','v','m','S','f')
)
SELECT jsonb_build_object(
 'format','selqiro-table-privilege-catalog-v1',
 'server_version_num',current_setting('server_version_num'),
 'database',(SELECT jsonb_build_object('name',datname,'owner',pg_get_userbyid(datdba),'acl',coalesce(datacl,acldefault('d',datdba))::text) FROM pg_database WHERE datname=current_database()),
 'roles',(SELECT jsonb_agg(jsonb_build_object('name',rolname,'super',rolsuper,'bypass_rls',rolbypassrls,'login',rolcanlogin,'inherit',rolinherit,'create_role',rolcreaterole,'create_db',rolcreatedb,'replication',rolreplication,'config_sha256',encode(sha256(convert_to(coalesce(rolconfig::text,''),'UTF8')),'hex')) ORDER BY rolname) FROM pg_roles),
 'membership',(SELECT coalesce(jsonb_agg(jsonb_build_object('role',pg_get_userbyid(roleid),'member',pg_get_userbyid(member),'grantor',pg_get_userbyid(grantor),'admin',admin_option,'inherit',inherit_option,'set',set_option) ORDER BY roleid,member),'[]'::jsonb) FROM pg_auth_members),
 'role_settings',(SELECT coalesce(jsonb_agg(jsonb_build_object('database',setdatabase::text,'role',setrole::text,'config_sha256',encode(sha256(convert_to(setconfig::text,'UTF8')),'hex')) ORDER BY setdatabase,setrole),'[]'::jsonb) FROM pg_db_role_setting),
 'storage_policy_authority',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',name,'context',context,'type',vartype,'value_sha256',encode(sha256(convert_to(setting,'UTF8')),'hex')) ORDER BY name),'[]'::jsonb) FROM pg_settings WHERE name='supautils.policy_grants'),
 'namespaces',(SELECT jsonb_agg(jsonb_build_object('name',nspname,'owner',pg_get_userbyid(nspowner),'acl',coalesce(nspacl,acldefault('n',nspowner))::text) ORDER BY nspname) FROM namespaces),
 'extensions',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',extname,'owner',pg_get_userbyid(extowner),'namespace',(SELECT nspname FROM pg_namespace WHERE oid=extnamespace),'version',extversion,'relocatable',extrelocatable,'config',extconfig,'condition',extcondition) ORDER BY extname),'[]'::jsonb) FROM pg_extension),
 'default_acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('owner',pg_get_userbyid(d.defaclrole),'namespace',n.nspname,'type',d.defaclobjtype,'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY a.grantee,a.grantor,a.privilege_type),'[]'::jsonb) FROM aclexplode(d.defaclacl) a)) ORDER BY d.defaclrole,d.defaclnamespace,d.defaclobjtype),'[]'::jsonb) FROM pg_default_acl d LEFT JOIN pg_namespace n ON n.oid=d.defaclnamespace),
 'relations',(SELECT jsonb_agg(jsonb_build_object(
  'name',c.nspname||'.'||c.relname,'owner',pg_get_userbyid(c.relowner),'kind',c.relkind,'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,'options',c.reloptions,
  'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY a.grantee,a.grantor,a.privilege_type),'[]'::jsonb) FROM aclexplode(coalesce(c.relacl,acldefault(CASE WHEN c.relkind='S' THEN 'S'::"char" ELSE 'r'::"char" END,c.relowner))) a),
  'columns',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',at.attname,'number',at.attnum,'type',format_type(at.atttypid,at.atttypmod),'not_null',at.attnotnull,'identity',at.attidentity,'generated',at.attgenerated,
   'default',pg_get_expr(ad.adbin,ad.adrelid),
   'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY a.grantee,a.grantor,a.privilege_type),'[]'::jsonb) FROM aclexplode(nullif(at.attacl,ARRAY[]::aclitem[])) a)) ORDER BY at.attnum),'[]'::jsonb)
   FROM pg_attribute at LEFT JOIN pg_attrdef ad ON ad.adrelid=at.attrelid AND ad.adnum=at.attnum WHERE at.attrelid=c.oid AND at.attnum>0 AND NOT at.attisdropped),
  'policies',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',p.polname,'command',p.polcmd,'permissive',p.polpermissive,'roles',ARRAY(SELECT CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END FROM unnest(p.polroles) x ORDER BY 1),'using',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY p.polname),'[]'::jsonb) FROM pg_policy p WHERE p.polrelid=c.oid),
  'constraints',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),'validated',convalidated) ORDER BY conname),'[]'::jsonb) FROM pg_constraint WHERE conrelid=c.oid),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',tgname,'enabled',tgenabled,'definition',pg_get_triggerdef(oid)) ORDER BY tgname),'[]'::jsonb) FROM pg_trigger WHERE tgrelid=c.oid AND NOT tgisinternal),
  'indexes',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',ic.relname,'definition',pg_get_indexdef(ix.indexrelid),'valid',ix.indisvalid,'ready',ix.indisready,'unique',ix.indisunique) ORDER BY ic.relname),'[]'::jsonb) FROM pg_index ix JOIN pg_class ic ON ic.oid=ix.indexrelid WHERE ix.indrelid=c.oid),
  'rules',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',rulename,'definition',pg_get_ruledef(oid)) ORDER BY rulename),'[]'::jsonb) FROM pg_rewrite WHERE ev_class=c.oid)
 ) ORDER BY c.nspname,c.relname) FROM relations c),
 'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object(
  'signature',n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')','owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',(SELECT lanname FROM pg_language WHERE oid=p.prolang),
  'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
  'cost',p.procost,'rows',p.prorows,'return_type',p.prorettype::regtype::text,'returns_set',p.proretset,
  'argnames',p.proargnames,'argmodes',p.proargmodes,'all_arg_types',p.proallargtypes,'arg_count',p.pronargs,'default_arg_count',p.pronargdefaults,
  'arg_defaults',pg_get_expr(p.proargdefaults,0),'variadic',p.provariadic::text,'support',p.prosupport::text,'transforms',p.protrftypes,
  'config_sha256',encode(sha256(convert_to(coalesce(p.proconfig::text,''),'UTF8')),'hex'),
  'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
  'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY a.grantee,a.grantor,a.privilege_type),'[]'::jsonb) FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
  'anon_execute',has_function_privilege('anon',p.oid,'EXECUTE'),'authenticated_execute',has_function_privilege('authenticated',p.oid,'EXECUTE'),
  'service_execute',has_function_privilege('service_role',p.oid,'EXECUTE'),'writer_execute',has_function_privilege('selqiro_listing_contact_writer_v1',p.oid,'EXECUTE')
 ) ORDER BY n.nspname,p.proname,oidvectortypes(p.proargtypes)),'[]'::jsonb) FROM pg_proc p JOIN namespaces n ON n.oid=p.pronamespace WHERE p.prokind IN ('f','p'))
) AS result
) observed;
v_authority:=v_catalog;
v_authority:=jsonb_set(v_authority,'{namespaces}',(SELECT coalesce(jsonb_agg(x ORDER BY ord),'[]'::jsonb)
 FROM jsonb_array_elements(v_catalog->'namespaces') WITH ORDINALITY e(x,ord)
 WHERE x->>'name' NOT IN('discovery_private','discovery_geo_private')));
v_authority:=jsonb_set(v_authority,'{extensions}',(SELECT coalesce(jsonb_agg(x ORDER BY ord),'[]'::jsonb)
 FROM jsonb_array_elements(v_catalog->'extensions') WITH ORDINALITY e(x,ord) WHERE x->>'name'<>'cube'));
v_new_relations:='[]'::jsonb;
FOR v_relation IN SELECT value FROM jsonb_array_elements(v_catalog->'relations') LOOP
 IF v_relation->>'name'=ANY(ARRAY['discovery_private.centers','discovery_private.countries','discovery_private.country_aliases','discovery_private.installation','discovery_private.lookup_admission','discovery_private.lookup_cache','discovery_private.offers','offer_location_private.horse_attempt_locations','offer_location_private.horse_locations']) THEN CONTINUE; END IF;
 IF v_relation->>'name'='offer_location_private.command_locations' THEN
  v_relation:=jsonb_set(v_relation,'{constraints}',(SELECT jsonb_agg(CASE WHEN x->>'name'='command_locations_offer_kind_check'
   THEN jsonb_set(x,'{definition}','"reviewed_horse_kind_constraint"'::jsonb) ELSE x END ORDER BY ord)
   FROM jsonb_array_elements(v_relation->'constraints') WITH ORDINALITY e(x,ord)));
 END IF;
 v_relation:=jsonb_set(v_relation,'{triggers}',(SELECT coalesce(jsonb_agg(x ORDER BY ord),'[]'::jsonb)
  FROM jsonb_array_elements(v_relation->'triggers') WITH ORDINALITY e(x,ord)
  WHERE NOT EXISTS(SELECT 1 FROM jsonb_array_elements('[{"relation":"horse_publication_private.commands","name":"attach_horse_offer_location","definition":"CREATE TRIGGER attach_horse_offer_location AFTER UPDATE OF state ON horse_publication_private.commands FOR EACH ROW WHEN (((new.state = ''published''::text) AND (old.state IS DISTINCT FROM new.state))) EXECUTE FUNCTION offer_location_private.attach_horse_location()","enabled":"O"},{"relation":"offer_location_private.horse_locations","name":"discovery_horse_binding","definition":"CREATE TRIGGER discovery_horse_binding AFTER INSERT OR DELETE OR UPDATE ON offer_location_private.horse_locations FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_binding(''horse_offer'', ''horse_offer_id'')","enabled":"O"},{"relation":"offer_location_private.job_locations","name":"discovery_job_binding","definition":"CREATE TRIGGER discovery_job_binding AFTER INSERT OR DELETE OR UPDATE ON offer_location_private.job_locations FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_binding(''job'', ''job_id'')","enabled":"O"},{"relation":"offer_location_private.listing_locations","name":"discovery_listing_binding","definition":"CREATE TRIGGER discovery_listing_binding AFTER INSERT OR DELETE OR UPDATE ON offer_location_private.listing_locations FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_binding(''listing'', ''listing_id'')","enabled":"O"},{"relation":"offer_location_private.service_locations","name":"discovery_service_binding","definition":"CREATE TRIGGER discovery_service_binding AFTER INSERT OR DELETE OR UPDATE ON offer_location_private.service_locations FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_binding(''service'', ''service_id'')","enabled":"O"},{"relation":"public.horse_offers","name":"invalidate_horse_offer_location","definition":"CREATE TRIGGER invalidate_horse_offer_location AFTER UPDATE OF market_country_code, horse_location_country_code, city, region, details, horse_lat, horse_lng, identity_id ON public.horse_offers FOR EACH ROW WHEN (((old.market_country_code IS DISTINCT FROM new.market_country_code) OR (old.horse_location_country_code IS DISTINCT FROM new.horse_location_country_code) OR (old.identity_id IS DISTINCT FROM new.identity_id) OR (old.city IS DISTINCT FROM new.city) OR (old.region IS DISTINCT FROM new.region) OR ((old.details #> ''{wanted,search_area}''::text[]) IS DISTINCT FROM (new.details #> ''{wanted,search_area}''::text[])) OR (old.horse_lat IS DISTINCT FROM new.horse_lat) OR (old.horse_lng IS DISTINCT FROM new.horse_lng))) EXECUTE FUNCTION offer_location_private.invalidate_horse_location()","enabled":"O"},{"relation":"public.horse_offers","name":"zz_discovery_horse_source","definition":"CREATE TRIGGER zz_discovery_horse_source AFTER INSERT OR DELETE OR UPDATE ON public.horse_offers FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_source(''horse_offer'')","enabled":"O"},{"relation":"public.jobs","name":"zz_discovery_job_source","definition":"CREATE TRIGGER zz_discovery_job_source AFTER INSERT OR DELETE OR UPDATE ON public.jobs FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_source(''job'')","enabled":"O"},{"relation":"public.listings","name":"zz_discovery_listing_source","definition":"CREATE TRIGGER zz_discovery_listing_source AFTER INSERT OR DELETE OR UPDATE ON public.listings FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_source(''listing'')","enabled":"O"},{"relation":"public.services","name":"zz_discovery_service_source","definition":"CREATE TRIGGER zz_discovery_service_source AFTER INSERT OR DELETE OR UPDATE ON public.services FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_source(''service'')","enabled":"O"}]'::jsonb) z
   WHERE z->>'relation'=v_relation->>'name' AND z->>'name'=x->>'name')));
 v_new_relations:=v_new_relations||jsonb_build_array(v_relation);
END LOOP;
v_authority:=jsonb_set(v_authority,'{relations}',v_new_relations);
v_new_functions:='[]'::jsonb;
FOR v_function IN SELECT value FROM jsonb_array_elements(v_catalog->'functions') LOOP
 IF v_function->>'signature'=ANY(ARRAY['discovery_geo_private.cube(discovery_geo_private.cube, double precision)','discovery_geo_private.cube(discovery_geo_private.cube, double precision, double precision)','discovery_geo_private.cube(double precision)','discovery_geo_private.cube(double precision, double precision)','discovery_geo_private.cube(double precision[])','discovery_geo_private.cube(double precision[], double precision[])','discovery_geo_private.cube_cmp(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_contained(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_contains(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_coord(discovery_geo_private.cube, integer)','discovery_geo_private.cube_coord_llur(discovery_geo_private.cube, integer)','discovery_geo_private.cube_dim(discovery_geo_private.cube)','discovery_geo_private.cube_distance(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_enlarge(discovery_geo_private.cube, double precision, integer)','discovery_geo_private.cube_eq(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_ge(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_gt(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_in(cstring)','discovery_geo_private.cube_inter(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_is_point(discovery_geo_private.cube)','discovery_geo_private.cube_le(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_ll_coord(discovery_geo_private.cube, integer)','discovery_geo_private.cube_lt(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_ne(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_out(discovery_geo_private.cube)','discovery_geo_private.cube_overlap(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_recv(internal)','discovery_geo_private.cube_send(discovery_geo_private.cube)','discovery_geo_private.cube_size(discovery_geo_private.cube)','discovery_geo_private.cube_subset(discovery_geo_private.cube, integer[])','discovery_geo_private.cube_union(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.cube_ur_coord(discovery_geo_private.cube, integer)','discovery_geo_private.distance_chebyshev(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.distance_taxicab(discovery_geo_private.cube, discovery_geo_private.cube)','discovery_geo_private.g_cube_consistent(internal, discovery_geo_private.cube, smallint, oid, internal)','discovery_geo_private.g_cube_distance(internal, discovery_geo_private.cube, smallint, oid, internal)','discovery_geo_private.g_cube_penalty(internal, internal, internal)','discovery_geo_private.g_cube_picksplit(internal, internal)','discovery_geo_private.g_cube_same(discovery_geo_private.cube, discovery_geo_private.cube, internal)','discovery_geo_private.g_cube_union(internal, internal)','discovery_private.admit()','discovery_private.card(text, text)','discovery_private.country_box(text, text)','discovery_private.country_code(text)','discovery_private.eligible(text, text, jsonb, uuid)','discovery_private.filters(text, jsonb)','discovery_private.metres(double precision)','discovery_private.refresh(text, text)','discovery_private.refresh_binding()','discovery_private.refresh_source()','discovery_private.search(text, text, uuid, jsonb, integer, jsonb)','discovery_private.space_key(text, text)','discovery_private.sphere_point(text, text, double precision, double precision)','offer_location_private.attach_horse_location()','offer_location_private.horse_location_matches(horse_offers, jsonb)','offer_location_private.invalidate_horse_location()','public.complete_discovery_location_lookup_v1(uuid, jsonb)','public.get_my_horse_offer_location_v1(uuid, uuid, uuid)','public.get_public_discovery_center_v1(uuid, text)','public.prepare_my_horse_publication_with_location_v1(uuid, uuid, uuid, uuid, text, jsonb, jsonb, jsonb, jsonb, jsonb)','public.reserve_discovery_location_lookup_v1(text, text, text)','public.search_public_jobs_location_v1(text, uuid, jsonb, integer, jsonb)','public.search_public_marketplace_location_v1(text, uuid, jsonb, integer, jsonb)','public.search_public_services_location_v1(text, uuid, jsonb, integer, jsonb)','public.select_discovery_location_center_v1(jsonb)']) THEN CONTINUE; END IF;
 IF split_part(v_function->>'signature','(',1)=ANY(ARRAY['offer_location_private.bind_location','offer_location_private.resolve_location','public.get_my_offer_location_binding_v1']) THEN
  v_function:=jsonb_set(jsonb_set(v_function,'{body_sha256}','"reviewed_horse_kind_body"'::jsonb),
    '{definition_sha256}','"reviewed_horse_kind_definition"'::jsonb);
 END IF;
 v_new_functions:=v_new_functions||jsonb_build_array(v_function);
END LOOP;
v_authority:=jsonb_set(v_authority,'{functions}',v_new_functions);
v_authority_hash:=encode(sha256(convert_to(v_authority::text,'UTF8')),'hex');
-- Read-only guard fragment. Registered GUC metadata, never a custom-setting
-- placeholder, determines one expected extension owner before any DDL.
-- Source semantics: supabase/supautils f5f96758c728d88a61d8eb6f860f966745ee49b9,
-- src/extensions.c, src/pg_prelude.h, src/privileged_extensions.c and src/utils.c.
SELECT coalesce(jsonb_agg(jsonb_build_object('name',name,'context',context,
 'type',vartype,'value',setting) ORDER BY name),'[]'::jsonb) INTO v_cube_settings
FROM pg_catalog.pg_settings WHERE name=ANY(ARRAY[
 'supautils.privileged_extensions','supautils.privileged_role',
 'supautils.superuser','supautils.privileged_extensions_superuser',
 'supautils.extensions_parameter_overrides','supautils.extension_custom_scripts_path',
 'supautils.privileged_extensions_custom_scripts_path',
 'supautils.default_extension_install_schema','supautils.restrict_extension_versions',
 'supautils.version']);
SELECT EXISTS(SELECT 1 FROM pg_catalog.pg_settings WHERE name LIKE 'supautils.%') INTO v_cube_provider_loaded;
SELECT oid,rolsuper INTO STRICT v_cube_caller_oid,v_cube_caller_super FROM pg_roles WHERE rolname=current_user;
SELECT rolname INTO v_cube_bootstrap_name FROM pg_roles WHERE oid=10 AND rolsuper;
IF v_cube_bootstrap_name IS NULL OR v_cube_bootstrap_name !~ '^[a-z_][a-z0-9_]{0,62}$'
 OR (v_cube_caller_super AND v_cube_caller_oid<>10) THEN
 RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
END IF;
v_cube_owner_oid:=v_cube_caller_oid;
v_cube_mode:='caller';
v_cube_privileged:=false;
v_cube_allowed:=false;
-- Supautils warn removes VERSION before privilege elevation and uses this
-- control-file default. Bind the observation for every stage, including off.
SELECT default_version INTO v_cube_default_version
 FROM pg_catalog.pg_available_extensions WHERE name='cube';
IF v_cube_provider_loaded THEN
 IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(v_cube_settings) x WHERE x->>'name'='supautils.privileged_extensions')
  OR NOT EXISTS(SELECT 1 FROM jsonb_array_elements(v_cube_settings) x WHERE x->>'name'='supautils.privileged_role')
  OR NOT EXISTS(SELECT 1 FROM jsonb_array_elements(v_cube_settings) x WHERE x->>'name' IN('supautils.superuser','supautils.privileged_extensions_superuser')) THEN
  RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
 END IF;
 FOR v_item IN SELECT value FROM jsonb_array_elements(v_cube_settings) LOOP
  IF octet_length(coalesce(v_item->>'value',''))>65536 OR
   (CASE v_item->>'name'
    WHEN 'supautils.version' THEN v_item->>'context'<>'internal' OR v_item->>'type'<>'string'
    WHEN 'supautils.default_extension_install_schema' THEN v_item->>'context'<>'superuser' OR v_item->>'type'<>'string'
    WHEN 'supautils.restrict_extension_versions' THEN v_item->>'context'<>'superuser' OR v_item->>'type'<>'enum'
    ELSE v_item->>'context'<>'sighup' OR v_item->>'type'<>'string'
   END) THEN
   RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
  END IF;
 END LOOP;
 -- Current and deprecated aliases use the same provider pointer. Conflicting
 -- observations are not resolved by guessing which spelling takes priority.
 IF (SELECT count(DISTINCT coalesce(x->>'value','')) FROM jsonb_array_elements(v_cube_settings) x
  WHERE x->>'name' IN('supautils.superuser','supautils.privileged_extensions_superuser'))<>1
  OR (SELECT count(DISTINCT coalesce(x->>'value','')) FROM jsonb_array_elements(v_cube_settings) x
  WHERE x->>'name' IN('supautils.extension_custom_scripts_path','supautils.privileged_extensions_custom_scripts_path'))>1 THEN
  RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
 END IF;
 SELECT nullif(x->>'value','') INTO v_cube_superuser FROM jsonb_array_elements(v_cube_settings) x
  WHERE x->>'name' IN('supautils.superuser','supautils.privileged_extensions_superuser') LIMIT 1;
 IF v_cube_superuser IS NOT NULL AND NOT EXISTS(SELECT 1 FROM pg_roles
  WHERE rolname=v_cube_superuser AND oid=10 AND rolsuper) THEN
  RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
 END IF;
 SELECT nullif(x->>'value','') INTO v_cube_privileged_role FROM jsonb_array_elements(v_cube_settings) x
  WHERE x->>'name'='supautils.privileged_role';
 IF v_cube_privileged_role IS NOT NULL THEN
  SELECT oid INTO v_cube_privileged_oid FROM pg_roles WHERE rolname=v_cube_privileged_role;
  IF v_cube_privileged_oid IS NULL THEN
   RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
  END IF;
  v_cube_privileged:=pg_has_role(current_user,v_cube_privileged_oid,'USAGE');
 END IF;
 SELECT regexp_replace(coalesce(x->>'value',''),'^[[:space:]]+|[[:space:]]+$','','g') INTO v_cube_allowlist
  FROM jsonb_array_elements(v_cube_settings) x WHERE x->>'name'='supautils.privileged_extensions';
 -- Only unquoted, exact lower-case extension names are supported. Wildcards,
 -- quoted names or a malformed list stop before DDL rather than approximate
 -- Supautils' SplitIdentifierString and prefix matching.
 IF octet_length(v_cube_allowlist)>16384 OR (v_cube_allowlist<>'' AND
  v_cube_allowlist !~ '^[a-z_][a-z0-9_-]*([[:space:]]*,[[:space:]]*[a-z_][a-z0-9_-]*)*$') THEN
  RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
 END IF;
 v_cube_allowed:='cube'=ANY(regexp_split_to_array(v_cube_allowlist,'[[:space:]]*,[[:space:]]*'));
 SELECT nullif(x->>'value','') INTO v_cube_override_text FROM jsonb_array_elements(v_cube_settings) x
  WHERE x->>'name'='supautils.extensions_parameter_overrides';
 IF v_cube_override_text IS NOT NULL THEN
  BEGIN
   v_cube_overrides:=v_cube_override_text::jsonb;
  EXCEPTION WHEN invalid_text_representation THEN
   RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
  END;
  IF jsonb_typeof(v_cube_overrides)<>'object' OR v_cube_overrides?'cube' THEN
   RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
  END IF;
 END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(v_cube_settings) x
  WHERE x->>'name'='supautils.restrict_extension_versions' AND coalesce(x->>'value','') NOT IN('off','warn')) THEN
  RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
 END IF;
 -- A warning is not version pinning: the provider removes the explicit option
 -- before delegation. Accept that path only when its actual default is 1.5.
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(v_cube_settings) x
  WHERE x->>'name'='supautils.restrict_extension_versions' AND x->>'value'='warn')
  AND v_cube_default_version IS DISTINCT FROM '1.5' THEN
  RAISE EXCEPTION 'discovery_location_release_cube_default_version_unrecognized';
 END IF;
 IF v_cube_allowed AND (v_cube_privileged OR v_cube_caller_super) AND v_cube_caller_oid<>10 THEN
  v_cube_owner_oid:=10;
  v_cube_mode:='supautils_bootstrap';
 END IF;
END IF;
-- The standard native trusted-extension path and the recognized delegated
-- path both retain the same 40 bootstrap-owned C members. Provider scripts
-- are fingerprinted, not assumed harmless: exact post-DDL checks still apply.
v_cube_configuration:=jsonb_build_object('registered_settings',v_cube_settings,
 'provider_registered',v_cube_provider_loaded,'caller_oid',v_cube_caller_oid::bigint,
 'caller_superuser',v_cube_caller_super,'privileged_role_member',v_cube_privileged,
 'cube_allowlisted',v_cube_allowed,'bootstrap_name',v_cube_bootstrap_name,'bootstrap_oid',10,
 'cube_control_default_version',v_cube_default_version);
v_cube_context:=jsonb_build_object('mode',v_cube_mode,
 'extension_owner',(SELECT rolname FROM pg_roles WHERE oid=v_cube_owner_oid),
 'extension_owner_oid',v_cube_owner_oid::bigint,'member_owner_oid',10,
 'configuration_fingerprint',encode(sha256(convert_to(v_cube_configuration::text,'UTF8')),'hex'));
v_authority_hash:=encode(sha256(convert_to(jsonb_build_object(
 'catalog',v_authority,'cube_installation',v_cube_context)::text,'UTF8')),'hex');
IF NOT EXISTS(SELECT 1 FROM pg_extension e JOIN pg_namespace n ON n.oid=e.extnamespace
 WHERE e.extname='cube' AND e.extversion='1.5' 
 AND n.nspname='discovery_geo_private' AND e.extrelocatable AND e.extconfig IS NULL AND e.extcondition IS NULL) THEN
 RAISE EXCEPTION 'discovery_location_release_target_inventory_changed'; END IF;
IF NOT EXISTS(SELECT 1 FROM pg_extension WHERE extname='cube' AND extowner=v_cube_owner_oid) THEN
 RAISE EXCEPTION 'discovery_location_release_cube_owner_changed'; END IF;
FOR v_expected IN SELECT value FROM jsonb_array_elements('[{"signature":"discovery_geo_private.cube(discovery_geo_private.cube, double precision)","name":"discovery_geo_private.cube","owner":"bootstrap","definition_sha256":"3a7d2512971aee01a9b72cba3e27a4949eeadf225117cf8ba65be992ed4adca7","body_sha256":"3acd0b36a7abdf233e24657ebe71461ff5fb73548b5f04da30bd2db53aac94ec"},{"signature":"discovery_geo_private.cube(discovery_geo_private.cube, double precision, double precision)","name":"discovery_geo_private.cube","owner":"bootstrap","definition_sha256":"6bd228ddc28a0a9444809f46aa91c04c9a0626044f1062ea7b488cc563df710a","body_sha256":"e0a64eebc7143df2c5cbfedaa512db3c748f63df9d1b06df899663e4dc3ba46c"},{"signature":"discovery_geo_private.cube(double precision)","name":"discovery_geo_private.cube","owner":"bootstrap","definition_sha256":"fb2e1d62ac90dc1e13ba4c3a7626e362e548c43b0310aaa897c7b2e66d14f681","body_sha256":"a41a468c22a3632f39358495b417fa4814845da712b7efdc7154a6a63539790e"},{"signature":"discovery_geo_private.cube(double precision, double precision)","name":"discovery_geo_private.cube","owner":"bootstrap","definition_sha256":"e77f922dfb58e0239df0e978cef4477fb61fc21ef842850eb130bf85fa9a3df1","body_sha256":"a9337d4c6caa754689da0dca89f58c0b368aacd6ad7f911b6ac836d29cbbd014"},{"signature":"discovery_geo_private.cube(double precision[])","name":"discovery_geo_private.cube","owner":"bootstrap","definition_sha256":"a989814ceb3207aa987368a524cdc4df638c7855d6ceb5ab9303944b8f885893","body_sha256":"050fb72aeba302fb7803dbd9f5b8365fc9ed36ae32f629a23f517c844c42201a"},{"signature":"discovery_geo_private.cube(double precision[], double precision[])","name":"discovery_geo_private.cube","owner":"bootstrap","definition_sha256":"3480e6ad2c09e3cba5482b7b622e40cea2b85eec768f66f0d58d26d2d01916b3","body_sha256":"0bb739056eec8d8be257a07c0f84003415eda31e0a60c9ab3b8c31d854d5701c"},{"signature":"discovery_geo_private.cube_cmp(discovery_geo_private.cube, discovery_geo_private.cube)","name":"discovery_geo_private.cube_cmp","owner":"bootstrap","definition_sha256":"fcf86ddd2a5ca7a37c1b6032c0c5a2e9ac7437351287733108d8d5436909016b","body_sha256":"515429ab728e7fd7d21b0498f09cc68d4b8eba14e378c067e3abf725fdd238fd"},{"signature":"discovery_geo_private.cube_contained(discovery_geo_private.cube, discovery_geo_private.cube)","name":"discovery_geo_private.cube_contained","owner":"bootstrap","definition_sha256":"a5ebb9c0c6919ff9704dc2a2f73661fd8fd9ab943632fa6955f0b9893ac51d0b","body_sha256":"982a0a98b24acea8515677619f4621394b802bd88777b588cb325ed65d7a7092"},{"signature":"discovery_geo_private.cube_contains(discovery_geo_private.cube, discovery_geo_private.cube)","name":"discovery_geo_private.cube_contains","owner":"bootstrap","definition_sha256":"75533bb0d4b6aed81d0edd855e27ac3ec2be5899059ee963e74c43e4ffe6a732","body_sha256":"dcf690152edcffc2a02c1072d97538fe60232277cb34554ebca753ea892b5c6c"},{"signature":"discovery_geo_private.cube_coord(discovery_geo_private.cube, integer)","name":"discovery_geo_private.cube_coord","owner":"bootstrap","definition_sha256":"17645a66d7f78a334be02fd64530483b8e442b64cd812cc584ac1d3d98212ac5","body_sha256":"321247050f871ffc35d2b31da9523ae78323b28a2dc9f50df51595e0bc7b1788"},{"signature":"discovery_geo_private.cube_coord_llur(discovery_geo_private.cube, integer)","name":"discovery_geo_private.cube_coord_llur","owner":"bootstrap","definition_sha256":"e136f0ae8776509d1d8012c42e4fdc59e4c710bd744d016bf053352e1cdd3de6","body_sha256":"a70ceec3abb8075d64411f3205b20a99935659a6f54a232827b70287d8944d5e"},{"signature":"discovery_geo_private.cube_dim(discovery_geo_private.cube)","name":"discovery_geo_private.cube_dim","owner":"bootstrap","definition_sha256":"2d272a6b5c4c8ab8ef50e5c42fd6e9fa91a6c254eb4816e75f7c547274df9962","body_sha256":"a33af9fb6eb192e95fb35588ed4c0b8bbeae5cad1203521b1eb701e3318aa075"},{"signature":"discovery_geo_private.cube_distance(discovery_geo_private.cube, discovery_geo_private.cube)","name":"discovery_geo_private.cube_distance","owner":"bootstrap","definition_sha256":"8142fee397ac7a0767fb6af362c66fb7f72b06eebbd91ec44de68f5f54a1b365","body_sha256":"2ce78e88278f3497e0ad5a8b9ff3493c6f1600afd470f7fcb65ac6751b962950"},{"signature":"discovery_geo_private.cube_enlarge(discovery_geo_private.cube, double precision, integer)","name":"discovery_geo_private.cube_enlarge","owner":"bootstrap","definition_sha256":"a5381616b00b352d724ec640d7a54807a4016d14f04bb35956297bcc3840494a","body_sha256":"84ce25ba06c28be97c1382da71d561f9bcab43eb6df1a9b5842a782f9f767e03"},{"signature":"discovery_geo_private.cube_eq(discovery_geo_private.cube, discovery_geo_private.cube)","name":"discovery_geo_private.cube_eq","owner":"bootstrap","definition_sha256":"c1b2ca287a538ff11ddfd43a76d2254ac2ce1b2674424c70f080e1f4701c2961","body_sha256":"9f1dbdbd6dbf5a4f04c2aecde901435d43e0fea7046e30c1c2526c7497c9d1a2"},{"signature":"discovery_geo_private.cube_ge(discovery_geo_private.cube, discovery_geo_private.cube)","name":"discovery_geo_private.cube_ge","owner":"bootstrap","definition_sha256":"6939d7487ce4487f8429aaa89e767c93ce00e0ac39045cb22c12fba4084773ee","body_sha256":"82deab6debaf05d3401f1bc8b9b7524e139e07557b4d765660cffbf466362764"},{"signature":"discovery_geo_private.cube_gt(discovery_geo_private.cube, discovery_geo_private.cube)","name":"discovery_geo_private.cube_gt","owner":"bootstrap","definition_sha256":"e92ace8df4b6ddbddd0af686ac8b84a0258d4659988c121f8d26b4fae7c94ccb","body_sha256":"0bac46ca35158db950bcc0993c9b0079989e5b3f6ae7616642e733dab2e5a75a"},{"signature":"discovery_geo_private.cube_in(cstring)","name":"discovery_geo_private.cube_in","owner":"bootstrap","definition_sha256":"8b05167012fd4ef9f441f9de6428fb0d4ff834f8424e7af40e8d03e434bdd05d","body_sha256":"84784190b0066cab03135eb79177423c19171750fbc6f7652a2a63702452852d"},{"signature":"discovery_geo_private.cube_inter(discovery_geo_private.cube, discovery_geo_private.cube)","name":"discovery_geo_private.cube_inter","owner":"bootstrap","definition_sha256":"a34b8f3624da3faa15e1d1a0fae41982b131d36afd28064427833cb9506c19b4","body_sha256":"c4f4615a2074b5c5d3b88002353dad6d4c675fe9e090b3133299afbacc559a27"},{"signature":"discovery_geo_private.cube_is_point(discovery_geo_private.cube)","name":"discovery_geo_private.cube_is_point","owner":"bootstrap","definition_sha256":"5dfc70f9bcb447c9fb7c4e7f336244f66fc10f9034083e6dc15288c3d7cf4791","body_sha256":"f60d9f9861c2ebcdeb3f454d2503dc354329ccc746f08b6e0c417fd21e81b263"},{"signature":"discovery_geo_private.cube_le(discovery_geo_private.cube, discovery_geo_private.cube)","name":"discovery_geo_private.cube_le","owner":"bootstrap","definition_sha256":"dae4adafe8f5bf5e625082f46e659670e481903f0946cc6103925925d574899e","body_sha256":"c1bdca2c2d3bc9a52540e698562a9c853b348f11d9e5688c09761e476abb6e0b"},{"signature":"discovery_geo_private.cube_ll_coord(discovery_geo_private.cube, integer)","name":"discovery_geo_private.cube_ll_coord","owner":"bootstrap","definition_sha256":"af9d09e1fd575306523f4234ebaf012e623a966e4519ce9b8b2417121241c75f","body_sha256":"488d0142eddb63b7152d2d1de20a258df960db2f7df235da961ea851416d935e"},{"signature":"discovery_geo_private.cube_lt(discovery_geo_private.cube, discovery_geo_private.cube)","name":"discovery_geo_private.cube_lt","owner":"bootstrap","definition_sha256":"25faacdd9cf9d28e57350f6d73e4344fa0bc2961c237bfa2ecf41790547907e4","body_sha256":"0e6c9988c688641c834eb349f575eb728761070ed3be3fcd1c99cd07fe1714aa"},{"signature":"discovery_geo_private.cube_ne(discovery_geo_private.cube, discovery_geo_private.cube)","name":"discovery_geo_private.cube_ne","owner":"bootstrap","definition_sha256":"dfbbaa077d1605fbf0479b4382c9636295c29bcdfec259200a609c4e1ce93ca9","body_sha256":"2abf2fbc09ba9101617dff091019036c857f1f3631242c1cf4c2d9485a7b1a2d"},{"signature":"discovery_geo_private.cube_out(discovery_geo_private.cube)","name":"discovery_geo_private.cube_out","owner":"bootstrap","definition_sha256":"c6e4bfbddbfc71aaae52a7c695c9df3c3b665485b274da787da18642d10a770a","body_sha256":"c2d3b43579cbbc0bdaedb8b5dc0004024d8a0594f00291a47da666d5a01954ee"},{"signature":"discovery_geo_private.cube_overlap(discovery_geo_private.cube, discovery_geo_private.cube)","name":"discovery_geo_private.cube_overlap","owner":"bootstrap","definition_sha256":"236280c9074f662d6f4f688b662a071dcd067a0f3be72a45f50dcea0f5a682d5","body_sha256":"14a2d404458d18251fdb40ef8cb07a093b705eca93be1424aa633007874b59a1"},{"signature":"discovery_geo_private.cube_recv(internal)","name":"discovery_geo_private.cube_recv","owner":"bootstrap","definition_sha256":"0442551c2bb261f66210071c84ea7b4f9d49eb8c55d8b590a8a4ae2fb728c89f","body_sha256":"b2c3b0cf8302269d6ae34fc126ac4dcf9c5500fba593c2b50e3dfe2c2f78058b"},{"signature":"discovery_geo_private.cube_send(discovery_geo_private.cube)","name":"discovery_geo_private.cube_send","owner":"bootstrap","definition_sha256":"4f6c0ef9a916bae3c44e67f3e05e1c51216a2eb517ff9bd7e47dd8d9dce2ba8c","body_sha256":"3fba1f154a1f575f4ba0f594de0d2c853876599d38f73c49ec0330b10d61275a"},{"signature":"discovery_geo_private.cube_size(discovery_geo_private.cube)","name":"discovery_geo_private.cube_size","owner":"bootstrap","definition_sha256":"5c085d61206f67913801b4303641485ebab92853588d971f22324f7ee0fc57dd","body_sha256":"f8191faa195fbbd16fb1ae0babea83dfb95c48d4a9a59d332ffeff922ee5c284"},{"signature":"discovery_geo_private.cube_subset(discovery_geo_private.cube, integer[])","name":"discovery_geo_private.cube_subset","owner":"bootstrap","definition_sha256":"9d975dd4d6f83025a4fcbd0a0a048b050a356a7547ea93887dbcd758e0cce792","body_sha256":"f608a707415be32f1d5daa8e0816d8c2a1680ff8bef3d20715431188a1f8f35b"},{"signature":"discovery_geo_private.cube_union(discovery_geo_private.cube, discovery_geo_private.cube)","name":"discovery_geo_private.cube_union","owner":"bootstrap","definition_sha256":"332dd2fbaa751c4d32b466a7f313f557bd7e68c9fe03cce53465f8ddcc6aecdc","body_sha256":"04769c6c6ec5d112c76f7ecb40c84b3985bd0a15e3c2f770a1b885ab228bf2c2"},{"signature":"discovery_geo_private.cube_ur_coord(discovery_geo_private.cube, integer)","name":"discovery_geo_private.cube_ur_coord","owner":"bootstrap","definition_sha256":"b7e3195f6549ab7fb047e338148452e9788687402af893e4a3ee425738b734ad","body_sha256":"a4b6ebac5e31197fd5941a414646a8c9474d1d1fa61ad03e3e62ce054f8ed8c1"},{"signature":"discovery_geo_private.distance_chebyshev(discovery_geo_private.cube, discovery_geo_private.cube)","name":"discovery_geo_private.distance_chebyshev","owner":"bootstrap","definition_sha256":"d81f18b816646a866d1676204ad865355b4298461ad5af5c70cc0f23cf557042","body_sha256":"f7b549a589277df18b06743770d4cd103f1033ec5be3db80c2071c06cdfde43a"},{"signature":"discovery_geo_private.distance_taxicab(discovery_geo_private.cube, discovery_geo_private.cube)","name":"discovery_geo_private.distance_taxicab","owner":"bootstrap","definition_sha256":"53163afa7fe12ddda797499b5e56d9c3e8ae14c20fa80a42524c6935a1d04279","body_sha256":"4a43fbaa20dbc2c18cbbdd29262acd3ca6dfbb3cada8ab75a9c96d1b04040b5d"},{"signature":"discovery_geo_private.g_cube_consistent(internal, discovery_geo_private.cube, smallint, oid, internal)","name":"discovery_geo_private.g_cube_consistent","owner":"bootstrap","definition_sha256":"e965a4b88da5ee1af06b2db463b69e9492a9fbf11d2349d96378ee4121e1b117","body_sha256":"b81d98f96a372814d3ca6946151f68a526ec620625ade8cdbddd2c0b8bc4b71c"},{"signature":"discovery_geo_private.g_cube_distance(internal, discovery_geo_private.cube, smallint, oid, internal)","name":"discovery_geo_private.g_cube_distance","owner":"bootstrap","definition_sha256":"abdf97f4e27d2bf0ecd6963f68ab9214882755195825bd94ddb607583126a33a","body_sha256":"d63dd537d7436ed1e835e718706441e700cc955abd04eb3381c78ede8fadf7d2"},{"signature":"discovery_geo_private.g_cube_penalty(internal, internal, internal)","name":"discovery_geo_private.g_cube_penalty","owner":"bootstrap","definition_sha256":"eb044e27ca4063d817b5664f8e72d3f6035850f91a4dc02d34ae08df97675f88","body_sha256":"88014121ea08ae8ec2b2be7ca766c1b771e1ba9a01815a43f17c61ad62361a2d"},{"signature":"discovery_geo_private.g_cube_picksplit(internal, internal)","name":"discovery_geo_private.g_cube_picksplit","owner":"bootstrap","definition_sha256":"674ad1ba2e40814d6d6aedc56edc36cd3a335464019482e0de75763db18735be","body_sha256":"2535e0e2c4229ab863d1246fa2f1aec2b2010600e853fb51c66495ce3548cc69"},{"signature":"discovery_geo_private.g_cube_same(discovery_geo_private.cube, discovery_geo_private.cube, internal)","name":"discovery_geo_private.g_cube_same","owner":"bootstrap","definition_sha256":"e7aba7c0b576ea22da41af0fce72e112cf332075e028c5c3ca74692ad5db30c2","body_sha256":"b1247bb91f04ee2d7db21e6b4f499e6dd2a6cd524adb81cd685a57c424e06a80"},{"signature":"discovery_geo_private.g_cube_union(internal, internal)","name":"discovery_geo_private.g_cube_union","owner":"bootstrap","definition_sha256":"d46009dd5de3b0bb249f2958d8c0a9faf5e44376494dea26fe9e9fd6b301bbc2","body_sha256":"9af6df570aa9e1d08fc5f0c59f07d5a883afb4a4fe01cf7d26375255f9c9d3df"},{"signature":"discovery_private.admit()","name":"discovery_private.admit","owner":"postgres","definition_sha256":"1f6946592bb500f35031a6b20da7b6ffa900388def1c20b28d153affdccb592f","body_sha256":"61777f5494ea325c8afce29463d39678e14fc6228ff3df09749a52ee08f0a8f9"},{"signature":"discovery_private.card(text, text)","name":"discovery_private.card","owner":"postgres","definition_sha256":"e80ff5cbb33153830a685b2fbee842d8b8ac37c1175ec173a68abd9e04f4ff7c","body_sha256":"67956aefdaf6af29613a01cb1e5139f8474bfe20c7947e54b33b735f8a0e419b"},{"signature":"discovery_private.country_box(text, text)","name":"discovery_private.country_box","owner":"postgres","definition_sha256":"ffc39ce679769ff4a694fd5ffd897b6ca860041aeb7bb1baa4d24a7d85a9b837","body_sha256":"4296efc05e015ee16a951fe792f586feeb6cfbaa26b77d8348abbe602f3a68ef"},{"signature":"discovery_private.country_code(text)","name":"discovery_private.country_code","owner":"postgres","definition_sha256":"f97b780b2e45f7de64b6c3b85730282f963c8ea4da809a3354ad00d12990ff3a","body_sha256":"02bd06ce0fe17e0ebfdd151ea459107c255e4d2afc131c7578ea338d47b5930d"},{"signature":"discovery_private.eligible(text, text, jsonb, uuid)","name":"discovery_private.eligible","owner":"postgres","definition_sha256":"3a865a04f58aadd2f3e57216f01b0a7a533fab24215aa15d2f39d0ff99d617fb","body_sha256":"135ec9f9d11eb5f8d92226a6015148fbe4335a445e0e6525ad6dbebaa2c7e1d4"},{"signature":"discovery_private.filters(text, jsonb)","name":"discovery_private.filters","owner":"postgres","definition_sha256":"ce5aa1c398928aa7705db840b20a5c3c5c8d14478589deeff5ee641b5549d9b8","body_sha256":"caf838a141f6d74b3db52d345d1fe69c607011a469ff707d4002a14bc7b6be7c"},{"signature":"discovery_private.metres(double precision)","name":"discovery_private.metres","owner":"postgres","definition_sha256":"55f5e248f8f15f7dcce14f77d1c90639c8868ed6e66dcfc13dccfeea5c732d6b","body_sha256":"494daaa9b72991ad959e9919bb301b08cafc92c287981335801ffe81be43d0bc"},{"signature":"discovery_private.refresh(text, text)","name":"discovery_private.refresh","owner":"postgres","definition_sha256":"6c1c2c1b867af530c25ce51f77b27a2191ad7c372c81043a91a90e39a0f64eb9","body_sha256":"4fef5507d3def2979d183118e52eec4b2b92c8b9dc676e6fddf71669a63fdeaf"},{"signature":"discovery_private.refresh_binding()","name":"discovery_private.refresh_binding","owner":"postgres","definition_sha256":"c4a54360928c863cfa01d2191642ce60d9219131423fecc60f0bea43d119f7dd","body_sha256":"d71d94cfbaf5700962fd744ef6618e12fae45562bd0148a629e0a8f02f6640a3"},{"signature":"discovery_private.refresh_source()","name":"discovery_private.refresh_source","owner":"postgres","definition_sha256":"baed3e6c4f28a56be5e86e889011083d63481a616e81b0f83bd112d3120e6613","body_sha256":"c9add859daf4fbf9364c5c889f3ef76d31303dd015e16fe7f4ca973965a78972"},{"signature":"discovery_private.search(text, text, uuid, jsonb, integer, jsonb)","name":"discovery_private.search","owner":"postgres","definition_sha256":"c184ec53f1ac51103a23e143440313109f45dee051df5368d776c71c7804c55d","body_sha256":"8e614c25073d9c9cca88c3bf06bbb7bcedf0dc4422deb4027512070985b4a688"},{"signature":"discovery_private.space_key(text, text)","name":"discovery_private.space_key","owner":"postgres","definition_sha256":"e56e305ed276c47ea3207defc5295b86e72ae26782f608ccc5a0fba45fc771b7","body_sha256":"2fbe2c632b73c965c3c8249c7a96f15eeedc4a88d3db349d4944eab36c42779f"},{"signature":"discovery_private.sphere_point(text, text, double precision, double precision)","name":"discovery_private.sphere_point","owner":"postgres","definition_sha256":"e8c97fd9a3c2816558a99236f1188ae6e4582fb67475ec9db365322bd082e1a9","body_sha256":"a922acb402ece88c1288d4d58b4ce94330931508f0a4e7d4cfa03e9175403a84"},{"signature":"offer_location_private.attach_horse_location()","name":"offer_location_private.attach_horse_location","owner":"postgres","definition_sha256":"fb080cc265c4421df88ebe818d0204481ee74e8538b4b1c377ec84e1594000be","body_sha256":"1f3f01de0209fdc076eccb1773c1bf53aafaf28b49afb6664274d2be090f146d"},{"signature":"offer_location_private.bind_location(uuid, uuid, text, uuid, jsonb)","name":"offer_location_private.bind_location","owner":"postgres","definition_sha256":"96942ac8203f006a527e2b0ae45f4610dbad9b6caf2657035ff17a911d15b927","body_sha256":"0ca5b942bc22a6a57a5887a7030d9b5014469f1c248a3ba53eaa7cc36f41729f"},{"signature":"offer_location_private.horse_location_matches(horse_offers, jsonb)","name":"offer_location_private.horse_location_matches","owner":"postgres","definition_sha256":"30da64dbc2507f8a4292aeeac1ed6e0bff6fb308a8d60eec84270ef427a86f32","body_sha256":"15386be31b7f6197e09db463d0410f218c400df0791a331604ef339fee81874b"},{"signature":"offer_location_private.invalidate_horse_location()","name":"offer_location_private.invalidate_horse_location","owner":"postgres","definition_sha256":"a3337c5fe2236403fd63ef5192d2fdd204dde9dddc3a4b47db5eb4fa476c5346","body_sha256":"f3ec75ddca8c2c134fd5902b7f4a92865bbd63500dcfbe081946f29fc17bfc29"},{"signature":"offer_location_private.resolve_location(uuid, uuid, text, uuid, jsonb, jsonb)","name":"offer_location_private.resolve_location","owner":"postgres","definition_sha256":"e04ad5f9a96f89fae38f497d10f80294037f6d25d1376634731edefd719bb9f4","body_sha256":"109d279541392abc3d162ca05b14ce3eb05f85ab136d379e8e69f90fce0c4bd1"},{"signature":"public.complete_discovery_location_lookup_v1(uuid, jsonb)","name":"public.complete_discovery_location_lookup_v1","owner":"postgres","definition_sha256":"4f6f1f7437f43c51c2f74b534c282f7d891ebf9bafc865620674112fe26a3003","body_sha256":"6a7b83bcef43caa2edee42d703ca7cbcb244241d99f490c0b927369eba2abe54"},{"signature":"public.get_my_horse_offer_location_v1(uuid, uuid, uuid)","name":"public.get_my_horse_offer_location_v1","owner":"postgres","definition_sha256":"307b88c7c3773901146da9578426375580fac0e39c87d708a39e553d8d0267a6","body_sha256":"f4a358a58f298db36adaec8caa0e553c7a9c69971aae3930d753a3bb166857f8"},{"signature":"public.get_my_offer_location_binding_v1(uuid, uuid, text, uuid)","name":"public.get_my_offer_location_binding_v1","owner":"postgres","definition_sha256":"bb0ab140b38168fdf5e50603ca3cf53d7ac3c5bc4aa63d239205a9bb63aed84d","body_sha256":"113faf42384b62fa1b4c72b67dec4d007d1c33351b1a3b9e5317c9a1d5327cf7"},{"signature":"public.get_public_discovery_center_v1(uuid, text)","name":"public.get_public_discovery_center_v1","owner":"postgres","definition_sha256":"8119b2f099b3d1f7b84394ff13f6a72fb255c0c4b3f291104c2230996ec4f715","body_sha256":"01d761cade801578dbb63961a8ad7eb0268590e2e4845931c6381afc6519c30c"},{"signature":"public.prepare_my_horse_publication_with_location_v1(uuid, uuid, uuid, uuid, text, jsonb, jsonb, jsonb, jsonb, jsonb)","name":"public.prepare_my_horse_publication_with_location_v1","owner":"postgres","definition_sha256":"4710da383d7fd955da108e50fb4f3d28dd5b3f0043477b12c1b7f06778e44082","body_sha256":"d7952a9c1cf283191bab73498b0b4d3621f2e738bf8d52104c53ffe1483517a9"},{"signature":"public.reserve_discovery_location_lookup_v1(text, text, text)","name":"public.reserve_discovery_location_lookup_v1","owner":"postgres","definition_sha256":"522e21a3c8962be44b912782ee1649deaf94159fd0645552eaf4055cf5cdecff","body_sha256":"be64968d5a15499864c19948b49ad5de7965efa2e6f32ea2d5d99eb962da1048"},{"signature":"public.search_public_jobs_location_v1(text, uuid, jsonb, integer, jsonb)","name":"public.search_public_jobs_location_v1","owner":"postgres","definition_sha256":"ad29d0b5d81b14ab15b3f2001a27cb368f51b74dfadc8a97a1dac268718a9ead","body_sha256":"db711460a1671afcf5be24814014943833c371122a64b130b52c2d963fd6f2b2"},{"signature":"public.search_public_marketplace_location_v1(text, uuid, jsonb, integer, jsonb)","name":"public.search_public_marketplace_location_v1","owner":"postgres","definition_sha256":"d53a966a861445ebd7d2f4cd782a519047345db56f9bb404f138f07cac632e82","body_sha256":"0ffa716f764730376b6d1eef6023ac6dee46c5217f3cfd2fa68ea96ce82dd524"},{"signature":"public.search_public_services_location_v1(text, uuid, jsonb, integer, jsonb)","name":"public.search_public_services_location_v1","owner":"postgres","definition_sha256":"c7b5529459b827cc70735932deaea61f78ec8617239a5955c40fe2f0a46b7ac0","body_sha256":"511917720b67f5408bdb31dbe498260bbf4be158aa777551e6e654dbf25eb7fa"},{"signature":"public.select_discovery_location_center_v1(jsonb)","name":"public.select_discovery_location_center_v1","owner":"postgres","definition_sha256":"91ee7a2b32737bd2eff061f3779039b12e87e927ef9fc2228f89f09a08a5ffac","body_sha256":"752cf39e0cca2cda7d278e7104a94618a36d1c4655f0857e7b8eda26d7182fe8"}]'::jsonb) LOOP
 SELECT count(*),bool_and(encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex')=v_expected->>'definition_sha256'
  AND p.proowner=CASE WHEN v_expected->>'owner'='bootstrap' THEN 10 ELSE (SELECT oid FROM pg_roles WHERE rolname='postgres') END)
 INTO v_found,v_match FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')'=v_expected->>'signature';
 IF v_found<>1 OR v_match IS DISTINCT FROM true THEN RAISE EXCEPTION 'discovery_location_release_target_inventory_changed'; END IF;
END LOOP;
IF (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname IN('discovery_private','discovery_geo_private'))<>53 THEN RAISE EXCEPTION 'discovery_location_release_target_inventory_changed'; END IF;
FOR v_expected IN SELECT value FROM jsonb_array_elements('[{"relation":"horse_publication_private.commands","name":"attach_horse_offer_location","definition":"CREATE TRIGGER attach_horse_offer_location AFTER UPDATE OF state ON horse_publication_private.commands FOR EACH ROW WHEN (((new.state = ''published''::text) AND (old.state IS DISTINCT FROM new.state))) EXECUTE FUNCTION offer_location_private.attach_horse_location()","enabled":"O"},{"relation":"offer_location_private.horse_locations","name":"discovery_horse_binding","definition":"CREATE TRIGGER discovery_horse_binding AFTER INSERT OR DELETE OR UPDATE ON offer_location_private.horse_locations FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_binding(''horse_offer'', ''horse_offer_id'')","enabled":"O"},{"relation":"offer_location_private.job_locations","name":"discovery_job_binding","definition":"CREATE TRIGGER discovery_job_binding AFTER INSERT OR DELETE OR UPDATE ON offer_location_private.job_locations FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_binding(''job'', ''job_id'')","enabled":"O"},{"relation":"offer_location_private.listing_locations","name":"discovery_listing_binding","definition":"CREATE TRIGGER discovery_listing_binding AFTER INSERT OR DELETE OR UPDATE ON offer_location_private.listing_locations FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_binding(''listing'', ''listing_id'')","enabled":"O"},{"relation":"offer_location_private.service_locations","name":"discovery_service_binding","definition":"CREATE TRIGGER discovery_service_binding AFTER INSERT OR DELETE OR UPDATE ON offer_location_private.service_locations FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_binding(''service'', ''service_id'')","enabled":"O"},{"relation":"public.horse_offers","name":"invalidate_horse_offer_location","definition":"CREATE TRIGGER invalidate_horse_offer_location AFTER UPDATE OF market_country_code, horse_location_country_code, city, region, details, horse_lat, horse_lng, identity_id ON public.horse_offers FOR EACH ROW WHEN (((old.market_country_code IS DISTINCT FROM new.market_country_code) OR (old.horse_location_country_code IS DISTINCT FROM new.horse_location_country_code) OR (old.identity_id IS DISTINCT FROM new.identity_id) OR (old.city IS DISTINCT FROM new.city) OR (old.region IS DISTINCT FROM new.region) OR ((old.details #> ''{wanted,search_area}''::text[]) IS DISTINCT FROM (new.details #> ''{wanted,search_area}''::text[])) OR (old.horse_lat IS DISTINCT FROM new.horse_lat) OR (old.horse_lng IS DISTINCT FROM new.horse_lng))) EXECUTE FUNCTION offer_location_private.invalidate_horse_location()","enabled":"O"},{"relation":"public.horse_offers","name":"zz_discovery_horse_source","definition":"CREATE TRIGGER zz_discovery_horse_source AFTER INSERT OR DELETE OR UPDATE ON public.horse_offers FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_source(''horse_offer'')","enabled":"O"},{"relation":"public.jobs","name":"zz_discovery_job_source","definition":"CREATE TRIGGER zz_discovery_job_source AFTER INSERT OR DELETE OR UPDATE ON public.jobs FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_source(''job'')","enabled":"O"},{"relation":"public.listings","name":"zz_discovery_listing_source","definition":"CREATE TRIGGER zz_discovery_listing_source AFTER INSERT OR DELETE OR UPDATE ON public.listings FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_source(''listing'')","enabled":"O"},{"relation":"public.services","name":"zz_discovery_service_source","definition":"CREATE TRIGGER zz_discovery_service_source AFTER INSERT OR DELETE OR UPDATE ON public.services FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_source(''service'')","enabled":"O"}]'::jsonb) LOOP
 IF NOT EXISTS(SELECT 1 FROM pg_trigger t WHERE t.tgrelid=to_regclass(v_expected->>'relation')
  AND t.tgname=v_expected->>'name' AND t.tgenabled=(v_expected->>'enabled')::"char"
  AND pg_get_triggerdef(t.oid)=v_expected->>'definition') THEN RAISE EXCEPTION 'discovery_location_release_target_inventory_changed'; END IF;
END LOOP;
IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='offer_location_private.command_locations'::regclass
 AND conname='command_locations_offer_kind_check' AND convalidated
 AND pg_get_constraintdef(oid)='CHECK ((offer_kind = ANY (ARRAY[''listing''::text, ''service''::text, ''job''::text, ''horse_offer''::text])))') THEN RAISE EXCEPTION 'discovery_location_release_target_inventory_changed'; END IF;
IF (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='discovery_private' AND c.relkind IN('r','p','v','m','S','f'))<>7 THEN
 RAISE EXCEPTION 'discovery_location_release_target_inventory_changed'; END IF;
FOREACH v_role IN ARRAY ARRAY['anon','authenticated','service_role','selqiro_listing_contact_writer_v1'] LOOP
 IF has_schema_privilege(v_role,'discovery_private','USAGE') OR has_schema_privilege(v_role,'discovery_private','CREATE')
 OR has_schema_privilege(v_role,'discovery_geo_private','USAGE') OR has_schema_privilege(v_role,'discovery_geo_private','CREATE') THEN
 RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
END LOOP;
FOR v_item IN SELECT to_jsonb(x) FROM unnest(ARRAY['discovery_private.centers','discovery_private.countries','discovery_private.country_aliases','discovery_private.installation','discovery_private.lookup_admission','discovery_private.lookup_cache','discovery_private.offers','offer_location_private.horse_attempt_locations','offer_location_private.horse_locations']) x LOOP
 v_oid:=to_regclass(v_item#>>'{}');
 IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=v_oid AND relowner=(SELECT oid FROM pg_roles WHERE rolname='postgres')
 AND relkind='r' AND relrowsecurity AND NOT relforcerowsecurity)
 OR EXISTS(SELECT 1 FROM pg_policy WHERE polrelid=v_oid)
 OR EXISTS(SELECT 1 FROM pg_attribute WHERE attrelid=v_oid AND attacl IS NOT NULL AND cardinality(attacl)>0)
 OR EXISTS(SELECT 1 FROM pg_class c CROSS JOIN LATERAL aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a
  WHERE c.oid=v_oid AND (a.grantee<>c.relowner OR a.grantor<>c.relowner)) THEN
 RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
 FOREACH v_role IN ARRAY ARRAY['anon','authenticated','service_role','selqiro_listing_contact_writer_v1'] LOOP
  IF has_table_privilege(v_role,v_oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') THEN
   RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
 END LOOP;
END LOOP;
v_oid:=to_regprocedure('discovery_private.admit()');
IF has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('selqiro_listing_contact_writer_v1',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY['postgres']) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
v_oid:=to_regprocedure('discovery_private.card(text, text)');
IF has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('selqiro_listing_contact_writer_v1',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY['postgres']) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
v_oid:=to_regprocedure('discovery_private.country_box(text, text)');
IF has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('selqiro_listing_contact_writer_v1',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY['postgres']) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
v_oid:=to_regprocedure('discovery_private.country_code(text)');
IF has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('selqiro_listing_contact_writer_v1',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY['postgres']) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
v_oid:=to_regprocedure('discovery_private.eligible(text, text, jsonb, uuid)');
IF has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('selqiro_listing_contact_writer_v1',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY['postgres']) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
v_oid:=to_regprocedure('discovery_private.filters(text, jsonb)');
IF has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('selqiro_listing_contact_writer_v1',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY['postgres']) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
v_oid:=to_regprocedure('discovery_private.metres(double precision)');
IF has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('selqiro_listing_contact_writer_v1',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY['postgres']) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
v_oid:=to_regprocedure('discovery_private.refresh(text, text)');
IF has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('selqiro_listing_contact_writer_v1',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY['postgres']) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
v_oid:=to_regprocedure('discovery_private.refresh_binding()');
IF has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('selqiro_listing_contact_writer_v1',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY['postgres']) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
v_oid:=to_regprocedure('discovery_private.refresh_source()');
IF has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('selqiro_listing_contact_writer_v1',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY['postgres']) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
v_oid:=to_regprocedure('discovery_private.search(text, text, uuid, jsonb, integer, jsonb)');
IF has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('selqiro_listing_contact_writer_v1',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY['postgres']) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
v_oid:=to_regprocedure('discovery_private.space_key(text, text)');
IF has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('selqiro_listing_contact_writer_v1',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY['postgres']) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
v_oid:=to_regprocedure('discovery_private.sphere_point(text, text, double precision, double precision)');
IF has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('selqiro_listing_contact_writer_v1',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY['postgres']) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
v_oid:=to_regprocedure('offer_location_private.attach_horse_location()');
IF has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('selqiro_listing_contact_writer_v1',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY['postgres']) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
v_oid:=to_regprocedure('offer_location_private.horse_location_matches(horse_offers, jsonb)');
IF has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('selqiro_listing_contact_writer_v1',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY['postgres']) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
v_oid:=to_regprocedure('offer_location_private.invalidate_horse_location()');
IF has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('selqiro_listing_contact_writer_v1',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY['postgres']) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
v_oid:=to_regprocedure('public.complete_discovery_location_lookup_v1(uuid, jsonb)');
IF has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM true THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('selqiro_listing_contact_writer_v1',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY['postgres','service_role']) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
v_oid:=to_regprocedure('public.get_my_horse_offer_location_v1(uuid, uuid, uuid)');
IF has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM true THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('selqiro_listing_contact_writer_v1',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY['postgres','authenticated']) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
v_oid:=to_regprocedure('public.get_public_discovery_center_v1(uuid, text)');
IF has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM true THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM true THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM true THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('selqiro_listing_contact_writer_v1',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY['postgres','anon','authenticated','service_role']) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
v_oid:=to_regprocedure('public.prepare_my_horse_publication_with_location_v1(uuid, uuid, uuid, uuid, text, jsonb, jsonb, jsonb, jsonb, jsonb)');
IF has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM true THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('selqiro_listing_contact_writer_v1',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY['postgres','authenticated']) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
v_oid:=to_regprocedure('public.reserve_discovery_location_lookup_v1(text, text, text)');
IF has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM true THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('selqiro_listing_contact_writer_v1',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY['postgres','service_role']) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
v_oid:=to_regprocedure('public.search_public_jobs_location_v1(text, uuid, jsonb, integer, jsonb)');
IF has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM true THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM true THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('selqiro_listing_contact_writer_v1',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY['postgres','anon','authenticated']) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
v_oid:=to_regprocedure('public.search_public_marketplace_location_v1(text, uuid, jsonb, integer, jsonb)');
IF has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM true THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM true THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('selqiro_listing_contact_writer_v1',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY['postgres','anon','authenticated']) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
v_oid:=to_regprocedure('public.search_public_services_location_v1(text, uuid, jsonb, integer, jsonb)');
IF has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM true THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM true THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('selqiro_listing_contact_writer_v1',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY['postgres','anon','authenticated']) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
v_oid:=to_regprocedure('public.select_discovery_location_center_v1(jsonb)');
IF has_function_privilege('anon',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('authenticated',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('service_role',v_oid,'EXECUTE') IS DISTINCT FROM true THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF has_function_privilege('selqiro_listing_contact_writer_v1',v_oid,'EXECUTE') IS DISTINCT FROM false THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=v_oid AND (a.grantee=0 OR pg_get_userbyid(a.grantee)<>ALL(ARRAY['postgres','service_role']) OR a.grantor<>p.proowner OR a.privilege_type<>'EXECUTE' OR (a.grantee<>p.proowner AND a.is_grantable))) THEN RAISE EXCEPTION 'discovery_location_release_private_access_changed'; END IF;
SELECT jsonb_build_object(
 'types',(SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.oid),'[]'::jsonb) FROM pg_type t JOIN pg_namespace n ON n.oid=t.typnamespace WHERE n.nspname='discovery_geo_private'),
 'operators',(SELECT coalesce(jsonb_agg(to_jsonb(o) ORDER BY o.oid),'[]'::jsonb) FROM pg_operator o JOIN pg_namespace n ON n.oid=o.oprnamespace WHERE n.nspname='discovery_geo_private'),
 'classes',(SELECT coalesce(jsonb_agg(to_jsonb(o) ORDER BY o.oid),'[]'::jsonb) FROM pg_opclass o JOIN pg_namespace n ON n.oid=o.opcnamespace WHERE n.nspname='discovery_geo_private'),
 'families',(SELECT coalesce(jsonb_agg(to_jsonb(o) ORDER BY o.oid),'[]'::jsonb) FROM pg_opfamily o JOIN pg_namespace n ON n.oid=o.opfnamespace WHERE n.nspname='discovery_geo_private'),
 'amops',(SELECT coalesce(jsonb_agg(to_jsonb(o) ORDER BY o.oid),'[]'::jsonb) FROM pg_amop o JOIN pg_opfamily f ON f.oid=o.amopfamily JOIN pg_namespace n ON n.oid=f.opfnamespace WHERE n.nspname='discovery_geo_private'),
 'amprocs',(SELECT coalesce(jsonb_agg(to_jsonb(o) ORDER BY o.oid),'[]'::jsonb) FROM pg_amproc o JOIN pg_opfamily f ON f.oid=o.amprocfamily JOIN pg_namespace n ON n.oid=f.opfnamespace WHERE n.nspname='discovery_geo_private'),
 'members',(SELECT coalesce(jsonb_agg(to_jsonb(d) ORDER BY d.classid,d.objid,d.objsubid),'[]'::jsonb) FROM pg_depend d JOIN pg_extension e ON e.oid=d.refobjid AND d.refclassid='pg_extension'::regclass WHERE e.extname='cube' AND d.deptype='e')
) INTO v_aux;
v_target:=encode(sha256(convert_to(jsonb_build_object('catalog',v_catalog,'cube_auxiliary',v_aux,'cube_installation',v_cube_context)::text,'UTF8')),'hex');
IF v_authority_hash<>current_setting('selqiro.discovery_prior_authority') THEN
 RAISE EXCEPTION 'discovery_location_release_authority_changed'; END IF;
INSERT INTO discovery_private.installation(singleton,release_fingerprint,authority_fingerprint,target_fingerprint)
 VALUES(true,'e1612dade0a5bf7a99ce2f725faa9e2fb130beea1163b5999198db91445d5167',v_authority_hash,v_target);
v_state:='after';
PERFORM set_config('selqiro.discovery_release_receipt',jsonb_build_object(
 'format','selqiro-discovery-location-v1','stage','apply','state',v_state,'recognized',true,'read_only',false,
 'context_verified',true,'authority_verified',true,'base_fingerprint','e1612dade0a5bf7a99ce2f725faa9e2fb130beea1163b5999198db91445d5167',
 'target_fingerprint',v_target,'authority_fingerprint',v_authority_hash,
 'account_rows_read',false,'account_rows_exported',false,'offer_rows_read',true,'offer_rows_exported',false,
 'apply_committed',true,'run_nonce',current_setting('selqiro.discovery_query_nonce'),
 'provider_managed_defaults','unchanged','cube_version','1.5','bootstrap_limit',10000,
 'visibility_contract','retained','cube_installation',v_cube_context)::text,true);
END $after$;
SELECT current_setting('selqiro.discovery_release_receipt')::jsonb AS result;
COMMIT;
