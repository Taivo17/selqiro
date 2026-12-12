-- One read-only diagnostic, not installation authority or a new apply attempt.
-- The original pinned authority block and observation are executed unchanged.
BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;
SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL statement_timeout='20s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='25s';
DO $announcements_diagnostic$
DECLARE check_row record; check_value boolean; check_sqlstate text;
 checks_result jsonb:='[]'::jsonb; authority_result jsonb; observation_result jsonb;
 observed_value jsonb; catalog_state text; diagnostic_result jsonb;
BEGIN
 FOR check_row IN SELECT * FROM (VALUES
  (0,'current_user_is_postgres','current_user<>''postgres'''),
  (1,'server_version_is_170006','current_setting(''server_version_num'')::integer<>170006'),
  (2,'auth_schema_usage','NOT coalesce(has_schema_privilege(''postgres'',''auth'',''USAGE''),false)'),
  (3,'auth_users_select','NOT coalesce(has_table_privilege(''postgres'',to_regclass(''auth.users''),''SELECT''),false)'),
  (4,'auth_users_update_any_column','NOT coalesce(has_any_column_privilege(''postgres'',to_regclass(''auth.users''),''UPDATE''),false)'),
  (5,'auth_users_rls_inactive','coalesce(row_security_active(to_regclass(''auth.users'')),true)'),
  (6,'account_schema_usage','NOT coalesce(has_schema_privilege(''postgres'',''account_lifecycle_private'',''USAGE''),false)'),
  (7,'account_states_select','NOT coalesce(has_table_privilege(''postgres'',to_regclass(''account_lifecycle_private.account_states''),''SELECT''),false)'),
  (8,'account_states_update_any_column','NOT coalesce(has_any_column_privilege(''postgres'',to_regclass(''account_lifecycle_private.account_states''),''UPDATE''),false)'),
  (9,'account_states_rls_inactive','coalesce(row_security_active(to_regclass(''account_lifecycle_private.account_states'')),true)'),
  (10,'storage_schema_usage','NOT coalesce(has_schema_privilege(''postgres'',''storage'',''USAGE''),false)'),
  (11,'storage_owner_role_usage','NOT coalesce(pg_has_role(''postgres'',''supabase_storage_admin'',''USAGE''),false)'),
  (12,'storage_objects_select','NOT coalesce(has_table_privilege(''postgres'',to_regclass(''storage.objects''),''SELECT''),false)'),
  (13,'storage_buckets_select','NOT coalesce(has_table_privilege(''postgres'',to_regclass(''storage.buckets''),''SELECT''),false)'),
  (14,'storage_objects_rls_inactive','coalesce(row_security_active(to_regclass(''storage.objects'')),true)'),
  (15,'storage_buckets_rls_inactive','coalesce(row_security_active(to_regclass(''storage.buckets'')),true)')
 ) conditions(position,name,failing_condition) ORDER BY position
 LOOP
  check_value:=NULL; check_sqlstate:=NULL;
  BEGIN
   EXECUTE 'SELECT NOT ('||check_row.failing_condition||')' INTO check_value;
  EXCEPTION
 WHEN query_canceled THEN
  check_value:=NULL; check_sqlstate:=SQLSTATE;
 WHEN assert_failure THEN
  check_value:=NULL; check_sqlstate:=SQLSTATE;
 WHEN OTHERS THEN
  check_value:=NULL; check_sqlstate:=SQLSTATE;
  END;
  checks_result:=checks_result||jsonb_build_array(jsonb_build_object(
   'name',check_row.name,'value',check_value,'sqlstate',check_sqlstate));
 END LOOP;
 BEGIN
  EXECUTE $original_authority$DO $announcements_authority$
