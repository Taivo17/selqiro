-- Exactly one additive mutation transaction; acknowledgement only after COMMIT.
BEGIN ISOLATION LEVEL READ COMMITTED;
SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL statement_timeout='20s';
SET LOCAL lock_timeout='3s';
SET LOCAL idle_in_transaction_session_timeout='25s';
DO $listing_edit_authority$
BEGIN
 IF current_user<>'postgres' OR current_setting('server_version_num')::integer<>170006
  OR NOT has_schema_privilege('public','CREATE') OR NOT has_schema_privilege('offer_location_private','CREATE') THEN
  RAISE EXCEPTION 'LISTING_DETAILS_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501'; END IF;
END;
$listing_edit_authority$;
DO $listing_edit_baseline$
DECLARE observed jsonb;
BEGIN
 SELECT q.result INTO observed FROM (
-- Exact accepted 8ff6207 database prerequisites; only the five new
-- function names are projected out and checked separately by the new contract.
WITH retained_base AS MATERIALIZED (
-- Bounded metadata only. Source-derived listing/service pins and the
-- accepted job/profile/address contracts are verified independently of user rows.
WITH profile_base AS MATERIALIZED (
-- Metadata only. Existing bodies/ACLs remain pinned; only the two new,
-- separately pinned invalidation triggers are excluded from retained scopes.
WITH prior AS MATERIALIZED (
-- Metadata only. Both already accepted contracts remain byte-for-byte pinned.
WITH legacy AS MATERIALIZED (
-- Exact accepted catalog scope, excluding only this release’s separately pinned trigger.
WITH requested_relations(name) AS (VALUES
('public.profiles'),
('public.identities'),
('public.identity_profiles'),
('public.business_accounts'),
('public.business_members'),
('account_lifecycle_private.account_states')
), requested_functions(signature,name,argument_types,required) AS (VALUES
('auth.uid()','auth.uid',ARRAY[]::text[],true),
('profile_editor_private.touch_revision()','profile_editor_private.touch_revision',ARRAY[]::text[],true),
('profile_editor_private.lock_owner(uuid,uuid)','profile_editor_private.lock_owner',ARRAY['uuid','uuid']::text[],true),
('profile_editor_private.snapshot(uuid,public.identities,public.identity_profiles)','profile_editor_private.snapshot',ARRAY['uuid','public.identities','public.identity_profiles']::text[],true),
('public.get_my_profile_editor_v1(uuid,uuid)','public.get_my_profile_editor_v1',ARRAY['uuid','uuid']::text[],true),
('public.save_my_profile_editor_v1(uuid,uuid,uuid,jsonb)','public.save_my_profile_editor_v1',ARRAY['uuid','uuid','uuid','jsonb']::text[],true),
('account_lifecycle_private.account_is_available(uuid)','account_lifecycle_private.account_is_available',ARRAY['uuid']::text[],true),
('public.get_my_active_identity_profile_details()','public.get_my_active_identity_profile_details',ARRAY[]::text[],false),
('public.update_my_active_identity_location(text,text,double precision,double precision)','public.update_my_active_identity_location',ARRAY['text','text','double precision','double precision']::text[],false),
('public.save_my_active_identity_profile(text,text,text,text,text,text)','public.save_my_active_identity_profile',ARRAY['text','text','text','text','text','text']::text[],false),
('public.get_store_by_slug(text)','public.get_store_by_slug',ARRAY['text']::text[],true)
), relation_requests AS MATERIALIZED (
 SELECT r.name,n.oid schema_oid,c.oid relation_oid,c.relkind,
 n.oid IS NOT NULL schema_present,
 CASE WHEN n.oid IS NULL THEN false ELSE has_schema_privilege(current_user,n.oid,'USAGE') END schema_usage
 FROM requested_relations r LEFT JOIN pg_namespace n ON n.nspname=split_part(r.name,'.',1)
 LEFT JOIN pg_class c ON c.relnamespace=n.oid AND c.relname=split_part(r.name,'.',2)
), scoped_relations AS MATERIALIZED (
 SELECT r.name,c.* FROM relation_requests r JOIN pg_class c ON c.oid=r.relation_oid
 WHERE c.relkind IN ('r','p')
), scoped_columns AS MATERIALIZED (
 SELECT r.name relation_name,a.*,d.adbin,d.adrelid FROM scoped_relations r
 JOIN pg_attribute a ON a.attrelid=r.oid AND a.attnum>0 AND NOT a.attisdropped
 LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
), fixed_functions AS MATERIALIZED (
 SELECT p.oid,r.signature FROM requested_functions r
 JOIN pg_namespace n ON n.nspname=split_part(r.name,'.',1)
 JOIN pg_proc p ON p.pronamespace=n.oid AND p.proname=split_part(r.name,'.',2) AND p.prokind='f'
 WHERE ARRAY(SELECT format_type(t,NULL) FROM unnest(p.proargtypes::oid[]) WITH ORDINALITY a(t,k) ORDER BY k)=r.argument_types
), function_requests AS MATERIALIZED (
 SELECT r.signature,r.required,EXISTS(SELECT 1 FROM fixed_functions f WHERE f.signature=r.signature) present,
 (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname||'.'||p.proname=r.name AND p.prokind='f') overloads FROM requested_functions r
), scoped_triggers AS MATERIALIZED (
 SELECT t.* FROM pg_trigger t WHERE t.tgrelid IN (SELECT oid FROM scoped_relations) AND NOT t.tgisinternal AND NOT (t.tgname='profile_location_text_changed_v1' AND t.tgrelid=to_regclass('public.identity_profiles')) AND NOT (t.tgname='business_address_text_changed_v1' AND t.tgrelid=to_regclass('public.identity_profiles'))
), function_scope AS MATERIALIZED (
 SELECT oid FROM fixed_functions UNION SELECT tgfoid FROM scoped_triggers
), roles AS MATERIALIZED (
 SELECT oid,rolname,rolsuper,rolbypassrls,rolinherit,rolcanlogin FROM pg_roles
 WHERE rolname IN ('anon','authenticated','service_role')
), requested_extensions(name) AS (VALUES
('postgis'),('pg_trgm'),('unaccent')
), scoped_extensions AS MATERIALIZED (
 SELECT e.* FROM pg_extension e JOIN requested_extensions r ON r.name=e.extname
), scoped_schemas AS MATERIALIZED (
 SELECT n.* FROM pg_namespace n WHERE n.oid IN (SELECT schema_oid FROM relation_requests)
 OR n.oid IN (SELECT p.pronamespace FROM pg_proc p JOIN function_scope f ON f.oid=p.oid)
 OR n.oid IN (SELECT extnamespace FROM scoped_extensions)
), scoped_policies AS MATERIALIZED (
 SELECT p.*,r.name relation_name FROM pg_policy p JOIN scoped_relations r ON r.oid=p.polrelid
), scoped_defaults AS MATERIALIZED (
 SELECT a.*,CASE WHEN a.defaclnamespace=0 THEN '*' ELSE n.nspname::text END schema_name
 FROM pg_default_acl a JOIN pg_roles o ON o.oid=a.defaclrole AND o.rolname='postgres'
 LEFT JOIN pg_namespace n ON n.oid=a.defaclnamespace
 WHERE a.defaclobjtype IN ('r','S','f','T','n') AND (a.defaclnamespace=0 OR n.nspname IN ('public','profile_editor_private','account_lifecycle_private'))
), scoped_extension_types AS MATERIALIZED (
 SELECT t.*,e.extname,n.nspname FROM pg_type t JOIN pg_namespace n ON n.oid=t.typnamespace
 JOIN pg_depend d ON d.classid='pg_type'::regclass AND d.objid=t.oid AND d.refclassid='pg_extension'::regclass AND d.deptype='e'
 JOIN scoped_extensions e ON e.oid=d.refobjid AND e.extname='postgis'
 WHERE t.typname IN ('geometry','geography')
), requested_auth_columns(name) AS (VALUES
('id'),('created_at'),('deleted_at'),('banned_until')
)
, schemas_raw AS MATERIALIZED (SELECT n.nspname sort_key,jsonb_build_object('name',n.nspname,'owner',pg_get_userbyid(n.nspowner),'observer_usage',has_schema_privilege(current_user,n.oid,'USAGE'),'acl_sha256',encode(sha256(convert_to((coalesce(n.nspacl,acldefault('n',n.nspowner)))::text,'UTF8')),'hex')) facts FROM scoped_schemas n)
, schemas_bounded AS MATERIALIZED (SELECT sort_key,facts FROM schemas_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 16)
, roles_raw AS MATERIALIZED (SELECT rolname sort_key,jsonb_build_object('name',rolname,'superuser',rolsuper,'bypass_rls',rolbypassrls,'inherit',rolinherit,'can_login',rolcanlogin) facts FROM roles)
, roles_bounded AS MATERIALIZED (SELECT sort_key,facts FROM roles_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 3)
, relations_raw AS MATERIALIZED (SELECT r.name sort_key,jsonb_build_object('name',r.name,'kind',r.relkind,'owner',pg_get_userbyid(r.relowner),'rls',r.relrowsecurity,'force_rls',r.relforcerowsecurity,'observer_select',has_table_privilege(current_user,r.oid,'SELECT'),'acl_sha256',encode(sha256(convert_to((coalesce(r.relacl,acldefault('r',r.relowner)))::text,'UTF8')),'hex')) facts FROM scoped_relations r)
, relations_bounded AS MATERIALIZED (SELECT sort_key,facts FROM relations_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 6)
, columns_raw AS MATERIALIZED (SELECT a.relation_name||':'||lpad(a.attnum::text,5,'0') sort_key,jsonb_build_object('relation',a.relation_name,'name',a.attname,'position',a.attnum,'type',format_type(a.atttypid,a.atttypmod),'not_null',a.attnotnull,'identity',a.attidentity,'generated',a.attgenerated,'default_sha256',CASE WHEN pg_get_expr(a.adbin,a.adrelid) IS NULL THEN NULL ELSE encode(sha256(convert_to((pg_get_expr(a.adbin,a.adrelid))::text,'UTF8')),'hex') END,'acl_sha256',CASE WHEN a.attacl IS NULL THEN NULL ELSE encode(sha256(convert_to((a.attacl)::text,'UTF8')),'hex') END) facts FROM scoped_columns a)
, columns_bounded AS MATERIALIZED (SELECT sort_key,facts FROM columns_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 320)
, constraints_raw AS MATERIALIZED (SELECT r.name||':'||c.conname sort_key,jsonb_build_object(
 'relation',r.name,'name',c.conname,'kind',c.contype,'validated',c.convalidated,'deferrable',c.condeferrable,'initially_deferred',c.condeferred,
 'columns',(SELECT coalesce(jsonb_agg(a.attname ORDER BY k),'[]'::jsonb) FROM unnest(c.conkey) WITH ORDINALITY x(attnum,k) JOIN pg_attribute a ON a.attrelid=c.conrelid AND a.attnum=x.attnum),
 'referenced_relation',CASE WHEN c.confrelid=0 THEN NULL ELSE rn.nspname||'.'||rc.relname END,
 'referenced_columns',(SELECT coalesce(jsonb_agg(a.attname ORDER BY k),'[]'::jsonb) FROM unnest(c.confkey) WITH ORDINALITY x(attnum,k) JOIN pg_attribute a ON a.attrelid=c.confrelid AND a.attnum=x.attnum),
 'definition_sha256',encode(sha256(convert_to((pg_get_constraintdef(c.oid,true))::text,'UTF8')),'hex')) facts
 FROM scoped_relations r JOIN pg_constraint c ON c.conrelid=r.oid
 LEFT JOIN pg_class rc ON rc.oid=c.confrelid LEFT JOIN pg_namespace rn ON rn.oid=rc.relnamespace)
, constraints_bounded AS MATERIALIZED (SELECT sort_key,facts FROM constraints_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 128)
, indexes_raw AS MATERIALIZED (SELECT r.name||':'||ci.relname sort_key,jsonb_build_object(
 'relation',r.name,'name',ci.relname,'method',am.amname,'unique',i.indisunique,'primary',i.indisprimary,'valid',i.indisvalid,'ready',i.indisready,
 'key_columns',(SELECT coalesce(jsonb_agg(CASE WHEN x.attnum=0 THEN '[expression]' ELSE a.attname::text END ORDER BY k),'[]'::jsonb)
 FROM unnest(i.indkey::smallint[]) WITH ORDINALITY x(attnum,k) LEFT JOIN pg_attribute a ON a.attrelid=i.indrelid AND a.attnum=x.attnum WHERE k<=i.indnkeyatts),
 'has_expressions',i.indexprs IS NOT NULL,'partial',i.indpred IS NOT NULL,
 'definition_sha256',encode(sha256(convert_to((pg_get_indexdef(i.indexrelid))::text,'UTF8')),'hex')) facts FROM scoped_relations r
 JOIN pg_index i ON i.indrelid=r.oid JOIN pg_class ci ON ci.oid=i.indexrelid JOIN pg_am am ON am.oid=ci.relam)
, indexes_bounded AS MATERIALIZED (SELECT sort_key,facts FROM indexes_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 128)
, triggers_raw AS MATERIALIZED (SELECT r.name||':'||t.tgname sort_key,jsonb_build_object('relation',r.name,'name',t.tgname,'enabled',t.tgenabled,'event_mask',t.tgtype,'function',n.nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')','argument_count',t.tgnargs,'arguments_sha256',encode(sha256(t.tgargs),'hex'),'when_sha256',CASE WHEN t.tgqual::text IS NULL THEN NULL ELSE encode(sha256(convert_to((t.tgqual::text)::text,'UTF8')),'hex') END,'definition_sha256',encode(sha256(convert_to((pg_get_triggerdef(t.oid))::text,'UTF8')),'hex')) facts FROM scoped_triggers t JOIN scoped_relations r ON r.oid=t.tgrelid JOIN pg_proc p ON p.oid=t.tgfoid JOIN pg_namespace n ON n.oid=p.pronamespace)
, triggers_bounded AS MATERIALIZED (SELECT sort_key,facts FROM triggers_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 48)
, policies_raw AS MATERIALIZED (SELECT p.relation_name||':'||p.polname sort_key,jsonb_build_object('relation',p.relation_name,'name',p.polname,'command',p.polcmd,'permissive',p.polpermissive,'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY x) FROM unnest(p.polroles) x),'using_sha256',CASE WHEN pg_get_expr(p.polqual,p.polrelid) IS NULL THEN NULL ELSE encode(sha256(convert_to((pg_get_expr(p.polqual,p.polrelid))::text,'UTF8')),'hex') END,'check_sha256',CASE WHEN pg_get_expr(p.polwithcheck,p.polrelid) IS NULL THEN NULL ELSE encode(sha256(convert_to((pg_get_expr(p.polwithcheck,p.polrelid))::text,'UTF8')),'hex') END) facts FROM scoped_policies p)
, policies_bounded AS MATERIALIZED (SELECT sort_key,facts FROM policies_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 128)
, policy_dependencies_raw AS MATERIALIZED (SELECT DISTINCT s.relation_name||':'||s.polname||':'||n.nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')' sort_key,jsonb_build_object('policy',s.relation_name||':'||s.polname,'function',n.nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')','dependency_type',d.deptype) facts FROM scoped_policies s JOIN pg_depend d ON d.classid='pg_policy'::regclass AND d.objid=s.oid AND d.refclassid='pg_proc'::regclass JOIN pg_proc p ON p.oid=d.refobjid JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname NOT IN ('pg_catalog','information_schema'))
, policy_dependencies_bounded AS MATERIALIZED (SELECT sort_key,facts FROM policy_dependencies_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 128)
, functions_raw AS MATERIALIZED (SELECT n.nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')' sort_key,jsonb_build_object('signature',n.nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')','name',n.nspname||'.'||p.proname,'origins',to_jsonb(array_remove(ARRAY[CASE WHEN EXISTS(SELECT 1 FROM fixed_functions f WHERE f.oid=p.oid) THEN 'fixed' END,CASE WHEN EXISTS(SELECT 1 FROM scoped_triggers t WHERE t.tgfoid=p.oid) THEN 'trigger' END],NULL)),'kind',p.prokind,'owner',pg_get_userbyid(p.proowner),'language',l.lanname,'result_type',format_type(p.prorettype,NULL),'argument_types',(SELECT coalesce(jsonb_agg(format_type(t,NULL) ORDER BY k),'[]'::jsonb) FROM unnest(p.proargtypes::oid[]) WITH ORDINALITY a(t,k)),'definer',p.prosecdef,'volatility',p.provolatile,'parallel',p.proparallel,'strict',p.proisstrict,'leakproof',p.proleakproof,'returns_set',p.proretset,'body_bytes',octet_length(convert_to(p.prosrc,'UTF8')),'body_sha256',encode(sha256(convert_to((p.prosrc)::text,'UTF8')),'hex'),'definition_sha256',encode(sha256(convert_to((pg_get_functiondef(p.oid))::text,'UTF8')),'hex'),'config_sha256',CASE WHEN p.proconfig IS NULL THEN NULL ELSE encode(sha256(convert_to((p.proconfig)::text,'UTF8')),'hex') END,'default_arguments_sha256',CASE WHEN pg_get_expr(p.proargdefaults,0) IS NULL THEN NULL ELSE encode(sha256(convert_to((pg_get_expr(p.proargdefaults,0))::text,'UTF8')),'hex') END,'acl_sha256',encode(sha256(convert_to((coalesce(p.proacl,acldefault('f',p.proowner)))::text,'UTF8')),'hex')) facts FROM function_scope f JOIN pg_proc p ON p.oid=f.oid JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang)
, functions_bounded AS MATERIALIZED (SELECT sort_key,facts FROM functions_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 64)
, grants_raw AS MATERIALIZED (SELECT g.object_kind||g.object_name||g.grantor||g.grantee||g.privilege sort_key,to_jsonb(g) facts FROM (
 SELECT 'schema'::text object_kind,n.nspname::text object_name,pg_get_userbyid(a.grantor) grantor,
 CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END grantee,a.privilege_type privilege,a.is_grantable grantable
 FROM scoped_schemas n CROSS JOIN LATERAL aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) a
 UNION ALL SELECT 'relation',r.name,pg_get_userbyid(a.grantor),
 CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,a.privilege_type,a.is_grantable
 FROM scoped_relations r CROSS JOIN LATERAL aclexplode(coalesce(r.relacl,acldefault('r',r.relowner))) a
 UNION ALL SELECT 'column',c.relation_name||'.'||c.attname,pg_get_userbyid(a.grantor),
 CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,a.privilege_type,a.is_grantable
 FROM scoped_columns c CROSS JOIN LATERAL aclexplode(c.attacl) a
 UNION ALL SELECT 'function',n.nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',pg_get_userbyid(a.grantor),
 CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,a.privilege_type,a.is_grantable
 FROM function_scope f JOIN pg_proc p ON p.oid=f.oid JOIN pg_namespace n ON n.oid=p.pronamespace
 CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
 ) g)
, grants_bounded AS MATERIALIZED (SELECT sort_key,facts FROM grants_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 2048)
, effective_privileges_raw AS MATERIALIZED (SELECT g.object_kind||g.object_name||g.role sort_key,to_jsonb(g) facts FROM (
 SELECT 'schema'::text object_kind,n.nspname::text object_name,a.rolname role,
 NULL::boolean can_select,NULL::boolean can_insert,NULL::boolean can_update,NULL::boolean can_delete,NULL::boolean can_execute,
 has_schema_privilege(a.oid,n.oid,'USAGE') can_usage,has_schema_privilege(a.oid,n.oid,'CREATE') can_create FROM scoped_schemas n CROSS JOIN roles a
 UNION ALL SELECT 'relation',r.name,a.rolname,
 has_table_privilege(a.oid,r.oid,'SELECT'),has_table_privilege(a.oid,r.oid,'INSERT'),
 has_table_privilege(a.oid,r.oid,'UPDATE'),has_table_privilege(a.oid,r.oid,'DELETE'),NULL::boolean,NULL::boolean,NULL::boolean
 FROM scoped_relations r CROSS JOIN roles a
 UNION ALL SELECT 'column',c.relation_name||'.'||c.attname,a.rolname,
 has_column_privilege(a.oid,c.attrelid,c.attnum,'SELECT'),has_column_privilege(a.oid,c.attrelid,c.attnum,'INSERT'),
 has_column_privilege(a.oid,c.attrelid,c.attnum,'UPDATE'),NULL::boolean,NULL::boolean,NULL::boolean,NULL::boolean
 FROM scoped_columns c CROSS JOIN roles a
 UNION ALL SELECT 'function',n.nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',a.rolname,NULL::boolean,NULL::boolean,NULL::boolean,NULL::boolean,
 has_function_privilege(a.oid,p.oid,'EXECUTE'),NULL::boolean,NULL::boolean
 FROM function_scope f JOIN pg_proc p ON p.oid=f.oid JOIN pg_namespace n ON n.oid=p.pronamespace CROSS JOIN roles a
 ) g)
, effective_privileges_bounded AS MATERIALIZED (SELECT sort_key,facts FROM effective_privileges_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 1536)
, default_acls_raw AS MATERIALIZED (SELECT d.schema_name||':'||d.defaclobjtype::text sort_key,jsonb_build_object('owner','postgres','schema',d.schema_name,'object_kind',d.defaclobjtype,'acl_sha256',encode(sha256(convert_to((d.defaclacl)::text,'UTF8')),'hex')) facts FROM scoped_defaults d)
, default_acls_bounded AS MATERIALIZED (SELECT sort_key,facts FROM default_acls_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 20)
, default_acl_grants_raw AS MATERIALIZED (SELECT d.schema_name||':'||d.defaclobjtype::text||':'||a.grantor||':'||a.grantee||':'||a.privilege_type sort_key,jsonb_build_object('owner','postgres','schema',d.schema_name,'object_kind',d.defaclobjtype,'grantor',pg_get_userbyid(a.grantor),'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'privilege',a.privilege_type,'grantable',a.is_grantable) facts FROM scoped_defaults d CROSS JOIN LATERAL aclexplode(d.defaclacl) a)
, default_acl_grants_bounded AS MATERIALIZED (SELECT sort_key,facts FROM default_acl_grants_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 128)
, auth_columns_raw AS MATERIALIZED (SELECT r.name sort_key,jsonb_build_object('name',r.name,'present',a.attname IS NOT NULL,'type',CASE WHEN a.attname IS NULL THEN NULL ELSE format_type(a.atttypid,a.atttypmod) END,'not_null',a.attnotnull) facts FROM requested_auth_columns r LEFT JOIN pg_namespace n ON n.nspname='auth' LEFT JOIN pg_class c ON c.relnamespace=n.oid AND c.relname='users' AND c.relkind IN ('r','p') LEFT JOIN pg_attribute a ON a.attrelid=c.oid AND a.attname=r.name AND a.attnum>0 AND NOT a.attisdropped)
, auth_columns_bounded AS MATERIALIZED (SELECT sort_key,facts FROM auth_columns_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 4)
, extensions_raw AS MATERIALIZED (SELECT r.name sort_key,jsonb_build_object('name',r.name,'available',a.name IS NOT NULL,'default_version',a.default_version,'installed',e.oid IS NOT NULL,'installed_version',e.extversion,'schema',n.nspname,'owner',CASE WHEN e.oid IS NULL THEN NULL ELSE pg_get_userbyid(e.extowner) END,'relocatable',e.extrelocatable) facts FROM requested_extensions r LEFT JOIN pg_available_extensions a ON a.name=r.name LEFT JOIN scoped_extensions e ON e.extname=r.name LEFT JOIN pg_namespace n ON n.oid=e.extnamespace)
, extensions_bounded AS MATERIALIZED (SELECT sort_key,facts FROM extensions_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 3)
, extension_types_raw AS MATERIALIZED (SELECT t.nspname||'.'||t.typname sort_key,jsonb_build_object('name',t.nspname||'.'||t.typname,'extension',t.extname,'type_name',t.typname,'kind',t.typtype) facts FROM scoped_extension_types t)
, extension_types_bounded AS MATERIALIZED (SELECT sort_key,facts FROM extension_types_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 2)
, operator_classes_raw AS MATERIALIZED (SELECT n.nspname||'.'||o.opcname||':'||am.amname sort_key,jsonb_build_object('name',n.nspname||'.'||o.opcname,'extension',e.extname,'method',am.amname,'input_type',format_type(o.opcintype,NULL),'default',o.opcdefault) facts
 FROM pg_opclass o JOIN pg_namespace n ON n.oid=o.opcnamespace JOIN pg_am am ON am.oid=o.opcmethod
 JOIN pg_depend d ON d.classid='pg_opclass'::regclass AND d.objid=o.oid AND d.refclassid='pg_extension'::regclass AND d.deptype='e'
 JOIN scoped_extensions e ON e.oid=d.refobjid
 WHERE am.amname IN ('gist','gin') AND ((e.extname='postgis' AND o.opcintype IN (SELECT oid FROM scoped_extension_types)) OR (e.extname='pg_trgm' AND o.opcintype='text'::regtype)))
, operator_classes_bounded AS MATERIALIZED (SELECT sort_key,facts FROM operator_classes_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 16)
, index_methods_raw AS MATERIALIZED (SELECT r.name sort_key,jsonb_build_object('name',r.name,'present',a.oid IS NOT NULL,'kind',a.amtype) facts FROM (VALUES ('btree'),('gist'),('gin')) AS r(name) LEFT JOIN pg_am a ON a.amname=r.name)
, index_methods_bounded AS MATERIALIZED (SELECT sort_key,facts FROM index_methods_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 3)
, measured AS MATERIALIZED (SELECT jsonb_build_object('schemas',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM schemas_bounded),'roles',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM roles_bounded),'relations',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM relations_bounded),'columns',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM columns_bounded),'constraints',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM constraints_bounded),'indexes',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM indexes_bounded),'triggers',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM triggers_bounded),'policies',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM policies_bounded),'policy_dependencies',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM policy_dependencies_bounded),'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM functions_bounded),'grants',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM grants_bounded),'effective_privileges',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM effective_privileges_bounded),'default_acls',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM default_acls_bounded),'default_acl_grants',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM default_acl_grants_bounded),'auth_columns',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM auth_columns_bounded),'extensions',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM extensions_bounded),'extension_types',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM extension_types_bounded),'operator_classes',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM operator_classes_bounded),'index_methods',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM index_methods_bounded)) catalog,jsonb_build_object('schemas',jsonb_build_object('total',(SELECT count(*) FROM schemas_raw),'returned',(SELECT count(*) FROM schemas_bounded)),'roles',jsonb_build_object('total',(SELECT count(*) FROM roles_raw),'returned',(SELECT count(*) FROM roles_bounded)),'relations',jsonb_build_object('total',(SELECT count(*) FROM relations_raw),'returned',(SELECT count(*) FROM relations_bounded)),'columns',jsonb_build_object('total',(SELECT count(*) FROM columns_raw),'returned',(SELECT count(*) FROM columns_bounded)),'constraints',jsonb_build_object('total',(SELECT count(*) FROM constraints_raw),'returned',(SELECT count(*) FROM constraints_bounded)),'indexes',jsonb_build_object('total',(SELECT count(*) FROM indexes_raw),'returned',(SELECT count(*) FROM indexes_bounded)),'triggers',jsonb_build_object('total',(SELECT count(*) FROM triggers_raw),'returned',(SELECT count(*) FROM triggers_bounded)),'policies',jsonb_build_object('total',(SELECT count(*) FROM policies_raw),'returned',(SELECT count(*) FROM policies_bounded)),'policy_dependencies',jsonb_build_object('total',(SELECT count(*) FROM policy_dependencies_raw),'returned',(SELECT count(*) FROM policy_dependencies_bounded)),'functions',jsonb_build_object('total',(SELECT count(*) FROM functions_raw),'returned',(SELECT count(*) FROM functions_bounded)),'grants',jsonb_build_object('total',(SELECT count(*) FROM grants_raw),'returned',(SELECT count(*) FROM grants_bounded)),'effective_privileges',jsonb_build_object('total',(SELECT count(*) FROM effective_privileges_raw),'returned',(SELECT count(*) FROM effective_privileges_bounded)),'default_acls',jsonb_build_object('total',(SELECT count(*) FROM default_acls_raw),'returned',(SELECT count(*) FROM default_acls_bounded)),'default_acl_grants',jsonb_build_object('total',(SELECT count(*) FROM default_acl_grants_raw),'returned',(SELECT count(*) FROM default_acl_grants_bounded)),'auth_columns',jsonb_build_object('total',(SELECT count(*) FROM auth_columns_raw),'returned',(SELECT count(*) FROM auth_columns_bounded)),'extensions',jsonb_build_object('total',(SELECT count(*) FROM extensions_raw),'returned',(SELECT count(*) FROM extensions_bounded)),'extension_types',jsonb_build_object('total',(SELECT count(*) FROM extension_types_raw),'returned',(SELECT count(*) FROM extension_types_bounded)),'operator_classes',jsonb_build_object('total',(SELECT count(*) FROM operator_classes_raw),'returned',(SELECT count(*) FROM operator_classes_bounded)),'index_methods',jsonb_build_object('total',(SELECT count(*) FROM index_methods_raw),'returned',(SELECT count(*) FROM index_methods_bounded))) counts), gathered AS MATERIALIZED (SELECT
 jsonb_build_object('format','selqiro-location-foundation-catalog-20261127-v1','read_only',current_setting('transaction_read_only')='on','user_rows_read',false,'implementation_ready',false,
 'observer',jsonb_build_object('role',current_user,'server_version_num',current_setting('server_version_num')::integer,'roles_present',(SELECT coalesce(jsonb_agg(rolname ORDER BY rolname COLLATE "C"),'[]'::jsonb) FROM roles)),
 'relation_requests',(SELECT jsonb_agg(jsonb_build_object('name',name,'present',relation_oid IS NOT NULL,'schema_present',schema_present,'schema_usage',schema_usage,'kind',relkind) ORDER BY name COLLATE "C") FROM relation_requests),
 'function_requests',(SELECT jsonb_agg(jsonb_build_object('signature',signature,'required',required,'present',present,'overloads',overloads) ORDER BY signature COLLATE "C") FROM function_requests),
 'catalog',catalog,'counts',counts,'limits',jsonb_build_object('schemas',16,'roles',3,'relations',6,'columns',320,'constraints',128,'indexes',128,'triggers',48,'policies',128,'policy_dependencies',128,'functions',64,'grants',2048,'effective_privileges',1536,'default_acls',20,'default_acl_grants',128,'auth_columns',4,'extensions',3,'extension_types',2,'operator_classes',16,'index_methods',3),'facts_sha256',encode(sha256(convert_to((catalog)::text,'UTF8')),'hex'),'coverage',jsonb_build_object('state','pending','result_limited',false,'call_graph','fixed_signatures_and_direct_attached_triggers_only','body_review','required_before_implementation','max_result_bytes',786432,'issues',to_jsonb(array_remove(ARRAY[
 CASE WHEN current_user<>'postgres' THEN 'unexpected_observer' END,
 CASE WHEN (SELECT count(*) FROM roles)<>3 THEN 'required_role_missing' END,
 CASE WHEN EXISTS(SELECT 1 FROM relation_requests WHERE relation_oid IS NULL) THEN 'required_relation_missing' END,
 CASE WHEN EXISTS(SELECT 1 FROM relation_requests WHERE relation_oid IS NOT NULL AND relkind NOT IN ('r','p')) THEN 'unsupported_relation_kind' END,
 CASE WHEN EXISTS(SELECT 1 FROM relation_requests WHERE relation_oid IS NOT NULL AND NOT schema_usage) THEN 'schema_usage_missing' END,
 CASE WHEN EXISTS(SELECT 1 FROM function_requests WHERE required AND NOT present) THEN 'required_function_missing' END,
 CASE WHEN EXISTS(SELECT 1 FROM function_requests WHERE overloads>1) THEN 'unexpected_function_overloads' END,
 CASE WHEN EXISTS(SELECT 1 FROM auth_columns_raw WHERE NOT (facts->>'present')::boolean) THEN 'required_auth_column_missing' END,
 CASE WHEN (SELECT count(*) FROM schemas_raw)>16 OR (SELECT count(*) FROM roles_raw)>3 OR (SELECT count(*) FROM relations_raw)>6 OR (SELECT count(*) FROM columns_raw)>320 OR (SELECT count(*) FROM constraints_raw)>128 OR (SELECT count(*) FROM indexes_raw)>128 OR (SELECT count(*) FROM triggers_raw)>48 OR (SELECT count(*) FROM policies_raw)>128 OR (SELECT count(*) FROM policy_dependencies_raw)>128 OR (SELECT count(*) FROM functions_raw)>64 OR (SELECT count(*) FROM grants_raw)>2048 OR (SELECT count(*) FROM effective_privileges_raw)>1536 OR (SELECT count(*) FROM default_acls_raw)>20 OR (SELECT count(*) FROM default_acl_grants_raw)>128 OR (SELECT count(*) FROM auth_columns_raw)>4 OR (SELECT count(*) FROM extensions_raw)>3 OR (SELECT count(*) FROM extension_types_raw)>2 OR (SELECT count(*) FROM operator_classes_raw)>16 OR (SELECT count(*) FROM index_methods_raw)>3 THEN 'catalog_limit' END],NULL)))) payload FROM measured)
