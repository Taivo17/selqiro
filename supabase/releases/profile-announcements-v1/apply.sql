-- One guarded transaction. A lost acknowledgement permits independent readback only.
BEGIN ISOLATION LEVEL READ COMMITTED;
SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL statement_timeout='20s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='25s';
-- Fresh, read-only execution prerequisites. No role, ACL or provider setting changes.
-- Policy authority is distinct from the ordinary privileges needed by the two
-- locks below. Actual LOCK/CREATE POLICY still enforce authority in apply.sql.
DO $announcements_authority$
DECLARE storage_policy_allowed boolean; storage_setting text;
 storage_policy_grants jsonb; storage_grant_tables jsonb;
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
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('storage.objects'),'SELECT'),false)
 -- PG17 SHARE ROW EXCLUSIVE requires any of these ordinary table privileges.
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('storage.objects'),'MAINTAIN,UPDATE,DELETE,TRUNCATE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('storage.buckets'),'SELECT'),false)
 -- FOR SHARE also requires UPDATE on at least one bucket column.
 OR NOT coalesce(has_any_column_privilege('postgres',to_regclass('storage.buckets'),'UPDATE'),false)
 OR coalesce(row_security_active(to_regclass('storage.objects')),true)
 OR coalesce(row_security_active(to_regclass('storage.buckets')),true) THEN
  RAISE EXCEPTION 'PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501';
 END IF;

 SELECT pg_has_role('postgres',c.relowner,'USAGE') INTO storage_policy_allowed
  FROM pg_catalog.pg_class c WHERE c.oid=to_regclass('storage.objects');
 IF storage_policy_allowed IS NOT TRUE THEN
  storage_policy_allowed:=false;
  BEGIN
   -- Supautils supports exact table-policy delegation without inheriting the
   -- Storage owner. An arbitrary custom-GUC placeholder is not this registered,
   -- SIGHUP-only provider setting and does not establish policy authority.
   SELECT s.setting INTO storage_setting FROM pg_catalog.pg_settings s
    WHERE s.name='supautils.policy_grants' AND s.context='sighup' AND s.vartype='string';
   IF FOUND THEN
    storage_policy_grants:=storage_setting::jsonb;
    IF jsonb_typeof(storage_policy_grants)='object' THEN
     IF NOT EXISTS(SELECT 1 FROM jsonb_each(storage_policy_grants) g WHERE jsonb_typeof(g.value)<>'array') THEN
      IF NOT EXISTS(SELECT 1 FROM jsonb_each(storage_policy_grants) g
       CROSS JOIN LATERAL jsonb_array_elements(g.value) t WHERE jsonb_typeof(t.value)<>'string') THEN
       storage_grant_tables:=storage_policy_grants->current_user::text;
       IF jsonb_typeof(storage_grant_tables)='array' THEN
        -- Resolve table names as identifiers, never as numeric regclass OIDs.
        SELECT coalesce(bool_or(pg_catalog.to_regclass((SELECT string_agg(pg_catalog.quote_ident(p.part),'.' ORDER BY p.ordinal)
          FROM unnest(pg_catalog.parse_ident(t.value,true)) WITH ORDINALITY p(part,ordinal)))=to_regclass('storage.objects')),false)
         INTO storage_policy_allowed FROM jsonb_array_elements_text(storage_grant_tables) t(value);
       END IF;
      END IF;
     END IF;
    END IF;
   END IF;
  EXCEPTION WHEN OTHERS THEN
   storage_policy_allowed:=false;
  END;
 END IF;
 IF storage_policy_allowed IS NOT TRUE THEN
  RAISE EXCEPTION 'PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501';
 END IF;