BEGIN
 IF current_user<>'postgres' OR current_setting('server_version_num')::integer<>170006
 OR NOT coalesce(has_schema_privilege('postgres','auth','USAGE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('auth.users'),'SELECT'),false)
 OR NOT coalesce(has_any_column_privilege('postgres',to_regclass('auth.users'),'UPDATE'),false)
 OR coalesce(row_security_active(to_regclass('auth.users')),true)
 OR NOT coalesce(has_schema_privilege('postgres','account_lifecycle_private','USAGE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('account_lifecycle_private.account_states'),'SELECT'),false)
 OR NOT coalesce(has_any_column_privilege('postgres',to_regclass('account_lifecycle_private.account_states'),'UPDATE'),false)
 OR coalesce(row_security_active(to_regclass('account_lifecycle_private.account_states')),true)
 OR NOT coalesce(has_schema_privilege('postgres','storage','USAGE'),false)
 OR NOT coalesce(pg_has_role('postgres','supabase_storage_admin','USAGE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('storage.objects'),'SELECT'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('storage.buckets'),'SELECT'),false)
 OR coalesce(row_security_active(to_regclass('storage.objects')),true)
 OR coalesce(row_security_active(to_regclass('storage.buckets')),true) THEN
  RAISE EXCEPTION 'PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501';
 END IF;
END;
$announcements_authority$;
$original_authority$;
  authority_result:=jsonb_build_object('ok',true,'sqlstate',NULL,'marker',NULL);
 EXCEPTION
 WHEN query_canceled THEN
  authority_result:=jsonb_build_object('ok',false,'sqlstate',SQLSTATE,'marker',CASE WHEN SQLSTATE='42501' AND SQLERRM='PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED' THEN 'PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED' WHEN SQLSTATE='55000' AND SQLERRM='PROFILE_ANNOUNCEMENTS_RELEASE_STATE_MISMATCH' THEN 'PROFILE_ANNOUNCEMENTS_RELEASE_STATE_MISMATCH' ELSE NULL END);
 WHEN assert_failure THEN
  authority_result:=jsonb_build_object('ok',false,'sqlstate',SQLSTATE,'marker',CASE WHEN SQLSTATE='42501' AND SQLERRM='PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED' THEN 'PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED' WHEN SQLSTATE='55000' AND SQLERRM='PROFILE_ANNOUNCEMENTS_RELEASE_STATE_MISMATCH' THEN 'PROFILE_ANNOUNCEMENTS_RELEASE_STATE_MISMATCH' ELSE NULL END);
 WHEN OTHERS THEN
  authority_result:=jsonb_build_object('ok',false,'sqlstate',SQLSTATE,'marker',CASE WHEN SQLSTATE='42501' AND SQLERRM='PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED' THEN 'PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED' WHEN SQLSTATE='55000' AND SQLERRM='PROFILE_ANNOUNCEMENTS_RELEASE_STATE_MISMATCH' THEN 'PROFILE_ANNOUNCEMENTS_RELEASE_STATE_MISMATCH' ELSE NULL END);
 END;
 -- Observation is diagnostic even if the authority guard refused. It cannot
 -- confer execution authority, and its original query reads no application rows.
 BEGIN
  EXECUTE $original_observation$WITH baseline AS (
-- Accepted following metadata plus narrowly required Storage facts. Bucket
-- configuration is read from the real provider row, never inferred from SQL.
WITH following AS (
WITH raw AS (
-- One catalog-only SELECT. The runner wraps this in BEGIN READ ONLY / ROLLBACK.
-- No target function is invoked and no application table is read.
-- Missing objects and bounded-output overflows are evidence, not empty success.
WITH requested_functions(signature) AS (VALUES
 ('public.get_identity_store_follow_status_v2(uuid,uuid)'),
 ('public.get_store_follow_state_identity(uuid)'),
 ('public.get_store_follow_state_identity(uuid,uuid)'),
 ('public.toggle_store_follow_identity(uuid)'),
 ('public.admin_dashboard_stats()'),('public.admin_identities_list()'),
 ('public.is_admin()'),('auth.uid()'),('auth.role()'),
 ('public.get_my_identities()'),('public.get_my_active_identity_profile()'),
 ('public.require_my_active_identity_v2()'),('public.set_my_active_identity_v2(uuid)'),
 ('public.validate_profile_active_identity_v2()'),('public.get_store_by_slug(text)'),
 ('public.current_user_has_identity_access(uuid)'),
 ('public.user_has_identity_access_v2(uuid,uuid)'),
 ('account_lifecycle_private.account_is_available(uuid)'),
 ('profile_location_private.require_account(uuid)'),
 ('profile_location_private.lock_owner(uuid,uuid)'),
 ('provider_controls_private.require_actor(uuid)'),
 ('provider_controls_private.validate_target(text,text)'),
 ('provider_controls_private.is_own_provider(uuid,uuid,uuid)'),
 ('provider_controls_private.resolve_target(uuid,text,text)'),
 ('provider_controls_private.lock_target(uuid,text,text)')
), requested_relations(name,columns) AS (VALUES
 ('public.store_follows',NULL::text[]),
 ('public.profiles',ARRAY['id','active_identity_id']),
 ('public.identities',ARRAY['id','type','user_id','business_account_id','status']),
 ('public.identity_profiles',ARRAY['identity_id','created_by_user_id','slug']),
 ('public.business_accounts',ARRAY['id','owner_user_id','status']),
 ('public.business_members',ARRAY['business_account_id','user_id','status','role']),
 ('public.user_blocks',ARRAY['blocker_id','blocked_id']),
 ('account_lifecycle_private.account_states',ARRAY['account_user_id','state','revision']),
 ('auth.users',ARRAY['id','deleted_at','banned_until','created_at']),
 ('public.admin_users',ARRAY['user_id','is_active'])
), requested_roles(name) AS (VALUES
 ('anon'),('authenticated'),('service_role'),('selqiro_listing_contact_writer_v1'),('postgres')
), base_roles AS MATERIALIZED (
 SELECT w.name,r.oid,r.rolsuper,r.rolbypassrls,r.rolinherit,r.rolcanlogin
 FROM requested_roles w LEFT JOIN pg_catalog.pg_roles r ON r.rolname=w.name
), functions AS MATERIALIZED (
 SELECT w.signature,p.*,n.nspname,l.lanname,
  CASE WHEN p.prokind IN ('f','p') THEN pg_catalog.pg_get_functiondef(p.oid) END definition
 FROM requested_functions w
 LEFT JOIN pg_catalog.pg_proc p ON p.oid=pg_catalog.to_regprocedure(w.signature)
 LEFT JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
 LEFT JOIN pg_catalog.pg_language l ON l.oid=p.prolang
), relations AS MATERIALIZED (
 SELECT w.name,w.columns,c.* FROM requested_relations w
 LEFT JOIN pg_catalog.pg_class c ON c.oid=pg_catalog.to_regclass(w.name)
), schemas AS MATERIALIZED (
 SELECT w.name,n.* FROM (VALUES ('public'),('auth'),('account_lifecycle_private'),
 ('profile_location_private'),('provider_controls_private')) w(name)
 LEFT JOIN pg_catalog.pg_namespace n ON n.nspname=w.name
), direct_role_ids AS MATERIALIZED (
 SELECT oid FROM base_roles WHERE oid IS NOT NULL
 UNION SELECT proowner FROM functions WHERE proowner IS NOT NULL
 UNION SELECT relowner FROM relations WHERE relowner IS NOT NULL
 UNION SELECT nspowner FROM schemas WHERE nspowner IS NOT NULL
 UNION SELECT a.grantee FROM functions f CROSS JOIN LATERAL
  pg_catalog.aclexplode(coalesce(f.proacl,pg_catalog.acldefault('f',f.proowner))) a WHERE a.grantee<>0
 UNION SELECT a.grantee FROM relations r CROSS JOIN LATERAL
  pg_catalog.aclexplode(coalesce(r.relacl,pg_catalog.acldefault('r',r.relowner))) a WHERE a.grantee<>0
 UNION SELECT a.grantee FROM schemas s CROSS JOIN LATERAL
  pg_catalog.aclexplode(coalesce(s.nspacl,pg_catalog.acldefault('n',s.nspowner))) a WHERE a.grantee<>0
 UNION SELECT acl.grantee FROM relations r JOIN pg_catalog.pg_attribute a ON a.attrelid=r.oid
  CROSS JOIN LATERAL pg_catalog.aclexplode(a.attacl) acl
  WHERE a.attnum>0 AND NOT a.attisdropped AND (r.columns IS NULL OR a.attname=ANY(r.columns)) AND acl.grantee<>0
), role_candidates AS MATERIALIZED (
 SELECT b.* FROM base_roles b
 UNION SELECT r.rolname,r.oid,r.rolsuper,r.rolbypassrls,r.rolinherit,r.rolcanlogin
 FROM pg_catalog.pg_roles r JOIN direct_role_ids d ON d.oid=r.oid
), roles AS MATERIALIZED (
 SELECT * FROM role_candidates ORDER BY name LIMIT 32
), memberships AS MATERIALIZED (
 SELECT m.* FROM pg_catalog.pg_auth_members m
 WHERE m.roleid IN(SELECT oid FROM roles) OR m.member IN(SELECT oid FROM roles)
 ORDER BY roleid,member,grantor LIMIT 65
), function_rows AS (
 SELECT f.signature,jsonb_build_object(
  'signature',f.signature,'exists',f.oid IS NOT NULL,'oid',f.oid::text,
  'kind',f.prokind::text,'owner',pg_catalog.pg_get_userbyid(f.proowner),
  'language',f.lanname,'security_definer',f.prosecdef,'volatility',f.provolatile::text,
  'result',CASE WHEN f.oid IS NOT NULL THEN pg_catalog.pg_get_function_result(f.oid) END,
  'search_path',ARRAY(SELECT x FROM unnest(f.proconfig) x WHERE x LIKE 'search_path=%'),
  'config_sha256',CASE WHEN f.proconfig IS NOT NULL THEN encode(sha256(convert_to(f.proconfig::text,'UTF8')),'hex') END,
  'definition_bytes',octet_length(f.definition),
  'definition_sha256',CASE WHEN f.definition IS NOT NULL THEN encode(sha256(convert_to(f.definition,'UTF8')),'hex') END,
  'definition',CASE WHEN octet_length(f.definition)<=16384 THEN f.definition END,
  'definition_overflow',coalesce(octet_length(f.definition)>16384,false),
  'acl',coalesce((SELECT jsonb_agg(x.item ORDER BY x.grantee,x.grantor,x.privilege_type)
   FROM (SELECT a.grantee,a.grantor,a.privilege_type,jsonb_build_object(
    'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END,
    'grantor',pg_catalog.pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable) item
    FROM pg_catalog.aclexplode(coalesce(f.proacl,pg_catalog.acldefault('f',f.proowner))) a
    ORDER BY a.grantee,a.grantor,a.privilege_type LIMIT 32) x),'[]'::jsonb),
  'acl_overflow',(SELECT count(*)>32 FROM (SELECT 1
   FROM pg_catalog.aclexplode(coalesce(f.proacl,pg_catalog.acldefault('f',f.proowner))) LIMIT 33) x),
  'effective', (SELECT jsonb_agg(jsonb_build_object('role',r.name,'role_exists',r.oid IS NOT NULL,
   'execute',CASE WHEN f.oid IS NOT NULL AND r.oid IS NOT NULL THEN pg_catalog.has_function_privilege(r.oid,f.oid,'EXECUTE') END,
   'schema_usage',CASE WHEN f.oid IS NOT NULL AND r.oid IS NOT NULL THEN pg_catalog.has_schema_privilege(r.oid,f.pronamespace,'USAGE') END)
   ORDER BY r.name) FROM roles r)
 ) item FROM functions f
), relation_rows AS (
 SELECT r.name,jsonb_build_object(
  'name',r.name,'exists',r.oid IS NOT NULL,'oid',r.oid::text,
  'kind',r.relkind::text,'owner',pg_catalog.pg_get_userbyid(r.relowner),
  'rls',r.relrowsecurity,'force_rls',r.relforcerowsecurity,
  'missing_columns',CASE WHEN r.columns IS NULL THEN '[]'::jsonb ELSE
   (SELECT coalesce(jsonb_agg(x ORDER BY x),'[]'::jsonb) FROM unnest(r.columns) x
    WHERE NOT EXISTS(SELECT 1 FROM pg_catalog.pg_attribute a
      WHERE a.attrelid=r.oid AND a.attname=x AND a.attnum>0 AND NOT a.attisdropped)) END,
  'columns',coalesce((SELECT jsonb_agg(jsonb_build_object(
   'name',a.attname,'number',a.attnum,'type',pg_catalog.format_type(a.atttypid,a.atttypmod),
   'not_null',a.attnotnull,'identity',a.attidentity::text,'generated',a.attgenerated::text,
   'default_sha256',CASE WHEN d.oid IS NOT NULL THEN encode(sha256(convert_to(pg_catalog.pg_get_expr(d.adbin,d.adrelid),'UTF8')),'hex') END,
   'acl',coalesce((SELECT jsonb_agg(x.item ORDER BY x.grantee,x.grantor,x.privilege_type) FROM
    (SELECT ac.grantee,ac.grantor,ac.privilege_type,jsonb_build_object(
     'grantee',CASE WHEN ac.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(ac.grantee) END,
     'grantor',pg_catalog.pg_get_userbyid(ac.grantor),'privilege',ac.privilege_type,'grantable',ac.is_grantable) item
     FROM pg_catalog.aclexplode(a.attacl) ac ORDER BY ac.grantee,ac.grantor,ac.privilege_type LIMIT 16) x),'[]'::jsonb),
   'acl_overflow',(SELECT count(*)>16 FROM (SELECT 1 FROM pg_catalog.aclexplode(a.attacl) LIMIT 17) x),
   'effective',CASE WHEN r.name='public.store_follows' THEN
    (SELECT jsonb_agg(jsonb_build_object('role',ro.name,
     'select',CASE WHEN ro.oid IS NOT NULL THEN pg_catalog.has_column_privilege(ro.oid,r.oid,a.attnum,'SELECT') END,
     'insert',CASE WHEN ro.oid IS NOT NULL THEN pg_catalog.has_column_privilege(ro.oid,r.oid,a.attnum,'INSERT') END,
     'update',CASE WHEN ro.oid IS NOT NULL THEN pg_catalog.has_column_privilege(ro.oid,r.oid,a.attnum,'UPDATE') END,
     'references',CASE WHEN ro.oid IS NOT NULL THEN pg_catalog.has_column_privilege(ro.oid,r.oid,a.attnum,'REFERENCES') END)
     ORDER BY ro.name) FROM roles ro) ELSE NULL END) ORDER BY a.attnum)
   FROM (SELECT * FROM pg_catalog.pg_attribute a WHERE a.attrelid=r.oid AND a.attnum>0
    AND NOT a.attisdropped AND (r.columns IS NULL OR a.attname=ANY(r.columns)) ORDER BY a.attnum LIMIT 32) a
   LEFT JOIN pg_catalog.pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum),'[]'::jsonb),
  'columns_overflow',(SELECT count(*)>32 FROM (SELECT 1 FROM pg_catalog.pg_attribute a
   WHERE a.attrelid=r.oid AND a.attnum>0 AND NOT a.attisdropped
   AND (r.columns IS NULL OR a.attname=ANY(r.columns)) LIMIT 33) x),
  'acl',coalesce((SELECT jsonb_agg(x.item ORDER BY x.grantee,x.grantor,x.privilege_type)
   FROM (SELECT a.grantee,a.grantor,a.privilege_type,jsonb_build_object(
    'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END,
    'grantor',pg_catalog.pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable) item
    FROM pg_catalog.aclexplode(coalesce(r.relacl,pg_catalog.acldefault('r',r.relowner))) a
    ORDER BY a.grantee,a.grantor,a.privilege_type LIMIT 32) x),'[]'::jsonb),
  'acl_overflow',(SELECT count(*)>32 FROM (SELECT 1 FROM
   pg_catalog.aclexplode(coalesce(r.relacl,pg_catalog.acldefault('r',r.relowner))) LIMIT 33) x),
  'keys',coalesce((SELECT jsonb_agg(jsonb_build_object('name',k.conname,'type',k.contype::text,
   'definition',left(pg_catalog.pg_get_constraintdef(k.oid),4096),'validated',k.convalidated,
   'definition_overflow',length(pg_catalog.pg_get_constraintdef(k.oid))>4096) ORDER BY k.conname)
   FROM (SELECT c.* FROM pg_catalog.pg_constraint c WHERE c.conrelid=r.oid AND c.contype IN('p','u','f')
    AND (r.columns IS NULL OR EXISTS(SELECT 1 FROM pg_catalog.pg_attribute a
     WHERE a.attrelid=r.oid AND a.attname=ANY(r.columns) AND a.attnum=ANY(c.conkey)))
    ORDER BY c.conname LIMIT 16) k),'[]'::jsonb),
  'keys_overflow',(SELECT count(*)>16 FROM (SELECT 1 FROM pg_catalog.pg_constraint c
   WHERE c.conrelid=r.oid AND c.contype IN('p','u','f') AND (r.columns IS NULL OR EXISTS(
    SELECT 1 FROM pg_catalog.pg_attribute a WHERE a.attrelid=r.oid AND a.attname=ANY(r.columns)
     AND a.attnum=ANY(c.conkey))) LIMIT 17) x),
  'unique_indexes',coalesce((SELECT jsonb_agg(jsonb_build_object('name',k.relname,
   'definition',left(pg_catalog.pg_get_indexdef(k.indexrelid),4096),'valid',k.indisvalid,
   'ready',k.indisready,'definition_overflow',length(pg_catalog.pg_get_indexdef(k.indexrelid))>4096) ORDER BY k.relname)
   FROM (SELECT i.*,c.relname FROM pg_catalog.pg_index i JOIN pg_catalog.pg_class c ON c.oid=i.indexrelid
    WHERE i.indrelid=r.oid AND i.indisunique AND (r.columns IS NULL OR EXISTS(
     SELECT 1 FROM pg_catalog.pg_attribute a WHERE a.attrelid=r.oid AND a.attname=ANY(r.columns)
      AND a.attnum=ANY(i.indkey))) ORDER BY c.relname LIMIT 16) k),'[]'::jsonb),
  'unique_indexes_overflow',(SELECT count(*)>16 FROM (SELECT 1 FROM pg_catalog.pg_index i
   WHERE i.indrelid=r.oid AND i.indisunique AND (r.columns IS NULL OR EXISTS(
    SELECT 1 FROM pg_catalog.pg_attribute a WHERE a.attrelid=r.oid AND a.attname=ANY(r.columns)
     AND a.attnum=ANY(i.indkey))) LIMIT 17) x),
  'effective',CASE WHEN r.name='public.store_follows' THEN
   (SELECT jsonb_agg(jsonb_build_object('role',ro.name,
    'select',CASE WHEN ro.oid IS NOT NULL AND r.oid IS NOT NULL THEN pg_catalog.has_table_privilege(ro.oid,r.oid,'SELECT') END,
    'insert',CASE WHEN ro.oid IS NOT NULL AND r.oid IS NOT NULL THEN pg_catalog.has_table_privilege(ro.oid,r.oid,'INSERT') END,
    'update',CASE WHEN ro.oid IS NOT NULL AND r.oid IS NOT NULL THEN pg_catalog.has_table_privilege(ro.oid,r.oid,'UPDATE') END,
    'delete',CASE WHEN ro.oid IS NOT NULL AND r.oid IS NOT NULL THEN pg_catalog.has_table_privilege(ro.oid,r.oid,'DELETE') END,
    'truncate',CASE WHEN ro.oid IS NOT NULL AND r.oid IS NOT NULL THEN pg_catalog.has_table_privilege(ro.oid,r.oid,'TRUNCATE') END,
    'references',CASE WHEN ro.oid IS NOT NULL AND r.oid IS NOT NULL THEN pg_catalog.has_table_privilege(ro.oid,r.oid,'REFERENCES') END,
    'trigger',CASE WHEN ro.oid IS NOT NULL AND r.oid IS NOT NULL THEN pg_catalog.has_table_privilege(ro.oid,r.oid,'TRIGGER') END,
    'maintain',CASE WHEN ro.oid IS NOT NULL AND r.oid IS NOT NULL THEN pg_catalog.has_table_privilege(ro.oid,r.oid,'MAINTAIN') END)
    ORDER BY ro.name) FROM roles ro) ELSE NULL END
 ) item FROM relations r
), follows AS (SELECT * FROM relations WHERE name='public.store_follows'),
 policies AS MATERIALIZED (
  SELECT p.* FROM pg_catalog.pg_policy p JOIN follows f ON f.oid=p.polrelid ORDER BY p.polname LIMIT 33
), constraints AS MATERIALIZED (
  SELECT c.* FROM pg_catalog.pg_constraint c JOIN follows f ON f.oid=c.conrelid ORDER BY c.conname LIMIT 33
), indexes AS MATERIALIZED (
  SELECT i.*,c.relname FROM pg_catalog.pg_index i JOIN follows f ON f.oid=i.indrelid
  JOIN pg_catalog.pg_class c ON c.oid=i.indexrelid ORDER BY c.relname LIMIT 33
), triggers AS MATERIALIZED (
  SELECT t.* FROM pg_catalog.pg_trigger t JOIN relations r ON r.oid=t.tgrelid
  WHERE NOT t.tgisinternal AND (r.name='public.store_follows' OR
   t.tgfoid IN (SELECT oid FROM functions WHERE signature='public.validate_profile_active_identity_v2()'))
  ORDER BY t.tgrelid,t.tgname LIMIT 33
), selected_objects AS (
 SELECT 'pg_catalog.pg_proc'::regclass classid,oid objid FROM functions WHERE oid IS NOT NULL
 UNION ALL SELECT 'pg_catalog.pg_class'::regclass,oid FROM follows WHERE oid IS NOT NULL
 UNION ALL SELECT 'pg_catalog.pg_policy'::regclass,oid FROM policies
 UNION ALL SELECT 'pg_catalog.pg_trigger'::regclass,oid FROM triggers
), dependencies AS MATERIALIZED (
 SELECT d.* FROM pg_catalog.pg_depend d WHERE
  EXISTS(SELECT 1 FROM selected_objects s WHERE s.classid=d.classid AND s.objid=d.objid)
  OR EXISTS(SELECT 1 FROM selected_objects s WHERE s.classid=d.refclassid AND s.objid=d.refobjid)
 ORDER BY d.classid,d.objid,d.objsubid,d.refclassid,d.refobjid,d.refobjsubid,d.deptype LIMIT 257
), overloads AS MATERIALIZED (
 SELECT n.nspname||'.'||p.proname||'('||pg_catalog.oidvectortypes(p.proargtypes)||')' signature
 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
 WHERE EXISTS(SELECT 1 FROM requested_functions w
  WHERE split_part(split_part(w.signature,'(',1),'.',1)=n.nspname
   AND split_part(split_part(w.signature,'(',1),'.',2)=p.proname)
 AND NOT EXISTS(SELECT 1 FROM functions f WHERE f.oid=p.oid)
 ORDER BY n.nspname,p.proname,p.oid LIMIT 33
), payload AS (
 SELECT jsonb_build_object(
  'format','selqiro-legacy-following-catalog-20261212-v1','run_nonce','__RUN_NONCE__',
  'context',jsonb_build_object('database',current_database(),'current_user',current_user,
   'session_user',session_user,'transaction_read_only',current_setting('transaction_read_only'),
   'server_version_num',current_setting('server_version_num')),
  'functions',(SELECT jsonb_agg(item ORDER BY signature) FROM function_rows),
  'relations',(SELECT jsonb_agg(item ORDER BY name) FROM relation_rows),
  'roles',(SELECT jsonb_agg(jsonb_build_object('name',name,'exists',oid IS NOT NULL,
   'superuser',rolsuper,'bypass_rls',rolbypassrls,'inherit',rolinherit,'login',rolcanlogin) ORDER BY name) FROM roles),
  'roles_overflow',(SELECT count(*)>32 FROM (SELECT 1 FROM role_candidates LIMIT 33) r),
  'memberships',coalesce((SELECT jsonb_agg(jsonb_build_object('role',pg_catalog.pg_get_userbyid(m.roleid),
   'member',pg_catalog.pg_get_userbyid(m.member),'grantor',pg_catalog.pg_get_userbyid(m.grantor),
   'admin',m.admin_option,'inherit',m.inherit_option,'set',m.set_option) ORDER BY m.roleid,m.member,m.grantor)
   FROM (SELECT * FROM memberships ORDER BY roleid,member,grantor LIMIT 64) m),'[]'::jsonb),
  'memberships_overflow',(SELECT count(*)>64 FROM memberships),
  'schemas',(SELECT jsonb_agg(jsonb_build_object('name',s.name,'exists',s.oid IS NOT NULL,
   'owner',pg_catalog.pg_get_userbyid(s.nspowner),
   'acl',coalesce((SELECT jsonb_agg(x.item ORDER BY x.grantee,x.grantor,x.privilege_type)
    FROM (SELECT a.grantee,a.grantor,a.privilege_type,jsonb_build_object(
     'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END,
     'grantor',pg_catalog.pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable) item
     FROM pg_catalog.aclexplode(coalesce(s.nspacl,pg_catalog.acldefault('n',s.nspowner))) a
     ORDER BY a.grantee,a.grantor,a.privilege_type LIMIT 32) x),'[]'::jsonb),
   'acl_overflow',(SELECT count(*)>32 FROM (SELECT 1 FROM
    pg_catalog.aclexplode(coalesce(s.nspacl,pg_catalog.acldefault('n',s.nspowner))) LIMIT 33) x),
   'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.name,
    'usage',CASE WHEN r.oid IS NOT NULL AND s.oid IS NOT NULL THEN pg_catalog.has_schema_privilege(r.oid,s.oid,'USAGE') END,
    'create',CASE WHEN r.oid IS NOT NULL AND s.oid IS NOT NULL THEN pg_catalog.has_schema_privilege(r.oid,s.oid,'CREATE') END)
    ORDER BY r.name) FROM roles r)) ORDER BY s.name) FROM schemas s),
  'store_follows',jsonb_build_object(
   'policies',coalesce((SELECT jsonb_agg(jsonb_build_object('name',p.polname,'command',p.polcmd::text,
    'permissive',p.polpermissive,'roles',ARRAY(SELECT CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(x) END FROM unnest(p.polroles) x ORDER BY 1),
    'using',left(pg_catalog.pg_get_expr(p.polqual,p.polrelid),4096),
    'check',left(pg_catalog.pg_get_expr(p.polwithcheck,p.polrelid),4096),
    'expression_overflow',coalesce(length(pg_catalog.pg_get_expr(p.polqual,p.polrelid))>4096,false)
     OR coalesce(length(pg_catalog.pg_get_expr(p.polwithcheck,p.polrelid))>4096,false)) ORDER BY p.polname)
    FROM (SELECT * FROM policies ORDER BY polname LIMIT 32) p),'[]'::jsonb),
   'policies_overflow',(SELECT count(*)>32 FROM policies),
   'constraints',coalesce((SELECT jsonb_agg(jsonb_build_object('name',c.conname,'type',c.contype::text,
    'definition',left(pg_catalog.pg_get_constraintdef(c.oid),4096),'validated',c.convalidated,
    'definition_overflow',length(pg_catalog.pg_get_constraintdef(c.oid))>4096) ORDER BY c.conname)
    FROM (SELECT * FROM constraints ORDER BY conname LIMIT 32) c),'[]'::jsonb),
   'constraints_overflow',(SELECT count(*)>32 FROM constraints),
   'indexes',coalesce((SELECT jsonb_agg(jsonb_build_object('name',i.relname,
    'definition',left(pg_catalog.pg_get_indexdef(i.indexrelid),4096),'unique',i.indisunique,
    'valid',i.indisvalid,'ready',i.indisready,'definition_overflow',length(pg_catalog.pg_get_indexdef(i.indexrelid))>4096)
    ORDER BY i.relname) FROM (SELECT * FROM indexes ORDER BY relname LIMIT 32) i),'[]'::jsonb),
   'indexes_overflow',(SELECT count(*)>32 FROM indexes)),
  'triggers',coalesce((SELECT jsonb_agg(jsonb_build_object('relation',t.tgrelid::regclass::text,
   'name',t.tgname,'function',t.tgfoid::regprocedure::text,'enabled',t.tgenabled::text,
   'definition',left(pg_catalog.pg_get_triggerdef(t.oid),4096),
   'definition_overflow',length(pg_catalog.pg_get_triggerdef(t.oid))>4096) ORDER BY t.tgrelid,t.tgname)
   FROM (SELECT * FROM triggers ORDER BY tgrelid,tgname LIMIT 32) t),'[]'::jsonb),
  'triggers_overflow',(SELECT count(*)>32 FROM triggers),
  'dependencies',coalesce((SELECT jsonb_agg(jsonb_build_object(
   'class',d.classid::regclass::text,'object_oid',d.objid::text,'sub_id',d.objsubid,
   'referenced_class',d.refclassid::regclass::text,'referenced_oid',d.refobjid::text,
   'referenced_sub_id',d.refobjsubid,'type',d.deptype::text,
   'object',left(pg_catalog.pg_describe_object(d.classid,d.objid,d.objsubid),512),
   'referenced_object',left(pg_catalog.pg_describe_object(d.refclassid,d.refobjid,d.refobjsubid),512))
   ORDER BY d.classid,d.objid,d.objsubid,d.refclassid,d.refobjid,d.refobjsubid,d.deptype)
   FROM (SELECT * FROM dependencies ORDER BY classid,objid,objsubid,refclassid,refobjid,refobjsubid,deptype LIMIT 256) d),'[]'::jsonb),
  'dependencies_overflow',(SELECT count(*)>256 FROM dependencies),
  'dependencies_limit','Direct pg_depend entries only; PL/pgSQL and quoted SQL bodies may contain untracked references.',
  'unexpected_overloads',coalesce((SELECT jsonb_agg(signature ORDER BY signature)
   FROM (SELECT signature FROM overloads ORDER BY signature LIMIT 32) o),'[]'::jsonb),
  'unexpected_overloads_overflow',(SELECT count(*)>32 FROM overloads)
 ) data
)
SELECT CASE WHEN octet_length(data::text)<=900000 THEN data||jsonb_build_object('output_overflow',false)
 ELSE jsonb_build_object('format','selqiro-legacy-following-catalog-20261212-v1',
  'run_nonce','__RUN_NONCE__','context',data->'context','output_overflow',true,
  'observed_bytes',octet_length(data::text)) END AS result FROM payload
), projected AS (SELECT result AS observed FROM raw), baseline AS (
-- `observed` is the accepted audit's bounded catalogue object. Ignore OIDs and
-- descriptive bodies; keep their hashes, structural evidence and exact grants.
SELECT jsonb_build_object(
 'functions',(SELECT jsonb_agg(
  (f - ARRAY['oid','definition','effective','acl']) || jsonb_build_object(
   'acl',(SELECT coalesce(jsonb_agg(a ORDER BY a->>'grantee' COLLATE "C",a->>'grantor' COLLATE "C",a->>'privilege' COLLATE "C"),'[]'::jsonb) FROM jsonb_array_elements(f->'acl') a),
   'effective',(SELECT coalesce(jsonb_agg(a ORDER BY a->>'role'),'[]'::jsonb) FROM jsonb_array_elements(f->'effective') a WHERE a->>'role' IN ('anon','authenticated','service_role')))
  ORDER BY f->>'signature' COLLATE "C") FROM jsonb_array_elements(observed->'functions') f),
 'relations',(SELECT jsonb_agg(
  (r - ARRAY['oid','effective','acl','columns']) || jsonb_build_object(
   'acl',(SELECT coalesce(jsonb_agg(a ORDER BY a->>'grantee' COLLATE "C",a->>'grantor' COLLATE "C",a->>'privilege' COLLATE "C"),'[]'::jsonb) FROM jsonb_array_elements(r->'acl') a),
   'columns',(SELECT jsonb_agg(c-'effective' ORDER BY (c->>'number')::integer) FROM jsonb_array_elements(r->'columns') c),
   'effective',CASE WHEN r->>'name'='public.store_follows' THEN
    (SELECT jsonb_agg(a ORDER BY a->>'role') FROM jsonb_array_elements(r->'effective') a WHERE a->>'role' IN ('anon','authenticated','service_role')) ELSE NULL END)
  ORDER BY r->>'name' COLLATE "C") FROM jsonb_array_elements(observed->'relations') r),
 'schemas',(SELECT jsonb_agg((s - ARRAY['effective','acl'])||jsonb_build_object(
  'acl',(SELECT coalesce(jsonb_agg(a ORDER BY a->>'grantee' COLLATE "C",a->>'grantor' COLLATE "C",a->>'privilege' COLLATE "C"),'[]'::jsonb) FROM jsonb_array_elements(s->'acl') a))
  ORDER BY s->>'name' COLLATE "C") FROM jsonb_array_elements(observed->'schemas') s),
 'roles',(SELECT jsonb_agg(r ORDER BY r->>'name') FROM jsonb_array_elements(observed->'roles') r WHERE r->>'name' IN ('anon','authenticated','service_role')),
 'api_role_memberships',(SELECT coalesce(jsonb_agg(m ORDER BY m->>'role',m->>'member',m->>'grantor'),'[]'::jsonb) FROM jsonb_array_elements(observed->'memberships') m WHERE m->>'member' IN ('anon','authenticated','service_role')),
 'store_follows',observed->'store_follows',
 'triggers',observed->'triggers','triggers_overflow',observed->'triggers_overflow',
 'unexpected_overloads',observed->'unexpected_overloads','unexpected_overloads_overflow',observed->'unexpected_overloads_overflow',
 'roles_overflow',observed->'roles_overflow','output_overflow',observed->'output_overflow','memberships_overflow',observed->'memberships_overflow'
) AS result FROM projected
), installed AS (
-- Only metadata, never pair rows. Exact schema surface, tables, grants and bodies.
WITH ns AS (SELECT * FROM pg_namespace WHERE nspname='profile_following_private'),
 funcs AS (SELECT p.*,n.nspname,l.lanname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN pg_language l ON l.oid=p.prolang WHERE n.nspname='profile_following_private' OR
  (n.nspname='public' AND p.proname IN ('get_my_profile_follow_v2','set_my_profile_follow_v2'))),
 rels AS (SELECT c.* FROM pg_class c JOIN ns ON ns.oid=c.relnamespace WHERE c.relkind IN ('r','p','v','m','S','f'))
SELECT jsonb_build_object(
 'schema',(SELECT jsonb_build_object('owner',pg_get_userbyid(nspowner),'acl',
  (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
  'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a)) FROM ns),
 'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',oid::regprocedure::text,'owner',pg_get_userbyid(proowner),
  'kind',prokind::text,'language',lanname,'definer',prosecdef,'volatility',provolatile::text,
  'strict',proisstrict,'parallel',proparallel::text,'leakproof',proleakproof,
  'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex'),
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(proacl,acldefault('f',proowner))) a)) ORDER BY oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs),
 'relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,'owner',pg_get_userbyid(relowner),
  'rls',relrowsecurity,'force_rls',relforcerowsecurity,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault('r',relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',attname,'type',format_type(atttypid,atttypmod),'not_null',attnotnull,
   'identity',attidentity::text,'generated',attgenerated::text,'acl',attacl::text,
   'default',pg_get_expr(d.adbin,d.adrelid)) ORDER BY attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid=r.oid AND attnum>0 AND NOT attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),'validated',convalidated,
   'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname) FROM pg_constraint WHERE conrelid=r.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
   ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=r.oid),
  'policies',(SELECT count(*) FROM pg_policy WHERE polrelid=r.oid),
  'triggers',(SELECT count(*) FROM pg_trigger WHERE tgrelid=r.oid AND NOT tgisinternal)) ORDER BY relname),'[]'::jsonb) FROM rels r),
 'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',rolname,
  'private_schema',coalesce(has_schema_privilege(oid,(SELECT oid FROM ns),'USAGE,CREATE'),false),
  'private_table',coalesce(has_table_privilege(oid,to_regclass('profile_following_private.pairs'),'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN'),false),
  'private_columns',coalesce(has_any_column_privilege(oid,to_regclass('profile_following_private.pairs'),'SELECT,INSERT,UPDATE,REFERENCES'),false),
  'get',coalesce(has_function_privilege(oid,to_regprocedure('public.get_my_profile_follow_v2(uuid,uuid,uuid)'),'EXECUTE'),false),
  'set',coalesce(has_function_privilege(oid,to_regprocedure('public.set_my_profile_follow_v2(uuid,uuid,uuid,boolean,uuid,uuid)'),'EXECUTE'),false)) ORDER BY rolname)
  FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')),
 'extra_types',(SELECT count(*) FROM pg_type t JOIN ns ON ns.oid=t.typnamespace WHERE t.typrelid=0 AND t.typelem=0)
) AS result
)
SELECT jsonb_build_object('baseline',encode(sha256(convert_to(b.result::text,'UTF8')),'hex'),
 'installed',encode(sha256(convert_to(i.result::text,'UTF8')),'hex'),
 'absent',i.result->'schema'='null'::jsonb AND i.result->'functions'='[]'::jsonb
  AND i.result->'relations'='[]'::jsonb AND i.result->>'extra_types'='0') AS result