, bounded AS MATERIALIZED (SELECT CASE WHEN octet_length(payload::text)>786176 OR payload->'coverage'->'issues' ? 'catalog_limit' THEN
 jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(payload,'{catalog}',jsonb_build_object('schemas','[]'::jsonb,'roles','[]'::jsonb,'relations','[]'::jsonb,'columns','[]'::jsonb,'constraints','[]'::jsonb,'indexes','[]'::jsonb,'triggers','[]'::jsonb,'policies','[]'::jsonb,'policy_dependencies','[]'::jsonb,'functions','[]'::jsonb,'grants','[]'::jsonb,'effective_privileges','[]'::jsonb,'default_acls','[]'::jsonb,'default_acl_grants','[]'::jsonb,'auth_columns','[]'::jsonb,'extensions','[]'::jsonb,'extension_types','[]'::jsonb,'operator_classes','[]'::jsonb,'index_methods','[]'::jsonb)),'{facts_sha256}',to_jsonb(encode(sha256(convert_to((jsonb_build_object('schemas','[]'::jsonb,'roles','[]'::jsonb,'relations','[]'::jsonb,'columns','[]'::jsonb,'constraints','[]'::jsonb,'indexes','[]'::jsonb,'triggers','[]'::jsonb,'policies','[]'::jsonb,'policy_dependencies','[]'::jsonb,'functions','[]'::jsonb,'grants','[]'::jsonb,'effective_privileges','[]'::jsonb,'default_acls','[]'::jsonb,'default_acl_grants','[]'::jsonb,'auth_columns','[]'::jsonb,'extensions','[]'::jsonb,'extension_types','[]'::jsonb,'operator_classes','[]'::jsonb,'index_methods','[]'::jsonb))::text,'UTF8')),'hex'))),'{counts}',(SELECT jsonb_object_agg(k,jsonb_set(v,'{returned}','0'::jsonb)) FROM jsonb_each(payload->'counts') AS x(k,v))),'{coverage,result_limited}','true'::jsonb),'{coverage,issues}',payload->'coverage'->'issues'||'"output_limit"'::jsonb)
 ELSE payload END payload FROM gathered)
SELECT jsonb_set(payload,'{coverage,state}',to_jsonb(CASE WHEN jsonb_array_length(payload->'coverage'->'issues')=0 THEN 'complete'::text ELSE 'limited'::text END)) AS result FROM bounded
), locality AS MATERIALIZED (
-- Metadata only. New private scope is closed; counts expose any extra object.
WITH scope AS MATERIALIZED (SELECT oid,nspname,nspowner,nspacl FROM pg_namespace WHERE nspname='profile_location_private'),
 functions AS MATERIALIZED (SELECT p.*,n.nspname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname='profile_location_private' OR (n.nspname='public' AND p.proname IN
   ('prepare_profile_location_v1','get_my_profile_editor_v2','save_my_profile_editor_v2','reserve_profile_location_lookup_v1'))),
 tables AS MATERIALIZED (SELECT c.*,n.nspname FROM pg_class c JOIN scope n ON n.oid=c.relnamespace WHERE c.relkind IN ('r','p')),
 roles AS MATERIALIZED (SELECT oid,rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')),
 facts AS (SELECT jsonb_build_object(
  'format','selqiro-profile-location-catalog-v1',
  'counts',jsonb_build_object('schemas',(SELECT count(*) FROM scope),'relations',(SELECT count(*) FROM pg_class WHERE relnamespace IN (SELECT oid FROM scope)),
   'tables',(SELECT count(*) FROM tables),'functions',(SELECT count(*) FROM functions),
   'columns',(SELECT count(*) FROM pg_attribute WHERE attrelid IN (SELECT oid FROM tables) AND attnum>0 AND NOT attisdropped),
   'constraints',(SELECT count(*) FROM pg_constraint WHERE conrelid IN (SELECT oid FROM tables)),
   'policies',(SELECT count(*) FROM pg_policy WHERE polrelid IN (SELECT oid FROM tables)),
   'table_triggers',(SELECT count(*) FROM pg_trigger WHERE tgrelid IN (SELECT oid FROM tables) AND NOT tgisinternal AND NOT (tgname='business_address_location_changed_v1' AND tgrelid=to_regclass('profile_location_private.profile_locations')))),
  'schema',(SELECT jsonb_build_object('name',nspname,'owner',pg_get_userbyid(nspowner),
   'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
    FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a),
   'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'usage',has_schema_privilege(r.oid,s.oid,'USAGE'),
    'create',has_schema_privilege(r.oid,s.oid,'CREATE')) ORDER BY r.rolname COLLATE "C") FROM roles r)) FROM scope s),
  'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')' name,jsonb_build_object(
    'name',nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',
    'owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',l.lanname,
    'result',pg_get_function_result(p.oid),'arguments',pg_get_function_identity_arguments(p.oid),
    'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
    'config',to_jsonb(p.proconfig),'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
    'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
      ORDER BY r.rolname COLLATE "C") FROM roles r)) facts
   FROM functions p JOIN pg_language l ON l.oid=p.prolang ORDER BY nspname COLLATE "C",proname COLLATE "C",p.oid LIMIT 32
  ) x),
  'tables',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT c.nspname||'.'||c.relname name,jsonb_build_object('name',c.nspname||'.'||c.relname,
    'kind',c.relkind,'owner',pg_get_userbyid(c.relowner),'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'select',has_table_privilege(r.oid,c.oid,'SELECT'),
     'insert',has_table_privilege(r.oid,c.oid,'INSERT'),'update',has_table_privilege(r.oid,c.oid,'UPDATE'),
     'delete',has_table_privilege(r.oid,c.oid,'DELETE'),'truncate',has_table_privilege(r.oid,c.oid,'TRUNCATE'),
     'references',has_table_privilege(r.oid,c.oid,'REFERENCES'),'trigger',has_table_privilege(r.oid,c.oid,'TRIGGER'),
     'maintain',has_table_privilege(r.oid,c.oid,'MAINTAIN')) ORDER BY r.rolname COLLATE "C") FROM roles r),
    'columns',(SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',format_type(a.atttypid,a.atttypmod),
     'not_null',a.attnotnull,'identity',a.attidentity,'generated',a.attgenerated,'default',pg_get_expr(d.adbin,d.adrelid),
     'acl',to_jsonb(a.attacl)) ORDER BY a.attnum) FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
     WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
    'constraints',(SELECT jsonb_agg(jsonb_build_object('name',k.conname,'kind',k.contype,'validated',k.convalidated,
     'deferrable',k.condeferrable,'definition',pg_get_constraintdef(k.oid,true)) ORDER BY k.conname COLLATE "C")
     FROM pg_constraint k WHERE k.conrelid=c.oid),
    'indexes',(SELECT jsonb_agg(jsonb_build_object('name',ci.relname,'unique',i.indisunique,'primary',i.indisprimary,
     'valid',i.indisvalid,'ready',i.indisready,'definition',pg_get_indexdef(i.indexrelid)) ORDER BY ci.relname COLLATE "C")
     FROM pg_index i JOIN pg_class ci ON ci.oid=i.indexrelid WHERE i.indrelid=c.oid)) facts
   FROM tables c ORDER BY c.relname COLLATE "C" LIMIT 16
  ) x),
  'text_invalidation_trigger',(SELECT jsonb_build_object('name',t.tgname,'enabled',t.tgenabled,
   'function',t.tgfoid::regprocedure::text,'definition',pg_get_triggerdef(t.oid)) FROM pg_trigger t
   WHERE t.tgrelid='public.identity_profiles'::regclass AND t.tgname='profile_location_text_changed_v1' AND NOT t.tgisinternal)
 ) result)
SELECT jsonb_build_object('catalog',result,'sha256',encode(sha256(convert_to(result::text,'UTF8')),'hex')) AS result FROM facts
), gathered AS (
 SELECT jsonb_build_object('legacy_sha256',legacy.result->>'facts_sha256',
  'profile_location_sha256',locality.result->>'sha256') facts,
  legacy.result#>>'{coverage,state}' legacy_coverage
 FROM legacy CROSS JOIN locality
)
SELECT jsonb_build_object('format','selqiro-public-profile-map-baseline-v1',
 'coverage',legacy_coverage,'facts',facts,
 'baseline_sha256',encode(sha256(convert_to(facts::text,'UTF8')),'hex')) AS result FROM gathered

), prior_map AS MATERIALIZED (
-- Metadata only. Include every overload or routine kind with the new public name.
WITH routines AS MATERIALIZED (
 SELECT p.*,n.nspname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname='public' AND p.proname='get_public_profile_location_v1'
), roles AS MATERIALIZED (
 SELECT oid,rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')
), facts AS (
 SELECT jsonb_build_object('format','selqiro-public-profile-map-catalog-v1',
  'counts',jsonb_build_object('routines',(SELECT count(*) FROM routines),'roles',(SELECT count(*) FROM roles)),
  'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')' name,
    jsonb_build_object(
     'name',nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',
     'owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',l.lanname,
     'result',pg_get_function_result(p.oid),'arguments',pg_get_function_identity_arguments(p.oid),
     'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
     'config',to_jsonb(p.proconfig),'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
     'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
     'grants',(SELECT jsonb_agg(jsonb_build_object(
      'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
      'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
      ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
      FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
     'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
      ORDER BY r.rolname COLLATE "C") FROM roles r)) facts
    FROM routines p JOIN pg_language l ON l.oid=p.prolang
    ORDER BY nspname COLLATE "C",proname COLLATE "C",p.oid LIMIT 16
   ) x)
 ) result
)
SELECT jsonb_build_object('catalog',result,'sha256',encode(sha256(convert_to(result::text,'UTF8')),'hex')) AS result FROM facts
), gathered AS (
 SELECT jsonb_build_object('map_base',prior.result->>'baseline_sha256',
  'profile_map',prior_map.result->>'sha256') facts,prior.result->>'coverage' coverage
 FROM prior CROSS JOIN prior_map
)
SELECT jsonb_build_object('format','selqiro-business-address-baseline-v1',
 'coverage',coverage,'facts',facts,
 'baseline_sha256',encode(sha256(convert_to(facts::text,'UTF8')),'hex')) AS result FROM gathered

), profile_address AS MATERIALIZED (
-- Metadata only. New private scope is closed; counts expose any extra object.
WITH scope AS MATERIALIZED (SELECT oid,nspname,nspowner,nspacl FROM pg_namespace WHERE nspname='profile_address_private'),
 functions AS MATERIALIZED (SELECT p.*,n.nspname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname='profile_address_private' OR (n.nspname='public' AND p.proname IN
   ('prepare_profile_address_point_v1','get_my_profile_editor_v3','save_my_profile_editor_v3','get_public_profile_location_v2'))),
 tables AS MATERIALIZED (SELECT c.*,n.nspname FROM pg_class c JOIN scope n ON n.oid=c.relnamespace WHERE c.relkind IN ('r','p')),
 roles AS MATERIALIZED (SELECT oid,rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')),
 facts AS (SELECT jsonb_build_object(
  'format','selqiro-business-address-point-catalog-v1',
  'counts',jsonb_build_object('schemas',(SELECT count(*) FROM scope),'relations',(SELECT count(*) FROM pg_class WHERE relnamespace IN (SELECT oid FROM scope)),
   'tables',(SELECT count(*) FROM tables),'functions',(SELECT count(*) FROM functions),
   'columns',(SELECT count(*) FROM pg_attribute WHERE attrelid IN (SELECT oid FROM tables) AND attnum>0 AND NOT attisdropped),
   'constraints',(SELECT count(*) FROM pg_constraint WHERE conrelid IN (SELECT oid FROM tables)),
   'policies',(SELECT count(*) FROM pg_policy WHERE polrelid IN (SELECT oid FROM tables)),
   'table_triggers',(SELECT count(*) FROM pg_trigger WHERE tgrelid IN (SELECT oid FROM tables) AND NOT tgisinternal)),
  'schema',(SELECT jsonb_build_object('name',nspname,'owner',pg_get_userbyid(nspowner),
   'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
    FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a),
   'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'usage',has_schema_privilege(r.oid,s.oid,'USAGE'),
    'create',has_schema_privilege(r.oid,s.oid,'CREATE')) ORDER BY r.rolname COLLATE "C") FROM roles r)) FROM scope s),
  'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')' name,jsonb_build_object(
    'name',nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',
    'owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',l.lanname,
    'result',pg_get_function_result(p.oid),'arguments',pg_get_function_identity_arguments(p.oid),
    'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
    'config',to_jsonb(p.proconfig),'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
    'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
      ORDER BY r.rolname COLLATE "C") FROM roles r)) facts
   FROM functions p JOIN pg_language l ON l.oid=p.prolang ORDER BY nspname COLLATE "C",proname COLLATE "C",p.oid LIMIT 32
  ) x),
  'tables',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT c.nspname||'.'||c.relname name,jsonb_build_object('name',c.nspname||'.'||c.relname,
    'kind',c.relkind,'owner',pg_get_userbyid(c.relowner),'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'select',has_table_privilege(r.oid,c.oid,'SELECT'),
     'insert',has_table_privilege(r.oid,c.oid,'INSERT'),'update',has_table_privilege(r.oid,c.oid,'UPDATE'),
     'delete',has_table_privilege(r.oid,c.oid,'DELETE'),'truncate',has_table_privilege(r.oid,c.oid,'TRUNCATE'),
     'references',has_table_privilege(r.oid,c.oid,'REFERENCES'),'trigger',has_table_privilege(r.oid,c.oid,'TRIGGER'),
     'maintain',has_table_privilege(r.oid,c.oid,'MAINTAIN')) ORDER BY r.rolname COLLATE "C") FROM roles r),
    'columns',(SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',format_type(a.atttypid,a.atttypmod),
     'not_null',a.attnotnull,'identity',a.attidentity,'generated',a.attgenerated,'default',pg_get_expr(d.adbin,d.adrelid),
     'acl',to_jsonb(a.attacl)) ORDER BY a.attnum) FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
     WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
    'constraints',(SELECT jsonb_agg(jsonb_build_object('name',k.conname,'kind',k.contype,'validated',k.convalidated,
     'deferrable',k.condeferrable,'definition',pg_get_constraintdef(k.oid,true)) ORDER BY k.conname COLLATE "C")
     FROM pg_constraint k WHERE k.conrelid=c.oid),
    'indexes',(SELECT jsonb_agg(jsonb_build_object('name',ci.relname,'unique',i.indisunique,'primary',i.indisprimary,
     'valid',i.indisvalid,'ready',i.indisready,'definition',pg_get_indexdef(i.indexrelid)) ORDER BY ci.relname COLLATE "C")
     FROM pg_index i JOIN pg_class ci ON ci.oid=i.indexrelid WHERE i.indrelid=c.oid)) facts
   FROM tables c ORDER BY c.relname COLLATE "C" LIMIT 16
  ) x),
  'invalidation_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object(
   'name',t.tgname,'relation',n.nspname||'.'||c.relname,'enabled',t.tgenabled,
   'function',t.tgfoid::regprocedure::text,'definition',pg_get_triggerdef(t.oid))
   ORDER BY t.tgname COLLATE "C",n.nspname COLLATE "C",c.relname COLLATE "C"),'[]'::jsonb)
   FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
   WHERE t.tgname IN ('business_address_text_changed_v1','business_address_location_changed_v1') AND NOT t.tgisinternal)
 ) result)
SELECT jsonb_build_object('catalog',result,'sha256',encode(sha256(convert_to(result::text,'UTF8')),'hex')) AS result FROM facts
), jobs AS MATERIALIZED (
-- Exact accepted job baseline for ASUKOHT-2; bounded catalog metadata only.
-- No application, Auth, message, image or Storage rows are read.
-- Run with search_path=pg_catalog for the accepted regprocedure/index spelling.
-- Derived from account-job-write-fence-v1/catalog-query.sql without changing its
-- fact fields, ordering or function-name bounds. This baseline excludes ONLY
-- public.jobs.job_location_text_changed_v1, whose exact target definition is
-- covered separately by new-catalog-query.sql. No other trigger is excluded.
WITH job_functions AS MATERIALIZED (
 SELECT p.oid::regprocedure::text signature,jsonb_build_object('signature',p.oid::regprocedure::text,'owner',pg_get_userbyid(p.proowner),
 'language',l.lanname,'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,
 'leakproof',p.proleakproof,'parallel',p.proparallel,'result',pg_get_function_result(p.oid),
 'arguments',p.proargnames,'defaults',pg_get_expr(p.proargdefaults,0),'config',p.proconfig,
 'body',encode(sha256(convert_to((p.prosrc)::text,'UTF8')),'hex'),'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
 'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'privilege',x.privilege_type,'grantable',x.is_grantable)
 ORDER BY pg_get_userbyid(x.grantor) COLLATE "C",(CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type COLLATE "C"),'[]'::jsonb)
 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x)) facts
 FROM (SELECT p.* FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname||'.'||p.proname IN ('jobs_private.accept_policies','jobs_private.calendar_month_after','jobs_private.content','jobs_private.current_policies','jobs_private.mutate','jobs_private.normalize_content','jobs_private.owner_fields','jobs_private.require_actor','jobs_private.require_available_accounts_v1','jobs_private.require_key','jobs_private.require_revision','listing_publication_private.assert_hosted_preview_actor','listing_publication_private.hosted_storage_contract_ready','listing_publication_private.require_actor','public.current_user_has_identity_access','public.get_my_job_policies_v1','public.get_my_job_request_v1','public.get_my_job_v1','public.get_my_jobs_v1','public.listing_actor_uid_hosted_v1','public.listing_price_currency_scale_v1','public.lock_listing_creation_actor_v1','public.normalize_listing_price_v1','public.publish_my_job_v1','public.renew_my_job_activity_v1','public.save_my_job_v1','public.set_my_job_status_v1')
 ORDER BY n.nspname COLLATE "C",p.proname COLLATE "C",p.oid LIMIT 28) p
 JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang
), job_relations AS MATERIALIZED (
 SELECT n.nspname||'.'||c.relname name,jsonb_build_object('name',n.nspname||'.'||c.relname,'kind',c.relkind,
 'owner',pg_get_userbyid(c.relowner),'rls',c.relrowsecurity,'forced',c.relforcerowsecurity,
 'columns',(SELECT coalesce(jsonb_agg(jsonb_build_object('position',a.attnum,'name',a.attname,
 'type',format_type(a.atttypid,a.atttypmod),'notnull',a.attnotnull,'identity',a.attidentity,'generated',a.attgenerated,
 'default',pg_get_expr(d.adbin,d.adrelid),'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
 'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'privilege',x.privilege_type,'grantable',x.is_grantable)
 ORDER BY pg_get_userbyid(x.grantor) COLLATE "C",(CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type COLLATE "C"),'[]'::jsonb)
 FROM aclexplode(a.attacl) x)) ORDER BY a.attnum),'[]'::jsonb)
 FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
 WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
 'constraints',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',q.conname,'type',q.contype,
 'definition',pg_get_constraintdef(q.oid),'validated',q.convalidated) ORDER BY q.conname COLLATE "C"),'[]'::jsonb)
 FROM pg_constraint q WHERE q.conrelid=c.oid AND q.contype<>'n'),
 'indexes',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',i.indexrelid::regclass::text,
 'definition',pg_get_indexdef(i.indexrelid),'valid',i.indisvalid,'ready',i.indisready,'unique',i.indisunique)
 ORDER BY (i.indexrelid::regclass::text) COLLATE "C"),'[]'::jsonb) FROM pg_index i WHERE i.indrelid=c.oid),
 'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',t.tgname,'enabled',t.tgenabled,
 'definition',pg_get_triggerdef(t.oid)) ORDER BY t.tgname COLLATE "C"),'[]'::jsonb)
 FROM pg_trigger t WHERE t.tgrelid=c.oid AND NOT t.tgisinternal
  AND NOT (c.oid=to_regclass('public.jobs') AND t.tgname='job_location_text_changed_v1')),
 'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
 'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'privilege',x.privilege_type,'grantable',x.is_grantable)
 ORDER BY pg_get_userbyid(x.grantor) COLLATE "C",(CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type COLLATE "C"),'[]'::jsonb)
 FROM aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) x),
 'policies',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',p.polname,'command',p.polcmd,'permissive',p.polpermissive,
 'roles',(SELECT jsonb_agg(CASE WHEN r=0 THEN 'PUBLIC' ELSE pg_get_userbyid(r) END
 ORDER BY (CASE WHEN r=0 THEN 'PUBLIC' ELSE pg_get_userbyid(r) END) COLLATE "C") FROM unnest(p.polroles) r),
 'using',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid))
 ORDER BY p.polname COLLATE "C"),'[]'::jsonb) FROM pg_policy p WHERE p.polrelid=c.oid)) facts
 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname||'.'||c.relname IN ('jobs_private.categories','jobs_private.requests','public.jobs')
), job_schema AS (
 SELECT jsonb_build_object('name',n.nspname,'owner',pg_get_userbyid(n.nspowner),
 'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
 'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'privilege',x.privilege_type,'grantable',x.is_grantable)
 ORDER BY pg_get_userbyid(x.grantor) COLLATE "C",(CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type COLLATE "C"),'[]'::jsonb)
 FROM aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) x)) value FROM pg_namespace n WHERE n.nspname='jobs_private'
)
SELECT jsonb_build_object(
 'schema',jsonb_build_array((SELECT value FROM job_schema)),
 'tables',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM job_relations),
 'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY signature COLLATE "C"),'[]'::jsonb) FROM job_functions),
 'helper_app_denied',NOT EXISTS(SELECT 1 FROM pg_roles r JOIN pg_proc p ON p.oid=to_regprocedure('jobs_private.require_available_accounts_v1(uuid,uuid)')
 WHERE r.rolname IN ('anon','authenticated','service_role') AND has_function_privilege(r.oid,p.oid,'EXECUTE'))
) AS value
), offers AS MATERIALIZED (
-- Bounded metadata only. No application, Auth or Storage rows are read.
WITH requested_functions(signature) AS (VALUES
('account_lifecycle_private.account_is_available(uuid)'),
('listing_publication_private.allocate_managed_publication_attempt_v1(uuid,uuid,uuid,bytea,jsonb,jsonb)'),
('listing_publication_private.apply_final(uuid,jsonb,text)'),
('listing_publication_private.assert_final_last_boundary(uuid)'),
('listing_publication_private.assert_non_horse_attempt_v1(uuid)'),
('listing_publication_private.assert_ordinary_publication_v1(uuid)'),
('listing_publication_private.final_material(uuid)'),
('listing_publication_private.final_receipt(uuid)'),
('listing_publication_private.guard_closed_journey_request()'),
('listing_publication_private.guard_managed_listing()'),
('listing_publication_private.normalize_images(jsonb)'),
('listing_publication_private.pending_upload_reserved_bytes_v1(uuid)'),
('listing_publication_private.protect_attempt()'),
('listing_publication_private.protect_publication()'),
('listing_publication_private.require_actor(uuid,uuid)'),
('listing_publication_private.require_policies()'),
('listing_publication_private.snapshot(uuid)'),
('listing_publication_private.upload_object_is_published_web_v1(uuid)'),
('public.cancel_my_service_publication_v1(uuid,uuid,uuid,uuid)'),
('public.get_my_listing_publication_confirmation_v1(uuid,uuid,uuid)'),
('public.get_my_service_publication_attempt_v1(uuid,uuid,uuid,uuid)'),
('public.get_my_service_publication_snapshot_v1(uuid,uuid,uuid)'),
('public.get_public_service_v1(uuid)'),
('public.listing_create_category_path_valid_v1(jsonb)'),
('public.listing_final_guard_state_v1(bigint)'),
('public.normalize_listing_basics_v1(jsonb)'),
('public.normalize_listing_create_location_v1(jsonb)'),
('public.normalize_listing_creation_v1(jsonb)'),
('public.normalize_listing_price_v1(jsonb)'),
('public.prepare_my_listing_publication_v1(uuid,uuid,uuid,jsonb,jsonb)'),
('public.prepare_my_service_publication_v1(uuid,uuid,uuid,uuid,text,jsonb,jsonb,jsonb)'),
('public.publish_my_listing_v1(uuid,uuid,uuid,text)'),
('public.publish_my_service_v1(uuid,uuid,uuid,uuid)'),
('public.require_listing_create_keys_v1(jsonb,text[])'),
('public.set_my_service_activity_v1(uuid,uuid,uuid,text,text,text)'),
('service_publication_private.accept_shown_policies(uuid,uuid,jsonb)'),
('service_publication_private.advance_revision()'),
('service_publication_private.assert_actor(uuid,uuid)'),
('service_publication_private.attempt_publication_matches(uuid,uuid,uuid)'),
('service_publication_private.close_published_attempt(uuid,uuid,uuid)'),
('service_publication_private.content(public.services)'),
('service_publication_private.content_snapshot(uuid)'),
('service_publication_private.current_policies()'),
('service_publication_private.has_current_publication(uuid)'),
('service_publication_private.image_projection(uuid,boolean)'),
('service_publication_private.is_public(uuid)'),
('service_publication_private.normalize_content(public.services,jsonb)'),
('service_publication_private.normalize_gallery(uuid,uuid,jsonb)'),
('service_publication_private.protect_receipt()'),
('service_publication_private.require_policies()'),
('service_publication_private.snapshot(uuid)'),
('service_publication_private.start_activity()'),
('service_publication_private.visible_to_viewer(uuid)')
), requested_columns(relation,name) AS (VALUES
('listing_publication_private.attempts','id'),
('listing_publication_private.attempts','actor_user_id'),
('listing_publication_private.attempts','identity_id'),
('listing_publication_private.attempts','request_key'),
('listing_publication_private.attempts','intent_sha256'),
('listing_publication_private.attempts','payload'),
('listing_publication_private.attempts','state'),
('listing_publication_private.publications','attempt_id'),
('listing_publication_private.publications','listing_id'),
('listing_publication_private.publications','state'),
('public.listings','id'),
('public.listings','identity_id'),
('public.listings','created_by_user_id'),
('public.listings','country'),
('public.listings','city'),
('public.listings','listing_lat'),
('public.listings','listing_lng'),
('public.services','id'),
('public.services','identity_id'),
('public.services','country'),
('public.services','city'),
('public.services','service_lat'),
('public.services','service_lng'),
('public.services','edit_revision'),
('service_publication_private.commands','attempt_id'),
('service_publication_private.commands','actor_user_id'),
('service_publication_private.commands','identity_id'),
('service_publication_private.commands','request_key'),
('service_publication_private.commands','service_id'),
('service_publication_private.commands','state'),
('service_publication_private.commands','published_revision'),
('service_publication_private.events','id'),
('service_publication_private.events','service_id'),
('service_publication_private.events','submission_key'),
('service_publication_private.events','content_snapshot'),
('service_publication_private.events','content_hash')
), requested_keys(relation,names) AS (VALUES
('listing_publication_private.attempts',ARRAY['id']::text[]),
('listing_publication_private.attempts',ARRAY['actor_user_id','request_key']::text[]),
('listing_publication_private.publications',ARRAY['attempt_id']::text[]),
('listing_publication_private.publications',ARRAY['listing_id']::text[]),
('public.listings',ARRAY['id']::text[]),
('public.services',ARRAY['id']::text[]),
('service_publication_private.commands',ARRAY['attempt_id']::text[]),
('service_publication_private.commands',ARRAY['actor_user_id','request_key']::text[]),
('service_publication_private.events',ARRAY['id']::text[]),
('service_publication_private.events',ARRAY['submission_key']::text[])
), functions AS MATERIALIZED (
 SELECT w.signature,p.*,n.nspname,l.lanname FROM requested_functions w
 LEFT JOIN pg_proc p ON p.oid=to_regprocedure(w.signature)
 LEFT JOIN pg_namespace n ON n.oid=p.pronamespace
 LEFT JOIN pg_language l ON l.oid=p.prolang
), roles AS (SELECT oid,rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')),
 facts AS (SELECT jsonb_build_object(
 'format','selqiro-offer-location-retained-domain-catalog-v1',
 'functions',(SELECT jsonb_agg(jsonb_build_object('signature',signature,'present',p.oid IS NOT NULL,
  'overloads',(SELECT count(*) FROM pg_proc x WHERE x.pronamespace=p.pronamespace AND x.proname=p.proname),
  'owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',p.lanname,
  'arguments',pg_get_function_identity_arguments(p.oid),'result',pg_get_function_result(p.oid),
  'definer',p.prosecdef,'strict',p.proisstrict,'volatility',p.provolatile,'parallel',p.proparallel,
  'leakproof',p.proleakproof,'config',to_jsonb(p.proconfig),
  'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
  'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
  'grants',(SELECT jsonb_agg(jsonb_build_object('role',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type COLLATE "C")
   FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
  'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
   ORDER BY r.rolname COLLATE "C") FROM roles r)) ORDER BY signature COLLATE "C") FROM functions p),
 'columns',(SELECT jsonb_agg(jsonb_build_object('relation',w.relation,'name',w.name,'present',a.attnum IS NOT NULL,
  'relation_kind',c.relkind,'type',format_type(a.atttypid,a.atttypmod),'not_null',a.attnotnull,
  'generated',a.attgenerated,'identity',a.attidentity)
  ORDER BY w.relation COLLATE "C",w.name COLLATE "C") FROM requested_columns w
  LEFT JOIN pg_class c ON c.oid=to_regclass(w.relation)
  LEFT JOIN pg_attribute a ON a.attrelid=c.oid AND a.attname=w.name AND a.attnum>0 AND NOT a.attisdropped),
 'keys',(SELECT jsonb_agg(jsonb_build_object('relation',w.relation,'columns',w.names,
  'valid_unique_key',EXISTS(SELECT 1 FROM pg_index i WHERE i.indrelid=to_regclass(w.relation)
   AND i.indisunique AND i.indisvalid AND i.indisready AND i.indpred IS NULL AND i.indexprs IS NULL
   AND i.indnatts=i.indnkeyatts AND (SELECT array_agg(a.attname::text ORDER BY k.ord)
    FROM unnest(i.indkey::smallint[]) WITH ORDINALITY k(num,ord)
    JOIN pg_attribute a ON a.attrelid=i.indrelid AND a.attnum=k.num)=w.names))
  ORDER BY w.relation COLLATE "C",w.names::text COLLATE "C") FROM requested_keys w),
 'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,
  'enabled',t.tgenabled,'definition',pg_get_triggerdef(t.oid),
  'function',t.tgfoid::regprocedure::text,'function_owner',pg_get_userbyid(p.proowner),
  'function_definer',p.prosecdef,'function_config',to_jsonb(p.proconfig),
  'function_body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'))
  ORDER BY n.nspname COLLATE "C",c.relname COLLATE "C",t.tgname COLLATE "C"),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_proc p ON p.oid=t.tgfoid
  WHERE NOT t.tgisinternal AND t.tgrelid IN (SELECT DISTINCT to_regclass(relation) FROM requested_columns)
  AND NOT (n.nspname||'.'||c.relname,t.tgname) IN
   (('public.listings','invalidate_offer_location'),('listing_publication_private.publications','attach_offer_location'),
    ('public.services','invalidate_offer_location'),('service_publication_private.commands','attach_offer_location'))),
 'roles',(SELECT jsonb_agg(rolname ORDER BY rolname COLLATE "C") FROM roles)
 ) value)