END;
$announcements_authority$;
DO $announcements_lock$ BEGIN PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-profile-announcements-release-v1',0)); END $announcements_lock$;
LOCK TABLE storage.objects IN SHARE ROW EXCLUSIVE MODE;
DO $bucket_lock$ BEGIN PERFORM 1 FROM storage.buckets WHERE id='listing-publication-private' FOR SHARE; END $bucket_lock$;
DO $announcements_guard$
DECLARE guard_snapshot jsonb; observed_state text;
BEGIN
 SELECT result INTO guard_snapshot FROM (
WITH baseline AS (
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
FROM baseline b CROSS JOIN installed i
 ) q;
 observed_state:=CASE WHEN guard_snapshot->>'baseline'='233e70ef68e580e698738efaab9c2bf7032fc511358912d8aef9df2f4e3d5c9f' AND (guard_snapshot->>'absent')::boolean AND NOT (guard_snapshot->>'namespace_occupied')::boolean THEN 'before' WHEN guard_snapshot->>'baseline'='233e70ef68e580e698738efaab9c2bf7032fc511358912d8aef9df2f4e3d5c9f' AND guard_snapshot->>'installed'='f5312f27117b9b347264ce7847c0f807465c82ac865e39c3df9e360d9942d08c' THEN 'after' ELSE 'unknown' END;
 IF observed_state IS DISTINCT FROM 'before' THEN
  RAISE EXCEPTION 'PROFILE_ANNOUNCEMENTS_RELEASE_STATE_MISMATCH' USING ERRCODE='55000';
 END IF;
END;
$announcements_guard$;
-- Generated from reviewed modules. No legacy content is adopted.
-- Announcements have independent authority and lifecycle. Nothing is imported
-- from legacy product_showcases or listing publication attempts.
CREATE SCHEMA profile_announcements_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA profile_announcements_private FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION profile_announcements_private.valid_text(p_text text) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 -- JavaScript strings count supplementary characters as two UTF-16 units.
 -- Use the same length and leading/trailing whitespace contract as .trim().
 SELECT p_text IS NOT NULL AND char_length(p_text)>0
  AND char_length(p_text)+char_length(regexp_replace(p_text,U&'[^\+010000-\+10FFFF]','','g'))<=2000
  AND p_text!~U&'^[\0009-\000D\0020\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]|[\0009-\000D\0020\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]$';
$fn$;
REVOKE ALL ON FUNCTION profile_announcements_private.valid_text(text) FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE profile_announcements_private.posts (
 id uuid PRIMARY KEY,
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 revision uuid NOT NULL,
 text text NOT NULL CHECK(profile_announcements_private.valid_text(text)),
 state text NOT NULL CHECK(state IN ('draft','published','removed')),
 asset_ids uuid[] NOT NULL DEFAULT ARRAY[]::uuid[] CHECK(cardinality(asset_ids)<=10 AND array_position(asset_ids,NULL) IS NULL),
 first_published_at timestamptz,
 created_at timestamptz NOT NULL,
 updated_at timestamptz NOT NULL,
 CHECK(state<>'published' OR first_published_at IS NOT NULL),
 CHECK(state<>'removed' OR cardinality(asset_ids)=0),
 CHECK(isfinite(created_at) AND isfinite(updated_at) AND (first_published_at IS NULL OR isfinite(first_published_at))),
 CHECK(id::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'),
 CHECK(revision::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')
);
CREATE INDEX profile_announcements_owner_page ON profile_announcements_private.posts(identity_id,user_id,updated_at DESC,id DESC) WHERE state<>'removed';
CREATE INDEX profile_announcements_public_page ON profile_announcements_private.posts(identity_id,first_published_at DESC,id DESC) WHERE state='published';
-- This ledger deliberately has no cascading owner, identity or post foreign
-- key: an account deletion must not erase the only immutable Storage key.
CREATE TABLE profile_announcements_private.assets (
 id uuid PRIMARY KEY,
 announcement_id uuid NOT NULL,
 user_id uuid NOT NULL,
 identity_id uuid NOT NULL,
 object_path text NOT NULL UNIQUE,
 source_sha256 text NOT NULL CHECK(source_sha256 ~ '^[0-9a-f]{64}$'),
 source_bytes integer NOT NULL CHECK(source_bytes BETWEEN 1 AND 2097152),
 status text NOT NULL CHECK(status IN ('reserved','writing','ready','retired')),
 sha256 text CHECK(sha256 ~ '^[0-9a-f]{64}$'),
 bytes integer CHECK(bytes BETWEEN 1 AND 4194304),
 width integer CHECK(width BETWEEN 1 AND 2048),
 height integer CHECK(height BETWEEN 1 AND 2048),
 write_token uuid UNIQUE,
 write_started_at timestamptz,
 write_deadline timestamptz,
 ready_at timestamptz,
 created_at timestamptz NOT NULL,
 attached_at timestamptz,
 detached_at timestamptz,
 cleanup_claim_id uuid,
 cleanup_claimed_at timestamptz,
 deleted_at timestamptz,
 CHECK(object_path='announcements-v1/'||identity_id::text||'/'||id::text||'.webp'),
 CHECK(status NOT IN ('writing','ready') OR (sha256 IS NOT NULL AND bytes IS NOT NULL AND width IS NOT NULL AND height IS NOT NULL AND write_token IS NOT NULL AND write_started_at IS NOT NULL AND write_deadline IS NOT NULL)),
 CHECK(status<>'ready' OR ready_at IS NOT NULL),
 CHECK((write_token IS NULL)=(write_started_at IS NULL) AND (write_token IS NULL)=(write_deadline IS NULL)),
 CHECK(attached_at IS NULL OR detached_at IS NULL),
 CHECK((cleanup_claim_id IS NULL)=(cleanup_claimed_at IS NULL)),
 CHECK(deleted_at IS NULL OR (status='retired' AND cleanup_claim_id IS NOT NULL)),
 CHECK(isfinite(created_at) AND (write_started_at IS NULL OR isfinite(write_started_at)) AND (write_deadline IS NULL OR isfinite(write_deadline)) AND (ready_at IS NULL OR isfinite(ready_at)) AND (attached_at IS NULL OR isfinite(attached_at)) AND (detached_at IS NULL OR isfinite(detached_at)) AND (cleanup_claimed_at IS NULL OR isfinite(cleanup_claimed_at)) AND (deleted_at IS NULL OR isfinite(deleted_at))),
 CHECK(id::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')
);
CREATE INDEX profile_announcements_assets_post ON profile_announcements_private.assets(announcement_id,id);
CREATE INDEX profile_announcements_assets_owner ON profile_announcements_private.assets(identity_id,user_id,created_at) WHERE status<>'retired';
CREATE INDEX profile_announcements_assets_user ON profile_announcements_private.assets(user_id,created_at) WHERE attached_at IS NULL AND status<>'retired';
CREATE INDEX profile_announcements_cleanup ON profile_announcements_private.assets(coalesce(detached_at,created_at),id) WHERE deleted_at IS NULL AND attached_at IS NULL;
ALTER TABLE profile_announcements_private.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE profile_announcements_private.assets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE profile_announcements_private.posts,profile_announcements_private.assets FROM PUBLIC,anon,authenticated,service_role;
-- Existing general/permissive Storage policies cannot grant the browser direct
-- access to this new private namespace, including its uploaded draft photos.
CREATE POLICY profile_announcements_server_only_v1 ON storage.objects AS RESTRICTIVE
 FOR ALL TO anon,authenticated
 USING(bucket_id<>'listing-publication-private' OR name NOT LIKE 'announcements-v1/%')
 WITH CHECK(bucket_id<>'listing-publication-private' OR name NOT LIKE 'announcements-v1/%');

CREATE TABLE profile_announcements_private.cleanup_batches (
 claim_id uuid PRIMARY KEY, created_at timestamptz NOT NULL CHECK(isfinite(created_at))
);
ALTER TABLE profile_announcements_private.cleanup_batches ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE profile_announcements_private.cleanup_batches FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION profile_announcements_private.valid_id(p_id uuid) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 SELECT p_id IS NOT NULL AND p_id::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$';
$fn$;
CREATE FUNCTION profile_announcements_private.require_actor(p_user uuid,p_identity uuid) RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
BEGIN
 IF auth.role() IS DISTINCT FROM 'authenticated' OR auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_user THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_AUTH_CHANGED' USING ERRCODE='42501'; END IF;
 IF NOT profile_announcements_private.valid_id(p_user) OR NOT profile_announcements_private.valid_id(p_identity) THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 PERFORM profile_location_private.lock_owner(p_user,p_identity);
END;
$fn$;
CREATE FUNCTION profile_announcements_private.require_service() RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' OR current_setting('role',true) IS DISTINCT FROM 'service_role' THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_SERVICE_REQUIRED' USING ERRCODE='42501'; END IF;
END;
$fn$;
CREATE FUNCTION profile_announcements_private.public_owner(p_identity uuid,p_viewer uuid) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 WITH target AS (
  SELECT CASE WHEN i.type='private' THEN i.user_id ELSE b.owner_user_id END owner_id
  FROM public.identities i LEFT JOIN public.business_accounts b ON b.id=i.business_account_id
  WHERE i.id=p_identity AND i.status='active'
   AND ((i.type='private' AND i.user_id IS NOT NULL AND i.business_account_id IS NULL)
    OR (i.type='business' AND b.status='active' AND b.owner_user_id IS NOT NULL))
   AND EXISTS(SELECT 1 FROM public.identity_profiles p WHERE p.identity_id=i.id)
 ) SELECT owner_id FROM target t
 WHERE account_lifecycle_private.account_is_available(t.owner_id)
  AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE p_viewer IS NOT NULL AND
   ((b.blocker_id=p_viewer AND b.blocked_id=t.owner_id) OR (b.blocked_id=p_viewer AND b.blocker_id=t.owner_id)));
$fn$;
CREATE FUNCTION profile_announcements_private.check_cursor(p_cursor jsonb,p_limit integer) RETURNS void
LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $fn$
DECLARE at_value timestamptz; id_value uuid;
BEGIN
 IF p_limit IS NULL OR p_limit<1 OR p_limit>10 THEN RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 IF p_cursor IS NULL THEN RETURN; END IF;
 IF jsonb_typeof(p_cursor) IS DISTINCT FROM 'object' OR (SELECT count(*) FROM jsonb_object_keys(p_cursor))<>2
  OR jsonb_typeof(p_cursor->'at') IS DISTINCT FROM 'string' OR jsonb_typeof(p_cursor->'id') IS DISTINCT FROM 'string'
  OR char_length(p_cursor->>'at')>40 OR (p_cursor->>'at')!~'^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?(Z|[+-]\d{2}:\d{2})$' THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 BEGIN at_value:=(p_cursor->>'at')::timestamptz; id_value:=(p_cursor->>'id')::uuid;
 EXCEPTION WHEN OTHERS THEN RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END;
 IF NOT isfinite(at_value) OR NOT profile_announcements_private.valid_id(id_value) THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
END;
$fn$;
CREATE FUNCTION profile_announcements_private.post_json(p_post profile_announcements_private.posts,p_owner boolean) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT jsonb_build_object('id',p_post.id,'identityId',p_post.identity_id,'text',p_post.text,
  'firstPublishedAt',p_post.first_published_at,'updatedAt',p_post.updated_at,
  'photos',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',a.id,'width',a.width,'height',a.height) ORDER BY chosen.position),'[]'::jsonb)
   FROM unnest(p_post.asset_ids) WITH ORDINALITY chosen(id,position)
   JOIN profile_announcements_private.assets a ON a.id=chosen.id AND a.announcement_id=p_post.id
    AND a.identity_id=p_post.identity_id AND a.user_id=p_post.user_id AND a.status='ready'))
  || CASE WHEN p_owner THEN jsonb_build_object('userId',p_post.user_id,'revision',p_post.revision,'state',p_post.state) ELSE '{}'::jsonb END;
$fn$;
CREATE FUNCTION profile_announcements_private.asset_json(p_asset profile_announcements_private.assets) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT jsonb_build_object('announcementId',p_asset.announcement_id,'assetId',p_asset.id,
  'userId',p_asset.user_id,'identityId',p_asset.identity_id,'objectPath',p_asset.object_path,'status',p_asset.status,
  'sourceSha256',p_asset.source_sha256,'sourceBytes',p_asset.source_bytes,'sha256',p_asset.sha256,
  'bytes',p_asset.bytes,'width',p_asset.width,'height',p_asset.height);
$fn$;
CREATE FUNCTION profile_announcements_private.media_json(p_asset profile_announcements_private.assets) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT jsonb_build_object('announcementId',p_asset.announcement_id,'assetId',p_asset.id,'identityId',p_asset.identity_id,
  'objectPath',p_asset.object_path,'sha256',p_asset.sha256,'bytes',p_asset.bytes,'width',p_asset.width,'height',p_asset.height);
$fn$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA profile_announcements_private FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION public.get_my_profile_announcement_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_announcement_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE p profile_announcements_private.posts%ROWTYPE;
BEGIN
 PERFORM profile_announcements_private.require_actor(p_expected_user_id,p_expected_identity_id);
 IF NOT profile_announcements_private.valid_id(p_announcement_id) THEN RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO p FROM profile_announcements_private.posts WHERE id=p_announcement_id AND user_id=p_expected_user_id AND identity_id=p_expected_identity_id;
 RETURN jsonb_build_object('userId',p_expected_user_id,'identityId',p_expected_identity_id,
  'post',CASE WHEN p.id IS NULL THEN NULL ELSE profile_announcements_private.post_json(p,true) END);
END;
$fn$;
CREATE FUNCTION public.get_my_profile_announcements_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_cursor jsonb DEFAULT NULL,p_limit integer DEFAULT 10)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE items_value jsonb; next_value jsonb;
BEGIN
 PERFORM profile_announcements_private.require_actor(p_expected_user_id,p_expected_identity_id);
 PERFORM profile_announcements_private.check_cursor(p_cursor,p_limit);
 WITH candidates AS MATERIALIZED (
  SELECT p.* FROM profile_announcements_private.posts p WHERE p.user_id=p_expected_user_id AND p.identity_id=p_expected_identity_id
   AND p.state<>'removed' AND (p_cursor IS NULL OR (p.updated_at,p.id)<((p_cursor->>'at')::timestamptz,(p_cursor->>'id')::uuid))
  ORDER BY p.updated_at DESC,p.id DESC LIMIT p_limit+1
 ), page AS MATERIALIZED (SELECT * FROM candidates ORDER BY updated_at DESC,id DESC LIMIT p_limit)
 SELECT (SELECT coalesce(jsonb_agg(profile_announcements_private.post_json(p::profile_announcements_private.posts,true) ORDER BY p.updated_at DESC,p.id DESC),'[]'::jsonb) FROM page p),
  CASE WHEN (SELECT count(*) FROM candidates)>p_limit THEN
   (SELECT jsonb_build_object('at',updated_at,'id',id) FROM page ORDER BY updated_at,id LIMIT 1) ELSE NULL END
 INTO items_value,next_value;
 RETURN jsonb_build_object('userId',p_expected_user_id,'identityId',p_expected_identity_id,'items',items_value,'nextCursor',next_value);
END;
$fn$;
CREATE FUNCTION public.get_public_profile_announcements_v1(p_identity_id uuid,p_cursor jsonb DEFAULT NULL,p_limit integer DEFAULT 3)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE owner_value uuid; items_value jsonb; next_value jsonb;
BEGIN
 IF auth.role() NOT IN ('anon','authenticated') OR auth.role() IS NULL THEN RAISE EXCEPTION 'ANNOUNCEMENT_AUTH_CHANGED' USING ERRCODE='42501'; END IF;
 IF NOT profile_announcements_private.valid_id(p_identity_id) THEN RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 PERFORM profile_announcements_private.check_cursor(p_cursor,p_limit);
 owner_value:=profile_announcements_private.public_owner(p_identity_id,auth.uid());
 IF owner_value IS NULL THEN RETURN jsonb_build_object('items','[]'::jsonb,'nextCursor',NULL); END IF;
 WITH candidates AS MATERIALIZED (
  SELECT p.* FROM profile_announcements_private.posts p WHERE p.user_id=owner_value AND p.identity_id=p_identity_id AND p.state='published'
   AND (p_cursor IS NULL OR (p.first_published_at,p.id)<((p_cursor->>'at')::timestamptz,(p_cursor->>'id')::uuid))
   AND NOT EXISTS(SELECT 1 FROM unnest(p.asset_ids) chosen(id) WHERE NOT EXISTS(
    SELECT 1 FROM profile_announcements_private.assets a WHERE a.id=chosen.id AND a.announcement_id=p.id
     AND a.user_id=p.user_id AND a.identity_id=p.identity_id AND a.status='ready'))
  ORDER BY p.first_published_at DESC,p.id DESC LIMIT p_limit+1
 ), page AS MATERIALIZED (SELECT * FROM candidates ORDER BY first_published_at DESC,id DESC LIMIT p_limit)
 SELECT (SELECT coalesce(jsonb_agg(profile_announcements_private.post_json(p::profile_announcements_private.posts,false) ORDER BY p.first_published_at DESC,p.id DESC),'[]'::jsonb) FROM page p),
  CASE WHEN (SELECT count(*) FROM candidates)>p_limit THEN
   (SELECT jsonb_build_object('at',first_published_at,'id',id) FROM page ORDER BY first_published_at,id LIMIT 1) ELSE NULL END
 INTO items_value,next_value;
 RETURN jsonb_build_object('items',items_value,'nextCursor',next_value);
END;
$fn$;
CREATE FUNCTION public.save_my_profile_announcement_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_announcement_id uuid,
 p_expected_revision uuid,p_next_revision uuid,p_text text,p_state text,p_asset_ids uuid[])
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE p profile_announcements_private.posts%ROWTYPE; old_ids uuid[]; now_value timestamptz; outcome_value text;
BEGIN
 PERFORM profile_announcements_private.require_actor(p_expected_user_id,p_expected_identity_id);
 IF NOT profile_announcements_private.valid_id(p_announcement_id) OR NOT profile_announcements_private.valid_id(p_next_revision)
  OR (p_expected_revision IS NOT NULL AND NOT profile_announcements_private.valid_id(p_expected_revision))
  OR p_next_revision IS NOT DISTINCT FROM p_expected_revision
  OR NOT profile_announcements_private.valid_text(p_text)
  OR p_state IS NULL OR p_state NOT IN ('draft','published','removed') OR p_asset_ids IS NULL
  OR cardinality(p_asset_ids)>10 OR array_position(p_asset_ids,NULL) IS NOT NULL
  OR (cardinality(p_asset_ids)>0 AND (array_ndims(p_asset_ids)<>1 OR array_lower(p_asset_ids,1)<>1))
  OR (SELECT count(DISTINCT id) FROM unnest(p_asset_ids) ids(id))<>cardinality(p_asset_ids)
  OR EXISTS(SELECT 1 FROM unnest(p_asset_ids) ids(id) WHERE NOT profile_announcements_private.valid_id(id))
  OR (p_state='removed' AND cardinality(p_asset_ids)<>0) THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO p FROM profile_announcements_private.posts WHERE id=p_announcement_id FOR UPDATE;
 IF FOUND AND (p.user_id IS DISTINCT FROM p_expected_user_id OR p.identity_id IS DISTINCT FROM p_expected_identity_id) THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_UNAVAILABLE' USING ERRCODE='42501'; END IF;
 IF p.id IS NOT NULL AND p.revision=p_next_revision AND p.text=p_text AND p.state=p_state AND p.asset_ids=p_asset_ids THEN
  outcome_value:='replayed';
 ELSIF (p.id IS NULL AND p_expected_revision IS NOT NULL) OR
  (p.id IS NOT NULL AND (p.revision IS DISTINCT FROM p_expected_revision OR p.state='removed')) THEN
  outcome_value:='conflict';
 ELSE
  -- Lock assets in deterministic order after the parent post. The owner row
  -- lock serializes creation and a concurrent active-profile switch.
  PERFORM 1 FROM profile_announcements_private.assets a WHERE a.id=ANY(p_asset_ids) ORDER BY a.id FOR UPDATE;
  IF EXISTS(SELECT 1 FROM unnest(p_asset_ids) chosen(id) WHERE NOT EXISTS(
   SELECT 1 FROM profile_announcements_private.assets a WHERE a.id=chosen.id AND a.announcement_id=p_announcement_id
    AND a.identity_id=p_expected_identity_id AND a.user_id=p_expected_user_id AND a.status='ready')) THEN
   RAISE EXCEPTION 'ANNOUNCEMENT_PHOTO_NOT_READY' USING ERRCODE='42501'; END IF;
  now_value:=clock_timestamp(); old_ids:=coalesce(p.asset_ids,ARRAY[]::uuid[]);
  IF p.id IS NULL THEN
   INSERT INTO profile_announcements_private.posts(id,user_id,identity_id,revision,text,state,asset_ids,first_published_at,created_at,updated_at)
   VALUES(p_announcement_id,p_expected_user_id,p_expected_identity_id,p_next_revision,p_text,p_state,p_asset_ids,
    CASE WHEN p_state='published' THEN now_value ELSE NULL END,now_value,now_value) RETURNING * INTO p;
  ELSE
   UPDATE profile_announcements_private.posts SET revision=p_next_revision,text=p_text,state=p_state,asset_ids=p_asset_ids,
    first_published_at=coalesce(first_published_at,CASE WHEN p_state='published' THEN now_value ELSE NULL END),updated_at=now_value
   WHERE id=p.id RETURNING * INTO p;
  END IF;
  UPDATE profile_announcements_private.assets SET attached_at=NULL,detached_at=now_value WHERE id=ANY(old_ids) AND NOT(id=ANY(p_asset_ids));
  UPDATE profile_announcements_private.assets SET attached_at=coalesce(attached_at,now_value),detached_at=NULL WHERE id=ANY(p_asset_ids);
  outcome_value:='applied';
 END IF;
 RETURN jsonb_build_object('userId',p_expected_user_id,'identityId',p_expected_identity_id,'outcome',outcome_value,
  'post',CASE WHEN p.id IS NULL THEN NULL ELSE profile_announcements_private.post_json(p,true) END);