FROM baseline b CROSS JOIN installed i
), relations AS (
 SELECT c.oid,n.nspname||'.'||c.relname name,c.relkind,c.relpersistence,c.relowner,c.relrowsecurity,c.relforcerowsecurity
 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='storage' AND c.relname IN ('objects','buckets')
), policies AS (
 SELECT p.*,jsonb_build_object('name',p.polname,'command',p.polcmd::text,'permissive',p.polpermissive,
  'roles',(SELECT jsonb_agg(pg_get_userbyid(roleid) ORDER BY pg_get_userbyid(roleid) COLLATE "C") FROM unnest(p.polroles) roleid),
  'using_sha256',encode(sha256(convert_to(pg_get_expr(p.polqual,p.polrelid),'UTF8')),'hex'),
  'check_sha256',encode(sha256(convert_to(pg_get_expr(p.polwithcheck,p.polrelid),'UTF8')),'hex')) facts
 FROM pg_policy p WHERE p.polrelid=to_regclass('storage.objects')
  AND p.polname IN ('listing_hosted_multipart_operation_fence','listing_hosted_multipart_source_part')
)
SELECT jsonb_build_object('following',(SELECT result FROM following),
 'storage_relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',r.name,'kind',r.relkind::text,'persistence',r.relpersistence::text,
  'owner',pg_get_userbyid(r.relowner),'rls',r.relrowsecurity,'force_rls',r.relforcerowsecurity,
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',format_type(a.atttypid,a.atttypmod)) ORDER BY a.attname)
   FROM pg_attribute a WHERE a.attrelid=r.oid AND a.attnum>0 AND NOT a.attisdropped
    AND ((r.name='storage.objects' AND a.attname IN ('bucket_id','name')) OR
      (r.name='storage.buckets' AND a.attname IN ('id','public','file_size_limit','allowed_mime_types'))))) ORDER BY r.name),'[]'::jsonb) FROM relations r),
 'storage_policies',(SELECT coalesce(jsonb_agg(facts ORDER BY polname COLLATE "C"),'[]'::jsonb) FROM policies),
 'bucket',(SELECT jsonb_build_object('id',id,'public',public,'file_size_limit',file_size_limit,
  'allowed_mime_types',(SELECT jsonb_agg(m ORDER BY m COLLATE "C") FROM unnest(allowed_mime_types) m))
  FROM storage.buckets WHERE id='listing-publication-private')) AS result
), installed AS (
-- Exact new surface only: functions, schema, tables, effective API privileges
-- and the one restrictive namespace fence. No announcement/user rows are read.
WITH ns AS (SELECT * FROM pg_namespace WHERE nspname='profile_announcements_private'),
 funcs AS (SELECT p.*,n.nspname,l.lanname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN pg_language l ON l.oid=p.prolang WHERE n.nspname='profile_announcements_private' OR
  (n.nspname='public' AND p.proname LIKE '%profile_announcement%')),
 rels AS (SELECT c.* FROM pg_class c JOIN ns ON ns.oid=c.relnamespace WHERE c.relkind IN ('r','p','v','m','S','f'))
SELECT jsonb_build_object(
 'schema',(SELECT jsonb_build_object('owner',pg_get_userbyid(nspowner),'acl',
  (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
  'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a)) FROM ns),
 'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',oid::regprocedure::text,'owner',pg_get_userbyid(proowner),
  'kind',prokind::text,'language',lanname,'definer',prosecdef,'volatility',provolatile::text,
  'strict',proisstrict,'parallel',proparallel::text,'leakproof',proleakproof,
  'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex'),
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(proacl,acldefault('f',proowner))) a)) ORDER BY oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs),
 'relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,'owner',pg_get_userbyid(relowner),
  'rls',relrowsecurity,'force_rls',relforcerowsecurity,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault('r',relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',attname,'type',format_type(atttypid,atttypmod),'not_null',attnotnull,
   'identity',attidentity::text,'generated',attgenerated::text,'acl',attacl::text,
   'default',pg_get_expr(d.adbin,d.adrelid)) ORDER BY attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid=r.oid AND attnum>0 AND NOT attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),'validated',convalidated,
   'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname) FROM pg_constraint WHERE conrelid=r.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
   ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=r.oid),
  'policies',(SELECT count(*) FROM pg_policy WHERE polrelid=r.oid),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',tgname,'enabled',tgenabled::text,
   'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(oid),'UTF8')),'hex')) ORDER BY tgname),'[]'::jsonb)
   FROM pg_trigger WHERE tgrelid=r.oid AND NOT tgisinternal)) ORDER BY relname),'[]'::jsonb) FROM rels r),
 'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',rolname,
  'private_schema',coalesce(has_schema_privilege(oid,(SELECT oid FROM ns),'USAGE,CREATE'),false),
  'tables',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',r.relname,
   'table',has_table_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN'),
   'columns',has_any_column_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,REFERENCES')) ORDER BY r.relname),'[]'::jsonb) FROM rels r),
  'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',f.oid::regprocedure::text,
   'execute',has_function_privilege(roles.oid,f.oid,'EXECUTE')) ORDER BY f.oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs f)) ORDER BY rolname)
  FROM pg_roles roles WHERE rolname IN ('anon','authenticated','service_role')),
 'storage_policy',(SELECT jsonb_build_object('command',p.polcmd::text,'permissive',p.polpermissive,
  'roles',(SELECT jsonb_agg(pg_get_userbyid(roleid) ORDER BY pg_get_userbyid(roleid) COLLATE "C") FROM unnest(p.polroles) roleid),
  'using_sha256',encode(sha256(convert_to(pg_get_expr(p.polqual,p.polrelid),'UTF8')),'hex'),
  'check_sha256',encode(sha256(convert_to(pg_get_expr(p.polwithcheck,p.polrelid),'UTF8')),'hex'))
  FROM pg_policy p WHERE p.polrelid=to_regclass('storage.objects') AND p.polname='profile_announcements_server_only_v1'),
 'extra_types',(SELECT count(*) FROM pg_type t JOIN ns ON ns.oid=t.typnamespace WHERE t.typrelid=0 AND t.typelem=0)
) AS result
)
SELECT jsonb_build_object('baseline',encode(sha256(convert_to(b.result::text,'UTF8')),'hex'),
 'installed',encode(sha256(convert_to(i.result::text,'UTF8')),'hex'),
 'absent',i.result->'schema'='null'::jsonb AND i.result->'functions'='[]'::jsonb
  AND i.result->'relations'='[]'::jsonb AND i.result->>'extra_types'='0' AND i.result->'storage_policy'='null'::jsonb,
 'namespace_occupied',EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='listing-publication-private' AND name LIKE 'announcements-v1/%' LIMIT 1)) AS result