SELECT jsonb_build_object('catalog',value,
 'sha256',encode(sha256(convert_to(value::text,'UTF8')),'hex'),
 'coverage',CASE WHEN EXISTS(SELECT 1 FROM functions WHERE oid IS NULL)
  OR (SELECT count(*) FROM roles)<>3
  OR EXISTS(SELECT 1 FROM jsonb_array_elements(value->'columns') x WHERE x->>'present'<>'true')
  OR EXISTS(SELECT 1 FROM jsonb_array_elements(value->'keys') x WHERE x->>'valid_unique_key'<>'true')
  THEN 'incomplete' ELSE 'complete' END) result FROM facts
), facts AS (SELECT jsonb_build_object(
 'profile_base',profile_base.result->>'baseline_sha256',
 'profile_address',profile_address.result->>'sha256',
 'jobs',encode(sha256(convert_to(jobs.value::text,'UTF8')),'hex'),
 'offers',offers.result->>'sha256') value,
 CASE WHEN profile_base.result->>'coverage'='complete' AND offers.result->>'coverage'='complete'
  AND jsonb_array_length(jobs.value->'functions')=27 AND jsonb_array_length(jobs.value->'tables')=3
  THEN 'complete' ELSE 'incomplete' END coverage
 FROM profile_base CROSS JOIN profile_address CROSS JOIN jobs CROSS JOIN offers)
SELECT jsonb_build_object('format','selqiro-offer-location-baseline-v1','coverage',coverage,'facts',value,
 'baseline_sha256',encode(sha256(convert_to(value::text,'UTF8')),'hex')) result FROM facts

), retained_offer AS MATERIALIZED (
-- Metadata only. New private scope is closed; counts expose any extra object.
WITH scope AS MATERIALIZED (SELECT oid,nspname,nspowner,nspacl FROM pg_namespace WHERE nspname='offer_location_private'),
 functions AS MATERIALIZED (SELECT p.*,n.nspname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE (n.nspname='offer_location_private' AND p.proname NOT IN ('lock_listing_details_v1','listing_details_snapshot_v1','apply_listing_detail_changes_v1')) OR (n.nspname='public' AND p.proname IN
   ('get_my_offer_location_default_v1','get_my_offer_location_binding_v1','prepare_my_listing_publication_with_location_v1','prepare_my_service_publication_with_location_v1','get_my_service_publication_with_location_v1','save_my_job_with_location_v2','get_my_job_with_location_v2'))),
 tables AS MATERIALIZED (SELECT c.*,n.nspname FROM pg_class c JOIN scope n ON n.oid=c.relnamespace WHERE c.relkind IN ('r','p')),
 roles AS MATERIALIZED (SELECT oid,rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')),
 facts AS (SELECT jsonb_build_object(
  'format','selqiro-offer-location-catalog-v1',
  'counts',jsonb_build_object('schemas',(SELECT count(*) FROM scope),'relations',(SELECT count(*) FROM pg_class WHERE relnamespace IN (SELECT oid FROM scope)),
   'tables',(SELECT count(*) FROM tables),'functions',(SELECT count(*) FROM functions),
   'columns',(SELECT count(*) FROM pg_attribute WHERE attrelid IN (SELECT oid FROM tables) AND attnum>0 AND NOT attisdropped),
   'constraints',(SELECT count(*) FROM pg_constraint WHERE conrelid IN (SELECT oid FROM tables)),
   'policies',(SELECT count(*) FROM pg_policy WHERE polrelid IN (SELECT oid FROM tables)),
   'table_triggers',(SELECT count(*) FROM pg_trigger WHERE tgrelid IN (SELECT oid FROM tables) AND NOT tgisinternal)),
  'schema',(SELECT jsonb_build_object('name',nspname,'owner',pg_get_userbyid(nspowner),
   'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
    FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a),
   'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'usage',has_schema_privilege(r.oid,s.oid,'USAGE'),
    'create',has_schema_privilege(r.oid,s.oid,'CREATE')) ORDER BY r.rolname COLLATE "C") FROM roles r)) FROM scope s),
  'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')' name,jsonb_build_object(
    'name',nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',
    'owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',l.lanname,
    'result',pg_get_function_result(p.oid),'arguments',pg_get_function_identity_arguments(p.oid),
    'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
    'config',to_jsonb(p.proconfig),'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
    'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
      ORDER BY r.rolname COLLATE "C") FROM roles r)) facts
   FROM functions p JOIN pg_language l ON l.oid=p.prolang ORDER BY nspname COLLATE "C",proname COLLATE "C",p.oid LIMIT 32
  ) x),
  'tables',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT c.nspname||'.'||c.relname name,jsonb_build_object('name',c.nspname||'.'||c.relname,
    'kind',c.relkind,'owner',pg_get_userbyid(c.relowner),'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'select',has_table_privilege(r.oid,c.oid,'SELECT'),
     'insert',has_table_privilege(r.oid,c.oid,'INSERT'),'update',has_table_privilege(r.oid,c.oid,'UPDATE'),
     'delete',has_table_privilege(r.oid,c.oid,'DELETE'),'truncate',has_table_privilege(r.oid,c.oid,'TRUNCATE'),
     'references',has_table_privilege(r.oid,c.oid,'REFERENCES'),'trigger',has_table_privilege(r.oid,c.oid,'TRIGGER'),
     'maintain',has_table_privilege(r.oid,c.oid,'MAINTAIN')) ORDER BY r.rolname COLLATE "C") FROM roles r),
    'columns',(SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',format_type(a.atttypid,a.atttypmod),
     'not_null',a.attnotnull,'identity',a.attidentity,'generated',a.attgenerated,'default',pg_get_expr(d.adbin,d.adrelid),
     'acl',to_jsonb(a.attacl)) ORDER BY a.attnum) FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
     WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
    'constraints',(SELECT jsonb_agg(jsonb_build_object('name',k.conname,'kind',k.contype,'validated',k.convalidated,
     'deferrable',k.condeferrable,'definition',pg_get_constraintdef(k.oid,true)) ORDER BY k.conname COLLATE "C")
     FROM pg_constraint k WHERE k.conrelid=c.oid),
    'indexes',(SELECT jsonb_agg(jsonb_build_object('name',ci.relname,'unique',i.indisunique,'primary',i.indisprimary,
     'valid',i.indisvalid,'ready',i.indisready,'definition',pg_get_indexdef(i.indexrelid)) ORDER BY ci.relname COLLATE "C")
     FROM pg_index i JOIN pg_class ci ON ci.oid=i.indexrelid WHERE i.indrelid=c.oid)) facts
   FROM tables c ORDER BY c.relname COLLATE "C" LIMIT 16
  ) x),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object(
   'name',t.tgname,'relation',n.nspname||'.'||c.relname,'enabled',t.tgenabled,
   'function',t.tgfoid::regprocedure::text,'definition',pg_get_triggerdef(t.oid))
   ORDER BY t.tgname COLLATE "C",n.nspname COLLATE "C",c.relname COLLATE "C"),'[]'::jsonb)
   FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
   WHERE NOT t.tgisinternal AND (t.tgrelid IN (SELECT oid FROM tables) OR (n.nspname||'.'||c.relname,t.tgname) IN (('public.listings','invalidate_offer_location'),('listing_publication_private.publications','attach_offer_location'),('public.services','invalidate_offer_location'),('service_publication_private.commands','attach_offer_location'),('public.jobs','job_location_text_changed_v1'))))
 ) result)
SELECT jsonb_build_object('catalog',result,'sha256',encode(sha256(convert_to(result::text,'UTF8')),'hex')) AS result FROM facts
), edit_dependencies AS MATERIALIZED (
-- Bounded catalog metadata only; no application rows or credentials.
WITH requested(schema,name) AS (VALUES ('public','lock_my_listing_basics_v1'),('public','public_listing_detail_field_spec_v1'),('public','listing_basics_search_text_v1')),
 functions AS MATERIALIZED (SELECT p.*,n.nspname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN requested w ON (w.schema,w.name)=(n.nspname,p.proname)),
 roles AS MATERIALIZED (SELECT oid,rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')),
 facts AS (SELECT jsonb_build_object('format','selqiro-listing-details-dependencies-v1','function_count',(SELECT count(*) FROM functions),
  'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')' name,jsonb_build_object(
    'name',nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',
    'owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',l.lanname,
    'result',pg_get_function_result(p.oid),'arguments',pg_get_function_identity_arguments(p.oid),
    'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
    'config',to_jsonb(p.proconfig),'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
    'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
      ORDER BY r.rolname COLLATE "C") FROM roles r)) facts
   FROM functions p JOIN pg_language l ON l.oid=p.prolang ORDER BY nspname COLLATE "C",proname COLLATE "C",p.oid LIMIT 16
  ) x), 'columns',(SELECT jsonb_agg(jsonb_build_object('name',w.name,'present',a.attnum IS NOT NULL,
 'type',format_type(a.atttypid,a.atttypmod),'not_null',a.attnotnull,'identity',a.attidentity,
 'generated',a.attgenerated,'default',pg_get_expr(d.adbin,d.adrelid),'acl',to_jsonb(a.attacl)) ORDER BY w.name COLLATE "C")
 FROM (VALUES ('category'),('subcategory'),('details'),('manufacturer'),('part_number'),('oem_number'),('vehicle_brand'),('vehicle_model'),('vehicle_year'),('engine'),('search_text'),('updated_by_user_id')) w(name)
 LEFT JOIN pg_attribute a ON a.attrelid='public.listings'::regclass AND a.attname=w.name AND a.attnum>0 AND NOT a.attisdropped
 LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum)
 ) catalog)
SELECT jsonb_build_object('catalog',catalog,'sha256',encode(sha256(convert_to(catalog::text,'UTF8')),'hex')) result FROM facts
), facts AS (SELECT jsonb_build_object(
 'accepted_offer_baseline',retained_base.result->>'baseline_sha256',
 'accepted_offer_contract',retained_offer.result->>'sha256',
 'listing_edit_dependencies',edit_dependencies.result->>'sha256') value,
 retained_base.result->>'coverage' coverage
 FROM retained_base CROSS JOIN retained_offer CROSS JOIN edit_dependencies)
SELECT jsonb_build_object('coverage',coverage,'facts',value,
 'baseline_sha256',encode(sha256(convert_to(value::text,'UTF8')),'hex')) result FROM facts
 ) q;
 IF observed->>'coverage' IS DISTINCT FROM 'complete' OR observed->>'baseline_sha256' IS DISTINCT FROM '48d07f09b567cc5b3867632b7a2ce7c0c041e247772191ca7950c23c0342f018' THEN
  RAISE EXCEPTION 'LISTING_DETAILS_BASELINE_MISMATCH' USING ERRCODE='55000'; END IF;
END;
$listing_edit_baseline$;
DO $listing_edit_absence$
BEGIN
 IF EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE (n.nspname='public' AND p.proname IN ('get_my_listing_details_v1','save_my_listing_details_v1')) OR (n.nspname='offer_location_private' AND p.proname IN ('lock_listing_details_v1','listing_details_snapshot_v1','apply_listing_detail_changes_v1'))) THEN RAISE EXCEPTION 'LISTING_DETAILS_PARTIAL_OR_EXISTING_RELEASE' USING ERRCODE='55000'; END IF;
END;
$listing_edit_absence$;
-- Additive owner editing for ordinary published listings. The basic/price CAS,
-- publication evidence, photos and profile location retain their existing contracts.
CREATE FUNCTION offer_location_private.lock_listing_details_v1(
 p_listing_id text,p_identity uuid,p_actor uuid,p_write boolean
) RETURNS public.listings LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path=pg_catalog SET lock_timeout='2s' AS $details_owner$
DECLARE v_row public.listings;
BEGIN
 IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_actor THEN
  RAISE EXCEPTION 'listing_details_identity_required' USING ERRCODE='42501'; END IF;
 -- Preserve the account -> profile -> identity -> attempt -> publication -> row order.
 PERFORM profile_location_private.lock_owner(p_actor,p_identity);
 PERFORM 1 FROM listing_publication_private.attempts a
  JOIN listing_publication_private.publications p ON p.attempt_id=a.id
  WHERE p.listing_id::text=p_listing_id AND a.identity_id=p_identity
   AND a.state='published' AND p.state='published' FOR SHARE OF a,p;
 IF NOT FOUND THEN RAISE EXCEPTION 'listing_details_identity_required' USING ERRCODE='42501'; END IF;
 v_row:=public.lock_my_listing_basics_v1(p_listing_id,p_identity,p_write);
 RETURN v_row;
END;
$details_owner$;

CREATE FUNCTION offer_location_private.listing_details_snapshot_v1(p_row public.listings)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $details_snapshot$
DECLARE v_path text[]; v_fields jsonb:='{}'; v_specs jsonb; v_spec jsonb; v_key text; v_value jsonb;
 v_attrs jsonb; v_binding uuid; v_location jsonb; v_baseline text;
