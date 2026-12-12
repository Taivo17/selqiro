-- One guarded transaction. A lost acknowledgement permits readback only.
BEGIN ISOLATION LEVEL READ COMMITTED;
SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL statement_timeout='20s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='25s';
DO $following_authority$
BEGIN
 IF current_user<>'postgres' OR current_setting('server_version_num')::integer<>170006
 OR NOT coalesce(has_schema_privilege('postgres','auth','USAGE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('auth.users'),'SELECT'),false)
 OR NOT coalesce(has_any_column_privilege('postgres',to_regclass('auth.users'),'UPDATE'),false)
 OR coalesce(row_security_active(to_regclass('auth.users')),true)
 OR NOT coalesce(has_schema_privilege('postgres','account_lifecycle_private','USAGE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('account_lifecycle_private.account_states'),'SELECT'),false)
 OR NOT coalesce(has_any_column_privilege('postgres',to_regclass('account_lifecycle_private.account_states'),'UPDATE'),false)
 OR coalesce(row_security_active(to_regclass('account_lifecycle_private.account_states')),true) THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501';
 END IF;
END;
$following_authority$;
DO $following_lock$ BEGIN PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-profile-following-release-v1',0)); END $following_lock$;
LOCK TABLE public.store_follows IN ACCESS EXCLUSIVE MODE;
DO $following_guard$
DECLARE guard_snapshot jsonb; observed_state text;
BEGIN
 SELECT result INTO guard_snapshot FROM (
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
 ) q;
 observed_state:=CASE WHEN guard_snapshot->>'baseline'='61d50450e9ec59e3c7529cd44481ec8aece6fdbd1ce64b47e906dd3f70e17b46' AND (guard_snapshot->>'absent')::boolean THEN 'before' WHEN guard_snapshot->>'baseline'='dec0dbd1c126098657cafa897df3778ad9207de14e575c3eaa397b46b20fe71c' AND guard_snapshot->>'installed'='10082dcacaca022875413d44db9914e42dfd4763e1e8019874ca30c66e6ba974' THEN 'after' ELSE 'unknown' END;
 IF observed_state IS DISTINCT FROM 'before' THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_RELEASE_STATE_MISMATCH' USING ERRCODE='55000';
 END IF;
END;
$following_guard$;
-- Generated from the four reviewed small SQL modules. No user rows are copied.
-- New state is deliberately separate from untrusted legacy store_follows rows.
CREATE SCHEMA profile_following_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA profile_following_private FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE profile_following_private.pairs (
 follower_identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 target_identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 follower_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 target_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 is_following boolean NOT NULL,
 revision uuid NOT NULL,
 updated_at timestamptz NOT NULL,
 PRIMARY KEY (follower_identity_id,target_identity_id),
 CHECK (follower_identity_id<>target_identity_id),
 CHECK (follower_user_id<>target_user_id),
 CHECK (revision<>'00000000-0000-0000-0000-000000000000'::uuid),
 CHECK (isfinite(updated_at))
);
ALTER TABLE profile_following_private.pairs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE profile_following_private.pairs FROM PUBLIC,anon,authenticated,service_role;
-- False rows are revision tombstones. No legacy row is adopted or backfilled.

-- The context is locked before the pair state is read or changed. Shared locks on
-- both identities avoid actor-exclusive/target-shared opposite-follow deadlocks.
CREATE FUNCTION profile_following_private.lock_context(
 p_user uuid,p_identity uuid,p_target uuid) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $function$
DECLARE
 initial_target_owner uuid; initial_actor_business uuid; initial_target_business uuid;
 actor_identity public.identities%ROWTYPE; target_identity public.identities%ROWTYPE;
 actor_business public.business_accounts%ROWTYPE; target_business public.business_accounts%ROWTYPE;
 target_owner uuid; active_identity uuid; one_id uuid;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_READ_COMMITTED_REQUIRED' USING ERRCODE='22023'; END IF;
 IF p_user IS NULL OR auth.uid() IS DISTINCT FROM p_user OR auth.role() IS DISTINCT FROM 'authenticated' THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_AUTH_CHANGED' USING ERRCODE='42501'; END IF;
 IF p_identity IS NULL OR p_target IS NULL OR p_identity='00000000-0000-0000-0000-000000000000'::uuid
 OR p_target='00000000-0000-0000-0000-000000000000'::uuid THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT i.business_account_id INTO initial_actor_business FROM public.identities i WHERE i.id=p_identity;
 SELECT CASE WHEN i.type='private' THEN i.user_id WHEN i.type='business' THEN b.owner_user_id END,
  i.business_account_id INTO initial_target_owner,initial_target_business
 FROM public.identities i LEFT JOIN public.business_accounts b ON b.id=i.business_account_id WHERE i.id=p_target;
 -- Availability locks precede profile/identity/business locks, as in the
 -- accepted profile-location/account-lifecycle contracts. UUID order is global.
 FOR one_id IN SELECT DISTINCT x FROM unnest(ARRAY[p_user,initial_target_owner]) x WHERE x IS NOT NULL ORDER BY x LOOP
  PERFORM 1 FROM auth.users WHERE id=one_id FOR SHARE;
 END LOOP;
 FOR one_id IN SELECT DISTINCT x FROM unnest(ARRAY[p_user,initial_target_owner]) x WHERE x IS NOT NULL ORDER BY x LOOP
  PERFORM 1 FROM account_lifecycle_private.account_states WHERE account_user_id=one_id FOR SHARE;
 END LOOP;
 IF NOT account_lifecycle_private.account_is_available(p_user) THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 SELECT p.active_identity_id INTO active_identity FROM public.profiles p WHERE p.id=p_user FOR SHARE;
 IF NOT FOUND OR active_identity IS DISTINCT FROM p_identity THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_ACTOR_CHANGED' USING ERRCODE='42501'; END IF;
 FOR one_id IN SELECT DISTINCT x FROM unnest(ARRAY[p_identity,p_target]) x ORDER BY x LOOP
  PERFORM 1 FROM public.identities WHERE id=one_id FOR SHARE;
 END LOOP;
 SELECT * INTO actor_identity FROM public.identities WHERE id=p_identity;
 SELECT * INTO target_identity FROM public.identities WHERE id=p_target;
 IF actor_identity.id IS NULL OR actor_identity.status IS DISTINCT FROM 'active'
 OR actor_identity.business_account_id IS DISTINCT FROM initial_actor_business THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 -- Never acquire an unexpectedly changed business/account later out of order.
 IF target_identity.business_account_id IS DISTINCT FROM initial_target_business THEN RETURN NULL; END IF;
 FOR one_id IN SELECT DISTINCT x FROM unnest(ARRAY[initial_actor_business,initial_target_business]) x
  WHERE x IS NOT NULL ORDER BY x LOOP
  PERFORM 1 FROM public.business_accounts WHERE id=one_id FOR SHARE;
 END LOOP;
 IF actor_identity.type='private' THEN
  IF actor_identity.user_id IS DISTINCT FROM p_user OR actor_identity.business_account_id IS NOT NULL THEN
   RAISE EXCEPTION 'PROFILE_FOLLOW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 ELSIF actor_identity.type='business' THEN
  SELECT * INTO actor_business FROM public.business_accounts WHERE id=actor_identity.business_account_id;
  IF actor_business.id IS NULL OR actor_business.owner_user_id IS DISTINCT FROM p_user
  OR actor_business.status IS DISTINCT FROM 'active' THEN
   RAISE EXCEPTION 'PROFILE_FOLLOW_FORBIDDEN' USING ERRCODE='42501'; END IF;
  PERFORM 1 FROM public.business_members WHERE business_account_id=actor_business.id
   AND user_id=p_user AND status='active' FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'PROFILE_FOLLOW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 ELSE RAISE EXCEPTION 'PROFILE_FOLLOW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 IF target_identity.id IS NULL OR target_identity.status IS DISTINCT FROM 'active' THEN RETURN NULL; END IF;
 IF target_identity.type='private' THEN
  IF target_identity.business_account_id IS NOT NULL THEN RETURN NULL; END IF;
  target_owner:=target_identity.user_id;
 ELSIF target_identity.type='business' THEN
  SELECT * INTO target_business FROM public.business_accounts WHERE id=target_identity.business_account_id;
  IF target_business.id IS NULL OR target_business.status IS DISTINCT FROM 'active' THEN RETURN NULL; END IF;
  target_owner:=target_business.owner_user_id;
 ELSE RETURN NULL; END IF;
 IF target_owner IS NULL OR target_owner IS DISTINCT FROM initial_target_owner OR target_owner=p_user
 OR p_identity=p_target OR NOT account_lifecycle_private.account_is_available(target_owner) THEN RETURN NULL; END IF;
 -- A real public identity profile is necessary; created_by_user_id is not an owner.
 PERFORM 1 FROM public.identity_profiles WHERE identity_id=p_target FOR SHARE;
 IF NOT FOUND THEN RETURN NULL; END IF;
 -- Match provider-controls' existing content/identity -> account-block order.
 -- SHARE also excludes non-RPC INSERT/DELETE while the decision is committed.
 LOCK TABLE public.user_blocks IN SHARE MODE;
 IF EXISTS(SELECT 1 FROM public.user_blocks WHERE
  (blocker_id=p_user AND blocked_id=target_owner) OR (blocker_id=target_owner AND blocked_id=p_user)) THEN RETURN NULL; END IF;
 RETURN target_owner;
END;
$function$;
REVOKE ALL ON FUNCTION profile_following_private.lock_context(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION profile_following_private.snapshot(p_user uuid,p_identity uuid,p_target uuid,
 p_available boolean,p_following boolean,p_revision uuid,p_outcome text) RETURNS jsonb
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $function$
 SELECT jsonb_build_object('contract','profile-following-v2','actor_user_id',p_user,
  'actor_identity_id',p_identity,'target_identity_id',p_target,'available',p_available,
  'can_follow',p_available,'is_following',p_following,'revision',p_revision,'outcome',p_outcome);
$function$;
REVOKE ALL ON FUNCTION profile_following_private.snapshot(uuid,uuid,uuid,boolean,boolean,uuid,text)
 FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION public.get_my_profile_follow_v2(p_expected_user_id uuid,p_expected_identity_id uuid,
 p_target_identity_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET statement_timeout='5s' AS $function$
DECLARE active_identity uuid; actor_ok boolean; target_owner uuid;
 pair_follower uuid; pair_target uuid; pair_following boolean; pair_revision uuid;
BEGIN
 IF p_expected_user_id IS NULL OR auth.uid() IS DISTINCT FROM p_expected_user_id
 OR auth.role() IS DISTINCT FROM 'authenticated' THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_AUTH_CHANGED' USING ERRCODE='42501'; END IF;
 IF p_expected_identity_id IS NULL OR p_target_identity_id IS NULL
 OR p_expected_identity_id='00000000-0000-0000-0000-000000000000'::uuid
 OR p_target_identity_id='00000000-0000-0000-0000-000000000000'::uuid THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 -- One MVCC statement observes actor, public target, bilateral blocks and pair.
 -- Reads take no user_blocks table lock and cannot hold up block writers.
 SELECT p.active_identity_id,
  coalesce(a.status='active' AND account_lifecycle_private.account_is_available(p_expected_user_id)
   AND ((a.type='private' AND a.user_id=p_expected_user_id AND a.business_account_id IS NULL)
    OR (a.type='business' AND ab.owner_user_id=p_expected_user_id AND ab.status='active'
     AND EXISTS(SELECT 1 FROM public.business_members m WHERE m.business_account_id=ab.id
      AND m.user_id=p_expected_user_id AND m.status='active'))),false),
  CASE WHEN t.status='active' AND ip.identity_id IS NOT NULL AND t.id<>p_expected_identity_id
    AND ((t.type='private' AND t.business_account_id IS NULL) OR (t.type='business' AND tb.status='active'))
    AND canonical.owner_id IS NOT NULL AND canonical.owner_id<>p_expected_user_id
    AND account_lifecycle_private.account_is_available(canonical.owner_id)
    AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE
     (b.blocker_id=p_expected_user_id AND b.blocked_id=canonical.owner_id)
     OR (b.blocker_id=canonical.owner_id AND b.blocked_id=p_expected_user_id))
   THEN canonical.owner_id END,
  f.follower_user_id,f.target_user_id,f.is_following,f.revision
 INTO active_identity,actor_ok,target_owner,pair_follower,pair_target,pair_following,pair_revision
 FROM (SELECT 1) seed
 LEFT JOIN public.profiles p ON p.id=p_expected_user_id
 LEFT JOIN public.identities a ON a.id=p.active_identity_id
 LEFT JOIN public.business_accounts ab ON ab.id=a.business_account_id
 LEFT JOIN public.identities t ON t.id=p_target_identity_id
 LEFT JOIN public.business_accounts tb ON tb.id=t.business_account_id
 LEFT JOIN public.identity_profiles ip ON ip.identity_id=t.id
 LEFT JOIN LATERAL (SELECT CASE WHEN t.type='private' THEN t.user_id WHEN t.type='business' THEN tb.owner_user_id END owner_id) canonical ON true
 LEFT JOIN profile_following_private.pairs f ON f.follower_identity_id=p_expected_identity_id AND f.target_identity_id=p_target_identity_id;
 IF active_identity IS DISTINCT FROM p_expected_identity_id THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_ACTOR_CHANGED' USING ERRCODE='42501'; END IF;
 IF NOT actor_ok THEN RAISE EXCEPTION 'PROFILE_FOLLOW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 IF target_owner IS NULL THEN
  RETURN profile_following_private.snapshot(p_expected_user_id,p_expected_identity_id,p_target_identity_id,false,false,NULL,'unavailable'); END IF;
 RETURN profile_following_private.snapshot(p_expected_user_id,p_expected_identity_id,p_target_identity_id,true,
  coalesce(pair_following AND pair_follower=p_expected_user_id AND pair_target=target_owner,false),pair_revision,'current');
END;
$function$;
REVOKE ALL ON FUNCTION public.get_my_profile_follow_v2(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_my_profile_follow_v2(uuid,uuid,uuid) TO authenticated;

CREATE FUNCTION public.set_my_profile_follow_v2(p_expected_user_id uuid,p_expected_identity_id uuid,
 p_target_identity_id uuid,p_is_following boolean,p_expected_revision uuid,p_next_revision uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='5s' AS $function$
DECLARE target_owner uuid; pair profile_following_private.pairs%ROWTYPE; actual boolean; outcome text;
BEGIN
 IF p_is_following IS NULL OR p_next_revision IS NULL
 OR p_next_revision='00000000-0000-0000-0000-000000000000'::uuid
 OR p_expected_revision='00000000-0000-0000-0000-000000000000'::uuid
 OR p_next_revision=p_expected_revision THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 target_owner:=profile_following_private.lock_context(p_expected_user_id,p_expected_identity_id,p_target_identity_id);
 IF target_owner IS NULL THEN RAISE EXCEPTION 'PROFILE_FOLLOW_UNAVAILABLE' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-profile-follow-v2:'||p_expected_identity_id::text||':'||p_target_identity_id::text,0));
 SELECT * INTO pair FROM profile_following_private.pairs
  WHERE follower_identity_id=p_expected_identity_id AND target_identity_id=p_target_identity_id FOR UPDATE;
 actual:=coalesce(pair.is_following AND pair.follower_user_id=p_expected_user_id AND pair.target_user_id=target_owner,false);
 IF pair.revision=p_next_revision AND pair.is_following=p_is_following
 AND pair.follower_user_id=p_expected_user_id AND pair.target_user_id=target_owner THEN
  RETURN profile_following_private.snapshot(p_expected_user_id,p_expected_identity_id,p_target_identity_id,true,actual,pair.revision,'replayed'); END IF;
 IF pair.revision IS DISTINCT FROM p_expected_revision OR pair.revision=p_next_revision THEN
  RETURN profile_following_private.snapshot(p_expected_user_id,p_expected_identity_id,p_target_identity_id,true,actual,pair.revision,'conflict'); END IF;
 outcome:=CASE WHEN actual=p_is_following THEN 'unchanged' ELSE 'applied' END;
 INSERT INTO profile_following_private.pairs(follower_identity_id,target_identity_id,follower_user_id,target_user_id,is_following,revision,updated_at)
 VALUES(p_expected_identity_id,p_target_identity_id,p_expected_user_id,target_owner,p_is_following,p_next_revision,clock_timestamp())
 ON CONFLICT(follower_identity_id,target_identity_id) DO UPDATE SET follower_user_id=EXCLUDED.follower_user_id,
  target_user_id=EXCLUDED.target_user_id,is_following=EXCLUDED.is_following,revision=EXCLUDED.revision,updated_at=EXCLUDED.updated_at;
 RETURN profile_following_private.snapshot(p_expected_user_id,p_expected_identity_id,p_target_identity_id,true,p_is_following,p_next_revision,outcome);
END;
$function$;
REVOKE ALL ON FUNCTION public.set_my_profile_follow_v2(uuid,uuid,uuid,boolean,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.set_my_profile_follow_v2(uuid,uuid,uuid,boolean,uuid,uuid) TO authenticated;

-- Retire only the four observed legacy RPC signatures. Keep their definitions,
-- the legacy table, all rows/policies/indexes and admin definer readers intact.
REVOKE ALL ON FUNCTION public.get_identity_store_follow_status_v2(uuid,uuid),
 public.get_store_follow_state_identity(uuid,uuid),public.get_store_follow_state_identity(uuid),
 public.toggle_store_follow_identity(uuid) FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON TABLE public.store_follows FROM PUBLIC,anon,authenticated,service_role;
-- Table REVOKE does not remove independent column grants. The accepted snapshot
-- has none; close these exact observed columns defensively and verify no escape.
REVOKE ALL (id,follower_id,store_owner_id,created_at,follower_identity_id,store_identity_id)
 ON TABLE public.store_follows FROM PUBLIC,anon,authenticated,service_role;

DO $following_guard$
DECLARE guard_snapshot jsonb; observed_state text;
BEGIN
 SELECT result INTO guard_snapshot FROM (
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
 ) q;
 observed_state:=CASE WHEN guard_snapshot->>'baseline'='61d50450e9ec59e3c7529cd44481ec8aece6fdbd1ce64b47e906dd3f70e17b46' AND (guard_snapshot->>'absent')::boolean THEN 'before' WHEN guard_snapshot->>'baseline'='dec0dbd1c126098657cafa897df3778ad9207de14e575c3eaa397b46b20fe71c' AND guard_snapshot->>'installed'='10082dcacaca022875413d44db9914e42dfd4763e1e8019874ca30c66e6ba974' THEN 'after' ELSE 'unknown' END;
 IF observed_state IS DISTINCT FROM 'after' THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_RELEASE_STATE_MISMATCH' USING ERRCODE='55000';
 END IF;
END;
$following_guard$;
NOTIFY pgrst,'reload schema';
COMMIT;

-- Receipt exists only after COMMIT; the Mac runner still requires independent verify.sql.
BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;
SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL statement_timeout='20s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='25s';
DO $following_authority$
BEGIN
 IF current_user<>'postgres' OR current_setting('server_version_num')::integer<>170006
 OR NOT coalesce(has_schema_privilege('postgres','auth','USAGE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('auth.users'),'SELECT'),false)
 OR NOT coalesce(has_any_column_privilege('postgres',to_regclass('auth.users'),'UPDATE'),false)
 OR coalesce(row_security_active(to_regclass('auth.users')),true)
 OR NOT coalesce(has_schema_privilege('postgres','account_lifecycle_private','USAGE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('account_lifecycle_private.account_states'),'SELECT'),false)
 OR NOT coalesce(has_any_column_privilege('postgres',to_regclass('account_lifecycle_private.account_states'),'UPDATE'),false)
 OR coalesce(row_security_active(to_regclass('account_lifecycle_private.account_states')),true) THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501';
 END IF;
END;
$following_authority$;
DO $following_guard$
DECLARE guard_snapshot jsonb; observed_state text;
BEGIN
 SELECT result INTO guard_snapshot FROM (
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
 ) q;
 observed_state:=CASE WHEN guard_snapshot->>'baseline'='61d50450e9ec59e3c7529cd44481ec8aece6fdbd1ce64b47e906dd3f70e17b46' AND (guard_snapshot->>'absent')::boolean THEN 'before' WHEN guard_snapshot->>'baseline'='dec0dbd1c126098657cafa897df3778ad9207de14e575c3eaa397b46b20fe71c' AND guard_snapshot->>'installed'='10082dcacaca022875413d44db9914e42dfd4763e1e8019874ca30c66e6ba974' THEN 'after' ELSE 'unknown' END;
 IF observed_state IS DISTINCT FROM 'after' THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_RELEASE_STATE_MISMATCH' USING ERRCODE='55000';
 END IF;
END;
$following_guard$;
WITH observation AS (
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
), evaluation AS (SELECT result, CASE WHEN result->>'baseline'='61d50450e9ec59e3c7529cd44481ec8aece6fdbd1ce64b47e906dd3f70e17b46' AND (result->>'absent')::boolean THEN 'before' WHEN result->>'baseline'='dec0dbd1c126098657cafa897df3778ad9207de14e575c3eaa397b46b20fe71c' AND result->>'installed'='10082dcacaca022875413d44db9914e42dfd4763e1e8019874ca30c66e6ba974' THEN 'after' ELSE 'unknown' END AS state FROM observation)
SELECT jsonb_build_object('format','selqiro-profile-following-release-v1',
 'run_nonce','__RUN_NONCE__','stage','apply','state',state,
 'recognized',state IN ('before','after'),'following_verified',state='after',
 'legacy_closed',state='after','read_only',false,
 'baseline_sha256','61d50450e9ec59e3c7529cd44481ec8aece6fdbd1ce64b47e906dd3f70e17b46',
 'installed_sha256',CASE WHEN (result->>'absent')::boolean THEN NULL ELSE result->>'installed' END) AS result
FROM evaluation;
ROLLBACK;
