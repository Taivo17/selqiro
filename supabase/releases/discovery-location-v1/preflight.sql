BEGIN READ ONLY;
SET LOCAL search_path=pg_catalog,public,extensions,pg_temp;
SET LOCAL lock_timeout='2s';
SET LOCAL statement_timeout='25s';
SET LOCAL transaction_timeout='30s';
SET LOCAL idle_in_transaction_session_timeout='30s';
SET LOCAL selqiro.discovery_query_nonce='__SELQIRO_QUERY_NONCE__';
DO $guard$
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
IF to_regnamespace('discovery_private') IS NULL AND to_regnamespace('discovery_geo_private') IS NULL THEN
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
v_state:='before';
ELSE
IF to_regclass('discovery_private.installation') IS NULL THEN RAISE EXCEPTION 'discovery_location_release_partial_installation'; END IF;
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
SELECT * INTO v_install FROM discovery_private.installation WHERE singleton;
IF NOT FOUND OR (SELECT count(*) FROM discovery_private.installation)<>1
 OR v_install.release_fingerprint<>'e1612dade0a5bf7a99ce2f725faa9e2fb130beea1163b5999198db91445d5167' THEN RAISE EXCEPTION 'discovery_location_release_installation_receipt_changed'; END IF;
IF v_authority_hash<>v_install.authority_fingerprint THEN RAISE EXCEPTION 'discovery_location_release_authority_changed'; END IF;
IF v_target<>v_install.target_fingerprint THEN RAISE EXCEPTION 'discovery_location_release_after_catalog_changed'; END IF;
v_state:='after';
END IF;
PERFORM set_config('selqiro.discovery_release_receipt',jsonb_build_object(
 'format','selqiro-discovery-location-v1','stage','preflight','state',v_state,'recognized',true,'read_only',true,
 'context_verified',true,'authority_verified',true,'base_fingerprint','e1612dade0a5bf7a99ce2f725faa9e2fb130beea1163b5999198db91445d5167',
 'target_fingerprint',v_target,'authority_fingerprint',v_authority_hash,
 'account_rows_read',false,'account_rows_exported',false,'offer_rows_read',v_state='before','offer_rows_exported',false,
 'apply_committed',false,'run_nonce',current_setting('selqiro.discovery_query_nonce'),
 'provider_managed_defaults','unchanged','cube_version','1.5','bootstrap_limit',10000,
 'visibility_contract','retained','cube_installation',v_cube_context)::text,true);
END $guard$;
SELECT current_setting('selqiro.discovery_release_receipt')::jsonb AS result;
COMMIT;