BEGIN
 v_path:=ARRAY[p_row.category,p_row.subcategory];
 IF jsonb_typeof(p_row.details->'detailCategory')='string' AND p_row.details->>'detailCategory'<>'' THEN
  v_path:=v_path||ARRAY[p_row.details->>'detailCategory']; END IF;
 v_attrs:=jsonb_build_object('manufacturer',p_row.manufacturer,'part_number',p_row.part_number,
  'oem_number',p_row.oem_number,'vehicle_brand',p_row.vehicle_brand,'vehicle_model',p_row.vehicle_model,
  'vehicle_year',p_row.vehicle_year,'engine',p_row.engine);
 v_specs:=public.public_listing_detail_field_spec_v1(v_path);
 -- These two authored fields are intentionally excluded from the retained
 -- public projection. Their owner can still view/edit the same creation fields.
 IF v_path=ARRAY['vehicles','aviation','aircraft_parts']::text[] THEN
  v_specs:=v_specs||'[{"key":"certification_documents"}]'::jsonb;
 ELSIF v_path=ARRAY['electronics','gaming']::text[] THEN
  v_specs:=v_specs||'[{"key":"online_account_included"}]'::jsonb;
 END IF;
 FOR v_spec IN SELECT value FROM jsonb_array_elements(v_specs) LOOP
  v_key:=v_spec->>'key';
  IF v_key='condition' THEN CONTINUE; END IF;
  v_value:=CASE WHEN v_attrs ? v_key AND v_attrs->v_key<>'null'::jsonb THEN v_attrs->v_key ELSE p_row.details->v_key END;
  v_fields:=v_fields||jsonb_build_object(v_key,CASE WHEN jsonb_typeof(v_value) IN ('string','number','boolean')
   THEN v_value#>>'{}' ELSE '' END);
 END LOOP;
 SELECT c.binding_id,c.location INTO v_binding,v_location
  FROM offer_location_private.listing_locations l
  JOIN offer_location_private.command_locations c ON c.binding_id=l.binding_id
  WHERE l.listing_id=p_row.id AND c.identity_id=p_row.identity_id AND c.offer_kind='listing';
 -- Hash the full retained values, not the editable projection. Unknown JSON keys
 -- and legacy values participate in CAS and are never silently dropped on save.
 v_baseline:=encode(sha256(convert_to(jsonb_build_object('listing_id',p_row.id::text,'identity_id',p_row.identity_id,
  'category',p_row.category,'subcategory',p_row.subcategory,'details',p_row.details,'attributes',v_attrs,
  'country',p_row.country,'city',p_row.city,'latitude',p_row.listing_lat,'longitude',p_row.listing_lng,
  'binding_id',v_binding,'location',v_location)::text,'UTF8')),'hex');
 IF v_location IS NOT NULL AND (p_row.country IS DISTINCT FROM v_location->>'country_name'
  OR p_row.city IS DISTINCT FROM v_location->>'place_name') THEN v_location:=NULL; END IF;
 RETURN jsonb_build_object('schema_version',1,'listing_id',p_row.id::text,'identity_id',p_row.identity_id,
  'category_path',to_jsonb(v_path),'fields',v_fields,'baseline',v_baseline,
  'location',v_location,'country',p_row.country,'city',p_row.city);
END;
$details_snapshot$;

CREATE FUNCTION offer_location_private.apply_listing_detail_changes_v1(p_row public.listings,p_changes jsonb)
RETURNS public.listings LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $details_patch$
DECLARE v_row public.listings:=p_row; v_fields jsonb; v_key text; v_value jsonb; v_text text; v_limit integer;
BEGIN
 IF jsonb_typeof(p_changes) IS DISTINCT FROM 'object' OR octet_length(p_changes::text)>65536
  OR (SELECT count(*) FROM jsonb_object_keys(p_changes))>64 THEN
  RAISE EXCEPTION 'listing_details_invalid' USING ERRCODE='22023'; END IF;
 v_fields:=offer_location_private.listing_details_snapshot_v1(p_row)->'fields';
 FOR v_key,v_value IN SELECT key,value FROM jsonb_each(p_changes) LOOP
  IF NOT v_fields ? v_key OR jsonb_typeof(v_value) IS DISTINCT FROM 'string' THEN
   RAISE EXCEPTION 'listing_details_invalid' USING ERRCODE='22023'; END IF;
  v_text:=v_value#>>'{}';
  v_limit:=CASE WHEN v_key='vehicle_year' THEN 20
   WHEN v_key IN ('manufacturer','part_number','oem_number','vehicle_brand','vehicle_model','engine') THEN 160 ELSE 1000 END;
  IF char_length(v_text)>v_limit THEN RAISE EXCEPTION 'listing_details_invalid' USING ERRCODE='22023'; END IF;
  -- Preserve the native type of unchanged 0/false and all other untouched values.
  IF v_text IS NOT DISTINCT FROM v_fields->>v_key THEN CONTINUE; END IF;
  CASE v_key
   WHEN 'manufacturer' THEN v_row.manufacturer:=nullif(v_text,'');
   WHEN 'part_number' THEN v_row.part_number:=nullif(v_text,'');
   WHEN 'oem_number' THEN v_row.oem_number:=nullif(v_text,'');
   WHEN 'vehicle_brand' THEN v_row.vehicle_brand:=nullif(v_text,'');
   WHEN 'vehicle_model' THEN v_row.vehicle_model:=nullif(v_text,'');
   WHEN 'vehicle_year' THEN v_row.vehicle_year:=nullif(v_text,'');
   WHEN 'engine' THEN v_row.engine:=nullif(v_text,'');
   ELSE
    IF v_row.details IS NOT NULL AND jsonb_typeof(v_row.details) IS DISTINCT FROM 'object' THEN
     RAISE EXCEPTION 'listing_details_invalid' USING ERRCODE='22023'; END IF;
    v_row.details:=CASE WHEN v_text='' THEN coalesce(v_row.details,'{}'::jsonb)-v_key
     ELSE jsonb_set(coalesce(v_row.details,'{}'::jsonb),ARRAY[v_key],to_jsonb(v_text),true) END;
  END CASE;
  IF v_key IN ('manufacturer','part_number','oem_number','vehicle_brand','vehicle_model','vehicle_year','engine')
   AND jsonb_typeof(v_row.details)='object' THEN
   -- One edited attribute replaces that same legacy JSON fallback as well.
   v_row.details:=v_row.details-v_key;
  END IF;
 END LOOP;
 RETURN v_row;
END;
$details_patch$;

CREATE FUNCTION public.get_my_listing_details_v1(p_listing_id text,p_expected_identity_id uuid,p_expected_actor_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $details_read$
DECLARE v_row public.listings;
BEGIN
 v_row:=offer_location_private.lock_listing_details_v1(p_listing_id,p_expected_identity_id,p_expected_actor_id,false);
 RETURN jsonb_build_object('schema_version',1,'actor_id',p_expected_actor_id,
  'snapshot',offer_location_private.listing_details_snapshot_v1(v_row));
END;
$details_read$;

CREATE FUNCTION public.save_my_listing_details_v1(p_listing_id text,p_expected_identity_id uuid,p_expected_actor_id uuid,
 p_request_key uuid,p_expected_baseline text,p_detail_changes jsonb,p_location_command jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $details_save$
DECLARE v_row public.listings; v_next public.listings; v_snapshot jsonb; v_location jsonb;
 v_binding uuid; v_changed boolean; v_location_changed boolean;
BEGIN
 v_row:=offer_location_private.lock_listing_details_v1(p_listing_id,p_expected_identity_id,p_expected_actor_id,true);
 IF p_request_key IS NULL OR p_expected_baseline IS NULL OR p_expected_baseline !~ '^[0-9a-f]{64}$'
  OR jsonb_typeof(p_location_command) IS DISTINCT FROM 'object'
  OR p_location_command->>'action' IS NULL OR p_location_command->>'action' NOT IN ('keep','clear','select') THEN
  RAISE EXCEPTION 'listing_details_invalid' USING ERRCODE='22023'; END IF;
 v_snapshot:=offer_location_private.listing_details_snapshot_v1(v_row);
 IF v_snapshot->>'baseline' IS DISTINCT FROM p_expected_baseline THEN
  RAISE EXCEPTION 'listing_details_conflict' USING ERRCODE='40001'; END IF;
 -- A fresh edit can never rebind an original publication or another edit request.
 IF EXISTS(SELECT 1 FROM offer_location_private.command_locations
  WHERE user_id=p_expected_actor_id AND offer_kind='listing' AND request_key=p_request_key) THEN
  RAISE EXCEPTION 'listing_details_conflict' USING ERRCODE='40001'; END IF;
 v_next:=offer_location_private.apply_listing_detail_changes_v1(v_row,p_detail_changes);
 v_location:=offer_location_private.resolve_location(p_expected_actor_id,p_expected_identity_id,
  'listing',p_request_key,p_location_command,nullif(v_snapshot->'location','null'::jsonb));
 IF p_location_command->>'action'<>'keep' THEN
  v_next.country:=v_location->>'country_name'; v_next.city:=v_location->>'place_name';
  v_next.listing_lat:=NULL; v_next.listing_lng:=NULL;
 END IF;
 v_location_changed:=v_location IS DISTINCT FROM nullif(v_snapshot->'location','null'::jsonb)
  OR ROW(v_row.country,v_row.city,v_row.listing_lat,v_row.listing_lng)
   IS DISTINCT FROM ROW(v_next.country,v_next.city,v_next.listing_lat,v_next.listing_lng);
 v_changed:=v_location_changed OR ROW(v_row.details,v_row.manufacturer,v_row.part_number,v_row.oem_number,
  v_row.vehicle_brand,v_row.vehicle_model,v_row.vehicle_year,v_row.engine)
  IS DISTINCT FROM ROW(v_next.details,v_next.manufacturer,v_next.part_number,v_next.oem_number,
   v_next.vehicle_brand,v_next.vehicle_model,v_next.vehicle_year,v_next.engine);
 IF v_changed THEN
  UPDATE public.listings SET details=v_next.details,manufacturer=v_next.manufacturer,part_number=v_next.part_number,
   oem_number=v_next.oem_number,vehicle_brand=v_next.vehicle_brand,vehicle_model=v_next.vehicle_model,
   vehicle_year=v_next.vehicle_year,engine=v_next.engine,country=v_next.country,city=v_next.city,
   listing_lat=v_next.listing_lat,listing_lng=v_next.listing_lng,
   search_text=public.listing_basics_search_text_v1(v_next),updated_by_user_id=p_expected_actor_id WHERE id=v_row.id
   RETURNING * INTO v_next;
  IF v_location_changed THEN
   v_binding:=offer_location_private.bind_location(p_expected_actor_id,p_expected_identity_id,'listing',p_request_key,v_location);
   -- The retained invalidation trigger ran with the text update above. Attach the
   -- newly confirmed point afterwards, atomically with the authored field changes.
   INSERT INTO offer_location_private.listing_locations(listing_id,binding_id) VALUES(v_row.id,v_binding)
    ON CONFLICT(listing_id) DO UPDATE SET binding_id=EXCLUDED.binding_id;
  END IF;
 END IF;
 PERFORM offer_location_private.consume_selection(p_expected_actor_id,p_expected_identity_id,p_location_command);
 RETURN jsonb_build_object('schema_version',1,'actor_id',p_expected_actor_id,'changed',v_changed,
  'snapshot',offer_location_private.listing_details_snapshot_v1(v_next));
END;
$details_save$;

ALTER FUNCTION offer_location_private.lock_listing_details_v1(text,uuid,uuid,boolean) OWNER TO postgres;
ALTER FUNCTION offer_location_private.listing_details_snapshot_v1(public.listings) OWNER TO postgres;
ALTER FUNCTION offer_location_private.apply_listing_detail_changes_v1(public.listings,jsonb) OWNER TO postgres;
ALTER FUNCTION public.get_my_listing_details_v1(text,uuid,uuid) OWNER TO postgres;
ALTER FUNCTION public.save_my_listing_details_v1(text,uuid,uuid,uuid,text,jsonb,jsonb) OWNER TO postgres;
REVOKE ALL ON FUNCTION offer_location_private.lock_listing_details_v1(text,uuid,uuid,boolean),
 offer_location_private.listing_details_snapshot_v1(public.listings),
 offer_location_private.apply_listing_detail_changes_v1(public.listings,jsonb),
 public.get_my_listing_details_v1(text,uuid,uuid),public.save_my_listing_details_v1(text,uuid,uuid,uuid,text,jsonb,jsonb)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_my_listing_details_v1(text,uuid,uuid),
 public.save_my_listing_details_v1(text,uuid,uuid,uuid,text,jsonb,jsonb) TO authenticated;

NOTIFY pgrst, 'reload schema';
DO $listing_edit_baseline$
DECLARE observed jsonb;
BEGIN
 SELECT q.result INTO observed FROM (
-- Exact accepted 8ff6207 database prerequisites; only the five new
-- function names are projected out and checked separately by the new contract.
WITH retained_base AS MATERIALIZED (
-- Bounded metadata only. Source-derived listing/service pins and the
-- accepted job/profile/address contracts are verified independently of user rows.
WITH profile_base AS MATERIALIZED (
-- Metadata only. Existing bodies/ACLs remain pinned; only the two new,
-- separately pinned invalidation triggers are excluded from retained scopes.
WITH prior AS MATERIALIZED (
-- Metadata only. Both already accepted contracts remain byte-for-byte pinned.
WITH legacy AS MATERIALIZED (
-- Exact accepted catalog scope, excluding only this release’s separately pinned trigger.
WITH requested_relations(name) AS (VALUES
('public.profiles'),
('public.identities'),
('public.identity_profiles'),
('public.business_accounts'),
('public.business_members'),
('account_lifecycle_private.account_states')
), requested_functions(signature,name,argument_types,required) AS (VALUES
('auth.uid()','auth.uid',ARRAY[]::text[],true),
('profile_editor_private.touch_revision()','profile_editor_private.touch_revision',ARRAY[]::text[],true),
('profile_editor_private.lock_owner(uuid,uuid)','profile_editor_private.lock_owner',ARRAY['uuid','uuid']::text[],true),
('profile_editor_private.snapshot(uuid,public.identities,public.identity_profiles)','profile_editor_private.snapshot',ARRAY['uuid','public.identities','public.identity_profiles']::text[],true),
('public.get_my_profile_editor_v1(uuid,uuid)','public.get_my_profile_editor_v1',ARRAY['uuid','uuid']::text[],true),
('public.save_my_profile_editor_v1(uuid,uuid,uuid,jsonb)','public.save_my_profile_editor_v1',ARRAY['uuid','uuid','uuid','jsonb']::text[],true),
('account_lifecycle_private.account_is_available(uuid)','account_lifecycle_private.account_is_available',ARRAY['uuid']::text[],true),
('public.get_my_active_identity_profile_details()','public.get_my_active_identity_profile_details',ARRAY[]::text[],false),
('public.update_my_active_identity_location(text,text,double precision,double precision)','public.update_my_active_identity_location',ARRAY['text','text','double precision','double precision']::text[],false),
('public.save_my_active_identity_profile(text,text,text,text,text,text)','public.save_my_active_identity_profile',ARRAY['text','text','text','text','text','text']::text[],false),
('public.get_store_by_slug(text)','public.get_store_by_slug',ARRAY['text']::text[],true)
), relation_requests AS MATERIALIZED (
 SELECT r.name,n.oid schema_oid,c.oid relation_oid,c.relkind,
 n.oid IS NOT NULL schema_present,
 CASE WHEN n.oid IS NULL THEN false ELSE has_schema_privilege(current_user,n.oid,'USAGE') END schema_usage
 FROM requested_relations r LEFT JOIN pg_namespace n ON n.nspname=split_part(r.name,'.',1)
 LEFT JOIN pg_class c ON c.relnamespace=n.oid AND c.relname=split_part(r.name,'.',2)
), scoped_relations AS MATERIALIZED (
 SELECT r.name,c.* FROM relation_requests r JOIN pg_class c ON c.oid=r.relation_oid
 WHERE c.relkind IN ('r','p')
), scoped_columns AS MATERIALIZED (
 SELECT r.name relation_name,a.*,d.adbin,d.adrelid FROM scoped_relations r
 JOIN pg_attribute a ON a.attrelid=r.oid AND a.attnum>0 AND NOT a.attisdropped
 LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
), fixed_functions AS MATERIALIZED (
 SELECT p.oid,r.signature FROM requested_functions r
 JOIN pg_namespace n ON n.nspname=split_part(r.name,'.',1)
 JOIN pg_proc p ON p.pronamespace=n.oid AND p.proname=split_part(r.name,'.',2) AND p.prokind='f'
 WHERE ARRAY(SELECT format_type(t,NULL) FROM unnest(p.proargtypes::oid[]) WITH ORDINALITY a(t,k) ORDER BY k)=r.argument_types
), function_requests AS MATERIALIZED (
 SELECT r.signature,r.required,EXISTS(SELECT 1 FROM fixed_functions f WHERE f.signature=r.signature) present,
 (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname||'.'||p.proname=r.name AND p.prokind='f') overloads FROM requested_functions r
), scoped_triggers AS MATERIALIZED (
 SELECT t.* FROM pg_trigger t WHERE t.tgrelid IN (SELECT oid FROM scoped_relations) AND NOT t.tgisinternal AND NOT (t.tgname='profile_location_text_changed_v1' AND t.tgrelid=to_regclass('public.identity_profiles')) AND NOT (t.tgname='business_address_text_changed_v1' AND t.tgrelid=to_regclass('public.identity_profiles'))
), function_scope AS MATERIALIZED (
 SELECT oid FROM fixed_functions UNION SELECT tgfoid FROM scoped_triggers
), roles AS MATERIALIZED (
 SELECT oid,rolname,rolsuper,rolbypassrls,rolinherit,rolcanlogin FROM pg_roles
 WHERE rolname IN ('anon','authenticated','service_role')
), requested_extensions(name) AS (VALUES
('postgis'),('pg_trgm'),('unaccent')
), scoped_extensions AS MATERIALIZED (
 SELECT e.* FROM pg_extension e JOIN requested_extensions r ON r.name=e.extname
), scoped_schemas AS MATERIALIZED (
 SELECT n.* FROM pg_namespace n WHERE n.oid IN (SELECT schema_oid FROM relation_requests)
 OR n.oid IN (SELECT p.pronamespace FROM pg_proc p JOIN function_scope f ON f.oid=p.oid)
 OR n.oid IN (SELECT extnamespace FROM scoped_extensions)
), scoped_policies AS MATERIALIZED (
 SELECT p.*,r.name relation_name FROM pg_policy p JOIN scoped_relations r ON r.oid=p.polrelid
), scoped_defaults AS MATERIALIZED (
 SELECT a.*,CASE WHEN a.defaclnamespace=0 THEN '*' ELSE n.nspname::text END schema_name
 FROM pg_default_acl a JOIN pg_roles o ON o.oid=a.defaclrole AND o.rolname='postgres'
 LEFT JOIN pg_namespace n ON n.oid=a.defaclnamespace
 WHERE a.defaclobjtype IN ('r','S','f','T','n') AND (a.defaclnamespace=0 OR n.nspname IN ('public','profile_editor_private','account_lifecycle_private'))
), scoped_extension_types AS MATERIALIZED (
 SELECT t.*,e.extname,n.nspname FROM pg_type t JOIN pg_namespace n ON n.oid=t.typnamespace
 JOIN pg_depend d ON d.classid='pg_type'::regclass AND d.objid=t.oid AND d.refclassid='pg_extension'::regclass AND d.deptype='e'
 JOIN scoped_extensions e ON e.oid=d.refobjid AND e.extname='postgis'
 WHERE t.typname IN ('geometry','geography')
), requested_auth_columns(name) AS (VALUES
('id'),('created_at'),('deleted_at'),('banned_until')
)
, schemas_raw AS MATERIALIZED (SELECT n.nspname sort_key,jsonb_build_object('name',n.nspname,'owner',pg_get_userbyid(n.nspowner),'observer_usage',has_schema_privilege(current_user,n.oid,'USAGE'),'acl_sha256',encode(sha256(convert_to((coalesce(n.nspacl,acldefault('n',n.nspowner)))::text,'UTF8')),'hex')) facts FROM scoped_schemas n)
, schemas_bounded AS MATERIALIZED (SELECT sort_key,facts FROM schemas_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 16)
, roles_raw AS MATERIALIZED (SELECT rolname sort_key,jsonb_build_object('name',rolname,'superuser',rolsuper,'bypass_rls',rolbypassrls,'inherit',rolinherit,'can_login',rolcanlogin) facts FROM roles)
, roles_bounded AS MATERIALIZED (SELECT sort_key,facts FROM roles_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 3)
, relations_raw AS MATERIALIZED (SELECT r.name sort_key,jsonb_build_object('name',r.name,'kind',r.relkind,'owner',pg_get_userbyid(r.relowner),'rls',r.relrowsecurity,'force_rls',r.relforcerowsecurity,'observer_select',has_table_privilege(current_user,r.oid,'SELECT'),'acl_sha256',encode(sha256(convert_to((coalesce(r.relacl,acldefault('r',r.relowner)))::text,'UTF8')),'hex')) facts FROM scoped_relations r)
, relations_bounded AS MATERIALIZED (SELECT sort_key,facts FROM relations_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 6)
, columns_raw AS MATERIALIZED (SELECT a.relation_name||':'||lpad(a.attnum::text,5,'0') sort_key,jsonb_build_object('relation',a.relation_name,'name',a.attname,'position',a.attnum,'type',format_type(a.atttypid,a.atttypmod),'not_null',a.attnotnull,'identity',a.attidentity,'generated',a.attgenerated,'default_sha256',CASE WHEN pg_get_expr(a.adbin,a.adrelid) IS NULL THEN NULL ELSE encode(sha256(convert_to((pg_get_expr(a.adbin,a.adrelid))::text,'UTF8')),'hex') END,'acl_sha256',CASE WHEN a.attacl IS NULL THEN NULL ELSE encode(sha256(convert_to((a.attacl)::text,'UTF8')),'hex') END) facts FROM scoped_columns a)
, columns_bounded AS MATERIALIZED (SELECT sort_key,facts FROM columns_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 320)
, constraints_raw AS MATERIALIZED (SELECT r.name||':'||c.conname sort_key,jsonb_build_object(
 'relation',r.name,'name',c.conname,'kind',c.contype,'validated',c.convalidated,'deferrable',c.condeferrable,'initially_deferred',c.condeferred,
 'columns',(SELECT coalesce(jsonb_agg(a.attname ORDER BY k),'[]'::jsonb) FROM unnest(c.conkey) WITH ORDINALITY x(attnum,k) JOIN pg_attribute a ON a.attrelid=c.conrelid AND a.attnum=x.attnum),
 'referenced_relation',CASE WHEN c.confrelid=0 THEN NULL ELSE rn.nspname||'.'||rc.relname END,
 'referenced_columns',(SELECT coalesce(jsonb_agg(a.attname ORDER BY k),'[]'::jsonb) FROM unnest(c.confkey) WITH ORDINALITY x(attnum,k) JOIN pg_attribute a ON a.attrelid=c.confrelid AND a.attnum=x.attnum),
 'definition_sha256',encode(sha256(convert_to((pg_get_constraintdef(c.oid,true))::text,'UTF8')),'hex')) facts
 FROM scoped_relations r JOIN pg_constraint c ON c.conrelid=r.oid
 LEFT JOIN pg_class rc ON rc.oid=c.confrelid LEFT JOIN pg_namespace rn ON rn.oid=rc.relnamespace)
, constraints_bounded AS MATERIALIZED (SELECT sort_key,facts FROM constraints_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 128)
, indexes_raw AS MATERIALIZED (SELECT r.name||':'||ci.relname sort_key,jsonb_build_object(
 'relation',r.name,'name',ci.relname,'method',am.amname,'unique',i.indisunique,'primary',i.indisprimary,'valid',i.indisvalid,'ready',i.indisready,
 'key_columns',(SELECT coalesce(jsonb_agg(CASE WHEN x.attnum=0 THEN '[expression]' ELSE a.attname::text END ORDER BY k),'[]'::jsonb)
 FROM unnest(i.indkey::smallint[]) WITH ORDINALITY x(attnum,k) LEFT JOIN pg_attribute a ON a.attrelid=i.indrelid AND a.attnum=x.attnum WHERE k<=i.indnkeyatts),
 'has_expressions',i.indexprs IS NOT NULL,'partial',i.indpred IS NOT NULL,
 'definition_sha256',encode(sha256(convert_to((pg_get_indexdef(i.indexrelid))::text,'UTF8')),'hex')) facts FROM scoped_relations r
 JOIN pg_index i ON i.indrelid=r.oid JOIN pg_class ci ON ci.oid=i.indexrelid JOIN pg_am am ON am.oid=ci.relam)
, indexes_bounded AS MATERIALIZED (SELECT sort_key,facts FROM indexes_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 128)
, triggers_raw AS MATERIALIZED (SELECT r.name||':'||t.tgname sort_key,jsonb_build_object('relation',r.name,'name',t.tgname,'enabled',t.tgenabled,'event_mask',t.tgtype,'function',n.nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')','argument_count',t.tgnargs,'arguments_sha256',encode(sha256(t.tgargs),'hex'),'when_sha256',CASE WHEN t.tgqual::text IS NULL THEN NULL ELSE encode(sha256(convert_to((t.tgqual::text)::text,'UTF8')),'hex') END,'definition_sha256',encode(sha256(convert_to((pg_get_triggerdef(t.oid))::text,'UTF8')),'hex')) facts FROM scoped_triggers t JOIN scoped_relations r ON r.oid=t.tgrelid JOIN pg_proc p ON p.oid=t.tgfoid JOIN pg_namespace n ON n.oid=p.pronamespace)
, triggers_bounded AS MATERIALIZED (SELECT sort_key,facts FROM triggers_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 48)
, policies_raw AS MATERIALIZED (SELECT p.relation_name||':'||p.polname sort_key,jsonb_build_object('relation',p.relation_name,'name',p.polname,'command',p.polcmd,'permissive',p.polpermissive,'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY x) FROM unnest(p.polroles) x),'using_sha256',CASE WHEN pg_get_expr(p.polqual,p.polrelid) IS NULL THEN NULL ELSE encode(sha256(convert_to((pg_get_expr(p.polqual,p.polrelid))::text,'UTF8')),'hex') END,'check_sha256',CASE WHEN pg_get_expr(p.polwithcheck,p.polrelid) IS NULL THEN NULL ELSE encode(sha256(convert_to((pg_get_expr(p.polwithcheck,p.polrelid))::text,'UTF8')),'hex') END) facts FROM scoped_policies p)
, policies_bounded AS MATERIALIZED (SELECT sort_key,facts FROM policies_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 128)
, policy_dependencies_raw AS MATERIALIZED (SELECT DISTINCT s.relation_name||':'||s.polname||':'||n.nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')' sort_key,jsonb_build_object('policy',s.relation_name||':'||s.polname,'function',n.nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')','dependency_type',d.deptype) facts FROM scoped_policies s JOIN pg_depend d ON d.classid='pg_policy'::regclass AND d.objid=s.oid AND d.refclassid='pg_proc'::regclass JOIN pg_proc p ON p.oid=d.refobjid JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname NOT IN ('pg_catalog','information_schema'))
, policy_dependencies_bounded AS MATERIALIZED (SELECT sort_key,facts FROM policy_dependencies_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 128)
, functions_raw AS MATERIALIZED (SELECT n.nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')' sort_key,jsonb_build_object('signature',n.nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')','name',n.nspname||'.'||p.proname,'origins',to_jsonb(array_remove(ARRAY[CASE WHEN EXISTS(SELECT 1 FROM fixed_functions f WHERE f.oid=p.oid) THEN 'fixed' END,CASE WHEN EXISTS(SELECT 1 FROM scoped_triggers t WHERE t.tgfoid=p.oid) THEN 'trigger' END],NULL)),'kind',p.prokind,'owner',pg_get_userbyid(p.proowner),'language',l.lanname,'result_type',format_type(p.prorettype,NULL),'argument_types',(SELECT coalesce(jsonb_agg(format_type(t,NULL) ORDER BY k),'[]'::jsonb) FROM unnest(p.proargtypes::oid[]) WITH ORDINALITY a(t,k)),'definer',p.prosecdef,'volatility',p.provolatile,'parallel',p.proparallel,'strict',p.proisstrict,'leakproof',p.proleakproof,'returns_set',p.proretset,'body_bytes',octet_length(convert_to(p.prosrc,'UTF8')),'body_sha256',encode(sha256(convert_to((p.prosrc)::text,'UTF8')),'hex'),'definition_sha256',encode(sha256(convert_to((pg_get_functiondef(p.oid))::text,'UTF8')),'hex'),'config_sha256',CASE WHEN p.proconfig IS NULL THEN NULL ELSE encode(sha256(convert_to((p.proconfig)::text,'UTF8')),'hex') END,'default_arguments_sha256',CASE WHEN pg_get_expr(p.proargdefaults,0) IS NULL THEN NULL ELSE encode(sha256(convert_to((pg_get_expr(p.proargdefaults,0))::text,'UTF8')),'hex') END,'acl_sha256',encode(sha256(convert_to((coalesce(p.proacl,acldefault('f',p.proowner)))::text,'UTF8')),'hex')) facts FROM function_scope f JOIN pg_proc p ON p.oid=f.oid JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang)
, functions_bounded AS MATERIALIZED (SELECT sort_key,facts FROM functions_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 64)
, grants_raw AS MATERIALIZED (SELECT g.object_kind||g.object_name||g.grantor||g.grantee||g.privilege sort_key,to_jsonb(g) facts FROM (
 SELECT 'schema'::text object_kind,n.nspname::text object_name,pg_get_userbyid(a.grantor) grantor,
 CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END grantee,a.privilege_type privilege,a.is_grantable grantable
 FROM scoped_schemas n CROSS JOIN LATERAL aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) a
 UNION ALL SELECT 'relation',r.name,pg_get_userbyid(a.grantor),
 CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,a.privilege_type,a.is_grantable
 FROM scoped_relations r CROSS JOIN LATERAL aclexplode(coalesce(r.relacl,acldefault('r',r.relowner))) a
 UNION ALL SELECT 'column',c.relation_name||'.'||c.attname,pg_get_userbyid(a.grantor),
 CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,a.privilege_type,a.is_grantable
 FROM scoped_columns c CROSS JOIN LATERAL aclexplode(c.attacl) a
 UNION ALL SELECT 'function',n.nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',pg_get_userbyid(a.grantor),
 CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,a.privilege_type,a.is_grantable
 FROM function_scope f JOIN pg_proc p ON p.oid=f.oid JOIN pg_namespace n ON n.oid=p.pronamespace
 CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
 ) g)
, grants_bounded AS MATERIALIZED (SELECT sort_key,facts FROM grants_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 2048)
, effective_privileges_raw AS MATERIALIZED (SELECT g.object_kind||g.object_name||g.role sort_key,to_jsonb(g) facts FROM (
 SELECT 'schema'::text object_kind,n.nspname::text object_name,a.rolname role,
 NULL::boolean can_select,NULL::boolean can_insert,NULL::boolean can_update,NULL::boolean can_delete,NULL::boolean can_execute,
 has_schema_privilege(a.oid,n.oid,'USAGE') can_usage,has_schema_privilege(a.oid,n.oid,'CREATE') can_create FROM scoped_schemas n CROSS JOIN roles a
 UNION ALL SELECT 'relation',r.name,a.rolname,
 has_table_privilege(a.oid,r.oid,'SELECT'),has_table_privilege(a.oid,r.oid,'INSERT'),
 has_table_privilege(a.oid,r.oid,'UPDATE'),has_table_privilege(a.oid,r.oid,'DELETE'),NULL::boolean,NULL::boolean,NULL::boolean
 FROM scoped_relations r CROSS JOIN roles a
 UNION ALL SELECT 'column',c.relation_name||'.'||c.attname,a.rolname,
 has_column_privilege(a.oid,c.attrelid,c.attnum,'SELECT'),has_column_privilege(a.oid,c.attrelid,c.attnum,'INSERT'),
 has_column_privilege(a.oid,c.attrelid,c.attnum,'UPDATE'),NULL::boolean,NULL::boolean,NULL::boolean,NULL::boolean
 FROM scoped_columns c CROSS JOIN roles a
 UNION ALL SELECT 'function',n.nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',a.rolname,NULL::boolean,NULL::boolean,NULL::boolean,NULL::boolean,
 has_function_privilege(a.oid,p.oid,'EXECUTE'),NULL::boolean,NULL::boolean
 FROM function_scope f JOIN pg_proc p ON p.oid=f.oid JOIN pg_namespace n ON n.oid=p.pronamespace CROSS JOIN roles a
 ) g)
, effective_privileges_bounded AS MATERIALIZED (SELECT sort_key,facts FROM effective_privileges_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 1536)
, default_acls_raw AS MATERIALIZED (SELECT d.schema_name||':'||d.defaclobjtype::text sort_key,jsonb_build_object('owner','postgres','schema',d.schema_name,'object_kind',d.defaclobjtype,'acl_sha256',encode(sha256(convert_to((d.defaclacl)::text,'UTF8')),'hex')) facts FROM scoped_defaults d)
, default_acls_bounded AS MATERIALIZED (SELECT sort_key,facts FROM default_acls_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 20)
, default_acl_grants_raw AS MATERIALIZED (SELECT d.schema_name||':'||d.defaclobjtype::text||':'||a.grantor||':'||a.grantee||':'||a.privilege_type sort_key,jsonb_build_object('owner','postgres','schema',d.schema_name,'object_kind',d.defaclobjtype,'grantor',pg_get_userbyid(a.grantor),'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'privilege',a.privilege_type,'grantable',a.is_grantable) facts FROM scoped_defaults d CROSS JOIN LATERAL aclexplode(d.defaclacl) a)
, default_acl_grants_bounded AS MATERIALIZED (SELECT sort_key,facts FROM default_acl_grants_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 128)
, auth_columns_raw AS MATERIALIZED (SELECT r.name sort_key,jsonb_build_object('name',r.name,'present',a.attname IS NOT NULL,'type',CASE WHEN a.attname IS NULL THEN NULL ELSE format_type(a.atttypid,a.atttypmod) END,'not_null',a.attnotnull) facts FROM requested_auth_columns r LEFT JOIN pg_namespace n ON n.nspname='auth' LEFT JOIN pg_class c ON c.relnamespace=n.oid AND c.relname='users' AND c.relkind IN ('r','p') LEFT JOIN pg_attribute a ON a.attrelid=c.oid AND a.attname=r.name AND a.attnum>0 AND NOT a.attisdropped)
, auth_columns_bounded AS MATERIALIZED (SELECT sort_key,facts FROM auth_columns_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 4)
, extensions_raw AS MATERIALIZED (SELECT r.name sort_key,jsonb_build_object('name',r.name,'available',a.name IS NOT NULL,'default_version',a.default_version,'installed',e.oid IS NOT NULL,'installed_version',e.extversion,'schema',n.nspname,'owner',CASE WHEN e.oid IS NULL THEN NULL ELSE pg_get_userbyid(e.extowner) END,'relocatable',e.extrelocatable) facts FROM requested_extensions r LEFT JOIN pg_available_extensions a ON a.name=r.name LEFT JOIN scoped_extensions e ON e.extname=r.name LEFT JOIN pg_namespace n ON n.oid=e.extnamespace)
, extensions_bounded AS MATERIALIZED (SELECT sort_key,facts FROM extensions_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 3)
, extension_types_raw AS MATERIALIZED (SELECT t.nspname||'.'||t.typname sort_key,jsonb_build_object('name',t.nspname||'.'||t.typname,'extension',t.extname,'type_name',t.typname,'kind',t.typtype) facts FROM scoped_extension_types t)
, extension_types_bounded AS MATERIALIZED (SELECT sort_key,facts FROM extension_types_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 2)
, operator_classes_raw AS MATERIALIZED (SELECT n.nspname||'.'||o.opcname||':'||am.amname sort_key,jsonb_build_object('name',n.nspname||'.'||o.opcname,'extension',e.extname,'method',am.amname,'input_type',format_type(o.opcintype,NULL),'default',o.opcdefault) facts
 FROM pg_opclass o JOIN pg_namespace n ON n.oid=o.opcnamespace JOIN pg_am am ON am.oid=o.opcmethod
 JOIN pg_depend d ON d.classid='pg_opclass'::regclass AND d.objid=o.oid AND d.refclassid='pg_extension'::regclass AND d.deptype='e'
 JOIN scoped_extensions e ON e.oid=d.refobjid
 WHERE am.amname IN ('gist','gin') AND ((e.extname='postgis' AND o.opcintype IN (SELECT oid FROM scoped_extension_types)) OR (e.extname='pg_trgm' AND o.opcintype='text'::regtype)))
, operator_classes_bounded AS MATERIALIZED (SELECT sort_key,facts FROM operator_classes_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 16)
, index_methods_raw AS MATERIALIZED (SELECT r.name sort_key,jsonb_build_object('name',r.name,'present',a.oid IS NOT NULL,'kind',a.amtype) facts FROM (VALUES ('btree'),('gist'),('gin')) AS r(name) LEFT JOIN pg_am a ON a.amname=r.name)
, index_methods_bounded AS MATERIALIZED (SELECT sort_key,facts FROM index_methods_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 3)
, measured AS MATERIALIZED (SELECT jsonb_build_object('schemas',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM schemas_bounded),'roles',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM roles_bounded),'relations',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM relations_bounded),'columns',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM columns_bounded),'constraints',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM constraints_bounded),'indexes',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM indexes_bounded),'triggers',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM triggers_bounded),'policies',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM policies_bounded),'policy_dependencies',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM policy_dependencies_bounded),'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM functions_bounded),'grants',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM grants_bounded),'effective_privileges',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM effective_privileges_bounded),'default_acls',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM default_acls_bounded),'default_acl_grants',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM default_acl_grants_bounded),'auth_columns',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM auth_columns_bounded),'extensions',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM extensions_bounded),'extension_types',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM extension_types_bounded),'operator_classes',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM operator_classes_bounded),'index_methods',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM index_methods_bounded)) catalog,jsonb_build_object('schemas',jsonb_build_object('total',(SELECT count(*) FROM schemas_raw),'returned',(SELECT count(*) FROM schemas_bounded)),'roles',jsonb_build_object('total',(SELECT count(*) FROM roles_raw),'returned',(SELECT count(*) FROM roles_bounded)),'relations',jsonb_build_object('total',(SELECT count(*) FROM relations_raw),'returned',(SELECT count(*) FROM relations_bounded)),'columns',jsonb_build_object('total',(SELECT count(*) FROM columns_raw),'returned',(SELECT count(*) FROM columns_bounded)),'constraints',jsonb_build_object('total',(SELECT count(*) FROM constraints_raw),'returned',(SELECT count(*) FROM constraints_bounded)),'indexes',jsonb_build_object('total',(SELECT count(*) FROM indexes_raw),'returned',(SELECT count(*) FROM indexes_bounded)),'triggers',jsonb_build_object('total',(SELECT count(*) FROM triggers_raw),'returned',(SELECT count(*) FROM triggers_bounded)),'policies',jsonb_build_object('total',(SELECT count(*) FROM policies_raw),'returned',(SELECT count(*) FROM policies_bounded)),'policy_dependencies',jsonb_build_object('total',(SELECT count(*) FROM policy_dependencies_raw),'returned',(SELECT count(*) FROM policy_dependencies_bounded)),'functions',jsonb_build_object('total',(SELECT count(*) FROM functions_raw),'returned',(SELECT count(*) FROM functions_bounded)),'grants',jsonb_build_object('total',(SELECT count(*) FROM grants_raw),'returned',(SELECT count(*) FROM grants_bounded)),'effective_privileges',jsonb_build_object('total',(SELECT count(*) FROM effective_privileges_raw),'returned',(SELECT count(*) FROM effective_privileges_bounded)),'default_acls',jsonb_build_object('total',(SELECT count(*) FROM default_acls_raw),'returned',(SELECT count(*) FROM default_acls_bounded)),'default_acl_grants',jsonb_build_object('total',(SELECT count(*) FROM default_acl_grants_raw),'returned',(SELECT count(*) FROM default_acl_grants_bounded)),'auth_columns',jsonb_build_object('total',(SELECT count(*) FROM auth_columns_raw),'returned',(SELECT count(*) FROM auth_columns_bounded)),'extensions',jsonb_build_object('total',(SELECT count(*) FROM extensions_raw),'returned',(SELECT count(*) FROM extensions_bounded)),'extension_types',jsonb_build_object('total',(SELECT count(*) FROM extension_types_raw),'returned',(SELECT count(*) FROM extension_types_bounded)),'operator_classes',jsonb_build_object('total',(SELECT count(*) FROM operator_classes_raw),'returned',(SELECT count(*) FROM operator_classes_bounded)),'index_methods',jsonb_build_object('total',(SELECT count(*) FROM index_methods_raw),'returned',(SELECT count(*) FROM index_methods_bounded))) counts), gathered AS MATERIALIZED (SELECT
 jsonb_build_object('format','selqiro-location-foundation-catalog-20261127-v1','read_only',current_setting('transaction_read_only')='on','user_rows_read',false,'implementation_ready',false,
 'observer',jsonb_build_object('role',current_user,'server_version_num',current_setting('server_version_num')::integer,'roles_present',(SELECT coalesce(jsonb_agg(rolname ORDER BY rolname COLLATE "C"),'[]'::jsonb) FROM roles)),
 'relation_requests',(SELECT jsonb_agg(jsonb_build_object('name',name,'present',relation_oid IS NOT NULL,'schema_present',schema_present,'schema_usage',schema_usage,'kind',relkind) ORDER BY name COLLATE "C") FROM relation_requests),
 'function_requests',(SELECT jsonb_agg(jsonb_build_object('signature',signature,'required',required,'present',present,'overloads',overloads) ORDER BY signature COLLATE "C") FROM function_requests),
 'catalog',catalog,'counts',counts,'limits',jsonb_build_object('schemas',16,'roles',3,'relations',6,'columns',320,'constraints',128,'indexes',128,'triggers',48,'policies',128,'policy_dependencies',128,'functions',64,'grants',2048,'effective_privileges',1536,'default_acls',20,'default_acl_grants',128,'auth_columns',4,'extensions',3,'extension_types',2,'operator_classes',16,'index_methods',3),'facts_sha256',encode(sha256(convert_to((catalog)::text,'UTF8')),'hex'),'coverage',jsonb_build_object('state','pending','result_limited',false,'call_graph','fixed_signatures_and_direct_attached_triggers_only','body_review','required_before_implementation','max_result_bytes',786432,'issues',to_jsonb(array_remove(ARRAY[
 CASE WHEN current_user<>'postgres' THEN 'unexpected_observer' END,
 CASE WHEN (SELECT count(*) FROM roles)<>3 THEN 'required_role_missing' END,
 CASE WHEN EXISTS(SELECT 1 FROM relation_requests WHERE relation_oid IS NULL) THEN 'required_relation_missing' END,
 CASE WHEN EXISTS(SELECT 1 FROM relation_requests WHERE relation_oid IS NOT NULL AND relkind NOT IN ('r','p')) THEN 'unsupported_relation_kind' END,
 CASE WHEN EXISTS(SELECT 1 FROM relation_requests WHERE relation_oid IS NOT NULL AND NOT schema_usage) THEN 'schema_usage_missing' END,
 CASE WHEN EXISTS(SELECT 1 FROM function_requests WHERE required AND NOT present) THEN 'required_function_missing' END,
 CASE WHEN EXISTS(SELECT 1 FROM function_requests WHERE overloads>1) THEN 'unexpected_function_overloads' END,
 CASE WHEN EXISTS(SELECT 1 FROM auth_columns_raw WHERE NOT (facts->>'present')::boolean) THEN 'required_auth_column_missing' END,
 CASE WHEN (SELECT count(*) FROM schemas_raw)>16 OR (SELECT count(*) FROM roles_raw)>3 OR (SELECT count(*) FROM relations_raw)>6 OR (SELECT count(*) FROM columns_raw)>320 OR (SELECT count(*) FROM constraints_raw)>128 OR (SELECT count(*) FROM indexes_raw)>128 OR (SELECT count(*) FROM triggers_raw)>48 OR (SELECT count(*) FROM policies_raw)>128 OR (SELECT count(*) FROM policy_dependencies_raw)>128 OR (SELECT count(*) FROM functions_raw)>64 OR (SELECT count(*) FROM grants_raw)>2048 OR (SELECT count(*) FROM effective_privileges_raw)>1536 OR (SELECT count(*) FROM default_acls_raw)>20 OR (SELECT count(*) FROM default_acl_grants_raw)>128 OR (SELECT count(*) FROM auth_columns_raw)>4 OR (SELECT count(*) FROM extensions_raw)>3 OR (SELECT count(*) FROM extension_types_raw)>2 OR (SELECT count(*) FROM operator_classes_raw)>16 OR (SELECT count(*) FROM index_methods_raw)>3 THEN 'catalog_limit' END],NULL)))) payload FROM measured)
, bounded AS MATERIALIZED (SELECT CASE WHEN octet_length(payload::text)>786176 OR payload->'coverage'->'issues' ? 'catalog_limit' THEN
 jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(payload,'{catalog}',jsonb_build_object('schemas','[]'::jsonb,'roles','[]'::jsonb,'relations','[]'::jsonb,'columns','[]'::jsonb,'constraints','[]'::jsonb,'indexes','[]'::jsonb,'triggers','[]'::jsonb,'policies','[]'::jsonb,'policy_dependencies','[]'::jsonb,'functions','[]'::jsonb,'grants','[]'::jsonb,'effective_privileges','[]'::jsonb,'default_acls','[]'::jsonb,'default_acl_grants','[]'::jsonb,'auth_columns','[]'::jsonb,'extensions','[]'::jsonb,'extension_types','[]'::jsonb,'operator_classes','[]'::jsonb,'index_methods','[]'::jsonb)),'{facts_sha256}',to_jsonb(encode(sha256(convert_to((jsonb_build_object('schemas','[]'::jsonb,'roles','[]'::jsonb,'relations','[]'::jsonb,'columns','[]'::jsonb,'constraints','[]'::jsonb,'indexes','[]'::jsonb,'triggers','[]'::jsonb,'policies','[]'::jsonb,'policy_dependencies','[]'::jsonb,'functions','[]'::jsonb,'grants','[]'::jsonb,'effective_privileges','[]'::jsonb,'default_acls','[]'::jsonb,'default_acl_grants','[]'::jsonb,'auth_columns','[]'::jsonb,'extensions','[]'::jsonb,'extension_types','[]'::jsonb,'operator_classes','[]'::jsonb,'index_methods','[]'::jsonb))::text,'UTF8')),'hex'))),'{counts}',(SELECT jsonb_object_agg(k,jsonb_set(v,'{returned}','0'::jsonb)) FROM jsonb_each(payload->'counts') AS x(k,v))),'{coverage,result_limited}','true'::jsonb),'{coverage,issues}',payload->'coverage'->'issues'||'"output_limit"'::jsonb)
 ELSE payload END payload FROM gathered)