END;
$fn$;
REVOKE ALL ON FUNCTION public.get_my_profile_announcement_v1(uuid,uuid,uuid),public.get_my_profile_announcements_v1(uuid,uuid,jsonb,integer),
 public.get_public_profile_announcements_v1(uuid,jsonb,integer),public.save_my_profile_announcement_v1(uuid,uuid,uuid,uuid,uuid,text,text,uuid[])
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_my_profile_announcement_v1(uuid,uuid,uuid),public.get_my_profile_announcements_v1(uuid,uuid,jsonb,integer),
 public.save_my_profile_announcement_v1(uuid,uuid,uuid,uuid,uuid,text,text,uuid[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_profile_announcements_v1(uuid,jsonb,integer) TO anon,authenticated;

CREATE FUNCTION public.begin_my_profile_announcement_photo_v1(p_expected_user_id uuid,p_expected_identity_id uuid,
 p_announcement_id uuid,p_expected_revision uuid,p_asset_id uuid,p_source_sha256 text,p_source_bytes integer)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE p profile_announcements_private.posts%ROWTYPE; a profile_announcements_private.assets%ROWTYPE;
BEGIN
 PERFORM profile_announcements_private.require_actor(p_expected_user_id,p_expected_identity_id);
 IF NOT profile_announcements_private.valid_id(p_announcement_id) OR NOT profile_announcements_private.valid_id(p_expected_revision)
  OR NOT profile_announcements_private.valid_id(p_asset_id) OR p_source_sha256 IS NULL OR p_source_sha256!~'^[0-9a-f]{64}$'
  OR p_source_bytes IS NULL OR p_source_bytes NOT BETWEEN 1 AND 2097152 THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO p FROM profile_announcements_private.posts WHERE id=p_announcement_id FOR UPDATE;
 IF NOT FOUND OR p.user_id IS DISTINCT FROM p_expected_user_id OR p.identity_id IS DISTINCT FROM p_expected_identity_id OR p.state='removed' THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_UNAVAILABLE' USING ERRCODE='42501'; END IF;
 IF p.revision IS DISTINCT FROM p_expected_revision THEN RAISE EXCEPTION 'ANNOUNCEMENT_REVISION_CONFLICT' USING ERRCODE='40001'; END IF;
 SELECT * INTO a FROM profile_announcements_private.assets WHERE id=p_asset_id FOR UPDATE;
 IF FOUND THEN
  IF a.announcement_id IS DISTINCT FROM p.id OR a.user_id IS DISTINCT FROM p_expected_user_id OR a.identity_id IS DISTINCT FROM p_expected_identity_id
   OR a.source_sha256 IS DISTINCT FROM p_source_sha256 OR a.source_bytes IS DISTINCT FROM p_source_bytes OR a.status='retired' THEN
   RAISE EXCEPTION 'ANNOUNCEMENT_ASSET_CONFLICT' USING ERRCODE='42501'; END IF;
 ELSE
  IF (SELECT count(*) FROM (SELECT 1 FROM profile_announcements_private.assets WHERE announcement_id=p.id AND status<>'retired' LIMIT 20) bound)>=20
   OR (SELECT count(*) FROM (SELECT 1 FROM profile_announcements_private.assets WHERE user_id=p_expected_user_id AND attached_at IS NULL AND status<>'retired' LIMIT 200) bound)>=200 THEN
   RAISE EXCEPTION 'ANNOUNCEMENT_PHOTO_LIMIT' USING ERRCODE='54000'; END IF;
  INSERT INTO profile_announcements_private.assets(id,announcement_id,user_id,identity_id,object_path,source_sha256,source_bytes,status,created_at)
   VALUES(p_asset_id,p.id,p_expected_user_id,p_expected_identity_id,
    'announcements-v1/'||p_expected_identity_id::text||'/'||p_asset_id::text||'.webp',p_source_sha256,p_source_bytes,'reserved',clock_timestamp()) RETURNING * INTO a;
 END IF;
 RETURN profile_announcements_private.asset_json(a);
END;
$fn$;
CREATE FUNCTION public.get_my_profile_announcement_photo_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_announcement_id uuid,p_asset_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE a profile_announcements_private.assets%ROWTYPE;
BEGIN
 PERFORM profile_announcements_private.require_actor(p_expected_user_id,p_expected_identity_id);
 IF NOT profile_announcements_private.valid_id(p_announcement_id) OR NOT profile_announcements_private.valid_id(p_asset_id) THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT a0.* INTO a FROM profile_announcements_private.assets a0 JOIN profile_announcements_private.posts p ON p.id=a0.announcement_id
 WHERE a0.id=p_asset_id AND p.id=p_announcement_id AND p.user_id=p_expected_user_id AND p.identity_id=p_expected_identity_id AND p.state<>'removed'
  AND a0.user_id=p_expected_user_id AND a0.identity_id=p_expected_identity_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'ANNOUNCEMENT_UNAVAILABLE' USING ERRCODE='42501'; END IF;
 RETURN profile_announcements_private.asset_json(a);
END;
$fn$;
CREATE FUNCTION public.prepare_profile_announcement_photo_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_announcement_id uuid,p_asset_id uuid,
 p_source_sha256 text,p_source_bytes integer,p_sha256 text,p_bytes integer,p_width integer,p_height integer,p_write_token uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE p profile_announcements_private.posts%ROWTYPE; a profile_announcements_private.assets%ROWTYPE; allowed_value boolean:=false; now_value timestamptz;
BEGIN
 PERFORM profile_announcements_private.require_service();
 IF NOT profile_announcements_private.valid_id(p_expected_user_id) OR NOT profile_announcements_private.valid_id(p_expected_identity_id)
  OR NOT profile_announcements_private.valid_id(p_announcement_id) OR NOT profile_announcements_private.valid_id(p_asset_id)
  OR NOT profile_announcements_private.valid_id(p_write_token) OR p_source_sha256 IS NULL OR p_source_sha256!~'^[0-9a-f]{64}$'
  OR p_source_bytes IS NULL OR p_source_bytes NOT BETWEEN 1 AND 2097152 OR p_sha256 IS NULL OR p_sha256!~'^[0-9a-f]{64}$'
  OR p_bytes IS NULL OR p_bytes NOT BETWEEN 1 AND 4194304 OR p_width IS NULL OR p_width NOT BETWEEN 1 AND 2048
  OR p_height IS NULL OR p_height NOT BETWEEN 1 AND 2048 THEN RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 PERFORM profile_location_private.lock_owner(p_expected_user_id,p_expected_identity_id);
 SELECT * INTO p FROM profile_announcements_private.posts WHERE id=p_announcement_id FOR UPDATE;
 IF NOT FOUND OR p.user_id IS DISTINCT FROM p_expected_user_id OR p.identity_id IS DISTINCT FROM p_expected_identity_id OR p.state='removed' THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_UNAVAILABLE' USING ERRCODE='42501'; END IF;
 SELECT * INTO a FROM profile_announcements_private.assets WHERE id=p_asset_id FOR UPDATE;
 IF NOT FOUND OR a.announcement_id IS DISTINCT FROM p_announcement_id OR a.user_id IS DISTINCT FROM p_expected_user_id
  OR a.identity_id IS DISTINCT FROM p_expected_identity_id OR a.source_sha256 IS DISTINCT FROM p_source_sha256
  OR a.source_bytes IS DISTINCT FROM p_source_bytes OR a.status='retired' THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_ASSET_CONFLICT' USING ERRCODE='42501'; END IF;
 IF a.status='reserved' THEN
  now_value:=clock_timestamp();
  UPDATE profile_announcements_private.assets SET status='writing',sha256=p_sha256,bytes=p_bytes,width=p_width,height=p_height,
   write_token=p_write_token,write_started_at=now_value,write_deadline=now_value+interval '2 minutes' WHERE id=a.id RETURNING * INTO a;
  allowed_value:=true;
 ELSIF a.sha256 IS DISTINCT FROM p_sha256 OR a.bytes IS DISTINCT FROM p_bytes OR a.width IS DISTINCT FROM p_width OR a.height IS DISTINCT FROM p_height THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_ASSET_CONFLICT' USING ERRCODE='42501'; END IF;
 -- A reservation permits one dispatch only. A timeout/retry can read and
 -- reconcile immutable bytes; it never creates another grant to overwrite.
 RETURN profile_announcements_private.asset_json(a)||jsonb_build_object('writeAllowed',allowed_value);
END;
$fn$;
CREATE FUNCTION public.finish_profile_announcement_photo_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_announcement_id uuid,p_asset_id uuid,
 p_sha256 text,p_bytes integer,p_width integer,p_height integer)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE p profile_announcements_private.posts%ROWTYPE; a profile_announcements_private.assets%ROWTYPE;
BEGIN
 PERFORM profile_announcements_private.require_service();
 PERFORM profile_location_private.lock_owner(p_expected_user_id,p_expected_identity_id);
 SELECT * INTO p FROM profile_announcements_private.posts WHERE id=p_announcement_id FOR UPDATE;
 IF NOT FOUND OR p.user_id IS DISTINCT FROM p_expected_user_id OR p.identity_id IS DISTINCT FROM p_expected_identity_id OR p.state='removed' THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_UNAVAILABLE' USING ERRCODE='42501'; END IF;
 SELECT * INTO a FROM profile_announcements_private.assets WHERE id=p_asset_id FOR UPDATE;
 IF NOT FOUND OR a.announcement_id IS DISTINCT FROM p_announcement_id OR a.user_id IS DISTINCT FROM p_expected_user_id
  OR a.identity_id IS DISTINCT FROM p_expected_identity_id OR a.status NOT IN ('writing','ready')
  OR a.sha256 IS DISTINCT FROM p_sha256 OR a.bytes IS DISTINCT FROM p_bytes OR a.width IS DISTINCT FROM p_width OR a.height IS DISTINCT FROM p_height THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_ASSET_CONFLICT' USING ERRCODE='42501'; END IF;
 IF a.status='writing' THEN
  UPDATE profile_announcements_private.assets SET status='ready',ready_at=clock_timestamp() WHERE id=a.id RETURNING * INTO a;
 END IF;
 RETURN profile_announcements_private.asset_json(a);
END;
$fn$;
CREATE FUNCTION public.get_my_profile_announcement_media_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_announcement_id uuid,p_asset_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE a profile_announcements_private.assets%ROWTYPE;
BEGIN
 PERFORM profile_announcements_private.require_actor(p_expected_user_id,p_expected_identity_id);
 SELECT a0.* INTO a FROM profile_announcements_private.assets a0 JOIN profile_announcements_private.posts p ON p.id=a0.announcement_id
 WHERE a0.id=p_asset_id AND p.id=p_announcement_id AND p.user_id=p_expected_user_id AND p.identity_id=p_expected_identity_id AND p.state<>'removed'
  AND a0.user_id=p_expected_user_id AND a0.identity_id=p_expected_identity_id AND a0.status='ready';
 RETURN CASE WHEN a.id IS NULL THEN NULL ELSE profile_announcements_private.media_json(a) END;
END;
$fn$;
CREATE FUNCTION public.get_public_profile_announcement_media_v1(p_announcement_id uuid,p_asset_id uuid,p_viewer_user_id uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE a profile_announcements_private.assets%ROWTYPE;
BEGIN
 PERFORM profile_announcements_private.require_service();
 IF NOT profile_announcements_private.valid_id(p_announcement_id) OR NOT profile_announcements_private.valid_id(p_asset_id)
  OR (p_viewer_user_id IS NOT NULL AND NOT profile_announcements_private.valid_id(p_viewer_user_id)) THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT a0.* INTO a FROM profile_announcements_private.assets a0 JOIN profile_announcements_private.posts p ON p.id=a0.announcement_id
 WHERE p.id=p_announcement_id AND p.state='published' AND a0.id=p_asset_id AND a0.id=ANY(p.asset_ids) AND a0.status='ready'
  AND a0.identity_id=p.identity_id AND a0.user_id=p.user_id AND p.user_id=profile_announcements_private.public_owner(p.identity_id,p_viewer_user_id);
 RETURN CASE WHEN a.id IS NULL THEN NULL ELSE profile_announcements_private.media_json(a) END;
END;
$fn$;
REVOKE ALL ON FUNCTION public.begin_my_profile_announcement_photo_v1(uuid,uuid,uuid,uuid,uuid,text,integer),
 public.get_my_profile_announcement_photo_v1(uuid,uuid,uuid,uuid),
 public.prepare_profile_announcement_photo_v1(uuid,uuid,uuid,uuid,text,integer,text,integer,integer,integer,uuid),
 public.finish_profile_announcement_photo_v1(uuid,uuid,uuid,uuid,text,integer,integer,integer),
 public.get_my_profile_announcement_media_v1(uuid,uuid,uuid,uuid),public.get_public_profile_announcement_media_v1(uuid,uuid,uuid)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.begin_my_profile_announcement_photo_v1(uuid,uuid,uuid,uuid,uuid,text,integer),
 public.get_my_profile_announcement_photo_v1(uuid,uuid,uuid,uuid),public.get_my_profile_announcement_media_v1(uuid,uuid,uuid,uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.prepare_profile_announcement_photo_v1(uuid,uuid,uuid,uuid,text,integer,text,integer,integer,integer,uuid),
 public.finish_profile_announcement_photo_v1(uuid,uuid,uuid,uuid,text,integer,integer,integer),
 public.get_public_profile_announcement_media_v1(uuid,uuid,uuid) TO service_role;

CREATE FUNCTION profile_announcements_private.detach_deleted_post() RETURNS trigger
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 UPDATE profile_announcements_private.assets SET attached_at=NULL,detached_at=clock_timestamp()
 WHERE announcement_id=OLD.id AND status<>'retired';
 RETURN OLD;
END;
$fn$;
REVOKE ALL ON FUNCTION profile_announcements_private.detach_deleted_post() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER profile_announcement_delete_detaches_photos BEFORE DELETE ON profile_announcements_private.posts
 FOR EACH ROW EXECUTE FUNCTION profile_announcements_private.detach_deleted_post();
CREATE FUNCTION public.claim_profile_announcement_cleanup_v1(p_claim_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE candidate record; a profile_announcements_private.assets%ROWTYPE; now_value timestamptz:=clock_timestamp();
 claimed integer:=0; locked_post uuid; result_value jsonb;
BEGIN
 PERFORM profile_announcements_private.require_service();
 IF NOT profile_announcements_private.valid_id(p_claim_id) THEN RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 -- Empty maintenance must not accumulate permanent empty-batch rows. A
 -- reused id that has never issued objects may later claim its first batch.
 IF NOT EXISTS(SELECT 1 FROM profile_announcements_private.cleanup_batches WHERE claim_id=p_claim_id)
  AND NOT EXISTS(SELECT 1 FROM profile_announcements_private.assets WHERE deleted_at IS NULL AND attached_at IS NULL
   AND coalesce(detached_at,created_at)<=now_value-interval '24 hours'
   AND (write_deadline IS NULL OR write_deadline<=now_value-interval '10 minutes')
   AND (cleanup_claimed_at IS NULL OR cleanup_claimed_at<=now_value-interval '10 minutes') LIMIT 1) THEN RETURN '[]'::jsonb; END IF;
 INSERT INTO profile_announcements_private.cleanup_batches(claim_id,created_at) VALUES(p_claim_id,now_value) ON CONFLICT DO NOTHING;
 IF FOUND THEN
  -- A single call examines at most 20 already aged candidates and claims at
  -- most two. Temporary account visibility/block changes are never deletion
  -- reasons. Attached draft/published photos remain durable.
  FOR candidate IN SELECT id,announcement_id FROM profile_announcements_private.assets
   WHERE deleted_at IS NULL AND attached_at IS NULL AND coalesce(detached_at,created_at)<=now_value-interval '24 hours'
    AND (write_deadline IS NULL OR write_deadline<=now_value-interval '10 minutes')
    AND (cleanup_claimed_at IS NULL OR cleanup_claimed_at<=now_value-interval '10 minutes')
   ORDER BY coalesce(detached_at,created_at),id LIMIT 20
  LOOP
   locked_post:=NULL;
   SELECT id INTO locked_post FROM profile_announcements_private.posts WHERE id=candidate.announcement_id FOR UPDATE SKIP LOCKED;
   IF locked_post IS NULL AND EXISTS(SELECT 1 FROM profile_announcements_private.posts WHERE id=candidate.announcement_id) THEN CONTINUE; END IF;
   SELECT * INTO a FROM profile_announcements_private.assets WHERE id=candidate.id FOR UPDATE SKIP LOCKED;
   IF NOT FOUND OR a.deleted_at IS NOT NULL OR a.attached_at IS NOT NULL
    OR coalesce(a.detached_at,a.created_at)>now_value-interval '24 hours'
    OR (a.write_deadline IS NOT NULL AND a.write_deadline>now_value-interval '10 minutes')
    OR (a.cleanup_claimed_at IS NOT NULL AND a.cleanup_claimed_at>now_value-interval '10 minutes')
    OR EXISTS(SELECT 1 FROM profile_announcements_private.posts p WHERE p.id=a.announcement_id AND p.state<>'removed' AND a.id=ANY(p.asset_ids)) THEN CONTINUE; END IF;
   UPDATE profile_announcements_private.assets SET status='retired',cleanup_claim_id=p_claim_id,cleanup_claimed_at=now_value WHERE id=a.id;
   claimed:=claimed+1; EXIT WHEN claimed=2;
  END LOOP;
  IF claimed=0 THEN DELETE FROM profile_announcements_private.cleanup_batches WHERE claim_id=p_claim_id; END IF;
 END IF;
 -- A repeated claim id only reads that original batch; it can never dispatch
 -- an extra set of objects or revive an asset after a delayed acknowledgement.
 SELECT coalesce(jsonb_agg(jsonb_build_object('assetId',id,'identityId',identity_id,'objectPath',object_path,'claimId',cleanup_claim_id) ORDER BY id),'[]'::jsonb)
 INTO result_value FROM profile_announcements_private.assets WHERE cleanup_claim_id=p_claim_id AND deleted_at IS NULL;
 RETURN result_value;
END;
$fn$;
CREATE FUNCTION public.finish_profile_announcement_cleanup_v1(p_asset_id uuid,p_claim_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE a profile_announcements_private.assets%ROWTYPE;
BEGIN
 PERFORM profile_announcements_private.require_service();
 IF NOT profile_announcements_private.valid_id(p_asset_id) OR NOT profile_announcements_private.valid_id(p_claim_id) THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO a FROM profile_announcements_private.assets WHERE id=p_asset_id FOR UPDATE;
 IF NOT FOUND OR a.status<>'retired' OR a.cleanup_claim_id IS DISTINCT FROM p_claim_id OR a.attached_at IS NOT NULL THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_CLEANUP_CONFLICT' USING ERRCODE='42501'; END IF;
 -- Service calls this only after an independent exact-key Storage absence
 -- check. The immutable ledger/key remains permanently as a tombstone.
 IF a.deleted_at IS NULL THEN UPDATE profile_announcements_private.assets SET deleted_at=clock_timestamp() WHERE id=a.id; END IF;
 RETURN jsonb_build_object('assetId',p_asset_id,'claimId',p_claim_id,'status','deleted');
END;
$fn$;
REVOKE ALL ON FUNCTION public.claim_profile_announcement_cleanup_v1(uuid),public.finish_profile_announcement_cleanup_v1(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.claim_profile_announcement_cleanup_v1(uuid),public.finish_profile_announcement_cleanup_v1(uuid,uuid) TO service_role;

DO $announcements_guard$
DECLARE guard_snapshot jsonb; observed_state text;
BEGIN
 SELECT result INTO guard_snapshot FROM (
WITH baseline AS (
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
FROM baseline b CROSS JOIN installed i
 ) q;
 observed_state:=CASE WHEN guard_snapshot->>'baseline'='233e70ef68e580e698738efaab9c2bf7032fc511358912d8aef9df2f4e3d5c9f' AND (guard_snapshot->>'absent')::boolean AND NOT (guard_snapshot->>'namespace_occupied')::boolean THEN 'before' WHEN guard_snapshot->>'baseline'='233e70ef68e580e698738efaab9c2bf7032fc511358912d8aef9df2f4e3d5c9f' AND guard_snapshot->>'installed'='f5312f27117b9b347264ce7847c0f807465c82ac865e39c3df9e360d9942d08c' THEN 'after' ELSE 'unknown' END;
 IF observed_state IS DISTINCT FROM 'after' THEN
  RAISE EXCEPTION 'PROFILE_ANNOUNCEMENTS_RELEASE_STATE_MISMATCH' USING ERRCODE='55000';
 END IF;
END;
$announcements_guard$;
NOTIFY pgrst,'reload schema';
COMMIT;

-- Receipt exists only after COMMIT; the installer still requires independent verify.sql.
BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;
SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL statement_timeout='20s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='25s';
-- Fresh, read-only execution prerequisites. No role, ACL or provider setting changes.
-- Policy authority is distinct from the ordinary privileges needed by the two
-- locks below. Actual LOCK/CREATE POLICY still enforce authority in apply.sql.
DO $announcements_authority$
DECLARE storage_policy_allowed boolean; storage_setting text;
 storage_policy_grants jsonb; storage_grant_tables jsonb;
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
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('storage.objects'),'SELECT'),false)
 -- PG17 SHARE ROW EXCLUSIVE requires any of these ordinary table privileges.
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('storage.objects'),'MAINTAIN,UPDATE,DELETE,TRUNCATE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('storage.buckets'),'SELECT'),false)
 -- FOR SHARE also requires UPDATE on at least one bucket column.
 OR NOT coalesce(has_any_column_privilege('postgres',to_regclass('storage.buckets'),'UPDATE'),false)
 OR coalesce(row_security_active(to_regclass('storage.objects')),true)
 OR coalesce(row_security_active(to_regclass('storage.buckets')),true) THEN
  RAISE EXCEPTION 'PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501';
 END IF;

 SELECT pg_has_role('postgres',c.relowner,'USAGE') INTO storage_policy_allowed
  FROM pg_catalog.pg_class c WHERE c.oid=to_regclass('storage.objects');
 IF storage_policy_allowed IS NOT TRUE THEN
  storage_policy_allowed:=false;
  BEGIN
   -- Supautils supports exact table-policy delegation without inheriting the
   -- Storage owner. An arbitrary custom-GUC placeholder is not this registered,
   -- SIGHUP-only provider setting and does not establish policy authority.
   SELECT s.setting INTO storage_setting FROM pg_catalog.pg_settings s
    WHERE s.name='supautils.policy_grants' AND s.context='sighup' AND s.vartype='string';
   IF FOUND THEN
    storage_policy_grants:=storage_setting::jsonb;
    IF jsonb_typeof(storage_policy_grants)='object' THEN
     IF NOT EXISTS(SELECT 1 FROM jsonb_each(storage_policy_grants) g WHERE jsonb_typeof(g.value)<>'array') THEN
      IF NOT EXISTS(SELECT 1 FROM jsonb_each(storage_policy_grants) g
       CROSS JOIN LATERAL jsonb_array_elements(g.value) t WHERE jsonb_typeof(t.value)<>'string') THEN
       storage_grant_tables:=storage_policy_grants->current_user::text;
       IF jsonb_typeof(storage_grant_tables)='array' THEN
        -- Resolve table names as identifiers, never as numeric regclass OIDs.
        SELECT coalesce(bool_or(pg_catalog.to_regclass((SELECT string_agg(pg_catalog.quote_ident(p.part),'.' ORDER BY p.ordinal)
          FROM unnest(pg_catalog.parse_ident(t.value,true)) WITH ORDINALITY p(part,ordinal)))=to_regclass('storage.objects')),false)
         INTO storage_policy_allowed FROM jsonb_array_elements_text(storage_grant_tables) t(value);
       END IF;
      END IF;
     END IF;
    END IF;
   END IF;
  EXCEPTION WHEN OTHERS THEN
   storage_policy_allowed:=false;
  END;
 END IF;
 IF storage_policy_allowed IS NOT TRUE THEN
  RAISE EXCEPTION 'PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501';
 END IF;
END;
$announcements_authority$;
DO $announcements_guard$
DECLARE guard_snapshot jsonb; observed_state text;
BEGIN
 SELECT result INTO guard_snapshot FROM (
WITH baseline AS (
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
FROM baseline b CROSS JOIN installed i
 ) q;
 observed_state:=CASE WHEN guard_snapshot->>'baseline'='233e70ef68e580e698738efaab9c2bf7032fc511358912d8aef9df2f4e3d5c9f' AND (guard_snapshot->>'absent')::boolean AND NOT (guard_snapshot->>'namespace_occupied')::boolean THEN 'before' WHEN guard_snapshot->>'baseline'='233e70ef68e580e698738efaab9c2bf7032fc511358912d8aef9df2f4e3d5c9f' AND guard_snapshot->>'installed'='f5312f27117b9b347264ce7847c0f807465c82ac865e39c3df9e360d9942d08c' THEN 'after' ELSE 'unknown' END;
 IF observed_state IS DISTINCT FROM 'after' THEN
  RAISE EXCEPTION 'PROFILE_ANNOUNCEMENTS_RELEASE_STATE_MISMATCH' USING ERRCODE='55000';
 END IF;
END;
$announcements_guard$;
WITH observation AS (
WITH baseline AS (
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
FROM baseline b CROSS JOIN installed i
), evaluation AS (SELECT result, CASE WHEN result->>'baseline'='233e70ef68e580e698738efaab9c2bf7032fc511358912d8aef9df2f4e3d5c9f' AND (result->>'absent')::boolean AND NOT (result->>'namespace_occupied')::boolean THEN 'before' WHEN result->>'baseline'='233e70ef68e580e698738efaab9c2bf7032fc511358912d8aef9df2f4e3d5c9f' AND result->>'installed'='f5312f27117b9b347264ce7847c0f807465c82ac865e39c3df9e360d9942d08c' THEN 'after' ELSE 'unknown' END AS state FROM observation)
SELECT jsonb_build_object('format','selqiro-profile-announcements-release-v1',
 'run_nonce','__RUN_NONCE__','stage','apply','state',state,
 'recognized',state IN ('before','after'),'announcements_verified',state='after',
 'media_policy_verified',state='after','read_only',false,
 'baseline_sha256','233e70ef68e580e698738efaab9c2bf7032fc511358912d8aef9df2f4e3d5c9f',
 'installed_sha256',CASE WHEN (result->>'absent')::boolean THEN NULL ELSE result->>'installed' END) AS result
FROM evaluation;
ROLLBACK;