FROM baseline b CROSS JOIN installed i$original_observation$ INTO observed_value;
  observation_result:=jsonb_build_object('ok',true,'sqlstate',NULL,'marker',NULL,'value',observed_value);
 EXCEPTION
 WHEN query_canceled THEN
  observation_result:=jsonb_build_object('ok',false,'sqlstate',SQLSTATE,'marker',CASE WHEN SQLSTATE='42501' AND SQLERRM='PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED' THEN 'PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED' WHEN SQLSTATE='55000' AND SQLERRM='PROFILE_ANNOUNCEMENTS_RELEASE_STATE_MISMATCH' THEN 'PROFILE_ANNOUNCEMENTS_RELEASE_STATE_MISMATCH' ELSE NULL END)||jsonb_build_object('value',NULL); observed_value:=NULL;
 WHEN assert_failure THEN
  observation_result:=jsonb_build_object('ok',false,'sqlstate',SQLSTATE,'marker',CASE WHEN SQLSTATE='42501' AND SQLERRM='PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED' THEN 'PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED' WHEN SQLSTATE='55000' AND SQLERRM='PROFILE_ANNOUNCEMENTS_RELEASE_STATE_MISMATCH' THEN 'PROFILE_ANNOUNCEMENTS_RELEASE_STATE_MISMATCH' ELSE NULL END)||jsonb_build_object('value',NULL); observed_value:=NULL;
 WHEN OTHERS THEN
  observation_result:=jsonb_build_object('ok',false,'sqlstate',SQLSTATE,'marker',CASE WHEN SQLSTATE='42501' AND SQLERRM='PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED' THEN 'PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED' WHEN SQLSTATE='55000' AND SQLERRM='PROFILE_ANNOUNCEMENTS_RELEASE_STATE_MISMATCH' THEN 'PROFILE_ANNOUNCEMENTS_RELEASE_STATE_MISMATCH' ELSE NULL END)||jsonb_build_object('value',NULL); observed_value:=NULL;
 END;
 IF observed_value IS NOT NULL THEN
  catalog_state:=CASE
   WHEN observed_value->>'baseline'='233e70ef68e580e698738efaab9c2bf7032fc511358912d8aef9df2f4e3d5c9f'
    AND (observed_value->>'absent')::boolean AND NOT (observed_value->>'namespace_occupied')::boolean THEN 'before'
   WHEN observed_value->>'baseline'='233e70ef68e580e698738efaab9c2bf7032fc511358912d8aef9df2f4e3d5c9f'
    AND observed_value->>'installed'='f5312f27117b9b347264ce7847c0f807465c82ac865e39c3df9e360d9942d08c' THEN 'after'
   ELSE 'unknown' END;
 END IF;
 diagnostic_result:=jsonb_build_object(
  'format','selqiro-profile-announcements-preflight-diagnostic-v1','run_nonce','__RUN_NONCE__',
  'read_only',current_setting('transaction_read_only')='on',
  'source','{"manifest_sha256":"cf1874b8e569928a5f4d0273aee343fd736845c89a93b8f2abdd52d38a9f3b5e","preflight_sha256":"ee134f7bd0bb2c5822ff3acd5212e55fa1c83ba389a2bdb9abb4d72d31f270c4","authority_sha256":"d61dda91393f44d430867245ae3e92ddfc448d8e88d08815ac6fdbb2b5680714","observation_sha256":"f4fe276569260604fd9e62f6f29d64385c30d018079e02ebfb808455308afec2"}'::jsonb,'expected','{"baseline_sha256":"233e70ef68e580e698738efaab9c2bf7032fc511358912d8aef9df2f4e3d5c9f","installed_sha256":"f5312f27117b9b347264ce7847c0f807465c82ac865e39c3df9e360d9942d08c"}'::jsonb,
  'authority_checks',checks_result,'authority',authority_result,
  'observation',observation_result,'catalog_state',catalog_state);
 PERFORM set_config('selqiro.profile_announcements_preflight_diagnostic_v1',diagnostic_result::text,true);
END;
$announcements_diagnostic$;
SELECT current_setting('selqiro.profile_announcements_preflight_diagnostic_v1')::jsonb AS result;
ROLLBACK;