SELECT jsonb_set(payload,'{coverage,state}',to_jsonb(CASE WHEN jsonb_array_length(payload->'coverage'->'issues')=0 THEN 'complete'::text ELSE 'limited'::text END)) AS result FROM bounded
), locality AS MATERIALIZED (
-- Metadata only. New private scope is closed; counts expose any extra object.
WITH scope AS MATERIALIZED (SELECT oid,nspname,nspowner,nspacl FROM pg_namespace WHERE nspname='profile_location_private'),
 functions AS MATERIALIZED (SELECT p.*,n.nspname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname='profile_location_private' OR (n.nspname='public' AND p.proname IN
   ('prepare_profile_location_v1','get_my_profile_editor_v2','save_my_profile_editor_v2','reserve_profile_location_lookup_v1'))),
 tables AS MATERIALIZED (SELECT c.*,n.nspname FROM pg_class c JOIN scope n ON n.oid=c.relnamespace WHERE c.relkind IN ('r','p')),
 roles AS MATERIALIZED (SELECT oid,rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')),
 facts AS (SELECT jsonb_build_object(
  'format','selqiro-profile-location-catalog-v1',
  'counts',jsonb_build_object('schemas',(SELECT count(*) FROM scope),'relations',(SELECT count(*) FROM pg_class WHERE relnamespace IN (SELECT oid FROM scope)),
   'tables',(SELECT count(*) FROM tables),'functions',(SELECT count(*) FROM functions),
   'columns',(SELECT count(*) FROM pg_attribute WHERE attrelid IN (SELECT oid FROM tables) AND attnum>0 AND NOT attisdropped),
   'constraints',(SELECT count(*) FROM pg_constraint WHERE conrelid IN (SELECT oid FROM tables)),
   'policies',(SELECT count(*) FROM pg_policy WHERE polrelid IN (SELECT oid FROM tables)),
   'table_triggers',(SELECT count(*) FROM pg_trigger WHERE tgrelid IN (SELECT oid FROM tables) AND NOT tgisinternal AND NOT (tgname='business_address_location_changed_v1' AND tgrelid=to_regclass('profile_location_private.profile_locations')))),
  'schema',(SELECT jsonb_build_object('name',nspname,'owner',pg_get_userbyid(nspowner),
   'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
    FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a),
   'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'usage',has_schema_privilege(r.oid,s.oid,'USAGE'),
    'create',has_schema_privilege(r.oid,s.oid,'CREATE')) ORDER BY r.rolname COLLATE "C") FROM roles r)) FROM scope s),
  'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')' name,jsonb_build_object(
    'name',nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',
    'owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',l.lanname,
    'result',pg_get_function_result(p.oid),'arguments',pg_get_function_identity_arguments(p.oid),
    'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
    'config',to_jsonb(p.proconfig),'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
    'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
      ORDER BY r.rolname COLLATE "C") FROM roles r)) facts
   FROM functions p JOIN pg_language l ON l.oid=p.prolang ORDER BY nspname COLLATE "C",proname COLLATE "C",p.oid LIMIT 32
  ) x),
  'tables',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT c.nspname||'.'||c.relname name,jsonb_build_object('name',c.nspname||'.'||c.relname,
    'kind',c.relkind,'owner',pg_get_userbyid(c.relowner),'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'select',has_table_privilege(r.oid,c.oid,'SELECT'),
     'insert',has_table_privilege(r.oid,c.oid,'INSERT'),'update',has_table_privilege(r.oid,c.oid,'UPDATE'),
     'delete',has_table_privilege(r.oid,c.oid,'DELETE'),'truncate',has_table_privilege(r.oid,c.oid,'TRUNCATE'),
     'references',has_table_privilege(r.oid,c.oid,'REFERENCES'),'trigger',has_table_privilege(r.oid,c.oid,'TRIGGER'),
     'maintain',has_table_privilege(r.oid,c.oid,'MAINTAIN')) ORDER BY r.rolname COLLATE "C") FROM roles r),
    'columns',(SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',format_type(a.atttypid,a.atttypmod),
     'not_null',a.attnotnull,'identity',a.attidentity,'generated',a.attgenerated,'default',pg_get_expr(d.adbin,d.adrelid),
     'acl',to_jsonb(a.attacl)) ORDER BY a.attnum) FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
     WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
    'constraints',(SELECT jsonb_agg(jsonb_build_object('name',k.conname,'kind',k.contype,'validated',k.convalidated,
     'deferrable',k.condeferrable,'definition',pg_get_constraintdef(k.oid,true)) ORDER BY k.conname COLLATE "C")
     FROM pg_constraint k WHERE k.conrelid=c.oid),
    'indexes',(SELECT jsonb_agg(jsonb_build_object('name',ci.relname,'unique',i.indisunique,'primary',i.indisprimary,
     'valid',i.indisvalid,'ready',i.indisready,'definition',pg_get_indexdef(i.indexrelid)) ORDER BY ci.relname COLLATE "C")
     FROM pg_index i JOIN pg_class ci ON ci.oid=i.indexrelid WHERE i.indrelid=c.oid)) facts
   FROM tables c ORDER BY c.relname COLLATE "C" LIMIT 16
  ) x),
  'text_invalidation_trigger',(SELECT jsonb_build_object('name',t.tgname,'enabled',t.tgenabled,
   'function',t.tgfoid::regprocedure::text,'definition',pg_get_triggerdef(t.oid)) FROM pg_trigger t
   WHERE t.tgrelid='public.identity_profiles'::regclass AND t.tgname='profile_location_text_changed_v1' AND NOT t.tgisinternal)
 ) result)
SELECT jsonb_build_object('catalog',result,'sha256',encode(sha256(convert_to(result::text,'UTF8')),'hex')) AS result FROM facts
), gathered AS (
 SELECT jsonb_build_object('legacy_sha256',legacy.result->>'facts_sha256',
  'profile_location_sha256',locality.result->>'sha256') facts,
  legacy.result#>>'{coverage,state}' legacy_coverage
 FROM legacy CROSS JOIN locality
)
SELECT jsonb_build_object('format','selqiro-public-profile-map-baseline-v1',
 'coverage',legacy_coverage,'facts',facts,
 'baseline_sha256',encode(sha256(convert_to(facts::text,'UTF8')),'hex')) AS result FROM gathered

), prior_map AS MATERIALIZED (
-- Metadata only. Include every overload or routine kind with the new public name.
WITH routines AS MATERIALIZED (
 SELECT p.*,n.nspname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname='public' AND p.proname='get_public_profile_location_v1'
), roles AS MATERIALIZED (
 SELECT oid,rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')
), facts AS (
 SELECT jsonb_build_object('format','selqiro-public-profile-map-catalog-v1',
  'counts',jsonb_build_object('routines',(SELECT count(*) FROM routines),'roles',(SELECT count(*) FROM roles)),
  'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')' name,
    jsonb_build_object(
     'name',nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',
     'owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',l.lanname,
     'result',pg_get_function_result(p.oid),'arguments',pg_get_function_identity_arguments(p.oid),
     'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
     'config',to_jsonb(p.proconfig),'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
     'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
     'grants',(SELECT jsonb_agg(jsonb_build_object(
      'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
      'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
      ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
      FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
     'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
      ORDER BY r.rolname COLLATE "C") FROM roles r)) facts
    FROM routines p JOIN pg_language l ON l.oid=p.prolang
    ORDER BY nspname COLLATE "C",proname COLLATE "C",p.oid LIMIT 16
   ) x)
 ) result
)
SELECT jsonb_build_object('catalog',result,'sha256',encode(sha256(convert_to(result::text,'UTF8')),'hex')) AS result FROM facts
), gathered AS (
 SELECT jsonb_build_object('map_base',prior.result->>'baseline_sha256',
  'profile_map',prior_map.result->>'sha256') facts,prior.result->>'coverage' coverage
 FROM prior CROSS JOIN prior_map
)
SELECT jsonb_build_object('format','selqiro-business-address-baseline-v1',
 'coverage',coverage,'facts',facts,
 'baseline_sha256',encode(sha256(convert_to(facts::text,'UTF8')),'hex')) AS result FROM gathered

), profile_address AS MATERIALIZED (
-- Metadata only. New private scope is closed; counts expose any extra object.
WITH scope AS MATERIALIZED (SELECT oid,nspname,nspowner,nspacl FROM pg_namespace WHERE nspname='profile_address_private'),
 functions AS MATERIALIZED (SELECT p.*,n.nspname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname='profile_address_private' OR (n.nspname='public' AND p.proname IN
   ('prepare_profile_address_point_v1','get_my_profile_editor_v3','save_my_profile_editor_v3','get_public_profile_location_v2'))),
 tables AS MATERIALIZED (SELECT c.*,n.nspname FROM pg_class c JOIN scope n ON n.oid=c.relnamespace WHERE c.relkind IN ('r','p')),
 roles AS MATERIALIZED (SELECT oid,rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')),
 facts AS (SELECT jsonb_build_object(
  'format','selqiro-business-address-point-catalog-v1',
  'counts',jsonb_build_object('schemas',(SELECT count(*) FROM scope),'relations',(SELECT count(*) FROM pg_class WHERE relnamespace IN (SELECT oid FROM scope)),
   'tables',(SELECT count(*) FROM tables),'functions',(SELECT count(*) FROM functions),
   'columns',(SELECT count(*) FROM pg_attribute WHERE attrelid IN (SELECT oid FROM tables) AND attnum>0 AND NOT attisdropped),
   'constraints',(SELECT count(*) FROM pg_constraint WHERE conrelid IN (SELECT oid FROM tables)),
   'policies',(SELECT count(*) FROM pg_policy WHERE polrelid IN (SELECT oid FROM tables)),
   'table_triggers',(SELECT count(*) FROM pg_trigger WHERE tgrelid IN (SELECT oid FROM tables) AND NOT tgisinternal)),
  'schema',(SELECT jsonb_build_object('name',nspname,'owner',pg_get_userbyid(nspowner),
   'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
    FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a),
   'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'usage',has_schema_privilege(r.oid,s.oid,'USAGE'),
    'create',has_schema_privilege(r.oid,s.oid,'CREATE')) ORDER BY r.rolname COLLATE "C") FROM roles r)) FROM scope s),
  'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')' name,jsonb_build_object(
    'name',nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',
    'owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',l.lanname,
    'result',pg_get_function_result(p.oid),'arguments',pg_get_function_identity_arguments(p.oid),
    'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
    'config',to_jsonb(p.proconfig),'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
    'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
      ORDER BY r.rolname COLLATE "C") FROM roles r)) facts
   FROM functions p JOIN pg_language l ON l.oid=p.prolang ORDER BY nspname COLLATE "C",proname COLLATE "C",p.oid LIMIT 32
  ) x),
  'tables',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT c.nspname||'.'||c.relname name,jsonb_build_object('name',c.nspname||'.'||c.relname,
    'kind',c.relkind,'owner',pg_get_userbyid(c.relowner),'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'select',has_table_privilege(r.oid,c.oid,'SELECT'),
     'insert',has_table_privilege(r.oid,c.oid,'INSERT'),'update',has_table_privilege(r.oid,c.oid,'UPDATE'),
     'delete',has_table_privilege(r.oid,c.oid,'DELETE'),'truncate',has_table_privilege(r.oid,c.oid,'TRUNCATE'),
     'references',has_table_privilege(r.oid,c.oid,'REFERENCES'),'trigger',has_table_privilege(r.oid,c.oid,'TRIGGER'),
     'maintain',has_table_privilege(r.oid,c.oid,'MAINTAIN')) ORDER BY r.rolname COLLATE "C") FROM roles r),
    'columns',(SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',format_type(a.atttypid,a.atttypmod),
     'not_null',a.attnotnull,'identity',a.attidentity,'generated',a.attgenerated,'default',pg_get_expr(d.adbin,d.adrelid),
     'acl',to_jsonb(a.attacl)) ORDER BY a.attnum) FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
     WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
    'constraints',(SELECT jsonb_agg(jsonb_build_object('name',k.conname,'kind',k.contype,'validated',k.convalidated,
     'deferrable',k.condeferrable,'definition',pg_get_constraintdef(k.oid,true)) ORDER BY k.conname COLLATE "C")
     FROM pg_constraint k WHERE k.conrelid=c.oid),
    'indexes',(SELECT jsonb_agg(jsonb_build_object('name',ci.relname,'unique',i.indisunique,'primary',i.indisprimary,
     'valid',i.indisvalid,'ready',i.indisready,'definition',pg_get_indexdef(i.indexrelid)) ORDER BY ci.relname COLLATE "C")
     FROM pg_index i JOIN pg_class ci ON ci.oid=i.indexrelid WHERE i.indrelid=c.oid)) facts
   FROM tables c ORDER BY c.relname COLLATE "C" LIMIT 16
  ) x),
  'invalidation_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object(
   'name',t.tgname,'relation',n.nspname||'.'||c.relname,'enabled',t.tgenabled,
   'function',t.tgfoid::regprocedure::text,'definition',pg_get_triggerdef(t.oid))
   ORDER BY t.tgname COLLATE "C",n.nspname COLLATE "C",c.relname COLLATE "C"),'[]'::jsonb)
   FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
   WHERE t.tgname IN ('business_address_text_changed_v1','business_address_location_changed_v1') AND NOT t.tgisinternal)
 ) result)
SELECT jsonb_build_object('catalog',result,'sha256',encode(sha256(convert_to(result::text,'UTF8')),'hex')) AS result FROM facts
), jobs AS MATERIALIZED (
-- Exact accepted job baseline for ASUKOHT-2; bounded catalog metadata only.
-- No application, Auth, message, image or Storage rows are read.
-- Run with search_path=pg_catalog for the accepted regprocedure/index spelling.
-- Derived from account-job-write-fence-v1/catalog-query.sql without changing its
-- fact fields, ordering or function-name bounds. This baseline excludes ONLY
-- public.jobs.job_location_text_changed_v1, whose exact target definition is
-- covered separately by new-catalog-query.sql. No other trigger is excluded.
WITH job_functions AS MATERIALIZED (
 SELECT p.oid::regprocedure::text signature,jsonb_build_object('signature',p.oid::regprocedure::text,'owner',pg_get_userbyid(p.proowner),
 'language',l.lanname,'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,
 'leakproof',p.proleakproof,'parallel',p.proparallel,'result',pg_get_function_result(p.oid),
 'arguments',p.proargnames,'defaults',pg_get_expr(p.proargdefaults,0),'config',p.proconfig,
 'body',encode(sha256(convert_to((p.prosrc)::text,'UTF8')),'hex'),'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
 'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'privilege',x.privilege_type,'grantable',x.is_grantable)
 ORDER BY pg_get_userbyid(x.grantor) COLLATE "C",(CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type COLLATE "C"),'[]'::jsonb)
 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x)) facts
 FROM (SELECT p.* FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname||'.'||p.proname IN ('jobs_private.accept_policies','jobs_private.calendar_month_after','jobs_private.content','jobs_private.current_policies','jobs_private.mutate','jobs_private.normalize_content','jobs_private.owner_fields','jobs_private.require_actor','jobs_private.require_available_accounts_v1','jobs_private.require_key','jobs_private.require_revision','listing_publication_private.assert_hosted_preview_actor','listing_publication_private.hosted_storage_contract_ready','listing_publication_private.require_actor','public.current_user_has_identity_access','public.get_my_job_policies_v1','public.get_my_job_request_v1','public.get_my_job_v1','public.get_my_jobs_v1','public.listing_actor_uid_hosted_v1','public.listing_price_currency_scale_v1','public.lock_listing_creation_actor_v1','public.normalize_listing_price_v1','public.publish_my_job_v1','public.renew_my_job_activity_v1','public.save_my_job_v1','public.set_my_job_status_v1')
 ORDER BY n.nspname COLLATE "C",p.proname COLLATE "C",p.oid LIMIT 28) p
 JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang
), job_relations AS MATERIALIZED (
 SELECT n.nspname||'.'||c.relname name,jsonb_build_object('name',n.nspname||'.'||c.relname,'kind',c.relkind,
 'owner',pg_get_userbyid(c.relowner),'rls',c.relrowsecurity,'forced',c.relforcerowsecurity,
 'columns',(SELECT coalesce(jsonb_agg(jsonb_build_object('position',a.attnum,'name',a.attname,
 'type',format_type(a.atttypid,a.atttypmod),'notnull',a.attnotnull,'identity',a.attidentity,'generated',a.attgenerated,
 'default',pg_get_expr(d.adbin,d.adrelid),'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
 'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'privilege',x.privilege_type,'grantable',x.is_grantable)
 ORDER BY pg_get_userbyid(x.grantor) COLLATE "C",(CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type COLLATE "C"),'[]'::jsonb)
 FROM aclexplode(a.attacl) x)) ORDER BY a.attnum),'[]'::jsonb)
 FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
 WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
 'constraints',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',q.conname,'type',q.contype,
 'definition',pg_get_constraintdef(q.oid),'validated',q.convalidated) ORDER BY q.conname COLLATE "C"),'[]'::jsonb)
 FROM pg_constraint q WHERE q.conrelid=c.oid AND q.contype<>'n'),
 'indexes',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',i.indexrelid::regclass::text,
 'definition',pg_get_indexdef(i.indexrelid),'valid',i.indisvalid,'ready',i.indisready,'unique',i.indisunique)
 ORDER BY (i.indexrelid::regclass::text) COLLATE "C"),'[]'::jsonb) FROM pg_index i WHERE i.indrelid=c.oid),
 'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',t.tgname,'enabled',t.tgenabled,
 'definition',pg_get_triggerdef(t.oid)) ORDER BY t.tgname COLLATE "C"),'[]'::jsonb)
 FROM pg_trigger t WHERE t.tgrelid=c.oid AND NOT t.tgisinternal
  AND NOT (c.oid=to_regclass('public.jobs') AND t.tgname='job_location_text_changed_v1')),
 'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
 'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'privilege',x.privilege_type,'grantable',x.is_grantable)
 ORDER BY pg_get_userbyid(x.grantor) COLLATE "C",(CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type COLLATE "C"),'[]'::jsonb)
 FROM aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) x),
 'policies',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',p.polname,'command',p.polcmd,'permissive',p.polpermissive,
 'roles',(SELECT jsonb_agg(CASE WHEN r=0 THEN 'PUBLIC' ELSE pg_get_userbyid(r) END
 ORDER BY (CASE WHEN r=0 THEN 'PUBLIC' ELSE pg_get_userbyid(r) END) COLLATE "C") FROM unnest(p.polroles) r),
 'using',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid))
 ORDER BY p.polname COLLATE "C"),'[]'::jsonb) FROM pg_policy p WHERE p.polrelid=c.oid)) facts
 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname||'.'||c.relname IN ('jobs_private.categories','jobs_private.requests','public.jobs')
), job_schema AS (
 SELECT jsonb_build_object('name',n.nspname,'owner',pg_get_userbyid(n.nspowner),
 'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
 'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'privilege',x.privilege_type,'grantable',x.is_grantable)
 ORDER BY pg_get_userbyid(x.grantor) COLLATE "C",(CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type COLLATE "C"),'[]'::jsonb)
 FROM aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) x)) value FROM pg_namespace n WHERE n.nspname='jobs_private'
)
SELECT jsonb_build_object(
 'schema',jsonb_build_array((SELECT value FROM job_schema)),
 'tables',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM job_relations),
 'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY signature COLLATE "C"),'[]'::jsonb) FROM job_functions),
 'helper_app_denied',NOT EXISTS(SELECT 1 FROM pg_roles r JOIN pg_proc p ON p.oid=to_regprocedure('jobs_private.require_available_accounts_v1(uuid,uuid)')
 WHERE r.rolname IN ('anon','authenticated','service_role') AND has_function_privilege(r.oid,p.oid,'EXECUTE'))
) AS value
), offers AS MATERIALIZED (
-- Bounded metadata only. No application, Auth or Storage rows are read.
WITH requested_functions(signature) AS (VALUES
('account_lifecycle_private.account_is_available(uuid)'),
('listing_publication_private.allocate_managed_publication_attempt_v1(uuid,uuid,uuid,bytea,jsonb,jsonb)'),
('listing_publication_private.apply_final(uuid,jsonb,text)'),
('listing_publication_private.assert_final_last_boundary(uuid)'),
('listing_publication_private.assert_non_horse_attempt_v1(uuid)'),
('listing_publication_private.assert_ordinary_publication_v1(uuid)'),
('listing_publication_private.final_material(uuid)'),
('listing_publication_private.final_receipt(uuid)'),
('listing_publication_private.guard_closed_journey_request()'),
('listing_publication_private.guard_managed_listing()'),
('listing_publication_private.normalize_images(jsonb)'),
('listing_publication_private.pending_upload_reserved_bytes_v1(uuid)'),
('listing_publication_private.protect_attempt()'),
('listing_publication_private.protect_publication()'),
('listing_publication_private.require_actor(uuid,uuid)'),
('listing_publication_private.require_policies()'),
('listing_publication_private.snapshot(uuid)'),
('listing_publication_private.upload_object_is_published_web_v1(uuid)'),
('public.cancel_my_service_publication_v1(uuid,uuid,uuid,uuid)'),
('public.get_my_listing_publication_confirmation_v1(uuid,uuid,uuid)'),
('public.get_my_service_publication_attempt_v1(uuid,uuid,uuid,uuid)'),
('public.get_my_service_publication_snapshot_v1(uuid,uuid,uuid)'),
('public.get_public_service_v1(uuid)'),
('public.listing_create_category_path_valid_v1(jsonb)'),
('public.listing_final_guard_state_v1(bigint)'),
('public.normalize_listing_basics_v1(jsonb)'),
('public.normalize_listing_create_location_v1(jsonb)'),
('public.normalize_listing_creation_v1(jsonb)'),
('public.normalize_listing_price_v1(jsonb)'),
('public.prepare_my_listing_publication_v1(uuid,uuid,uuid,jsonb,jsonb)'),
('public.prepare_my_service_publication_v1(uuid,uuid,uuid,uuid,text,jsonb,jsonb,jsonb)'),
('public.publish_my_listing_v1(uuid,uuid,uuid,text)'),
('public.publish_my_service_v1(uuid,uuid,uuid,uuid)'),
('public.require_listing_create_keys_v1(jsonb,text[])'),
('public.set_my_service_activity_v1(uuid,uuid,uuid,text,text,text)'),
('service_publication_private.accept_shown_policies(uuid,uuid,jsonb)'),
('service_publication_private.advance_revision()'),
('service_publication_private.assert_actor(uuid,uuid)'),
('service_publication_private.attempt_publication_matches(uuid,uuid,uuid)'),
('service_publication_private.close_published_attempt(uuid,uuid,uuid)'),
('service_publication_private.content(public.services)'),
('service_publication_private.content_snapshot(uuid)'),
('service_publication_private.current_policies()'),
('service_publication_private.has_current_publication(uuid)'),
('service_publication_private.image_projection(uuid,boolean)'),
('service_publication_private.is_public(uuid)'),
('service_publication_private.normalize_content(public.services,jsonb)'),
('service_publication_private.normalize_gallery(uuid,uuid,jsonb)'),
('service_publication_private.protect_receipt()'),
('service_publication_private.require_policies()'),
('service_publication_private.snapshot(uuid)'),
('service_publication_private.start_activity()'),
('service_publication_private.visible_to_viewer(uuid)')
), requested_columns(relation,name) AS (VALUES
('listing_publication_private.attempts','id'),
('listing_publication_private.attempts','actor_user_id'),
('listing_publication_private.attempts','identity_id'),
('listing_publication_private.attempts','request_key'),
('listing_publication_private.attempts','intent_sha256'),
('listing_publication_private.attempts','payload'),
('listing_publication_private.attempts','state'),
('listing_publication_private.publications','attempt_id'),
('listing_publication_private.publications','listing_id'),
('listing_publication_private.publications','state'),
('public.listings','id'),
('public.listings','identity_id'),
('public.listings','created_by_user_id'),
('public.listings','country'),
('public.listings','city'),
('public.listings','listing_lat'),
('public.listings','listing_lng'),
('public.services','id'),
('public.services','identity_id'),
('public.services','country'),
('public.services','city'),
('public.services','service_lat'),
('public.services','service_lng'),
('public.services','edit_revision'),
('service_publication_private.commands','attempt_id'),
('service_publication_private.commands','actor_user_id'),
('service_publication_private.commands','identity_id'),
('service_publication_private.commands','request_key'),
('service_publication_private.commands','service_id'),
('service_publication_private.commands','state'),
('service_publication_private.commands','published_revision'),
('service_publication_private.events','id'),
('service_publication_private.events','service_id'),
('service_publication_private.events','submission_key'),
('service_publication_private.events','content_snapshot'),
('service_publication_private.events','content_hash')
), requested_keys(relation,names) AS (VALUES
('listing_publication_private.attempts',ARRAY['id']::text[]),
('listing_publication_private.attempts',ARRAY['actor_user_id','request_key']::text[]),
('listing_publication_private.publications',ARRAY['attempt_id']::text[]),
('listing_publication_private.publications',ARRAY['listing_id']::text[]),
('public.listings',ARRAY['id']::text[]),
('public.services',ARRAY['id']::text[]),
('service_publication_private.commands',ARRAY['attempt_id']::text[]),
('service_publication_private.commands',ARRAY['actor_user_id','request_key']::text[]),
('service_publication_private.events',ARRAY['id']::text[]),
('service_publication_private.events',ARRAY['submission_key']::text[])
), functions AS MATERIALIZED (
 SELECT w.signature,p.*,n.nspname,l.lanname FROM requested_functions w
 LEFT JOIN pg_proc p ON p.oid=to_regprocedure(w.signature)
 LEFT JOIN pg_namespace n ON n.oid=p.pronamespace
 LEFT JOIN pg_language l ON l.oid=p.prolang
), roles AS (SELECT oid,rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')),
 facts AS (SELECT jsonb_build_object(
 'format','selqiro-offer-location-retained-domain-catalog-v1',
 'functions',(SELECT jsonb_agg(jsonb_build_object('signature',signature,'present',p.oid IS NOT NULL,
  'overloads',(SELECT count(*) FROM pg_proc x WHERE x.pronamespace=p.pronamespace AND x.proname=p.proname),
  'owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',p.lanname,
  'arguments',pg_get_function_identity_arguments(p.oid),'result',pg_get_function_result(p.oid),
  'definer',p.prosecdef,'strict',p.proisstrict,'volatility',p.provolatile,'parallel',p.proparallel,
  'leakproof',p.proleakproof,'config',to_jsonb(p.proconfig),
  'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
  'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
  'grants',(SELECT jsonb_agg(jsonb_build_object('role',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type COLLATE "C")
   FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
  'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
   ORDER BY r.rolname COLLATE "C") FROM roles r)) ORDER BY signature COLLATE "C") FROM functions p),
 'columns',(SELECT jsonb_agg(jsonb_build_object('relation',w.relation,'name',w.name,'present',a.attnum IS NOT NULL,
  'relation_kind',c.relkind,'type',format_type(a.atttypid,a.atttypmod),'not_null',a.attnotnull,
  'generated',a.attgenerated,'identity',a.attidentity)
  ORDER BY w.relation COLLATE "C",w.name COLLATE "C") FROM requested_columns w
  LEFT JOIN pg_class c ON c.oid=to_regclass(w.relation)
  LEFT JOIN pg_attribute a ON a.attrelid=c.oid AND a.attname=w.name AND a.attnum>0 AND NOT a.attisdropped),
 'keys',(SELECT jsonb_agg(jsonb_build_object('relation',w.relation,'columns',w.names,
  'valid_unique_key',EXISTS(SELECT 1 FROM pg_index i WHERE i.indrelid=to_regclass(w.relation)
   AND i.indisunique AND i.indisvalid AND i.indisready AND i.indpred IS NULL AND i.indexprs IS NULL
   AND i.indnatts=i.indnkeyatts AND (SELECT array_agg(a.attname::text ORDER BY k.ord)
    FROM unnest(i.indkey::smallint[]) WITH ORDINALITY k(num,ord)
    JOIN pg_attribute a ON a.attrelid=i.indrelid AND a.attnum=k.num)=w.names))
  ORDER BY w.relation COLLATE "C",w.names::text COLLATE "C") FROM requested_keys w),
 'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,
  'enabled',t.tgenabled,'definition',pg_get_triggerdef(t.oid),
  'function',t.tgfoid::regprocedure::text,'function_owner',pg_get_userbyid(p.proowner),
  'function_definer',p.prosecdef,'function_config',to_jsonb(p.proconfig),
  'function_body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'))
  ORDER BY n.nspname COLLATE "C",c.relname COLLATE "C",t.tgname COLLATE "C"),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_proc p ON p.oid=t.tgfoid
  WHERE NOT t.tgisinternal AND t.tgrelid IN (SELECT DISTINCT to_regclass(relation) FROM requested_columns)
  AND NOT (n.nspname||'.'||c.relname,t.tgname) IN
   (('public.listings','invalidate_offer_location'),('listing_publication_private.publications','attach_offer_location'),
    ('public.services','invalidate_offer_location'),('service_publication_private.commands','attach_offer_location'))),
 'roles',(SELECT jsonb_agg(rolname ORDER BY rolname COLLATE "C") FROM roles)
 ) value)
SELECT jsonb_build_object('catalog',value,
 'sha256',encode(sha256(convert_to(value::text,'UTF8')),'hex'),
 'coverage',CASE WHEN EXISTS(SELECT 1 FROM functions WHERE oid IS NULL)
  OR (SELECT count(*) FROM roles)<>3
  OR EXISTS(SELECT 1 FROM jsonb_array_elements(value->'columns') x WHERE x->>'present'<>'true')
  OR EXISTS(SELECT 1 FROM jsonb_array_elements(value->'keys') x WHERE x->>'valid_unique_key'<>'true')
  THEN 'incomplete' ELSE 'complete' END) result FROM facts
), facts AS (SELECT jsonb_build_object(
 'profile_base',profile_base.result->>'baseline_sha256',
 'profile_address',profile_address.result->>'sha256',
 'jobs',encode(sha256(convert_to(jobs.value::text,'UTF8')),'hex'),
 'offers',offers.result->>'sha256') value,
 CASE WHEN profile_base.result->>'coverage'='complete' AND offers.result->>'coverage'='complete'
  AND jsonb_array_length(jobs.value->'functions')=27 AND jsonb_array_length(jobs.value->'tables')=3
  THEN 'complete' ELSE 'incomplete' END coverage
 FROM profile_base CROSS JOIN profile_address CROSS JOIN jobs CROSS JOIN offers)
SELECT jsonb_build_object('format','selqiro-offer-location-baseline-v1','coverage',coverage,'facts',value,
 'baseline_sha256',encode(sha256(convert_to(value::text,'UTF8')),'hex')) result FROM facts

), retained_offer AS MATERIALIZED (
-- Metadata only. New private scope is closed; counts expose any extra object.
WITH scope AS MATERIALIZED (SELECT oid,nspname,nspowner,nspacl FROM pg_namespace WHERE nspname='offer_location_private'),
 functions AS MATERIALIZED (SELECT p.*,n.nspname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE (n.nspname='offer_location_private' AND p.proname NOT IN ('lock_listing_details_v1','listing_details_snapshot_v1','apply_listing_detail_changes_v1')) OR (n.nspname='public' AND p.proname IN
   ('get_my_offer_location_default_v1','get_my_offer_location_binding_v1','prepare_my_listing_publication_with_location_v1','prepare_my_service_publication_with_location_v1','get_my_service_publication_with_location_v1','save_my_job_with_location_v2','get_my_job_with_location_v2'))),
 tables AS MATERIALIZED (SELECT c.*,n.nspname FROM pg_class c JOIN scope n ON n.oid=c.relnamespace WHERE c.relkind IN ('r','p')),
 roles AS MATERIALIZED (SELECT oid,rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')),
 facts AS (SELECT jsonb_build_object(
  'format','selqiro-offer-location-catalog-v1',
  'counts',jsonb_build_object('schemas',(SELECT count(*) FROM scope),'relations',(SELECT count(*) FROM pg_class WHERE relnamespace IN (SELECT oid FROM scope)),
   'tables',(SELECT count(*) FROM tables),'functions',(SELECT count(*) FROM functions),
   'columns',(SELECT count(*) FROM pg_attribute WHERE attrelid IN (SELECT oid FROM tables) AND attnum>0 AND NOT attisdropped),
   'constraints',(SELECT count(*) FROM pg_constraint WHERE conrelid IN (SELECT oid FROM tables)),
   'policies',(SELECT count(*) FROM pg_policy WHERE polrelid IN (SELECT oid FROM tables)),
   'table_triggers',(SELECT count(*) FROM pg_trigger WHERE tgrelid IN (SELECT oid FROM tables) AND NOT tgisinternal)),
  'schema',(SELECT jsonb_build_object('name',nspname,'owner',pg_get_userbyid(nspowner),
   'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
    FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a),
   'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'usage',has_schema_privilege(r.oid,s.oid,'USAGE'),
    'create',has_schema_privilege(r.oid,s.oid,'CREATE')) ORDER BY r.rolname COLLATE "C") FROM roles r)) FROM scope s),
  'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')' name,jsonb_build_object(
    'name',nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',
    'owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',l.lanname,
    'result',pg_get_function_result(p.oid),'arguments',pg_get_function_identity_arguments(p.oid),
    'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
    'config',to_jsonb(p.proconfig),'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
    'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
      ORDER BY r.rolname COLLATE "C") FROM roles r)) facts
   FROM functions p JOIN pg_language l ON l.oid=p.prolang ORDER BY nspname COLLATE "C",proname COLLATE "C",p.oid LIMIT 32
  ) x),
  'tables',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT c.nspname||'.'||c.relname name,jsonb_build_object('name',c.nspname||'.'||c.relname,
    'kind',c.relkind,'owner',pg_get_userbyid(c.relowner),'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'select',has_table_privilege(r.oid,c.oid,'SELECT'),
     'insert',has_table_privilege(r.oid,c.oid,'INSERT'),'update',has_table_privilege(r.oid,c.oid,'UPDATE'),
     'delete',has_table_privilege(r.oid,c.oid,'DELETE'),'truncate',has_table_privilege(r.oid,c.oid,'TRUNCATE'),
     'references',has_table_privilege(r.oid,c.oid,'REFERENCES'),'trigger',has_table_privilege(r.oid,c.oid,'TRIGGER'),
     'maintain',has_table_privilege(r.oid,c.oid,'MAINTAIN')) ORDER BY r.rolname COLLATE "C") FROM roles r),
    'columns',(SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',format_type(a.atttypid,a.atttypmod),
     'not_null',a.attnotnull,'identity',a.attidentity,'generated',a.attgenerated,'default',pg_get_expr(d.adbin,d.adrelid),
     'acl',to_jsonb(a.attacl)) ORDER BY a.attnum) FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
     WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
    'constraints',(SELECT jsonb_agg(jsonb_build_object('name',k.conname,'kind',k.contype,'validated',k.convalidated,
     'deferrable',k.condeferrable,'definition',pg_get_constraintdef(k.oid,true)) ORDER BY k.conname COLLATE "C")
     FROM pg_constraint k WHERE k.conrelid=c.oid),
    'indexes',(SELECT jsonb_agg(jsonb_build_object('name',ci.relname,'unique',i.indisunique,'primary',i.indisprimary,
     'valid',i.indisvalid,'ready',i.indisready,'definition',pg_get_indexdef(i.indexrelid)) ORDER BY ci.relname COLLATE "C")
     FROM pg_index i JOIN pg_class ci ON ci.oid=i.indexrelid WHERE i.indrelid=c.oid)) facts
   FROM tables c ORDER BY c.relname COLLATE "C" LIMIT 16
  ) x),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object(
   'name',t.tgname,'relation',n.nspname||'.'||c.relname,'enabled',t.tgenabled,
   'function',t.tgfoid::regprocedure::text,'definition',pg_get_triggerdef(t.oid))
   ORDER BY t.tgname COLLATE "C",n.nspname COLLATE "C",c.relname COLLATE "C"),'[]'::jsonb)
   FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
   WHERE NOT t.tgisinternal AND (t.tgrelid IN (SELECT oid FROM tables) OR (n.nspname||'.'||c.relname,t.tgname) IN (('public.listings','invalidate_offer_location'),('listing_publication_private.publications','attach_offer_location'),('public.services','invalidate_offer_location'),('service_publication_private.commands','attach_offer_location'),('public.jobs','job_location_text_changed_v1'))))
 ) result)
SELECT jsonb_build_object('catalog',result,'sha256',encode(sha256(convert_to(result::text,'UTF8')),'hex')) AS result FROM facts
), edit_dependencies AS MATERIALIZED (
-- Bounded catalog metadata only; no application rows or credentials.
WITH requested(schema,name) AS (VALUES ('public','lock_my_listing_basics_v1'),('public','public_listing_detail_field_spec_v1'),('public','listing_basics_search_text_v1')),
 functions AS MATERIALIZED (SELECT p.*,n.nspname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN requested w ON (w.schema,w.name)=(n.nspname,p.proname)),
 roles AS MATERIALIZED (SELECT oid,rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')),
 facts AS (SELECT jsonb_build_object('format','selqiro-listing-details-dependencies-v1','function_count',(SELECT count(*) FROM functions),
  'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')' name,jsonb_build_object(
    'name',nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',
    'owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',l.lanname,
    'result',pg_get_function_result(p.oid),'arguments',pg_get_function_identity_arguments(p.oid),
    'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
    'config',to_jsonb(p.proconfig),'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
    'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
      ORDER BY r.rolname COLLATE "C") FROM roles r)) facts
   FROM functions p JOIN pg_language l ON l.oid=p.prolang ORDER BY nspname COLLATE "C",proname COLLATE "C",p.oid LIMIT 16
  ) x), 'columns',(SELECT jsonb_agg(jsonb_build_object('name',w.name,'present',a.attnum IS NOT NULL,
 'type',format_type(a.atttypid,a.atttypmod),'not_null',a.attnotnull,'identity',a.attidentity,
 'generated',a.attgenerated,'default',pg_get_expr(d.adbin,d.adrelid),'acl',to_jsonb(a.attacl)) ORDER BY w.name COLLATE "C")
 FROM (VALUES ('category'),('subcategory'),('details'),('manufacturer'),('part_number'),('oem_number'),('vehicle_brand'),('vehicle_model'),('vehicle_year'),('engine'),('search_text'),('updated_by_user_id')) w(name)
 LEFT JOIN pg_attribute a ON a.attrelid='public.listings'::regclass AND a.attname=w.name AND a.attnum>0 AND NOT a.attisdropped
 LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum)
 ) catalog)
SELECT jsonb_build_object('catalog',catalog,'sha256',encode(sha256(convert_to(catalog::text,'UTF8')),'hex')) result FROM facts
), facts AS (SELECT jsonb_build_object(
 'accepted_offer_baseline',retained_base.result->>'baseline_sha256',
 'accepted_offer_contract',retained_offer.result->>'sha256',
 'listing_edit_dependencies',edit_dependencies.result->>'sha256') value,
 retained_base.result->>'coverage' coverage
 FROM retained_base CROSS JOIN retained_offer CROSS JOIN edit_dependencies)
SELECT jsonb_build_object('coverage',coverage,'facts',value,
 'baseline_sha256',encode(sha256(convert_to(value::text,'UTF8')),'hex')) result FROM facts
 ) q;
 IF observed->>'coverage' IS DISTINCT FROM 'complete' OR observed->>'baseline_sha256' IS DISTINCT FROM '48d07f09b567cc5b3867632b7a2ce7c0c041e247772191ca7950c23c0342f018' THEN
  RAISE EXCEPTION 'LISTING_DETAILS_BASELINE_MISMATCH' USING ERRCODE='55000'; END IF;
END;
$listing_edit_baseline$;
DO $listing_edit_after$
DECLARE observed jsonb;
BEGIN
 SELECT q.result INTO observed FROM (
-- Bounded catalog metadata only; no application rows or credentials.
WITH requested(schema,name) AS (VALUES ('offer_location_private','lock_listing_details_v1'),('offer_location_private','listing_details_snapshot_v1'),('offer_location_private','apply_listing_detail_changes_v1'),('public','get_my_listing_details_v1'),('public','save_my_listing_details_v1')),
 functions AS MATERIALIZED (SELECT p.*,n.nspname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN requested w ON (w.schema,w.name)=(n.nspname,p.proname)),
 roles AS MATERIALIZED (SELECT oid,rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')),
 facts AS (SELECT jsonb_build_object('format','selqiro-listing-details-catalog-v1','function_count',(SELECT count(*) FROM functions),
  'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')' name,jsonb_build_object(
    'name',nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',
    'owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',l.lanname,
    'result',pg_get_function_result(p.oid),'arguments',pg_get_function_identity_arguments(p.oid),
    'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
    'config',to_jsonb(p.proconfig),'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
    'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
      ORDER BY r.rolname COLLATE "C") FROM roles r)) facts
   FROM functions p JOIN pg_language l ON l.oid=p.prolang ORDER BY nspname COLLATE "C",proname COLLATE "C",p.oid LIMIT 16
  ) x)
 ) catalog)
SELECT jsonb_build_object('catalog',catalog,'sha256',encode(sha256(convert_to(catalog::text,'UTF8')),'hex')) result FROM facts
 ) q;
 IF observed->>'sha256' IS DISTINCT FROM '82f7e40dbad2c7c706654cb7b571f9aedd31bbd1d197bd153a3a0eeb7d8ac255' THEN
  RAISE EXCEPTION 'LISTING_DETAILS_AFTER_MISMATCH' USING ERRCODE='55000'; END IF;
END;
$listing_edit_after$;
COMMIT;

BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;
SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL statement_timeout='20s';
SET LOCAL lock_timeout='3s';
SET LOCAL idle_in_transaction_session_timeout='25s';
DO $listing_edit_authority$
BEGIN
 IF current_user<>'postgres' OR current_setting('server_version_num')::integer<>170006
  OR NOT has_schema_privilege('public','CREATE') OR NOT has_schema_privilege('offer_location_private','CREATE') THEN
  RAISE EXCEPTION 'LISTING_DETAILS_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501'; END IF;
END;
$listing_edit_authority$;
DO $listing_edit_baseline$
DECLARE observed jsonb;
BEGIN
 SELECT q.result INTO observed FROM (
-- Exact accepted 8ff6207 database prerequisites; only the five new
-- function names are projected out and checked separately by the new contract.
WITH retained_base AS MATERIALIZED (
-- Bounded metadata only. Source-derived listing/service pins and the
-- accepted job/profile/address contracts are verified independently of user rows.
WITH profile_base AS MATERIALIZED (
-- Metadata only. Existing bodies/ACLs remain pinned; only the two new,
-- separately pinned invalidation triggers are excluded from retained scopes.
WITH prior AS MATERIALIZED (
-- Metadata only. Both already accepted contracts remain byte-for-byte pinned.
WITH legacy AS MATERIALIZED (
-- Exact accepted catalog scope, excluding only this release’s separately pinned trigger.
WITH requested_relations(name) AS (VALUES
('public.profiles'),
('public.identities'),
('public.identity_profiles'),
('public.business_accounts'),
('public.business_members'),
('account_lifecycle_private.account_states')
), requested_functions(signature,name,argument_types,required) AS (VALUES
('auth.uid()','auth.uid',ARRAY[]::text[],true),
('profile_editor_private.touch_revision()','profile_editor_private.touch_revision',ARRAY[]::text[],true),
('profile_editor_private.lock_owner(uuid,uuid)','profile_editor_private.lock_owner',ARRAY['uuid','uuid']::text[],true),
('profile_editor_private.snapshot(uuid,public.identities,public.identity_profiles)','profile_editor_private.snapshot',ARRAY['uuid','public.identities','public.identity_profiles']::text[],true),
('public.get_my_profile_editor_v1(uuid,uuid)','public.get_my_profile_editor_v1',ARRAY['uuid','uuid']::text[],true),
('public.save_my_profile_editor_v1(uuid,uuid,uuid,jsonb)','public.save_my_profile_editor_v1',ARRAY['uuid','uuid','uuid','jsonb']::text[],true),
('account_lifecycle_private.account_is_available(uuid)','account_lifecycle_private.account_is_available',ARRAY['uuid']::text[],true),
('public.get_my_active_identity_profile_details()','public.get_my_active_identity_profile_details',ARRAY[]::text[],false),
('public.update_my_active_identity_location(text,text,double precision,double precision)','public.update_my_active_identity_location',ARRAY['text','text','double precision','double precision']::text[],false),
('public.save_my_active_identity_profile(text,text,text,text,text,text)','public.save_my_active_identity_profile',ARRAY['text','text','text','text','text','text']::text[],false),
('public.get_store_by_slug(text)','public.get_store_by_slug',ARRAY['text']::text[],true)
), relation_requests AS MATERIALIZED (
 SELECT r.name,n.oid schema_oid,c.oid relation_oid,c.relkind,
 n.oid IS NOT NULL schema_present,
 CASE WHEN n.oid IS NULL THEN false ELSE has_schema_privilege(current_user,n.oid,'USAGE') END schema_usage
 FROM requested_relations r LEFT JOIN pg_namespace n ON n.nspname=split_part(r.name,'.',1)
 LEFT JOIN pg_class c ON c.relnamespace=n.oid AND c.relname=split_part(r.name,'.',2)
), scoped_relations AS MATERIALIZED (
 SELECT r.name,c.* FROM relation_requests r JOIN pg_class c ON c.oid=r.relation_oid
 WHERE c.relkind IN ('r','p')
), scoped_columns AS MATERIALIZED (
 SELECT r.name relation_name,a.*,d.adbin,d.adrelid FROM scoped_relations r
 JOIN pg_attribute a ON a.attrelid=r.oid AND a.attnum>0 AND NOT a.attisdropped
 LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
), fixed_functions AS MATERIALIZED (
 SELECT p.oid,r.signature FROM requested_functions r
 JOIN pg_namespace n ON n.nspname=split_part(r.name,'.',1)
 JOIN pg_proc p ON p.pronamespace=n.oid AND p.proname=split_part(r.name,'.',2) AND p.prokind='f'
 WHERE ARRAY(SELECT format_type(t,NULL) FROM unnest(p.proargtypes::oid[]) WITH ORDINALITY a(t,k) ORDER BY k)=r.argument_types
), function_requests AS MATERIALIZED (
 SELECT r.signature,r.required,EXISTS(SELECT 1 FROM fixed_functions f WHERE f.signature=r.signature) present,
 (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname||'.'||p.proname=r.name AND p.prokind='f') overloads FROM requested_functions r
), scoped_triggers AS MATERIALIZED (
 SELECT t.* FROM pg_trigger t WHERE t.tgrelid IN (SELECT oid FROM scoped_relations) AND NOT t.tgisinternal AND NOT (t.tgname='profile_location_text_changed_v1' AND t.tgrelid=to_regclass('public.identity_profiles')) AND NOT (t.tgname='business_address_text_changed_v1' AND t.tgrelid=to_regclass('public.identity_profiles'))
), function_scope AS MATERIALIZED (
 SELECT oid FROM fixed_functions UNION SELECT tgfoid FROM scoped_triggers
), roles AS MATERIALIZED (
 SELECT oid,rolname,rolsuper,rolbypassrls,rolinherit,rolcanlogin FROM pg_roles
 WHERE rolname IN ('anon','authenticated','service_role')
), requested_extensions(name) AS (VALUES
('postgis'),('pg_trgm'),('unaccent')
), scoped_extensions AS MATERIALIZED (
 SELECT e.* FROM pg_extension e JOIN requested_extensions r ON r.name=e.extname
), scoped_schemas AS MATERIALIZED (
 SELECT n.* FROM pg_namespace n WHERE n.oid IN (SELECT schema_oid FROM relation_requests)
 OR n.oid IN (SELECT p.pronamespace FROM pg_proc p JOIN function_scope f ON f.oid=p.oid)
 OR n.oid IN (SELECT extnamespace FROM scoped_extensions)
), scoped_policies AS MATERIALIZED (
 SELECT p.*,r.name relation_name FROM pg_policy p JOIN scoped_relations r ON r.oid=p.polrelid
), scoped_defaults AS MATERIALIZED (
 SELECT a.*,CASE WHEN a.defaclnamespace=0 THEN '*' ELSE n.nspname::text END schema_name
 FROM pg_default_acl a JOIN pg_roles o ON o.oid=a.defaclrole AND o.rolname='postgres'
 LEFT JOIN pg_namespace n ON n.oid=a.defaclnamespace
 WHERE a.defaclobjtype IN ('r','S','f','T','n') AND (a.defaclnamespace=0 OR n.nspname IN ('public','profile_editor_private','account_lifecycle_private'))
), scoped_extension_types AS MATERIALIZED (
 SELECT t.*,e.extname,n.nspname FROM pg_type t JOIN pg_namespace n ON n.oid=t.typnamespace
 JOIN pg_depend d ON d.classid='pg_type'::regclass AND d.objid=t.oid AND d.refclassid='pg_extension'::regclass AND d.deptype='e'
 JOIN scoped_extensions e ON e.oid=d.refobjid AND e.extname='postgis'
 WHERE t.typname IN ('geometry','geography')
), requested_auth_columns(name) AS (VALUES
('id'),('created_at'),('deleted_at'),('banned_until')
)
, schemas_raw AS MATERIALIZED (SELECT n.nspname sort_key,jsonb_build_object('name',n.nspname,'owner',pg_get_userbyid(n.nspowner),'observer_usage',has_schema_privilege(current_user,n.oid,'USAGE'),'acl_sha256',encode(sha256(convert_to((coalesce(n.nspacl,acldefault('n',n.nspowner)))::text,'UTF8')),'hex')) facts FROM scoped_schemas n)
, schemas_bounded AS MATERIALIZED (SELECT sort_key,facts FROM schemas_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 16)
, roles_raw AS MATERIALIZED (SELECT rolname sort_key,jsonb_build_object('name',rolname,'superuser',rolsuper,'bypass_rls',rolbypassrls,'inherit',rolinherit,'can_login',rolcanlogin) facts FROM roles)
, roles_bounded AS MATERIALIZED (SELECT sort_key,facts FROM roles_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 3)
, relations_raw AS MATERIALIZED (SELECT r.name sort_key,jsonb_build_object('name',r.name,'kind',r.relkind,'owner',pg_get_userbyid(r.relowner),'rls',r.relrowsecurity,'force_rls',r.relforcerowsecurity,'observer_select',has_table_privilege(current_user,r.oid,'SELECT'),'acl_sha256',encode(sha256(convert_to((coalesce(r.relacl,acldefault('r',r.relowner)))::text,'UTF8')),'hex')) facts FROM scoped_relations r)
, relations_bounded AS MATERIALIZED (SELECT sort_key,facts FROM relations_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 6)
, columns_raw AS MATERIALIZED (SELECT a.relation_name||':'||lpad(a.attnum::text,5,'0') sort_key,jsonb_build_object('relation',a.relation_name,'name',a.attname,'position',a.attnum,'type',format_type(a.atttypid,a.atttypmod),'not_null',a.attnotnull,'identity',a.attidentity,'generated',a.attgenerated,'default_sha256',CASE WHEN pg_get_expr(a.adbin,a.adrelid) IS NULL THEN NULL ELSE encode(sha256(convert_to((pg_get_expr(a.adbin,a.adrelid))::text,'UTF8')),'hex') END,'acl_sha256',CASE WHEN a.attacl IS NULL THEN NULL ELSE encode(sha256(convert_to((a.attacl)::text,'UTF8')),'hex') END) facts FROM scoped_columns a)
, columns_bounded AS MATERIALIZED (SELECT sort_key,facts FROM columns_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 320)
, constraints_raw AS MATERIALIZED (SELECT r.name||':'||c.conname sort_key,jsonb_build_object(
 'relation',r.name,'name',c.conname,'kind',c.contype,'validated',c.convalidated,'deferrable',c.condeferrable,'initially_deferred',c.condeferred,
 'columns',(SELECT coalesce(jsonb_agg(a.attname ORDER BY k),'[]'::jsonb) FROM unnest(c.conkey) WITH ORDINALITY x(attnum,k) JOIN pg_attribute a ON a.attrelid=c.conrelid AND a.attnum=x.attnum),
 'referenced_relation',CASE WHEN c.confrelid=0 THEN NULL ELSE rn.nspname||'.'||rc.relname END,
 'referenced_columns',(SELECT coalesce(jsonb_agg(a.attname ORDER BY k),'[]'::jsonb) FROM unnest(c.confkey) WITH ORDINALITY x(attnum,k) JOIN pg_attribute a ON a.attrelid=c.confrelid AND a.attnum=x.attnum),
 'definition_sha256',encode(sha256(convert_to((pg_get_constraintdef(c.oid,true))::text,'UTF8')),'hex')) facts
 FROM scoped_relations r JOIN pg_constraint c ON c.conrelid=r.oid
 LEFT JOIN pg_class rc ON rc.oid=c.confrelid LEFT JOIN pg_namespace rn ON rn.oid=rc.relnamespace)
, constraints_bounded AS MATERIALIZED (SELECT sort_key,facts FROM constraints_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 128)
, indexes_raw AS MATERIALIZED (SELECT r.name||':'||ci.relname sort_key,jsonb_build_object(
 'relation',r.name,'name',ci.relname,'method',am.amname,'unique',i.indisunique,'primary',i.indisprimary,'valid',i.indisvalid,'ready',i.indisready,
 'key_columns',(SELECT coalesce(jsonb_agg(CASE WHEN x.attnum=0 THEN '[expression]' ELSE a.attname::text END ORDER BY k),'[]'::jsonb)
 FROM unnest(i.indkey::smallint[]) WITH ORDINALITY x(attnum,k) LEFT JOIN pg_attribute a ON a.attrelid=i.indrelid AND a.attnum=x.attnum WHERE k<=i.indnkeyatts),
 'has_expressions',i.indexprs IS NOT NULL,'partial',i.indpred IS NOT NULL,
 'definition_sha256',encode(sha256(convert_to((pg_get_indexdef(i.indexrelid))::text,'UTF8')),'hex')) facts FROM scoped_relations r
 JOIN pg_index i ON i.indrelid=r.oid JOIN pg_class ci ON ci.oid=i.indexrelid JOIN pg_am am ON am.oid=ci.relam)
, indexes_bounded AS MATERIALIZED (SELECT sort_key,facts FROM indexes_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 128)
, triggers_raw AS MATERIALIZED (SELECT r.name||':'||t.tgname sort_key,jsonb_build_object('relation',r.name,'name',t.tgname,'enabled',t.tgenabled,'event_mask',t.tgtype,'function',n.nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')','argument_count',t.tgnargs,'arguments_sha256',encode(sha256(t.tgargs),'hex'),'when_sha256',CASE WHEN t.tgqual::text IS NULL THEN NULL ELSE encode(sha256(convert_to((t.tgqual::text)::text,'UTF8')),'hex') END,'definition_sha256',encode(sha256(convert_to((pg_get_triggerdef(t.oid))::text,'UTF8')),'hex')) facts FROM scoped_triggers t JOIN scoped_relations r ON r.oid=t.tgrelid JOIN pg_proc p ON p.oid=t.tgfoid JOIN pg_namespace n ON n.oid=p.pronamespace)
, triggers_bounded AS MATERIALIZED (SELECT sort_key,facts FROM triggers_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 48)
, policies_raw AS MATERIALIZED (SELECT p.relation_name||':'||p.polname sort_key,jsonb_build_object('relation',p.relation_name,'name',p.polname,'command',p.polcmd,'permissive',p.polpermissive,'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY x) FROM unnest(p.polroles) x),'using_sha256',CASE WHEN pg_get_expr(p.polqual,p.polrelid) IS NULL THEN NULL ELSE encode(sha256(convert_to((pg_get_expr(p.polqual,p.polrelid))::text,'UTF8')),'hex') END,'check_sha256',CASE WHEN pg_get_expr(p.polwithcheck,p.polrelid) IS NULL THEN NULL ELSE encode(sha256(convert_to((pg_get_expr(p.polwithcheck,p.polrelid))::text,'UTF8')),'hex') END) facts FROM scoped_policies p)
, policies_bounded AS MATERIALIZED (SELECT sort_key,facts FROM policies_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 128)
, policy_dependencies_raw AS MATERIALIZED (SELECT DISTINCT s.relation_name||':'||s.polname||':'||n.nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')' sort_key,jsonb_build_object('policy',s.relation_name||':'||s.polname,'function',n.nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')','dependency_type',d.deptype) facts FROM scoped_policies s JOIN pg_depend d ON d.classid='pg_policy'::regclass AND d.objid=s.oid AND d.refclassid='pg_proc'::regclass JOIN pg_proc p ON p.oid=d.refobjid JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname NOT IN ('pg_catalog','information_schema'))
, policy_dependencies_bounded AS MATERIALIZED (SELECT sort_key,facts FROM policy_dependencies_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 128)
, functions_raw AS MATERIALIZED (SELECT n.nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')' sort_key,jsonb_build_object('signature',n.nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')','name',n.nspname||'.'||p.proname,'origins',to_jsonb(array_remove(ARRAY[CASE WHEN EXISTS(SELECT 1 FROM fixed_functions f WHERE f.oid=p.oid) THEN 'fixed' END,CASE WHEN EXISTS(SELECT 1 FROM scoped_triggers t WHERE t.tgfoid=p.oid) THEN 'trigger' END],NULL)),'kind',p.prokind,'owner',pg_get_userbyid(p.proowner),'language',l.lanname,'result_type',format_type(p.prorettype,NULL),'argument_types',(SELECT coalesce(jsonb_agg(format_type(t,NULL) ORDER BY k),'[]'::jsonb) FROM unnest(p.proargtypes::oid[]) WITH ORDINALITY a(t,k)),'definer',p.prosecdef,'volatility',p.provolatile,'parallel',p.proparallel,'strict',p.proisstrict,'leakproof',p.proleakproof,'returns_set',p.proretset,'body_bytes',octet_length(convert_to(p.prosrc,'UTF8')),'body_sha256',encode(sha256(convert_to((p.prosrc)::text,'UTF8')),'hex'),'definition_sha256',encode(sha256(convert_to((pg_get_functiondef(p.oid))::text,'UTF8')),'hex'),'config_sha256',CASE WHEN p.proconfig IS NULL THEN NULL ELSE encode(sha256(convert_to((p.proconfig)::text,'UTF8')),'hex') END,'default_arguments_sha256',CASE WHEN pg_get_expr(p.proargdefaults,0) IS NULL THEN NULL ELSE encode(sha256(convert_to((pg_get_expr(p.proargdefaults,0))::text,'UTF8')),'hex') END,'acl_sha256',encode(sha256(convert_to((coalesce(p.proacl,acldefault('f',p.proowner)))::text,'UTF8')),'hex')) facts FROM function_scope f JOIN pg_proc p ON p.oid=f.oid JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang)
, functions_bounded AS MATERIALIZED (SELECT sort_key,facts FROM functions_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 64)
, grants_raw AS MATERIALIZED (SELECT g.object_kind||g.object_name||g.grantor||g.grantee||g.privilege sort_key,to_jsonb(g) facts FROM (
 SELECT 'schema'::text object_kind,n.nspname::text object_name,pg_get_userbyid(a.grantor) grantor,
 CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END grantee,a.privilege_type privilege,a.is_grantable grantable
 FROM scoped_schemas n CROSS JOIN LATERAL aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) a
 UNION ALL SELECT 'relation',r.name,pg_get_userbyid(a.grantor),
 CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,a.privilege_type,a.is_grantable
 FROM scoped_relations r CROSS JOIN LATERAL aclexplode(coalesce(r.relacl,acldefault('r',r.relowner))) a
 UNION ALL SELECT 'column',c.relation_name||'.'||c.attname,pg_get_userbyid(a.grantor),
 CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,a.privilege_type,a.is_grantable
 FROM scoped_columns c CROSS JOIN LATERAL aclexplode(c.attacl) a
 UNION ALL SELECT 'function',n.nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',pg_get_userbyid(a.grantor),
 CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,a.privilege_type,a.is_grantable
 FROM function_scope f JOIN pg_proc p ON p.oid=f.oid JOIN pg_namespace n ON n.oid=p.pronamespace
 CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
 ) g)
, grants_bounded AS MATERIALIZED (SELECT sort_key,facts FROM grants_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 2048)
, effective_privileges_raw AS MATERIALIZED (SELECT g.object_kind||g.object_name||g.role sort_key,to_jsonb(g) facts FROM (
 SELECT 'schema'::text object_kind,n.nspname::text object_name,a.rolname role,
 NULL::boolean can_select,NULL::boolean can_insert,NULL::boolean can_update,NULL::boolean can_delete,NULL::boolean can_execute,
 has_schema_privilege(a.oid,n.oid,'USAGE') can_usage,has_schema_privilege(a.oid,n.oid,'CREATE') can_create FROM scoped_schemas n CROSS JOIN roles a
 UNION ALL SELECT 'relation',r.name,a.rolname,
 has_table_privilege(a.oid,r.oid,'SELECT'),has_table_privilege(a.oid,r.oid,'INSERT'),
 has_table_privilege(a.oid,r.oid,'UPDATE'),has_table_privilege(a.oid,r.oid,'DELETE'),NULL::boolean,NULL::boolean,NULL::boolean
 FROM scoped_relations r CROSS JOIN roles a
 UNION ALL SELECT 'column',c.relation_name||'.'||c.attname,a.rolname,
 has_column_privilege(a.oid,c.attrelid,c.attnum,'SELECT'),has_column_privilege(a.oid,c.attrelid,c.attnum,'INSERT'),
 has_column_privilege(a.oid,c.attrelid,c.attnum,'UPDATE'),NULL::boolean,NULL::boolean,NULL::boolean,NULL::boolean
 FROM scoped_columns c CROSS JOIN roles a
 UNION ALL SELECT 'function',n.nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',a.rolname,NULL::boolean,NULL::boolean,NULL::boolean,NULL::boolean,
 has_function_privilege(a.oid,p.oid,'EXECUTE'),NULL::boolean,NULL::boolean
 FROM function_scope f JOIN pg_proc p ON p.oid=f.oid JOIN pg_namespace n ON n.oid=p.pronamespace CROSS JOIN roles a
 ) g)
, effective_privileges_bounded AS MATERIALIZED (SELECT sort_key,facts FROM effective_privileges_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 1536)
, default_acls_raw AS MATERIALIZED (SELECT d.schema_name||':'||d.defaclobjtype::text sort_key,jsonb_build_object('owner','postgres','schema',d.schema_name,'object_kind',d.defaclobjtype,'acl_sha256',encode(sha256(convert_to((d.defaclacl)::text,'UTF8')),'hex')) facts FROM scoped_defaults d)
, default_acls_bounded AS MATERIALIZED (SELECT sort_key,facts FROM default_acls_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 20)
, default_acl_grants_raw AS MATERIALIZED (SELECT d.schema_name||':'||d.defaclobjtype::text||':'||a.grantor||':'||a.grantee||':'||a.privilege_type sort_key,jsonb_build_object('owner','postgres','schema',d.schema_name,'object_kind',d.defaclobjtype,'grantor',pg_get_userbyid(a.grantor),'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'privilege',a.privilege_type,'grantable',a.is_grantable) facts FROM scoped_defaults d CROSS JOIN LATERAL aclexplode(d.defaclacl) a)
, default_acl_grants_bounded AS MATERIALIZED (SELECT sort_key,facts FROM default_acl_grants_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 128)
, auth_columns_raw AS MATERIALIZED (SELECT r.name sort_key,jsonb_build_object('name',r.name,'present',a.attname IS NOT NULL,'type',CASE WHEN a.attname IS NULL THEN NULL ELSE format_type(a.atttypid,a.atttypmod) END,'not_null',a.attnotnull) facts FROM requested_auth_columns r LEFT JOIN pg_namespace n ON n.nspname='auth' LEFT JOIN pg_class c ON c.relnamespace=n.oid AND c.relname='users' AND c.relkind IN ('r','p') LEFT JOIN pg_attribute a ON a.attrelid=c.oid AND a.attname=r.name AND a.attnum>0 AND NOT a.attisdropped)
, auth_columns_bounded AS MATERIALIZED (SELECT sort_key,facts FROM auth_columns_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 4)
, extensions_raw AS MATERIALIZED (SELECT r.name sort_key,jsonb_build_object('name',r.name,'available',a.name IS NOT NULL,'default_version',a.default_version,'installed',e.oid IS NOT NULL,'installed_version',e.extversion,'schema',n.nspname,'owner',CASE WHEN e.oid IS NULL THEN NULL ELSE pg_get_userbyid(e.extowner) END,'relocatable',e.extrelocatable) facts FROM requested_extensions r LEFT JOIN pg_available_extensions a ON a.name=r.name LEFT JOIN scoped_extensions e ON e.extname=r.name LEFT JOIN pg_namespace n ON n.oid=e.extnamespace)
, extensions_bounded AS MATERIALIZED (SELECT sort_key,facts FROM extensions_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 3)
, extension_types_raw AS MATERIALIZED (SELECT t.nspname||'.'||t.typname sort_key,jsonb_build_object('name',t.nspname||'.'||t.typname,'extension',t.extname,'type_name',t.typname,'kind',t.typtype) facts FROM scoped_extension_types t)
, extension_types_bounded AS MATERIALIZED (SELECT sort_key,facts FROM extension_types_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 2)
, operator_classes_raw AS MATERIALIZED (SELECT n.nspname||'.'||o.opcname||':'||am.amname sort_key,jsonb_build_object('name',n.nspname||'.'||o.opcname,'extension',e.extname,'method',am.amname,'input_type',format_type(o.opcintype,NULL),'default',o.opcdefault) facts
 FROM pg_opclass o JOIN pg_namespace n ON n.oid=o.opcnamespace JOIN pg_am am ON am.oid=o.opcmethod
 JOIN pg_depend d ON d.classid='pg_opclass'::regclass AND d.objid=o.oid AND d.refclassid='pg_extension'::regclass AND d.deptype='e'
 JOIN scoped_extensions e ON e.oid=d.refobjid
 WHERE am.amname IN ('gist','gin') AND ((e.extname='postgis' AND o.opcintype IN (SELECT oid FROM scoped_extension_types)) OR (e.extname='pg_trgm' AND o.opcintype='text'::regtype)))
, operator_classes_bounded AS MATERIALIZED (SELECT sort_key,facts FROM operator_classes_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 16)
, index_methods_raw AS MATERIALIZED (SELECT r.name sort_key,jsonb_build_object('name',r.name,'present',a.oid IS NOT NULL,'kind',a.amtype) facts FROM (VALUES ('btree'),('gist'),('gin')) AS r(name) LEFT JOIN pg_am a ON a.amname=r.name)
, index_methods_bounded AS MATERIALIZED (SELECT sort_key,facts FROM index_methods_raw ORDER BY sort_key COLLATE "C",facts::text COLLATE "C" LIMIT 3)
, measured AS MATERIALIZED (SELECT jsonb_build_object('schemas',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM schemas_bounded),'roles',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM roles_bounded),'relations',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM relations_bounded),'columns',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM columns_bounded),'constraints',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM constraints_bounded),'indexes',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM indexes_bounded),'triggers',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM triggers_bounded),'policies',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM policies_bounded),'policy_dependencies',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM policy_dependencies_bounded),'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM functions_bounded),'grants',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM grants_bounded),'effective_privileges',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM effective_privileges_bounded),'default_acls',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM default_acls_bounded),'default_acl_grants',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM default_acl_grants_bounded),'auth_columns',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM auth_columns_bounded),'extensions',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM extensions_bounded),'extension_types',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM extension_types_bounded),'operator_classes',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM operator_classes_bounded),'index_methods',(SELECT coalesce(jsonb_agg(facts ORDER BY sort_key COLLATE "C",facts::text COLLATE "C"),'[]'::jsonb) FROM index_methods_bounded)) catalog,jsonb_build_object('schemas',jsonb_build_object('total',(SELECT count(*) FROM schemas_raw),'returned',(SELECT count(*) FROM schemas_bounded)),'roles',jsonb_build_object('total',(SELECT count(*) FROM roles_raw),'returned',(SELECT count(*) FROM roles_bounded)),'relations',jsonb_build_object('total',(SELECT count(*) FROM relations_raw),'returned',(SELECT count(*) FROM relations_bounded)),'columns',jsonb_build_object('total',(SELECT count(*) FROM columns_raw),'returned',(SELECT count(*) FROM columns_bounded)),'constraints',jsonb_build_object('total',(SELECT count(*) FROM constraints_raw),'returned',(SELECT count(*) FROM constraints_bounded)),'indexes',jsonb_build_object('total',(SELECT count(*) FROM indexes_raw),'returned',(SELECT count(*) FROM indexes_bounded)),'triggers',jsonb_build_object('total',(SELECT count(*) FROM triggers_raw),'returned',(SELECT count(*) FROM triggers_bounded)),'policies',jsonb_build_object('total',(SELECT count(*) FROM policies_raw),'returned',(SELECT count(*) FROM policies_bounded)),'policy_dependencies',jsonb_build_object('total',(SELECT count(*) FROM policy_dependencies_raw),'returned',(SELECT count(*) FROM policy_dependencies_bounded)),'functions',jsonb_build_object('total',(SELECT count(*) FROM functions_raw),'returned',(SELECT count(*) FROM functions_bounded)),'grants',jsonb_build_object('total',(SELECT count(*) FROM grants_raw),'returned',(SELECT count(*) FROM grants_bounded)),'effective_privileges',jsonb_build_object('total',(SELECT count(*) FROM effective_privileges_raw),'returned',(SELECT count(*) FROM effective_privileges_bounded)),'default_acls',jsonb_build_object('total',(SELECT count(*) FROM default_acls_raw),'returned',(SELECT count(*) FROM default_acls_bounded)),'default_acl_grants',jsonb_build_object('total',(SELECT count(*) FROM default_acl_grants_raw),'returned',(SELECT count(*) FROM default_acl_grants_bounded)),'auth_columns',jsonb_build_object('total',(SELECT count(*) FROM auth_columns_raw),'returned',(SELECT count(*) FROM auth_columns_bounded)),'extensions',jsonb_build_object('total',(SELECT count(*) FROM extensions_raw),'returned',(SELECT count(*) FROM extensions_bounded)),'extension_types',jsonb_build_object('total',(SELECT count(*) FROM extension_types_raw),'returned',(SELECT count(*) FROM extension_types_bounded)),'operator_classes',jsonb_build_object('total',(SELECT count(*) FROM operator_classes_raw),'returned',(SELECT count(*) FROM operator_classes_bounded)),'index_methods',jsonb_build_object('total',(SELECT count(*) FROM index_methods_raw),'returned',(SELECT count(*) FROM index_methods_bounded))) counts), gathered AS MATERIALIZED (SELECT
 jsonb_build_object('format','selqiro-location-foundation-catalog-20261127-v1','read_only',current_setting('transaction_read_only')='on','user_rows_read',false,'implementation_ready',false,
 'observer',jsonb_build_object('role',current_user,'server_version_num',current_setting('server_version_num')::integer,'roles_present',(SELECT coalesce(jsonb_agg(rolname ORDER BY rolname COLLATE "C"),'[]'::jsonb) FROM roles)),
 'relation_requests',(SELECT jsonb_agg(jsonb_build_object('name',name,'present',relation_oid IS NOT NULL,'schema_present',schema_present,'schema_usage',schema_usage,'kind',relkind) ORDER BY name COLLATE "C") FROM relation_requests),
 'function_requests',(SELECT jsonb_agg(jsonb_build_object('signature',signature,'required',required,'present',present,'overloads',overloads) ORDER BY signature COLLATE "C") FROM function_requests),
 'catalog',catalog,'counts',counts,'limits',jsonb_build_object('schemas',16,'roles',3,'relations',6,'columns',320,'constraints',128,'indexes',128,'triggers',48,'policies',128,'policy_dependencies',128,'functions',64,'grants',2048,'effective_privileges',1536,'default_acls',20,'default_acl_grants',128,'auth_columns',4,'extensions',3,'extension_types',2,'operator_classes',16,'index_methods',3),'facts_sha256',encode(sha256(convert_to((catalog)::text,'UTF8')),'hex'),'coverage',jsonb_build_object('state','pending','result_limited',false,'call_graph','fixed_signatures_and_direct_attached_triggers_only','body_review','required_before_implementation','max_result_bytes',786432,'issues',to_jsonb(array_remove(ARRAY[
 CASE WHEN current_user<>'postgres' THEN 'unexpected_observer' END,
 CASE WHEN (SELECT count(*) FROM roles)<>3 THEN 'required_role_missing' END,
 CASE WHEN EXISTS(SELECT 1 FROM relation_requests WHERE relation_oid IS NULL) THEN 'required_relation_missing' END,
 CASE WHEN EXISTS(SELECT 1 FROM relation_requests WHERE relation_oid IS NOT NULL AND relkind NOT IN ('r','p')) THEN 'unsupported_relation_kind' END,
 CASE WHEN EXISTS(SELECT 1 FROM relation_requests WHERE relation_oid IS NOT NULL AND NOT schema_usage) THEN 'schema_usage_missing' END,
 CASE WHEN EXISTS(SELECT 1 FROM function_requests WHERE required AND NOT present) THEN 'required_function_missing' END,
 CASE WHEN EXISTS(SELECT 1 FROM function_requests WHERE overloads>1) THEN 'unexpected_function_overloads' END,
 CASE WHEN EXISTS(SELECT 1 FROM auth_columns_raw WHERE NOT (facts->>'present')::boolean) THEN 'required_auth_column_missing' END,
 CASE WHEN (SELECT count(*) FROM schemas_raw)>16 OR (SELECT count(*) FROM roles_raw)>3 OR (SELECT count(*) FROM relations_raw)>6 OR (SELECT count(*) FROM columns_raw)>320 OR (SELECT count(*) FROM constraints_raw)>128 OR (SELECT count(*) FROM indexes_raw)>128 OR (SELECT count(*) FROM triggers_raw)>48 OR (SELECT count(*) FROM policies_raw)>128 OR (SELECT count(*) FROM policy_dependencies_raw)>128 OR (SELECT count(*) FROM functions_raw)>64 OR (SELECT count(*) FROM grants_raw)>2048 OR (SELECT count(*) FROM effective_privileges_raw)>1536 OR (SELECT count(*) FROM default_acls_raw)>20 OR (SELECT count(*) FROM default_acl_grants_raw)>128 OR (SELECT count(*) FROM auth_columns_raw)>4 OR (SELECT count(*) FROM extensions_raw)>3 OR (SELECT count(*) FROM extension_types_raw)>2 OR (SELECT count(*) FROM operator_classes_raw)>16 OR (SELECT count(*) FROM index_methods_raw)>3 THEN 'catalog_limit' END],NULL)))) payload FROM measured)
, bounded AS MATERIALIZED (SELECT CASE WHEN octet_length(payload::text)>786176 OR payload->'coverage'->'issues' ? 'catalog_limit' THEN
 jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(payload,'{catalog}',jsonb_build_object('schemas','[]'::jsonb,'roles','[]'::jsonb,'relations','[]'::jsonb,'columns','[]'::jsonb,'constraints','[]'::jsonb,'indexes','[]'::jsonb,'triggers','[]'::jsonb,'policies','[]'::jsonb,'policy_dependencies','[]'::jsonb,'functions','[]'::jsonb,'grants','[]'::jsonb,'effective_privileges','[]'::jsonb,'default_acls','[]'::jsonb,'default_acl_grants','[]'::jsonb,'auth_columns','[]'::jsonb,'extensions','[]'::jsonb,'extension_types','[]'::jsonb,'operator_classes','[]'::jsonb,'index_methods','[]'::jsonb)),'{facts_sha256}',to_jsonb(encode(sha256(convert_to((jsonb_build_object('schemas','[]'::jsonb,'roles','[]'::jsonb,'relations','[]'::jsonb,'columns','[]'::jsonb,'constraints','[]'::jsonb,'indexes','[]'::jsonb,'triggers','[]'::jsonb,'policies','[]'::jsonb,'policy_dependencies','[]'::jsonb,'functions','[]'::jsonb,'grants','[]'::jsonb,'effective_privileges','[]'::jsonb,'default_acls','[]'::jsonb,'default_acl_grants','[]'::jsonb,'auth_columns','[]'::jsonb,'extensions','[]'::jsonb,'extension_types','[]'::jsonb,'operator_classes','[]'::jsonb,'index_methods','[]'::jsonb))::text,'UTF8')),'hex'))),'{counts}',(SELECT jsonb_object_agg(k,jsonb_set(v,'{returned}','0'::jsonb)) FROM jsonb_each(payload->'counts') AS x(k,v))),'{coverage,result_limited}','true'::jsonb),'{coverage,issues}',payload->'coverage'->'issues'||'"output_limit"'::jsonb)
 ELSE payload END payload FROM gathered)
SELECT jsonb_set(payload,'{coverage,state}',to_jsonb(CASE WHEN jsonb_array_length(payload->'coverage'->'issues')=0 THEN 'complete'::text ELSE 'limited'::text END)) AS result FROM bounded
), locality AS MATERIALIZED (
-- Metadata only. New private scope is closed; counts expose any extra object.
WITH scope AS MATERIALIZED (SELECT oid,nspname,nspowner,nspacl FROM pg_namespace WHERE nspname='profile_location_private'),
 functions AS MATERIALIZED (SELECT p.*,n.nspname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname='profile_location_private' OR (n.nspname='public' AND p.proname IN
   ('prepare_profile_location_v1','get_my_profile_editor_v2','save_my_profile_editor_v2','reserve_profile_location_lookup_v1'))),
 tables AS MATERIALIZED (SELECT c.*,n.nspname FROM pg_class c JOIN scope n ON n.oid=c.relnamespace WHERE c.relkind IN ('r','p')),
 roles AS MATERIALIZED (SELECT oid,rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')),
 facts AS (SELECT jsonb_build_object(
  'format','selqiro-profile-location-catalog-v1',
  'counts',jsonb_build_object('schemas',(SELECT count(*) FROM scope),'relations',(SELECT count(*) FROM pg_class WHERE relnamespace IN (SELECT oid FROM scope)),
   'tables',(SELECT count(*) FROM tables),'functions',(SELECT count(*) FROM functions),
   'columns',(SELECT count(*) FROM pg_attribute WHERE attrelid IN (SELECT oid FROM tables) AND attnum>0 AND NOT attisdropped),
   'constraints',(SELECT count(*) FROM pg_constraint WHERE conrelid IN (SELECT oid FROM tables)),
   'policies',(SELECT count(*) FROM pg_policy WHERE polrelid IN (SELECT oid FROM tables)),
   'table_triggers',(SELECT count(*) FROM pg_trigger WHERE tgrelid IN (SELECT oid FROM tables) AND NOT tgisinternal AND NOT (tgname='business_address_location_changed_v1' AND tgrelid=to_regclass('profile_location_private.profile_locations')))),
  'schema',(SELECT jsonb_build_object('name',nspname,'owner',pg_get_userbyid(nspowner),
   'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
    FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a),
   'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'usage',has_schema_privilege(r.oid,s.oid,'USAGE'),
    'create',has_schema_privilege(r.oid,s.oid,'CREATE')) ORDER BY r.rolname COLLATE "C") FROM roles r)) FROM scope s),
  'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')' name,jsonb_build_object(
    'name',nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',
    'owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',l.lanname,
    'result',pg_get_function_result(p.oid),'arguments',pg_get_function_identity_arguments(p.oid),
    'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
    'config',to_jsonb(p.proconfig),'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
    'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
      ORDER BY r.rolname COLLATE "C") FROM roles r)) facts
   FROM functions p JOIN pg_language l ON l.oid=p.prolang ORDER BY nspname COLLATE "C",proname COLLATE "C",p.oid LIMIT 32
  ) x),
  'tables',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT c.nspname||'.'||c.relname name,jsonb_build_object('name',c.nspname||'.'||c.relname,
    'kind',c.relkind,'owner',pg_get_userbyid(c.relowner),'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'select',has_table_privilege(r.oid,c.oid,'SELECT'),
     'insert',has_table_privilege(r.oid,c.oid,'INSERT'),'update',has_table_privilege(r.oid,c.oid,'UPDATE'),
     'delete',has_table_privilege(r.oid,c.oid,'DELETE'),'truncate',has_table_privilege(r.oid,c.oid,'TRUNCATE'),
     'references',has_table_privilege(r.oid,c.oid,'REFERENCES'),'trigger',has_table_privilege(r.oid,c.oid,'TRIGGER'),
     'maintain',has_table_privilege(r.oid,c.oid,'MAINTAIN')) ORDER BY r.rolname COLLATE "C") FROM roles r),
    'columns',(SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',format_type(a.atttypid,a.atttypmod),
     'not_null',a.attnotnull,'identity',a.attidentity,'generated',a.attgenerated,'default',pg_get_expr(d.adbin,d.adrelid),
     'acl',to_jsonb(a.attacl)) ORDER BY a.attnum) FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
     WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
    'constraints',(SELECT jsonb_agg(jsonb_build_object('name',k.conname,'kind',k.contype,'validated',k.convalidated,
     'deferrable',k.condeferrable,'definition',pg_get_constraintdef(k.oid,true)) ORDER BY k.conname COLLATE "C")
     FROM pg_constraint k WHERE k.conrelid=c.oid),
    'indexes',(SELECT jsonb_agg(jsonb_build_object('name',ci.relname,'unique',i.indisunique,'primary',i.indisprimary,
     'valid',i.indisvalid,'ready',i.indisready,'definition',pg_get_indexdef(i.indexrelid)) ORDER BY ci.relname COLLATE "C")
     FROM pg_index i JOIN pg_class ci ON ci.oid=i.indexrelid WHERE i.indrelid=c.oid)) facts
   FROM tables c ORDER BY c.relname COLLATE "C" LIMIT 16
  ) x),
  'text_invalidation_trigger',(SELECT jsonb_build_object('name',t.tgname,'enabled',t.tgenabled,
   'function',t.tgfoid::regprocedure::text,'definition',pg_get_triggerdef(t.oid)) FROM pg_trigger t
   WHERE t.tgrelid='public.identity_profiles'::regclass AND t.tgname='profile_location_text_changed_v1' AND NOT t.tgisinternal)
 ) result)
SELECT jsonb_build_object('catalog',result,'sha256',encode(sha256(convert_to(result::text,'UTF8')),'hex')) AS result FROM facts
), gathered AS (
 SELECT jsonb_build_object('legacy_sha256',legacy.result->>'facts_sha256',
  'profile_location_sha256',locality.result->>'sha256') facts,
  legacy.result#>>'{coverage,state}' legacy_coverage
 FROM legacy CROSS JOIN locality
)
SELECT jsonb_build_object('format','selqiro-public-profile-map-baseline-v1',
 'coverage',legacy_coverage,'facts',facts,
 'baseline_sha256',encode(sha256(convert_to(facts::text,'UTF8')),'hex')) AS result FROM gathered

), prior_map AS MATERIALIZED (
-- Metadata only. Include every overload or routine kind with the new public name.
WITH routines AS MATERIALIZED (
 SELECT p.*,n.nspname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname='public' AND p.proname='get_public_profile_location_v1'
), roles AS MATERIALIZED (
 SELECT oid,rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')
), facts AS (
 SELECT jsonb_build_object('format','selqiro-public-profile-map-catalog-v1',
  'counts',jsonb_build_object('routines',(SELECT count(*) FROM routines),'roles',(SELECT count(*) FROM roles)),
  'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')' name,
    jsonb_build_object(
     'name',nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',
     'owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',l.lanname,
     'result',pg_get_function_result(p.oid),'arguments',pg_get_function_identity_arguments(p.oid),
     'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
     'config',to_jsonb(p.proconfig),'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
     'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
     'grants',(SELECT jsonb_agg(jsonb_build_object(
      'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
      'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
      ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
      FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
     'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
      ORDER BY r.rolname COLLATE "C") FROM roles r)) facts
    FROM routines p JOIN pg_language l ON l.oid=p.prolang
    ORDER BY nspname COLLATE "C",proname COLLATE "C",p.oid LIMIT 16
   ) x)
 ) result
)
SELECT jsonb_build_object('catalog',result,'sha256',encode(sha256(convert_to(result::text,'UTF8')),'hex')) AS result FROM facts
), gathered AS (
 SELECT jsonb_build_object('map_base',prior.result->>'baseline_sha256',
  'profile_map',prior_map.result->>'sha256') facts,prior.result->>'coverage' coverage
 FROM prior CROSS JOIN prior_map
)
SELECT jsonb_build_object('format','selqiro-business-address-baseline-v1',
 'coverage',coverage,'facts',facts,
 'baseline_sha256',encode(sha256(convert_to(facts::text,'UTF8')),'hex')) AS result FROM gathered

), profile_address AS MATERIALIZED (
-- Metadata only. New private scope is closed; counts expose any extra object.
WITH scope AS MATERIALIZED (SELECT oid,nspname,nspowner,nspacl FROM pg_namespace WHERE nspname='profile_address_private'),
 functions AS MATERIALIZED (SELECT p.*,n.nspname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname='profile_address_private' OR (n.nspname='public' AND p.proname IN
   ('prepare_profile_address_point_v1','get_my_profile_editor_v3','save_my_profile_editor_v3','get_public_profile_location_v2'))),
 tables AS MATERIALIZED (SELECT c.*,n.nspname FROM pg_class c JOIN scope n ON n.oid=c.relnamespace WHERE c.relkind IN ('r','p')),
 roles AS MATERIALIZED (SELECT oid,rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')),
 facts AS (SELECT jsonb_build_object(
  'format','selqiro-business-address-point-catalog-v1',
  'counts',jsonb_build_object('schemas',(SELECT count(*) FROM scope),'relations',(SELECT count(*) FROM pg_class WHERE relnamespace IN (SELECT oid FROM scope)),
   'tables',(SELECT count(*) FROM tables),'functions',(SELECT count(*) FROM functions),
   'columns',(SELECT count(*) FROM pg_attribute WHERE attrelid IN (SELECT oid FROM tables) AND attnum>0 AND NOT attisdropped),
   'constraints',(SELECT count(*) FROM pg_constraint WHERE conrelid IN (SELECT oid FROM tables)),
   'policies',(SELECT count(*) FROM pg_policy WHERE polrelid IN (SELECT oid FROM tables)),
   'table_triggers',(SELECT count(*) FROM pg_trigger WHERE tgrelid IN (SELECT oid FROM tables) AND NOT tgisinternal)),
  'schema',(SELECT jsonb_build_object('name',nspname,'owner',pg_get_userbyid(nspowner),
   'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
    FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a),
   'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'usage',has_schema_privilege(r.oid,s.oid,'USAGE'),
    'create',has_schema_privilege(r.oid,s.oid,'CREATE')) ORDER BY r.rolname COLLATE "C") FROM roles r)) FROM scope s),
  'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')' name,jsonb_build_object(
    'name',nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',
    'owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',l.lanname,
    'result',pg_get_function_result(p.oid),'arguments',pg_get_function_identity_arguments(p.oid),
    'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
    'config',to_jsonb(p.proconfig),'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
    'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
      ORDER BY r.rolname COLLATE "C") FROM roles r)) facts
   FROM functions p JOIN pg_language l ON l.oid=p.prolang ORDER BY nspname COLLATE "C",proname COLLATE "C",p.oid LIMIT 32
  ) x),
  'tables',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT c.nspname||'.'||c.relname name,jsonb_build_object('name',c.nspname||'.'||c.relname,
    'kind',c.relkind,'owner',pg_get_userbyid(c.relowner),'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'select',has_table_privilege(r.oid,c.oid,'SELECT'),
     'insert',has_table_privilege(r.oid,c.oid,'INSERT'),'update',has_table_privilege(r.oid,c.oid,'UPDATE'),
     'delete',has_table_privilege(r.oid,c.oid,'DELETE'),'truncate',has_table_privilege(r.oid,c.oid,'TRUNCATE'),
     'references',has_table_privilege(r.oid,c.oid,'REFERENCES'),'trigger',has_table_privilege(r.oid,c.oid,'TRIGGER'),
     'maintain',has_table_privilege(r.oid,c.oid,'MAINTAIN')) ORDER BY r.rolname COLLATE "C") FROM roles r),
    'columns',(SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',format_type(a.atttypid,a.atttypmod),
     'not_null',a.attnotnull,'identity',a.attidentity,'generated',a.attgenerated,'default',pg_get_expr(d.adbin,d.adrelid),
     'acl',to_jsonb(a.attacl)) ORDER BY a.attnum) FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
     WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
    'constraints',(SELECT jsonb_agg(jsonb_build_object('name',k.conname,'kind',k.contype,'validated',k.convalidated,
     'deferrable',k.condeferrable,'definition',pg_get_constraintdef(k.oid,true)) ORDER BY k.conname COLLATE "C")
     FROM pg_constraint k WHERE k.conrelid=c.oid),
    'indexes',(SELECT jsonb_agg(jsonb_build_object('name',ci.relname,'unique',i.indisunique,'primary',i.indisprimary,
     'valid',i.indisvalid,'ready',i.indisready,'definition',pg_get_indexdef(i.indexrelid)) ORDER BY ci.relname COLLATE "C")
     FROM pg_index i JOIN pg_class ci ON ci.oid=i.indexrelid WHERE i.indrelid=c.oid)) facts
   FROM tables c ORDER BY c.relname COLLATE "C" LIMIT 16
  ) x),
  'invalidation_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object(
   'name',t.tgname,'relation',n.nspname||'.'||c.relname,'enabled',t.tgenabled,
   'function',t.tgfoid::regprocedure::text,'definition',pg_get_triggerdef(t.oid))
   ORDER BY t.tgname COLLATE "C",n.nspname COLLATE "C",c.relname COLLATE "C"),'[]'::jsonb)
   FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
   WHERE t.tgname IN ('business_address_text_changed_v1','business_address_location_changed_v1') AND NOT t.tgisinternal)
 ) result)
SELECT jsonb_build_object('catalog',result,'sha256',encode(sha256(convert_to(result::text,'UTF8')),'hex')) AS result FROM facts
), jobs AS MATERIALIZED (
-- Exact accepted job baseline for ASUKOHT-2; bounded catalog metadata only.
-- No application, Auth, message, image or Storage rows are read.
-- Run with search_path=pg_catalog for the accepted regprocedure/index spelling.
-- Derived from account-job-write-fence-v1/catalog-query.sql without changing its
-- fact fields, ordering or function-name bounds. This baseline excludes ONLY
-- public.jobs.job_location_text_changed_v1, whose exact target definition is
-- covered separately by new-catalog-query.sql. No other trigger is excluded.
WITH job_functions AS MATERIALIZED (
 SELECT p.oid::regprocedure::text signature,jsonb_build_object('signature',p.oid::regprocedure::text,'owner',pg_get_userbyid(p.proowner),
 'language',l.lanname,'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,
 'leakproof',p.proleakproof,'parallel',p.proparallel,'result',pg_get_function_result(p.oid),
 'arguments',p.proargnames,'defaults',pg_get_expr(p.proargdefaults,0),'config',p.proconfig,
 'body',encode(sha256(convert_to((p.prosrc)::text,'UTF8')),'hex'),'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
 'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'privilege',x.privilege_type,'grantable',x.is_grantable)
 ORDER BY pg_get_userbyid(x.grantor) COLLATE "C",(CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type COLLATE "C"),'[]'::jsonb)
 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x)) facts
 FROM (SELECT p.* FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname||'.'||p.proname IN ('jobs_private.accept_policies','jobs_private.calendar_month_after','jobs_private.content','jobs_private.current_policies','jobs_private.mutate','jobs_private.normalize_content','jobs_private.owner_fields','jobs_private.require_actor','jobs_private.require_available_accounts_v1','jobs_private.require_key','jobs_private.require_revision','listing_publication_private.assert_hosted_preview_actor','listing_publication_private.hosted_storage_contract_ready','listing_publication_private.require_actor','public.current_user_has_identity_access','public.get_my_job_policies_v1','public.get_my_job_request_v1','public.get_my_job_v1','public.get_my_jobs_v1','public.listing_actor_uid_hosted_v1','public.listing_price_currency_scale_v1','public.lock_listing_creation_actor_v1','public.normalize_listing_price_v1','public.publish_my_job_v1','public.renew_my_job_activity_v1','public.save_my_job_v1','public.set_my_job_status_v1')
 ORDER BY n.nspname COLLATE "C",p.proname COLLATE "C",p.oid LIMIT 28) p
 JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang
), job_relations AS MATERIALIZED (
 SELECT n.nspname||'.'||c.relname name,jsonb_build_object('name',n.nspname||'.'||c.relname,'kind',c.relkind,
 'owner',pg_get_userbyid(c.relowner),'rls',c.relrowsecurity,'forced',c.relforcerowsecurity,
 'columns',(SELECT coalesce(jsonb_agg(jsonb_build_object('position',a.attnum,'name',a.attname,
 'type',format_type(a.atttypid,a.atttypmod),'notnull',a.attnotnull,'identity',a.attidentity,'generated',a.attgenerated,
 'default',pg_get_expr(d.adbin,d.adrelid),'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
 'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'privilege',x.privilege_type,'grantable',x.is_grantable)
 ORDER BY pg_get_userbyid(x.grantor) COLLATE "C",(CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type COLLATE "C"),'[]'::jsonb)
 FROM aclexplode(a.attacl) x)) ORDER BY a.attnum),'[]'::jsonb)
 FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
 WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
 'constraints',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',q.conname,'type',q.contype,
 'definition',pg_get_constraintdef(q.oid),'validated',q.convalidated) ORDER BY q.conname COLLATE "C"),'[]'::jsonb)
 FROM pg_constraint q WHERE q.conrelid=c.oid AND q.contype<>'n'),
 'indexes',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',i.indexrelid::regclass::text,
 'definition',pg_get_indexdef(i.indexrelid),'valid',i.indisvalid,'ready',i.indisready,'unique',i.indisunique)
 ORDER BY (i.indexrelid::regclass::text) COLLATE "C"),'[]'::jsonb) FROM pg_index i WHERE i.indrelid=c.oid),
 'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',t.tgname,'enabled',t.tgenabled,
 'definition',pg_get_triggerdef(t.oid)) ORDER BY t.tgname COLLATE "C"),'[]'::jsonb)
 FROM pg_trigger t WHERE t.tgrelid=c.oid AND NOT t.tgisinternal
  AND NOT (c.oid=to_regclass('public.jobs') AND t.tgname='job_location_text_changed_v1')),
 'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
 'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'privilege',x.privilege_type,'grantable',x.is_grantable)
 ORDER BY pg_get_userbyid(x.grantor) COLLATE "C",(CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type COLLATE "C"),'[]'::jsonb)
 FROM aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) x),
 'policies',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',p.polname,'command',p.polcmd,'permissive',p.polpermissive,
 'roles',(SELECT jsonb_agg(CASE WHEN r=0 THEN 'PUBLIC' ELSE pg_get_userbyid(r) END
 ORDER BY (CASE WHEN r=0 THEN 'PUBLIC' ELSE pg_get_userbyid(r) END) COLLATE "C") FROM unnest(p.polroles) r),
 'using',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid))
 ORDER BY p.polname COLLATE "C"),'[]'::jsonb) FROM pg_policy p WHERE p.polrelid=c.oid)) facts
 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname||'.'||c.relname IN ('jobs_private.categories','jobs_private.requests','public.jobs')
), job_schema AS (
 SELECT jsonb_build_object('name',n.nspname,'owner',pg_get_userbyid(n.nspowner),
 'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
 'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'privilege',x.privilege_type,'grantable',x.is_grantable)
 ORDER BY pg_get_userbyid(x.grantor) COLLATE "C",(CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type COLLATE "C"),'[]'::jsonb)
 FROM aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) x)) value FROM pg_namespace n WHERE n.nspname='jobs_private'
)
SELECT jsonb_build_object(
 'schema',jsonb_build_array((SELECT value FROM job_schema)),
 'tables',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM job_relations),
 'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY signature COLLATE "C"),'[]'::jsonb) FROM job_functions),
 'helper_app_denied',NOT EXISTS(SELECT 1 FROM pg_roles r JOIN pg_proc p ON p.oid=to_regprocedure('jobs_private.require_available_accounts_v1(uuid,uuid)')
 WHERE r.rolname IN ('anon','authenticated','service_role') AND has_function_privilege(r.oid,p.oid,'EXECUTE'))
) AS value
), offers AS MATERIALIZED (
-- Bounded metadata only. No application, Auth or Storage rows are read.
WITH requested_functions(signature) AS (VALUES
('account_lifecycle_private.account_is_available(uuid)'),
('listing_publication_private.allocate_managed_publication_attempt_v1(uuid,uuid,uuid,bytea,jsonb,jsonb)'),
('listing_publication_private.apply_final(uuid,jsonb,text)'),
('listing_publication_private.assert_final_last_boundary(uuid)'),
('listing_publication_private.assert_non_horse_attempt_v1(uuid)'),
('listing_publication_private.assert_ordinary_publication_v1(uuid)'),
('listing_publication_private.final_material(uuid)'),
('listing_publication_private.final_receipt(uuid)'),
('listing_publication_private.guard_closed_journey_request()'),
('listing_publication_private.guard_managed_listing()'),
('listing_publication_private.normalize_images(jsonb)'),
('listing_publication_private.pending_upload_reserved_bytes_v1(uuid)'),
('listing_publication_private.protect_attempt()'),
('listing_publication_private.protect_publication()'),
('listing_publication_private.require_actor(uuid,uuid)'),
('listing_publication_private.require_policies()'),
('listing_publication_private.snapshot(uuid)'),
('listing_publication_private.upload_object_is_published_web_v1(uuid)'),
('public.cancel_my_service_publication_v1(uuid,uuid,uuid,uuid)'),
('public.get_my_listing_publication_confirmation_v1(uuid,uuid,uuid)'),
('public.get_my_service_publication_attempt_v1(uuid,uuid,uuid,uuid)'),
('public.get_my_service_publication_snapshot_v1(uuid,uuid,uuid)'),
('public.get_public_service_v1(uuid)'),
('public.listing_create_category_path_valid_v1(jsonb)'),
('public.listing_final_guard_state_v1(bigint)'),
('public.normalize_listing_basics_v1(jsonb)'),
('public.normalize_listing_create_location_v1(jsonb)'),
('public.normalize_listing_creation_v1(jsonb)'),
('public.normalize_listing_price_v1(jsonb)'),
('public.prepare_my_listing_publication_v1(uuid,uuid,uuid,jsonb,jsonb)'),
('public.prepare_my_service_publication_v1(uuid,uuid,uuid,uuid,text,jsonb,jsonb,jsonb)'),
('public.publish_my_listing_v1(uuid,uuid,uuid,text)'),
('public.publish_my_service_v1(uuid,uuid,uuid,uuid)'),
('public.require_listing_create_keys_v1(jsonb,text[])'),
('public.set_my_service_activity_v1(uuid,uuid,uuid,text,text,text)'),
('service_publication_private.accept_shown_policies(uuid,uuid,jsonb)'),
('service_publication_private.advance_revision()'),
('service_publication_private.assert_actor(uuid,uuid)'),
('service_publication_private.attempt_publication_matches(uuid,uuid,uuid)'),
('service_publication_private.close_published_attempt(uuid,uuid,uuid)'),
('service_publication_private.content(public.services)'),
('service_publication_private.content_snapshot(uuid)'),
('service_publication_private.current_policies()'),
('service_publication_private.has_current_publication(uuid)'),
('service_publication_private.image_projection(uuid,boolean)'),
('service_publication_private.is_public(uuid)'),
('service_publication_private.normalize_content(public.services,jsonb)'),
('service_publication_private.normalize_gallery(uuid,uuid,jsonb)'),
('service_publication_private.protect_receipt()'),
('service_publication_private.require_policies()'),
('service_publication_private.snapshot(uuid)'),
('service_publication_private.start_activity()'),
('service_publication_private.visible_to_viewer(uuid)')
), requested_columns(relation,name) AS (VALUES
('listing_publication_private.attempts','id'),
('listing_publication_private.attempts','actor_user_id'),
('listing_publication_private.attempts','identity_id'),
('listing_publication_private.attempts','request_key'),
('listing_publication_private.attempts','intent_sha256'),
('listing_publication_private.attempts','payload'),
('listing_publication_private.attempts','state'),
('listing_publication_private.publications','attempt_id'),
('listing_publication_private.publications','listing_id'),
('listing_publication_private.publications','state'),
('public.listings','id'),
('public.listings','identity_id'),
('public.listings','created_by_user_id'),
('public.listings','country'),
('public.listings','city'),
('public.listings','listing_lat'),
('public.listings','listing_lng'),
('public.services','id'),
('public.services','identity_id'),
('public.services','country'),
('public.services','city'),
('public.services','service_lat'),
('public.services','service_lng'),
('public.services','edit_revision'),
('service_publication_private.commands','attempt_id'),
('service_publication_private.commands','actor_user_id'),
('service_publication_private.commands','identity_id'),
('service_publication_private.commands','request_key'),
('service_publication_private.commands','service_id'),
('service_publication_private.commands','state'),
('service_publication_private.commands','published_revision'),
('service_publication_private.events','id'),
('service_publication_private.events','service_id'),
('service_publication_private.events','submission_key'),
('service_publication_private.events','content_snapshot'),
('service_publication_private.events','content_hash')
), requested_keys(relation,names) AS (VALUES
('listing_publication_private.attempts',ARRAY['id']::text[]),
('listing_publication_private.attempts',ARRAY['actor_user_id','request_key']::text[]),
('listing_publication_private.publications',ARRAY['attempt_id']::text[]),
('listing_publication_private.publications',ARRAY['listing_id']::text[]),
('public.listings',ARRAY['id']::text[]),
('public.services',ARRAY['id']::text[]),
('service_publication_private.commands',ARRAY['attempt_id']::text[]),
('service_publication_private.commands',ARRAY['actor_user_id','request_key']::text[]),
('service_publication_private.events',ARRAY['id']::text[]),
('service_publication_private.events',ARRAY['submission_key']::text[])
), functions AS MATERIALIZED (
 SELECT w.signature,p.*,n.nspname,l.lanname FROM requested_functions w
 LEFT JOIN pg_proc p ON p.oid=to_regprocedure(w.signature)
 LEFT JOIN pg_namespace n ON n.oid=p.pronamespace
 LEFT JOIN pg_language l ON l.oid=p.prolang
), roles AS (SELECT oid,rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')),
 facts AS (SELECT jsonb_build_object(
 'format','selqiro-offer-location-retained-domain-catalog-v1',
 'functions',(SELECT jsonb_agg(jsonb_build_object('signature',signature,'present',p.oid IS NOT NULL,
  'overloads',(SELECT count(*) FROM pg_proc x WHERE x.pronamespace=p.pronamespace AND x.proname=p.proname),
  'owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',p.lanname,
  'arguments',pg_get_function_identity_arguments(p.oid),'result',pg_get_function_result(p.oid),
  'definer',p.prosecdef,'strict',p.proisstrict,'volatility',p.provolatile,'parallel',p.proparallel,
  'leakproof',p.proleakproof,'config',to_jsonb(p.proconfig),
  'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
  'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
  'grants',(SELECT jsonb_agg(jsonb_build_object('role',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type COLLATE "C")
   FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
  'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
   ORDER BY r.rolname COLLATE "C") FROM roles r)) ORDER BY signature COLLATE "C") FROM functions p),
 'columns',(SELECT jsonb_agg(jsonb_build_object('relation',w.relation,'name',w.name,'present',a.attnum IS NOT NULL,
  'relation_kind',c.relkind,'type',format_type(a.atttypid,a.atttypmod),'not_null',a.attnotnull,
  'generated',a.attgenerated,'identity',a.attidentity)
  ORDER BY w.relation COLLATE "C",w.name COLLATE "C") FROM requested_columns w
  LEFT JOIN pg_class c ON c.oid=to_regclass(w.relation)
  LEFT JOIN pg_attribute a ON a.attrelid=c.oid AND a.attname=w.name AND a.attnum>0 AND NOT a.attisdropped),
 'keys',(SELECT jsonb_agg(jsonb_build_object('relation',w.relation,'columns',w.names,
  'valid_unique_key',EXISTS(SELECT 1 FROM pg_index i WHERE i.indrelid=to_regclass(w.relation)
   AND i.indisunique AND i.indisvalid AND i.indisready AND i.indpred IS NULL AND i.indexprs IS NULL
   AND i.indnatts=i.indnkeyatts AND (SELECT array_agg(a.attname::text ORDER BY k.ord)
    FROM unnest(i.indkey::smallint[]) WITH ORDINALITY k(num,ord)
    JOIN pg_attribute a ON a.attrelid=i.indrelid AND a.attnum=k.num)=w.names))
  ORDER BY w.relation COLLATE "C",w.names::text COLLATE "C") FROM requested_keys w),
 'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,
  'enabled',t.tgenabled,'definition',pg_get_triggerdef(t.oid),
  'function',t.tgfoid::regprocedure::text,'function_owner',pg_get_userbyid(p.proowner),
  'function_definer',p.prosecdef,'function_config',to_jsonb(p.proconfig),
  'function_body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'))
  ORDER BY n.nspname COLLATE "C",c.relname COLLATE "C",t.tgname COLLATE "C"),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_proc p ON p.oid=t.tgfoid
  WHERE NOT t.tgisinternal AND t.tgrelid IN (SELECT DISTINCT to_regclass(relation) FROM requested_columns)
  AND NOT (n.nspname||'.'||c.relname,t.tgname) IN
   (('public.listings','invalidate_offer_location'),('listing_publication_private.publications','attach_offer_location'),
    ('public.services','invalidate_offer_location'),('service_publication_private.commands','attach_offer_location'))),
 'roles',(SELECT jsonb_agg(rolname ORDER BY rolname COLLATE "C") FROM roles)
 ) value)
SELECT jsonb_build_object('catalog',value,
 'sha256',encode(sha256(convert_to(value::text,'UTF8')),'hex'),
 'coverage',CASE WHEN EXISTS(SELECT 1 FROM functions WHERE oid IS NULL)
  OR (SELECT count(*) FROM roles)<>3
  OR EXISTS(SELECT 1 FROM jsonb_array_elements(value->'columns') x WHERE x->>'present'<>'true')
  OR EXISTS(SELECT 1 FROM jsonb_array_elements(value->'keys') x WHERE x->>'valid_unique_key'<>'true')
  THEN 'incomplete' ELSE 'complete' END) result FROM facts
), facts AS (SELECT jsonb_build_object(
 'profile_base',profile_base.result->>'baseline_sha256',
 'profile_address',profile_address.result->>'sha256',
 'jobs',encode(sha256(convert_to(jobs.value::text,'UTF8')),'hex'),
 'offers',offers.result->>'sha256') value,
 CASE WHEN profile_base.result->>'coverage'='complete' AND offers.result->>'coverage'='complete'
  AND jsonb_array_length(jobs.value->'functions')=27 AND jsonb_array_length(jobs.value->'tables')=3
  THEN 'complete' ELSE 'incomplete' END coverage
 FROM profile_base CROSS JOIN profile_address CROSS JOIN jobs CROSS JOIN offers)
SELECT jsonb_build_object('format','selqiro-offer-location-baseline-v1','coverage',coverage,'facts',value,
 'baseline_sha256',encode(sha256(convert_to(value::text,'UTF8')),'hex')) result FROM facts

), retained_offer AS MATERIALIZED (
-- Metadata only. New private scope is closed; counts expose any extra object.
WITH scope AS MATERIALIZED (SELECT oid,nspname,nspowner,nspacl FROM pg_namespace WHERE nspname='offer_location_private'),
 functions AS MATERIALIZED (SELECT p.*,n.nspname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE (n.nspname='offer_location_private' AND p.proname NOT IN ('lock_listing_details_v1','listing_details_snapshot_v1','apply_listing_detail_changes_v1')) OR (n.nspname='public' AND p.proname IN
   ('get_my_offer_location_default_v1','get_my_offer_location_binding_v1','prepare_my_listing_publication_with_location_v1','prepare_my_service_publication_with_location_v1','get_my_service_publication_with_location_v1','save_my_job_with_location_v2','get_my_job_with_location_v2'))),
 tables AS MATERIALIZED (SELECT c.*,n.nspname FROM pg_class c JOIN scope n ON n.oid=c.relnamespace WHERE c.relkind IN ('r','p')),
 roles AS MATERIALIZED (SELECT oid,rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')),
 facts AS (SELECT jsonb_build_object(
  'format','selqiro-offer-location-catalog-v1',
  'counts',jsonb_build_object('schemas',(SELECT count(*) FROM scope),'relations',(SELECT count(*) FROM pg_class WHERE relnamespace IN (SELECT oid FROM scope)),
   'tables',(SELECT count(*) FROM tables),'functions',(SELECT count(*) FROM functions),
   'columns',(SELECT count(*) FROM pg_attribute WHERE attrelid IN (SELECT oid FROM tables) AND attnum>0 AND NOT attisdropped),
   'constraints',(SELECT count(*) FROM pg_constraint WHERE conrelid IN (SELECT oid FROM tables)),
   'policies',(SELECT count(*) FROM pg_policy WHERE polrelid IN (SELECT oid FROM tables)),
   'table_triggers',(SELECT count(*) FROM pg_trigger WHERE tgrelid IN (SELECT oid FROM tables) AND NOT tgisinternal)),
  'schema',(SELECT jsonb_build_object('name',nspname,'owner',pg_get_userbyid(nspowner),
   'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
    FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a),
   'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'usage',has_schema_privilege(r.oid,s.oid,'USAGE'),
    'create',has_schema_privilege(r.oid,s.oid,'CREATE')) ORDER BY r.rolname COLLATE "C") FROM roles r)) FROM scope s),
  'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')' name,jsonb_build_object(
    'name',nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',
    'owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',l.lanname,
    'result',pg_get_function_result(p.oid),'arguments',pg_get_function_identity_arguments(p.oid),
    'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
    'config',to_jsonb(p.proconfig),'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
    'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
      ORDER BY r.rolname COLLATE "C") FROM roles r)) facts
   FROM functions p JOIN pg_language l ON l.oid=p.prolang ORDER BY nspname COLLATE "C",proname COLLATE "C",p.oid LIMIT 32
  ) x),
  'tables',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT c.nspname||'.'||c.relname name,jsonb_build_object('name',c.nspname||'.'||c.relname,
    'kind',c.relkind,'owner',pg_get_userbyid(c.relowner),'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'select',has_table_privilege(r.oid,c.oid,'SELECT'),
     'insert',has_table_privilege(r.oid,c.oid,'INSERT'),'update',has_table_privilege(r.oid,c.oid,'UPDATE'),
     'delete',has_table_privilege(r.oid,c.oid,'DELETE'),'truncate',has_table_privilege(r.oid,c.oid,'TRUNCATE'),
     'references',has_table_privilege(r.oid,c.oid,'REFERENCES'),'trigger',has_table_privilege(r.oid,c.oid,'TRIGGER'),
     'maintain',has_table_privilege(r.oid,c.oid,'MAINTAIN')) ORDER BY r.rolname COLLATE "C") FROM roles r),
    'columns',(SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',format_type(a.atttypid,a.atttypmod),
     'not_null',a.attnotnull,'identity',a.attidentity,'generated',a.attgenerated,'default',pg_get_expr(d.adbin,d.adrelid),
     'acl',to_jsonb(a.attacl)) ORDER BY a.attnum) FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
     WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
    'constraints',(SELECT jsonb_agg(jsonb_build_object('name',k.conname,'kind',k.contype,'validated',k.convalidated,
     'deferrable',k.condeferrable,'definition',pg_get_constraintdef(k.oid,true)) ORDER BY k.conname COLLATE "C")
     FROM pg_constraint k WHERE k.conrelid=c.oid),
    'indexes',(SELECT jsonb_agg(jsonb_build_object('name',ci.relname,'unique',i.indisunique,'primary',i.indisprimary,
     'valid',i.indisvalid,'ready',i.indisready,'definition',pg_get_indexdef(i.indexrelid)) ORDER BY ci.relname COLLATE "C")
     FROM pg_index i JOIN pg_class ci ON ci.oid=i.indexrelid WHERE i.indrelid=c.oid)) facts
   FROM tables c ORDER BY c.relname COLLATE "C" LIMIT 16
  ) x),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object(
   'name',t.tgname,'relation',n.nspname||'.'||c.relname,'enabled',t.tgenabled,
   'function',t.tgfoid::regprocedure::text,'definition',pg_get_triggerdef(t.oid))
   ORDER BY t.tgname COLLATE "C",n.nspname COLLATE "C",c.relname COLLATE "C"),'[]'::jsonb)
   FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
   WHERE NOT t.tgisinternal AND (t.tgrelid IN (SELECT oid FROM tables) OR (n.nspname||'.'||c.relname,t.tgname) IN (('public.listings','invalidate_offer_location'),('listing_publication_private.publications','attach_offer_location'),('public.services','invalidate_offer_location'),('service_publication_private.commands','attach_offer_location'),('public.jobs','job_location_text_changed_v1'))))
 ) result)
SELECT jsonb_build_object('catalog',result,'sha256',encode(sha256(convert_to(result::text,'UTF8')),'hex')) AS result FROM facts
), edit_dependencies AS MATERIALIZED (
-- Bounded catalog metadata only; no application rows or credentials.
WITH requested(schema,name) AS (VALUES ('public','lock_my_listing_basics_v1'),('public','public_listing_detail_field_spec_v1'),('public','listing_basics_search_text_v1')),
 functions AS MATERIALIZED (SELECT p.*,n.nspname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN requested w ON (w.schema,w.name)=(n.nspname,p.proname)),
 roles AS MATERIALIZED (SELECT oid,rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')),
 facts AS (SELECT jsonb_build_object('format','selqiro-listing-details-dependencies-v1','function_count',(SELECT count(*) FROM functions),
  'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')' name,jsonb_build_object(
    'name',nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',
    'owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',l.lanname,
    'result',pg_get_function_result(p.oid),'arguments',pg_get_function_identity_arguments(p.oid),
    'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
    'config',to_jsonb(p.proconfig),'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
    'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
      ORDER BY r.rolname COLLATE "C") FROM roles r)) facts
   FROM functions p JOIN pg_language l ON l.oid=p.prolang ORDER BY nspname COLLATE "C",proname COLLATE "C",p.oid LIMIT 16
  ) x), 'columns',(SELECT jsonb_agg(jsonb_build_object('name',w.name,'present',a.attnum IS NOT NULL,
 'type',format_type(a.atttypid,a.atttypmod),'not_null',a.attnotnull,'identity',a.attidentity,
 'generated',a.attgenerated,'default',pg_get_expr(d.adbin,d.adrelid),'acl',to_jsonb(a.attacl)) ORDER BY w.name COLLATE "C")
 FROM (VALUES ('category'),('subcategory'),('details'),('manufacturer'),('part_number'),('oem_number'),('vehicle_brand'),('vehicle_model'),('vehicle_year'),('engine'),('search_text'),('updated_by_user_id')) w(name)
 LEFT JOIN pg_attribute a ON a.attrelid='public.listings'::regclass AND a.attname=w.name AND a.attnum>0 AND NOT a.attisdropped
 LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum)
 ) catalog)
SELECT jsonb_build_object('catalog',catalog,'sha256',encode(sha256(convert_to(catalog::text,'UTF8')),'hex')) result FROM facts
), facts AS (SELECT jsonb_build_object(
 'accepted_offer_baseline',retained_base.result->>'baseline_sha256',
 'accepted_offer_contract',retained_offer.result->>'sha256',
 'listing_edit_dependencies',edit_dependencies.result->>'sha256') value,
 retained_base.result->>'coverage' coverage
 FROM retained_base CROSS JOIN retained_offer CROSS JOIN edit_dependencies)
SELECT jsonb_build_object('coverage',coverage,'facts',value,
 'baseline_sha256',encode(sha256(convert_to(value::text,'UTF8')),'hex')) result FROM facts
 ) q;
 IF observed->>'coverage' IS DISTINCT FROM 'complete' OR observed->>'baseline_sha256' IS DISTINCT FROM '48d07f09b567cc5b3867632b7a2ce7c0c041e247772191ca7950c23c0342f018' THEN
  RAISE EXCEPTION 'LISTING_DETAILS_BASELINE_MISMATCH' USING ERRCODE='55000'; END IF;
END;
$listing_edit_baseline$;
DO $listing_edit_after$
DECLARE observed jsonb;
BEGIN
 SELECT q.result INTO observed FROM (
-- Bounded catalog metadata only; no application rows or credentials.
WITH requested(schema,name) AS (VALUES ('offer_location_private','lock_listing_details_v1'),('offer_location_private','listing_details_snapshot_v1'),('offer_location_private','apply_listing_detail_changes_v1'),('public','get_my_listing_details_v1'),('public','save_my_listing_details_v1')),
 functions AS MATERIALIZED (SELECT p.*,n.nspname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN requested w ON (w.schema,w.name)=(n.nspname,p.proname)),
 roles AS MATERIALIZED (SELECT oid,rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')),
 facts AS (SELECT jsonb_build_object('format','selqiro-listing-details-catalog-v1','function_count',(SELECT count(*) FROM functions),
  'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')' name,jsonb_build_object(
    'name',nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',
    'owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',l.lanname,
    'result',pg_get_function_result(p.oid),'arguments',pg_get_function_identity_arguments(p.oid),
    'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
    'config',to_jsonb(p.proconfig),'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
    'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
      ORDER BY r.rolname COLLATE "C") FROM roles r)) facts
   FROM functions p JOIN pg_language l ON l.oid=p.prolang ORDER BY nspname COLLATE "C",proname COLLATE "C",p.oid LIMIT 16
  ) x)
 ) catalog)
SELECT jsonb_build_object('catalog',catalog,'sha256',encode(sha256(convert_to(catalog::text,'UTF8')),'hex')) result FROM facts
 ) q;
 IF observed->>'sha256' IS DISTINCT FROM '82f7e40dbad2c7c706654cb7b571f9aedd31bbd1d197bd153a3a0eeb7d8ac255' THEN
  RAISE EXCEPTION 'LISTING_DETAILS_AFTER_MISMATCH' USING ERRCODE='55000'; END IF;
END;
$listing_edit_after$;
SELECT jsonb_build_object('format','selqiro-listing-details-location-v1','stage','applied',
 'baseline_sha256','48d07f09b567cc5b3867632b7a2ce7c0c041e247772191ca7950c23c0342f018','release_sha256','2d83829f138ed757420cb5623954815a05b6d700b2e5eb27ceb552fc24fb186e',
 'contract_sha256','82f7e40dbad2c7c706654cb7b571f9aedd31bbd1d197bd153a3a0eeb7d8ac255','no_user_rows_exported',true) result;
ROLLBACK;
