BEGIN ISOLATION LEVEL READ COMMITTED;
SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL statement_timeout='25s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='30s';
-- The existing project administrator executes one additive database release.
-- No role, administrator membership, Storage policy, bucket or object changes.
DO $advertising_review_authority$
BEGIN
 IF current_user<>'postgres' OR current_setting('server_version_num')::integer<>170006
  OR NOT has_database_privilege(current_user,current_database(),'CREATE')
  OR NOT coalesce(has_schema_privilege(current_user,to_regnamespace('public'),'CREATE'),false)
  OR NOT EXISTS(SELECT 1 FROM pg_proc WHERE oid=to_regprocedure('advertising_drafts_private.valid_fields(text)')
   AND pg_get_userbyid(proowner)=current_user AND prokind='f') THEN
  RAISE EXCEPTION 'ADVERTISING_REVIEW_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501';
 END IF;
END;
$advertising_review_authority$;
DO $advertising_review_lock$ BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-drafts-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-review-v1',0));
END; $advertising_review_lock$;
DO $advertising_review_guard$ DECLARE observed text; BEGIN
 SELECT digest INTO observed FROM (
WITH catalog AS (
WITH drafts AS (
-- Exact retained dependencies and the entire additive private draft surface.
WITH dependencies AS (
-- Metadata and the one existing private bucket only.
-- No users, profiles, draft text, destinations or Storage objects are read.
WITH wanted(signature) AS (VALUES
 ('auth.role()'),
 ('profile_location_private.lock_owner(uuid,uuid)'),
 ('profile_location_private.require_account(uuid)'),
 ('profile_location_private.valid_location(jsonb)')
), required_columns(relation,name) AS (VALUES
 ('auth.users','id'),('auth.users','created_at'),('auth.users','deleted_at'),('auth.users','banned_until'),
 ('account_lifecycle_private.account_states','account_user_id'),
 ('account_lifecycle_private.account_states','state'),('account_lifecycle_private.account_states','revision'),
 ('public.profiles','id'),('public.profiles','active_identity_id'),
 ('public.identities','id'),('public.identities','type'),('public.identities','status'),
 ('public.identities','user_id'),('public.identities','business_account_id'),
 ('public.business_accounts','id'),('public.business_accounts','owner_user_id'),('public.business_accounts','status'),
 ('public.business_members','business_account_id'),('public.business_members','user_id'),('public.business_members','status'),
 ('storage.objects','bucket_id'),('storage.objects','name'),('storage.buckets','id'),
 ('storage.buckets','public'),('storage.buckets','file_size_limit'),('storage.buckets','allowed_mime_types')
), canonical_relations AS (
 SELECT c.* FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname='discovery_private' AND c.relname IN ('countries','centers')
)
SELECT jsonb_build_object(
 'functions',(SELECT jsonb_agg(jsonb_build_object('signature',w.signature,
  'owner',pg_get_userbyid(p.proowner),
  'definition_sha256',CASE WHEN p.prokind='f' THEN encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex') END,
  'private_acl',CASE WHEN w.signature<>'auth.role()' THEN
   (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
    FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a) END,
  'private_api_execute',CASE WHEN w.signature<>'auth.role()' THEN
   (SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
    ORDER BY r.rolname) FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role')) END)
  ORDER BY w.signature COLLATE "C") FROM wanted w LEFT JOIN pg_proc p ON p.oid=to_regprocedure(w.signature)),
 'columns',(SELECT jsonb_agg(jsonb_build_object('relation',w.relation,'name',w.name,
  'type',format_type(a.atttypid,a.atttypmod)) ORDER BY w.relation COLLATE "C",w.name COLLATE "C")
  FROM required_columns w LEFT JOIN pg_attribute a ON a.attrelid=to_regclass(w.relation)
   AND a.attname=w.name AND a.attnum>0 AND NOT a.attisdropped),
 'unexpected_overloads',(SELECT coalesce(jsonb_agg(n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')'
  ORDER BY n.nspname COLLATE "C",p.proname COLLATE "C",oidvectortypes(p.proargtypes) COLLATE "C"),'[]'::jsonb)
  FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE EXISTS(SELECT 1 FROM wanted w WHERE split_part(w.signature,'(',1)=n.nspname||'.'||p.proname)
   AND NOT EXISTS(SELECT 1 FROM wanted w WHERE p.oid=to_regprocedure(w.signature))),
 'canonical_relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,
  'owner',pg_get_userbyid(relowner),'rls',relrowsecurity,'force_rls',relforcerowsecurity,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'privilege',a.privilege_type,'grantable',a.is_grantable)
   ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault('r',relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',format_type(a.atttypid,a.atttypmod),
    'not_null',a.attnotnull,'default',pg_get_expr(d.adbin,d.adrelid),'acl',a.attacl::text) ORDER BY a.attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
   WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),
    'validated',convalidated,'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname)
   FROM pg_constraint WHERE conrelid=c.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
    ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=c.oid),
  'policies',(SELECT count(*) FROM pg_policy WHERE polrelid=c.oid),
  'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,
    'schema',has_schema_privilege(r.oid,c.relnamespace,'USAGE,CREATE'),
    'table',has_table_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN'),
    'columns',has_any_column_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,REFERENCES')) ORDER BY r.rolname)
   FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role')))
  ORDER BY relname),'[]'::jsonb) FROM canonical_relations c),
 'private_bucket',(SELECT jsonb_build_object('id',id,'public',public,'file_size_limit',file_size_limit,
  'allowed_mime_types',(SELECT jsonb_agg(m ORDER BY m COLLATE "C") FROM unnest(allowed_mime_types) m))
  FROM storage.buckets WHERE id='listing-publication-private'),
 'storage_rls',(SELECT jsonb_build_object('rls',relrowsecurity,'force_rls',relforcerowsecurity)
  FROM pg_class WHERE oid=to_regclass('storage.objects')),
 'browser_roles',(SELECT jsonb_agg(jsonb_build_object('name',rolname,'superuser',rolsuper,'bypass_rls',rolbypassrls)
  ORDER BY rolname) FROM pg_roles WHERE rolname IN ('anon','authenticated'))
) AS result
), advertising AS (
-- Entire additive namespace, matching public RPC names and Storage policy.
-- Empty means exact absence; any unexpected overload, ACL, policy or object drifts.
WITH ns AS (SELECT * FROM pg_namespace WHERE nspname='advertising_drafts_private'),
 funcs AS (SELECT p.*,n.nspname,l.lanname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN pg_language l ON l.oid=p.prolang WHERE n.nspname='advertising_drafts_private' OR
  (n.nspname='public' AND p.proname LIKE '%advertising_draft%')),
 rels AS (SELECT c.* FROM pg_class c JOIN ns ON ns.oid=c.relnamespace WHERE c.relkind IN ('r','p','v','m','S','f'))
SELECT jsonb_build_object(
 'schema',(SELECT jsonb_build_object('owner',pg_get_userbyid(nspowner),'acl',
  (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
  'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a)) FROM ns),
 'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',oid::regprocedure::text,'owner',pg_get_userbyid(proowner),
  'kind',prokind::text,'language',lanname,'definer',prosecdef,'volatility',provolatile::text,
  'strict',proisstrict,'parallel',proparallel::text,'leakproof',proleakproof,
  'definition_sha256',CASE WHEN prokind IN ('f','p') THEN encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex') END,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(proacl,acldefault('f',proowner))) a)) ORDER BY oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs),
 'relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,'owner',pg_get_userbyid(relowner),
  'rls',relrowsecurity,'force_rls',relforcerowsecurity,'options',reloptions,
  'view',CASE WHEN relkind IN ('v','m') THEN pg_get_viewdef(r.oid,true) END,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault(CASE WHEN relkind='S' THEN 'S'::"char" ELSE 'r'::"char" END,relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',attname,'type',format_type(atttypid,atttypmod),'not_null',attnotnull,
   'identity',attidentity::text,'generated',attgenerated::text,'acl',attacl::text,
   'default',pg_get_expr(d.adbin,d.adrelid)) ORDER BY attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid=r.oid AND attnum>0 AND NOT attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),'validated',convalidated,
   'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname) FROM pg_constraint WHERE conrelid=r.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
   ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=r.oid),
  'policies',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',polname,'permissive',polpermissive,'command',polcmd::text,
   'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END COLLATE "C") FROM unnest(polroles) x),
   'qual',pg_get_expr(polqual,polrelid),'check',pg_get_expr(polwithcheck,polrelid)) ORDER BY polname),'[]'::jsonb)
   FROM pg_policy WHERE polrelid=r.oid),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',tgname,'enabled',tgenabled::text,
   'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(oid),'UTF8')),'hex')) ORDER BY tgname),'[]'::jsonb)
   FROM pg_trigger WHERE tgrelid=r.oid AND NOT tgisinternal),
  'rules',(SELECT coalesce(jsonb_agg(pg_get_ruledef(oid) ORDER BY rulename),'[]'::jsonb) FROM pg_rewrite WHERE ev_class=r.oid))
   ORDER BY relname),'[]'::jsonb) FROM rels r),
 'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',rolname,
  'private_schema',coalesce(has_schema_privilege(oid,(SELECT oid FROM ns),'USAGE,CREATE'),false),
  'tables',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',r.relname,
   'table',CASE WHEN r.relkind<>'S' THEN has_table_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN')
    ELSE has_sequence_privilege(roles.oid,r.oid,'USAGE,SELECT,UPDATE') END,
   'columns',CASE WHEN r.relkind<>'S' THEN has_any_column_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,REFERENCES') ELSE false END)
   ORDER BY r.relname),'[]'::jsonb) FROM rels r),
  'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',f.oid::regprocedure::text,
   'execute',has_function_privilege(roles.oid,f.oid,'EXECUTE')) ORDER BY f.oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs f)) ORDER BY rolname)
  FROM pg_roles roles WHERE rolname IN ('anon','authenticated','service_role')),
 'storage_policy',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',p.polname,
  'permissive',p.polpermissive,'command',p.polcmd::text,
  'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END COLLATE "C") FROM unnest(p.polroles) x),
  'qual',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY n.nspname,c.relname,p.polname),'[]'::jsonb)
  FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE p.polname LIKE 'advertising_drafts_%'),
 'outside_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,'enabled',t.tgenabled::text,
  'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY n.nspname,c.relname,t.tgname),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE NOT t.tgisinternal AND n.nspname<>'advertising_drafts_private'
   AND (t.tgname LIKE '%advertising_draft%' OR t.tgfoid IN (SELECT oid FROM funcs))),
 'extra_types',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',t.typname,'kind',t.typtype::text,
  'base',format_type(t.typbasetype,t.typtypmod),'default',t.typdefault) ORDER BY t.typname),'[]'::jsonb)
  FROM pg_type t JOIN ns ON ns.oid=t.typnamespace WHERE t.typrelid=0 AND t.typelem=0),
 'default_acls',(SELECT coalesce(jsonb_agg(jsonb_build_object('owner',pg_get_userbyid(d.defaclrole),
  'kind',d.defaclobjtype::text,'acl',d.defaclacl::text) ORDER BY pg_get_userbyid(d.defaclrole),d.defaclobjtype),'[]'::jsonb)
  FROM pg_default_acl d JOIN ns ON ns.oid=d.defaclnamespace),
 'extra_objects',jsonb_build_object(
  'operators',(SELECT count(*) FROM pg_operator o JOIN ns ON ns.oid=o.oprnamespace),
  'operator_classes',(SELECT count(*) FROM pg_opclass o JOIN ns ON ns.oid=o.opcnamespace),
  'operator_families',(SELECT count(*) FROM pg_opfamily o JOIN ns ON ns.oid=o.opfnamespace),
  'collations',(SELECT count(*) FROM pg_collation o JOIN ns ON ns.oid=o.collnamespace),
  'conversions',(SELECT count(*) FROM pg_conversion o JOIN ns ON ns.oid=o.connamespace),
  'text_search',(SELECT count(*) FROM pg_ts_config o JOIN ns ON ns.oid=o.cfgnamespace)+
   (SELECT count(*) FROM pg_ts_dict o JOIN ns ON ns.oid=o.dictnamespace)+
   (SELECT count(*) FROM pg_ts_parser o JOIN ns ON ns.oid=o.prsnamespace)+
   (SELECT count(*) FROM pg_ts_template o JOIN ns ON ns.oid=o.tmplnamespace))
) AS result
) SELECT jsonb_build_object('dependencies',dependencies.result,'advertising',advertising.result) AS result FROM dependencies,advertising
), administrator AS (
WITH columns(name) AS (VALUES ('is_active'),('user_id'))
SELECT jsonb_agg(jsonb_build_object('relation','public.admin_users','name',c.name,'type',format_type(a.atttypid,a.atttypmod)) ORDER BY c.name COLLATE "C") AS result
 FROM columns c LEFT JOIN pg_attribute a ON a.attrelid=to_regclass('public.admin_users') AND a.attname=c.name AND a.attnum>0 AND NOT a.attisdropped
), review AS (
-- Entire additive namespace, matching public RPC names and Storage policy.
-- Empty means exact absence; any unexpected overload, ACL, policy or object drifts.
WITH ns AS (SELECT * FROM pg_namespace WHERE nspname='advertising_review_private'),
 funcs AS (SELECT p.*,n.nspname,l.lanname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN pg_language l ON l.oid=p.prolang WHERE n.nspname='advertising_review_private' OR
  (n.nspname='public' AND p.proname LIKE '%advertising_review%')),
 rels AS (SELECT c.* FROM pg_class c JOIN ns ON ns.oid=c.relnamespace WHERE c.relkind IN ('r','p','v','m','S','f'))
SELECT jsonb_build_object(
 'schema',(SELECT jsonb_build_object('owner',pg_get_userbyid(nspowner),'acl',
  (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
  'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a)) FROM ns),
 'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',oid::regprocedure::text,'owner',pg_get_userbyid(proowner),
  'kind',prokind::text,'language',lanname,'definer',prosecdef,'volatility',provolatile::text,
  'strict',proisstrict,'parallel',proparallel::text,'leakproof',proleakproof,
  'definition_sha256',CASE WHEN prokind IN ('f','p') THEN encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex') END,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(proacl,acldefault('f',proowner))) a)) ORDER BY oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs),
 'relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,'owner',pg_get_userbyid(relowner),
  'rls',relrowsecurity,'force_rls',relforcerowsecurity,'options',reloptions,
  'view',CASE WHEN relkind IN ('v','m') THEN pg_get_viewdef(r.oid,true) END,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault(CASE WHEN relkind='S' THEN 'S'::"char" ELSE 'r'::"char" END,relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',attname,'type',format_type(atttypid,atttypmod),'not_null',attnotnull,
   'identity',attidentity::text,'generated',attgenerated::text,'acl',attacl::text,
   'default',pg_get_expr(d.adbin,d.adrelid)) ORDER BY attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid=r.oid AND attnum>0 AND NOT attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),'validated',convalidated,
   'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname) FROM pg_constraint WHERE conrelid=r.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
   ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=r.oid),
  'policies',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',polname,'permissive',polpermissive,'command',polcmd::text,
   'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END COLLATE "C") FROM unnest(polroles) x),
   'qual',pg_get_expr(polqual,polrelid),'check',pg_get_expr(polwithcheck,polrelid)) ORDER BY polname),'[]'::jsonb)
   FROM pg_policy WHERE polrelid=r.oid),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',tgname,'enabled',tgenabled::text,
   'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(oid),'UTF8')),'hex')) ORDER BY tgname),'[]'::jsonb)
   FROM pg_trigger WHERE tgrelid=r.oid AND NOT tgisinternal),
  'rules',(SELECT coalesce(jsonb_agg(pg_get_ruledef(oid) ORDER BY rulename),'[]'::jsonb) FROM pg_rewrite WHERE ev_class=r.oid))
   ORDER BY relname),'[]'::jsonb) FROM rels r),
 'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',rolname,
  'private_schema',coalesce(has_schema_privilege(oid,(SELECT oid FROM ns),'USAGE,CREATE'),false),
  'tables',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',r.relname,
   'table',CASE WHEN r.relkind<>'S' THEN has_table_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN')
    ELSE has_sequence_privilege(roles.oid,r.oid,'USAGE,SELECT,UPDATE') END,
   'columns',CASE WHEN r.relkind<>'S' THEN has_any_column_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,REFERENCES') ELSE false END)
   ORDER BY r.relname),'[]'::jsonb) FROM rels r),
  'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',f.oid::regprocedure::text,
   'execute',has_function_privilege(roles.oid,f.oid,'EXECUTE')) ORDER BY f.oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs f)) ORDER BY rolname)
  FROM pg_roles roles WHERE rolname IN ('anon','authenticated','service_role')),
 'storage_policy',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',p.polname,
  'permissive',p.polpermissive,'command',p.polcmd::text,
  'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END COLLATE "C") FROM unnest(p.polroles) x),
  'qual',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY n.nspname,c.relname,p.polname),'[]'::jsonb)
  FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE p.polname LIKE 'advertising_review_%'),
 'outside_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,'enabled',t.tgenabled::text,
  'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY n.nspname,c.relname,t.tgname),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE NOT t.tgisinternal AND n.nspname<>'advertising_review_private'
   AND (t.tgname LIKE '%advertising_review%' OR t.tgfoid IN (SELECT oid FROM funcs))),
 'extra_types',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',t.typname,'kind',t.typtype::text,
  'base',format_type(t.typbasetype,t.typtypmod),'default',t.typdefault) ORDER BY t.typname),'[]'::jsonb)
  FROM pg_type t JOIN ns ON ns.oid=t.typnamespace WHERE t.typrelid=0 AND t.typelem=0),
 'default_acls',(SELECT coalesce(jsonb_agg(jsonb_build_object('owner',pg_get_userbyid(d.defaclrole),
  'kind',d.defaclobjtype::text,'acl',d.defaclacl::text) ORDER BY pg_get_userbyid(d.defaclrole),d.defaclobjtype),'[]'::jsonb)
  FROM pg_default_acl d JOIN ns ON ns.oid=d.defaclnamespace),
 'extra_objects',jsonb_build_object(
  'operators',(SELECT count(*) FROM pg_operator o JOIN ns ON ns.oid=o.oprnamespace),
  'operator_classes',(SELECT count(*) FROM pg_opclass o JOIN ns ON ns.oid=o.opcnamespace),
  'operator_families',(SELECT count(*) FROM pg_opfamily o JOIN ns ON ns.oid=o.opfnamespace),
  'collations',(SELECT count(*) FROM pg_collation o JOIN ns ON ns.oid=o.collnamespace),
  'conversions',(SELECT count(*) FROM pg_conversion o JOIN ns ON ns.oid=o.connamespace),
  'text_search',(SELECT count(*) FROM pg_ts_config o JOIN ns ON ns.oid=o.cfgnamespace)+
   (SELECT count(*) FROM pg_ts_dict o JOIN ns ON ns.oid=o.dictnamespace)+
   (SELECT count(*) FROM pg_ts_parser o JOIN ns ON ns.oid=o.prsnamespace)+
   (SELECT count(*) FROM pg_ts_template o JOIN ns ON ns.oid=o.tmplnamespace))
) AS result
) SELECT jsonb_build_object('drafts',(SELECT result FROM drafts),'administrator',(SELECT result FROM administrator),'review',(SELECT result FROM review)) AS result
) SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') AS digest FROM catalog
) q;
 IF observed IS DISTINCT FROM '6d11d8c1ebe0e4d13efaaa7879f2dd39438c81d577cee5d8c6a4d68ecb0d2822' THEN RAISE EXCEPTION 'ADVERTISING_REVIEW_BASELINE_CHANGED' USING ERRCODE='55000'; END IF;
END; $advertising_review_guard$;
-- Manual content review only. A review has no public delivery, price, Energy,
-- destination-fetch or external safety-check authority.
CREATE SCHEMA advertising_review_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA advertising_review_private FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE advertising_review_private.reviews (
 id uuid PRIMARY KEY,
 version uuid NOT NULL,
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 draft_revision uuid NOT NULL,
 draft_id uuid NOT NULL,
 content_revision uuid NOT NULL,
 photo_id uuid NOT NULL,
 snapshot_sha256 text NOT NULL CHECK(snapshot_sha256 ~ '^[0-9a-f]{64}$'),
 status text NOT NULL CHECK(status IN ('pending','needs_changes','approved')),
 submitted_at bigint NOT NULL CHECK(submitted_at BETWEEN 0 AND 8640000000000000),
 decided_at bigint CHECK(decided_at BETWEEN submitted_at AND 8640000000000000),
 reason text CHECK(advertising_drafts_private.utf16_length(reason) BETWEEN 10 AND 1000),
 decided_by uuid,
 UNIQUE(user_id,identity_id,draft_revision),
 CHECK((status='pending' AND decided_at IS NULL AND reason IS NULL AND decided_by IS NULL)
  OR (status IN ('needs_changes','approved') AND decided_at IS NOT NULL AND reason IS NOT NULL AND decided_by IS NOT NULL))
);
CREATE INDEX advertising_review_owner ON advertising_review_private.reviews(user_id,identity_id,submitted_at DESC,id DESC);
CREATE INDEX advertising_review_queue ON advertising_review_private.reviews(submitted_at,id) WHERE status='pending';
-- Operation hashes bind a request id to the verified actor and exact command.
-- No duplicate copy of the creative or its private media is retained here.
CREATE TABLE advertising_review_private.commands (
 request_id uuid PRIMARY KEY,
 actor_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 kind text NOT NULL CHECK(kind IN ('submit','decide')),
 review_id uuid NOT NULL REFERENCES advertising_review_private.reviews(id) ON DELETE CASCADE,
 command_sha256 text NOT NULL CHECK(command_sha256 ~ '^[0-9a-f]{64}$'),
 created_at bigint NOT NULL CHECK(created_at BETWEEN 0 AND 8640000000000000)
);
CREATE INDEX advertising_review_command_budget ON advertising_review_private.commands(actor_user_id,created_at);
ALTER TABLE advertising_review_private.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE advertising_review_private.commands ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE advertising_review_private.reviews,advertising_review_private.commands FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION advertising_review_private.require_admin(p_user uuid,p_identity uuid) RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE active_id uuid;
BEGIN
 PERFORM advertising_drafts_private.require_service();
 IF NOT advertising_drafts_private.valid_id(p_user) OR NOT advertising_drafts_private.valid_id(p_identity) THEN
  RAISE EXCEPTION 'AD_REVIEW_INVALID' USING ERRCODE='22023'; END IF;
 PERFORM profile_location_private.require_account(p_user);
 -- Shared locks retain account/profile/identity membership during a decision.
 -- Two administrators can review each other's ads without exclusive identity
 -- locks forming a cycle. Owner switches and revocations still wait or win first.
 SELECT active_identity_id INTO active_id FROM public.profiles WHERE id=p_user FOR SHARE;
 IF active_id IS DISTINCT FROM p_identity THEN RAISE EXCEPTION 'PROFILE_EDITOR_ACTOR_CHANGED' USING ERRCODE='42501'; END IF;
 PERFORM advertising_review_private.lock_subject(p_user,p_identity);
 PERFORM 1 FROM public.admin_users WHERE user_id=p_user AND is_active FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'AD_REVIEW_FORBIDDEN' USING ERRCODE='42501'; END IF;
END;
$fn$;
-- Same accepted owner semantics as draft editing, without requiring the owner
-- to keep this profile selected while an administrator reviews the submission.
CREATE FUNCTION advertising_review_private.owner_available(p_user uuid,p_identity uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT EXISTS(SELECT 1 FROM auth.users u JOIN account_lifecycle_private.account_states s ON s.account_user_id=u.id
  JOIN public.identities i ON i.id=p_identity
  WHERE u.id=p_user AND u.deleted_at IS NULL AND (u.banned_until IS NULL OR u.banned_until<=statement_timestamp())
   AND (u.created_at IS NULL OR isfinite(u.created_at)) AND s.state='active' AND s.revision>0 AND i.status='active'
   AND ((i.type='private' AND i.user_id=p_user AND i.business_account_id IS NULL)
    OR (i.type='business' AND EXISTS(SELECT 1 FROM public.business_accounts b JOIN public.business_members m ON m.business_account_id=b.id
     WHERE b.id=i.business_account_id AND b.owner_user_id=p_user AND b.status='active' AND m.user_id=p_user AND m.status='active'))));
$fn$;
CREATE FUNCTION advertising_review_private.lock_subject(p_user uuid,p_identity uuid) RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE i public.identities%ROWTYPE;
BEGIN
 PERFORM profile_location_private.require_account(p_user);
 SELECT * INTO i FROM public.identities WHERE id=p_identity FOR SHARE;
 IF i.type='business' THEN
  PERFORM 1 FROM public.business_accounts WHERE id=i.business_account_id FOR SHARE;
  PERFORM 1 FROM public.business_members WHERE business_account_id=i.business_account_id AND user_id=p_user FOR SHARE;
 END IF;
 IF NOT advertising_review_private.owner_available(p_user,p_identity) THEN
  RAISE EXCEPTION 'AD_REVIEW_FORBIDDEN' USING ERRCODE='42501'; END IF;
END;
$fn$;
CREATE FUNCTION advertising_review_private.snapshot(p_draft advertising_drafts_private.drafts) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT encode(sha256(convert_to(jsonb_build_object('revision',p_draft.revision,'draftId',p_draft.draft_id,
  'contentRevision',p_draft.content_revision,'fields',p_draft.fields,'location',p_draft.location,
  'photo',(SELECT advertising_drafts_private.photo_json(a) FROM advertising_drafts_private.assets a
   WHERE a.id=p_draft.photo_id AND a.user_id=p_draft.user_id AND a.identity_id=p_draft.identity_id
    AND a.draft_id=p_draft.draft_id AND a.status='ready' AND a.cleanup_claim_id IS NULL AND a.deleted_at IS NULL))::text,'UTF8')),'hex');
$fn$;
CREATE FUNCTION advertising_review_private.is_current(r advertising_review_private.reviews) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT EXISTS(SELECT 1 FROM advertising_drafts_private.drafts d JOIN advertising_drafts_private.assets a ON a.id=d.photo_id
  WHERE d.user_id=r.user_id AND d.identity_id=r.identity_id AND d.revision=r.draft_revision AND d.draft_id=r.draft_id
   AND d.content_revision=r.content_revision AND d.photo_id=r.photo_id AND a.status='ready'
   AND a.cleanup_claim_id IS NULL AND a.deleted_at IS NULL AND advertising_review_private.snapshot(d)=r.snapshot_sha256);
$fn$;
CREATE FUNCTION advertising_review_private.projection(r advertising_review_private.reviews) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT CASE WHEN r.id IS NULL THEN NULL ELSE jsonb_build_object('id',r.id,'version',r.version,
  'draftRevision',r.draft_revision,'draftId',r.draft_id,'contentRevision',r.content_revision,
  'status',CASE WHEN advertising_review_private.is_current(r) THEN r.status ELSE 'stale' END,
  'submittedAt',r.submitted_at,'decidedAt',r.decided_at,'reason',r.reason,'linkCheck','not_configured','publishable',false) END;
$fn$;
CREATE FUNCTION advertising_review_private.valid_complete(d advertising_drafts_private.drafts) RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v jsonb; f jsonb; format_value text; host text; raw_url text;
BEGIN
 IF d.draft_id IS NULL OR d.photo_id IS NULL OR NOT advertising_drafts_private.valid_fields(d.fields) THEN RETURN false; END IF;
 v:=d.fields::jsonb; f:=v->'fields'; format_value:=coalesce(v->'presentation'->>'format','card');
 IF btrim(f->>'advertiserName')='' OR btrim(f->>'headline')='' OR (format_value='card' AND btrim(f->>'description')='')
  OR f->>'countryCode'='' OR f->>'surface'='' OR (f->>'scope'='local' AND (f->>'centerId'='' OR d.location IS NULL)) THEN RETURN false; END IF;
 -- Additional conservative syntax check. The HTTP boundary validates the URL
 -- with the shared browser/server normalizer. Neither check fetches a website.
 raw_url:=btrim(f->>'destinationUrl');
 IF raw_url !~* '^https://' OR raw_url ~ '[[:space:][:cntrl:]\\]' THEN RETURN false; END IF;
 host:=lower(regexp_replace(regexp_replace(substring(raw_url FROM 9),'[/?#].*$',''),':443$',''));
 IF host='' OR char_length(host)>253 OR host !~ '^[^./:@?#[:space:][:cntrl:]]+(\.[^./:@?#[:space:][:cntrl:]]+)+$' OR host ~ '\.[0-9]+$'
  OR host ~ '(^|\.)(localhost|local|internal|lan|home|test|invalid|onion|arpa)$'
  OR host ~ '(^|\.)-|-(\.|$)|\.\.' OR host ~ '[@:]' THEN RETURN false; END IF;
 RETURN EXISTS(SELECT 1 FROM advertising_drafts_private.assets a WHERE a.id=d.photo_id AND a.user_id=d.user_id
  AND a.identity_id=d.identity_id AND a.draft_id=d.draft_id AND a.status='ready' AND a.cleanup_claim_id IS NULL AND a.deleted_at IS NULL);
END;
$fn$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA advertising_review_private FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION public.get_my_advertising_review_v1(p_actor_user_id uuid,p_identity_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE d advertising_drafts_private.drafts%ROWTYPE; r advertising_review_private.reviews%ROWTYPE;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 SELECT * INTO d FROM advertising_drafts_private.drafts WHERE user_id=p_actor_user_id AND identity_id=p_identity_id;
 SELECT * INTO r FROM advertising_review_private.reviews WHERE user_id=p_actor_user_id AND identity_id=p_identity_id AND draft_id=d.draft_id
  ORDER BY (draft_revision=d.revision) DESC,submitted_at DESC,id DESC LIMIT 1;
 RETURN jsonb_build_object('review',advertising_review_private.projection(r),'currentRevision',d.revision);
END;
$fn$;
CREATE FUNCTION public.submit_my_advertising_review_v1(p_actor_user_id uuid,p_identity_id uuid,
 p_expected_revision uuid,p_draft_id uuid,p_content_revision uuid,p_request_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE d advertising_drafts_private.drafts%ROWTYPE; r advertising_review_private.reviews%ROWTYPE;
 c advertising_review_private.commands%ROWTYPE; command_hash text; now_value bigint; outcome_value text:='applied';
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 IF NOT advertising_drafts_private.valid_id(p_expected_revision) OR NOT advertising_drafts_private.valid_id(p_draft_id)
  OR NOT advertising_drafts_private.valid_id(p_content_revision) OR NOT advertising_drafts_private.valid_id(p_request_id) THEN
  RAISE EXCEPTION 'AD_REVIEW_INVALID' USING ERRCODE='22023'; END IF;
 command_hash:=encode(sha256(convert_to(jsonb_build_object('revision',p_expected_revision,'draftId',p_draft_id,
  'contentRevision',p_content_revision)::text,'UTF8')),'hex');
 PERFORM pg_advisory_xact_lock(hashtextextended('advertising-review-command:'||p_request_id::text,0));
 SELECT * INTO c FROM advertising_review_private.commands WHERE request_id=p_request_id;
 IF FOUND THEN
  IF c.kind<>'submit' OR c.actor_user_id<>p_actor_user_id OR c.identity_id<>p_identity_id OR c.command_sha256<>command_hash THEN
   RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
  SELECT * INTO r FROM advertising_review_private.reviews WHERE id=c.review_id;
  RETURN jsonb_build_object('outcome','replayed','review',advertising_review_private.projection(r));
 END IF;
 SELECT * INTO d FROM advertising_drafts_private.drafts WHERE user_id=p_actor_user_id AND identity_id=p_identity_id FOR UPDATE;
 IF d.revision IS DISTINCT FROM p_expected_revision OR d.draft_id IS DISTINCT FROM p_draft_id OR d.content_revision IS DISTINCT FROM p_content_revision THEN
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
 IF NOT advertising_review_private.valid_complete(d) THEN RAISE EXCEPTION 'AD_REVIEW_INCOMPLETE' USING ERRCODE='22023'; END IF;
 now_value:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
 IF (SELECT count(*) FROM advertising_review_private.commands WHERE actor_user_id=p_actor_user_id AND kind='submit' AND created_at>now_value-86400000)>=100 THEN
  RAISE EXCEPTION 'AD_REVIEW_LIMIT' USING ERRCODE='54000'; END IF;
 SELECT * INTO r FROM advertising_review_private.reviews WHERE user_id=p_actor_user_id AND identity_id=p_identity_id AND draft_revision=p_expected_revision;
 IF FOUND THEN outcome_value:='existing';
 ELSE
  INSERT INTO advertising_review_private.reviews(id,version,user_id,identity_id,draft_revision,draft_id,content_revision,photo_id,snapshot_sha256,status,submitted_at)
   VALUES(p_request_id,p_request_id,p_actor_user_id,p_identity_id,p_expected_revision,p_draft_id,p_content_revision,d.photo_id,
    advertising_review_private.snapshot(d),'pending',now_value) RETURNING * INTO r;
 END IF;
 INSERT INTO advertising_review_private.commands(request_id,actor_user_id,identity_id,kind,review_id,command_sha256,created_at)
  VALUES(p_request_id,p_actor_user_id,p_identity_id,'submit',r.id,command_hash,now_value);
 RETURN jsonb_build_object('outcome',outcome_value,'review',advertising_review_private.projection(r));
END;
$fn$;
REVOKE ALL ON FUNCTION public.get_my_advertising_review_v1(uuid,uuid),public.submit_my_advertising_review_v1(uuid,uuid,uuid,uuid,uuid,uuid)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_my_advertising_review_v1(uuid,uuid),public.submit_my_advertising_review_v1(uuid,uuid,uuid,uuid,uuid,uuid) TO service_role;

CREATE FUNCTION public.get_advertising_review_queue_v1(p_actor_user_id uuid,p_identity_id uuid,p_after_submitted_at bigint,p_after_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE items jsonb:='[]'::jsonb; cursor_value jsonb; row_value record; n integer:=0;
BEGIN
 PERFORM advertising_review_private.require_admin(p_actor_user_id,p_identity_id);
 IF (p_after_submitted_at IS NULL)<>(p_after_id IS NULL) OR (p_after_id IS NOT NULL AND
  (NOT advertising_drafts_private.valid_id(p_after_id) OR p_after_submitted_at NOT BETWEEN 0 AND 8640000000000000)) THEN
  RAISE EXCEPTION 'AD_REVIEW_INVALID' USING ERRCODE='22023'; END IF;
 FOR row_value IN SELECT r,d.fields FROM advertising_review_private.reviews r
  JOIN advertising_drafts_private.drafts d ON d.user_id=r.user_id AND d.identity_id=r.identity_id AND d.revision=r.draft_revision
  WHERE r.status='pending' AND (p_after_id IS NULL OR (r.submitted_at,r.id)>(p_after_submitted_at,p_after_id))
   AND advertising_review_private.owner_available(r.user_id,r.identity_id) AND advertising_review_private.is_current(r)
  ORDER BY r.submitted_at,r.id LIMIT 21 LOOP
  n:=n+1; IF n>20 THEN EXIT; END IF;
  items:=items||jsonb_build_array(jsonb_build_object('review',advertising_review_private.projection(row_value.r),
   'identityId',(row_value.r).identity_id,'advertiserName',row_value.fields::jsonb->'fields'->>'advertiserName',
   'countryCode',row_value.fields::jsonb->'fields'->>'countryCode','surface',row_value.fields::jsonb->'fields'->>'surface',
   'scope',row_value.fields::jsonb->'fields'->>'scope'));
  cursor_value:=jsonb_build_object('submittedAt',(row_value.r).submitted_at,'id',(row_value.r).id);
 END LOOP;
 RETURN jsonb_build_object('items',items,'nextCursor',CASE WHEN n>20 THEN cursor_value ELSE NULL END);
END;
$fn$;
CREATE FUNCTION advertising_review_private.lock_review(p_id uuid) RETURNS advertising_review_private.reviews
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE;
BEGIN
 IF NOT advertising_drafts_private.valid_id(p_id) THEN RAISE EXCEPTION 'AD_REVIEW_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO r FROM advertising_review_private.reviews WHERE id=p_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'AD_REVIEW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 PERFORM advertising_review_private.lock_subject(r.user_id,r.identity_id);
 -- All mutations take the draft lock before the review lock. A concurrent
 -- owner save cannot replace any bytes while an administrator decides.
 PERFORM 1 FROM advertising_drafts_private.drafts WHERE user_id=r.user_id AND identity_id=r.identity_id FOR SHARE;
 SELECT * INTO r FROM advertising_review_private.reviews WHERE id=p_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'AD_REVIEW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 RETURN r;
END;
$fn$;
CREATE FUNCTION public.get_advertising_review_detail_v1(p_actor_user_id uuid,p_identity_id uuid,p_review_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE; d advertising_drafts_private.drafts%ROWTYPE;
BEGIN
 PERFORM advertising_review_private.require_admin(p_actor_user_id,p_identity_id);
 r:=advertising_review_private.lock_review(p_review_id);
 IF advertising_review_private.is_current(r) THEN
  SELECT * INTO d FROM advertising_drafts_private.drafts WHERE user_id=r.user_id AND identity_id=r.identity_id;
 END IF;
 RETURN jsonb_build_object('review',advertising_review_private.projection(r),'record',advertising_drafts_private.record_json(d),'identityId',r.identity_id);
END;
$fn$;
CREATE FUNCTION public.get_advertising_review_photo_v1(p_actor_user_id uuid,p_identity_id uuid,p_review_id uuid,p_expected_version uuid,p_photo_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE; a advertising_drafts_private.assets%ROWTYPE;
BEGIN
 PERFORM advertising_review_private.require_admin(p_actor_user_id,p_identity_id);
 IF NOT advertising_drafts_private.valid_id(p_expected_version) OR NOT advertising_drafts_private.valid_id(p_photo_id) THEN
  RAISE EXCEPTION 'AD_REVIEW_INVALID' USING ERRCODE='22023'; END IF;
 r:=advertising_review_private.lock_review(p_review_id);
 IF r.version<>p_expected_version OR r.photo_id<>p_photo_id OR NOT advertising_review_private.is_current(r) THEN
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
 SELECT * INTO a FROM advertising_drafts_private.assets WHERE id=r.photo_id AND user_id=r.user_id AND identity_id=r.identity_id
  AND draft_id=r.draft_id AND status='ready' AND cleanup_claim_id IS NULL AND deleted_at IS NULL FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'AD_REVIEW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 RETURN jsonb_build_object('reviewId',r.id,'version',r.version,'identityId',r.identity_id,'photo',advertising_drafts_private.photo_json(a),'objectPath',a.object_path);
END;
$fn$;
REVOKE ALL ON FUNCTION advertising_review_private.lock_review(uuid) FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.get_advertising_review_queue_v1(uuid,uuid,bigint,uuid),public.get_advertising_review_detail_v1(uuid,uuid,uuid),
 public.get_advertising_review_photo_v1(uuid,uuid,uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_advertising_review_queue_v1(uuid,uuid,bigint,uuid),public.get_advertising_review_detail_v1(uuid,uuid,uuid),
 public.get_advertising_review_photo_v1(uuid,uuid,uuid,uuid,uuid) TO service_role;

CREATE FUNCTION public.decide_advertising_review_v1(p_actor_user_id uuid,p_identity_id uuid,p_review_id uuid,
 p_expected_version uuid,p_decision text,p_reason text,p_request_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE; c advertising_review_private.commands%ROWTYPE;
 command_hash text; now_value bigint;
BEGIN
 PERFORM advertising_review_private.require_admin(p_actor_user_id,p_identity_id);
 IF NOT advertising_drafts_private.valid_id(p_review_id) OR NOT advertising_drafts_private.valid_id(p_expected_version)
  OR NOT advertising_drafts_private.valid_id(p_request_id) OR p_expected_version=p_request_id OR p_decision IS NULL
  OR p_decision NOT IN ('approved','needs_changes') OR p_reason IS NULL OR p_reason<>btrim(p_reason,E' \t\r\n\f\v'||U&'\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF')
  OR advertising_drafts_private.utf16_length(p_reason) NOT BETWEEN 10 AND 1000
  OR regexp_replace(p_reason,E'[\t\r\n]','','g') ~ '[[:cntrl:]]' THEN
  RAISE EXCEPTION 'AD_REVIEW_INVALID' USING ERRCODE='22023'; END IF;
 command_hash:=encode(sha256(convert_to(jsonb_build_object('reviewId',p_review_id,'expectedVersion',p_expected_version,
  'decision',p_decision,'reason',p_reason)::text,'UTF8')),'hex');
 PERFORM pg_advisory_xact_lock(hashtextextended('advertising-review-command:'||p_request_id::text,0));
 SELECT * INTO c FROM advertising_review_private.commands WHERE request_id=p_request_id;
 IF FOUND THEN
  IF c.kind<>'decide' OR c.actor_user_id<>p_actor_user_id OR c.identity_id<>p_identity_id
   OR c.review_id<>p_review_id OR c.command_sha256<>command_hash THEN
   RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
  r:=advertising_review_private.lock_review(p_review_id);
  RETURN jsonb_build_object('outcome','replayed','review',advertising_review_private.projection(r));
 END IF;
 r:=advertising_review_private.lock_review(p_review_id);
 IF r.version<>p_expected_version OR r.status<>'pending' OR NOT advertising_review_private.is_current(r) THEN
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
 now_value:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
 IF (SELECT count(*) FROM advertising_review_private.commands WHERE actor_user_id=p_actor_user_id AND kind='decide' AND created_at>now_value-86400000)>=1000 THEN
  RAISE EXCEPTION 'AD_REVIEW_LIMIT' USING ERRCODE='54000'; END IF;
 UPDATE advertising_review_private.reviews SET version=p_request_id,status=p_decision,reason=p_reason,
  decided_at=greatest(now_value,submitted_at),decided_by=p_actor_user_id WHERE id=p_review_id RETURNING * INTO r;
 INSERT INTO advertising_review_private.commands(request_id,actor_user_id,identity_id,kind,review_id,command_sha256,created_at)
  VALUES(p_request_id,p_actor_user_id,p_identity_id,'decide',p_review_id,command_hash,now_value);
 RETURN jsonb_build_object('outcome','applied','review',advertising_review_private.projection(r));
END;
$fn$;
REVOKE ALL ON FUNCTION public.decide_advertising_review_v1(uuid,uuid,uuid,uuid,text,text,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.decide_advertising_review_v1(uuid,uuid,uuid,uuid,text,text,uuid) TO service_role;
COMMENT ON FUNCTION public.decide_advertising_review_v1(uuid,uuid,uuid,uuid,text,text,uuid) IS
 'Active administrator manual content decision for the exact saved private draft. Never public, paid or an external destination safety verdict.';

DO $advertising_review_guard$ DECLARE observed text; BEGIN
 SELECT digest INTO observed FROM (
WITH catalog AS (
WITH drafts AS (
-- Exact retained dependencies and the entire additive private draft surface.
WITH dependencies AS (
-- Metadata and the one existing private bucket only.
-- No users, profiles, draft text, destinations or Storage objects are read.
WITH wanted(signature) AS (VALUES
 ('auth.role()'),
 ('profile_location_private.lock_owner(uuid,uuid)'),
 ('profile_location_private.require_account(uuid)'),
 ('profile_location_private.valid_location(jsonb)')
), required_columns(relation,name) AS (VALUES
 ('auth.users','id'),('auth.users','created_at'),('auth.users','deleted_at'),('auth.users','banned_until'),
 ('account_lifecycle_private.account_states','account_user_id'),
 ('account_lifecycle_private.account_states','state'),('account_lifecycle_private.account_states','revision'),
 ('public.profiles','id'),('public.profiles','active_identity_id'),
 ('public.identities','id'),('public.identities','type'),('public.identities','status'),
 ('public.identities','user_id'),('public.identities','business_account_id'),
 ('public.business_accounts','id'),('public.business_accounts','owner_user_id'),('public.business_accounts','status'),
 ('public.business_members','business_account_id'),('public.business_members','user_id'),('public.business_members','status'),
 ('storage.objects','bucket_id'),('storage.objects','name'),('storage.buckets','id'),
 ('storage.buckets','public'),('storage.buckets','file_size_limit'),('storage.buckets','allowed_mime_types')
), canonical_relations AS (
 SELECT c.* FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname='discovery_private' AND c.relname IN ('countries','centers')
)
SELECT jsonb_build_object(
 'functions',(SELECT jsonb_agg(jsonb_build_object('signature',w.signature,
  'owner',pg_get_userbyid(p.proowner),
  'definition_sha256',CASE WHEN p.prokind='f' THEN encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex') END,
  'private_acl',CASE WHEN w.signature<>'auth.role()' THEN
   (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
    FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a) END,
  'private_api_execute',CASE WHEN w.signature<>'auth.role()' THEN
   (SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
    ORDER BY r.rolname) FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role')) END)
  ORDER BY w.signature COLLATE "C") FROM wanted w LEFT JOIN pg_proc p ON p.oid=to_regprocedure(w.signature)),
 'columns',(SELECT jsonb_agg(jsonb_build_object('relation',w.relation,'name',w.name,
  'type',format_type(a.atttypid,a.atttypmod)) ORDER BY w.relation COLLATE "C",w.name COLLATE "C")
  FROM required_columns w LEFT JOIN pg_attribute a ON a.attrelid=to_regclass(w.relation)
   AND a.attname=w.name AND a.attnum>0 AND NOT a.attisdropped),
 'unexpected_overloads',(SELECT coalesce(jsonb_agg(n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')'
  ORDER BY n.nspname COLLATE "C",p.proname COLLATE "C",oidvectortypes(p.proargtypes) COLLATE "C"),'[]'::jsonb)
  FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE EXISTS(SELECT 1 FROM wanted w WHERE split_part(w.signature,'(',1)=n.nspname||'.'||p.proname)
   AND NOT EXISTS(SELECT 1 FROM wanted w WHERE p.oid=to_regprocedure(w.signature))),
 'canonical_relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,
  'owner',pg_get_userbyid(relowner),'rls',relrowsecurity,'force_rls',relforcerowsecurity,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'privilege',a.privilege_type,'grantable',a.is_grantable)
   ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault('r',relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',format_type(a.atttypid,a.atttypmod),
    'not_null',a.attnotnull,'default',pg_get_expr(d.adbin,d.adrelid),'acl',a.attacl::text) ORDER BY a.attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
   WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),
    'validated',convalidated,'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname)
   FROM pg_constraint WHERE conrelid=c.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
    ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=c.oid),
  'policies',(SELECT count(*) FROM pg_policy WHERE polrelid=c.oid),
  'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,
    'schema',has_schema_privilege(r.oid,c.relnamespace,'USAGE,CREATE'),
    'table',has_table_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN'),
    'columns',has_any_column_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,REFERENCES')) ORDER BY r.rolname)
   FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role')))
  ORDER BY relname),'[]'::jsonb) FROM canonical_relations c),
 'private_bucket',(SELECT jsonb_build_object('id',id,'public',public,'file_size_limit',file_size_limit,
  'allowed_mime_types',(SELECT jsonb_agg(m ORDER BY m COLLATE "C") FROM unnest(allowed_mime_types) m))
  FROM storage.buckets WHERE id='listing-publication-private'),
 'storage_rls',(SELECT jsonb_build_object('rls',relrowsecurity,'force_rls',relforcerowsecurity)
  FROM pg_class WHERE oid=to_regclass('storage.objects')),
 'browser_roles',(SELECT jsonb_agg(jsonb_build_object('name',rolname,'superuser',rolsuper,'bypass_rls',rolbypassrls)
  ORDER BY rolname) FROM pg_roles WHERE rolname IN ('anon','authenticated'))
) AS result
), advertising AS (
-- Entire additive namespace, matching public RPC names and Storage policy.
-- Empty means exact absence; any unexpected overload, ACL, policy or object drifts.
WITH ns AS (SELECT * FROM pg_namespace WHERE nspname='advertising_drafts_private'),
 funcs AS (SELECT p.*,n.nspname,l.lanname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN pg_language l ON l.oid=p.prolang WHERE n.nspname='advertising_drafts_private' OR
  (n.nspname='public' AND p.proname LIKE '%advertising_draft%')),
 rels AS (SELECT c.* FROM pg_class c JOIN ns ON ns.oid=c.relnamespace WHERE c.relkind IN ('r','p','v','m','S','f'))
SELECT jsonb_build_object(
 'schema',(SELECT jsonb_build_object('owner',pg_get_userbyid(nspowner),'acl',
  (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
  'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a)) FROM ns),
 'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',oid::regprocedure::text,'owner',pg_get_userbyid(proowner),
  'kind',prokind::text,'language',lanname,'definer',prosecdef,'volatility',provolatile::text,
  'strict',proisstrict,'parallel',proparallel::text,'leakproof',proleakproof,
  'definition_sha256',CASE WHEN prokind IN ('f','p') THEN encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex') END,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(proacl,acldefault('f',proowner))) a)) ORDER BY oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs),
 'relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,'owner',pg_get_userbyid(relowner),
  'rls',relrowsecurity,'force_rls',relforcerowsecurity,'options',reloptions,
  'view',CASE WHEN relkind IN ('v','m') THEN pg_get_viewdef(r.oid,true) END,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault(CASE WHEN relkind='S' THEN 'S'::"char" ELSE 'r'::"char" END,relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',attname,'type',format_type(atttypid,atttypmod),'not_null',attnotnull,
   'identity',attidentity::text,'generated',attgenerated::text,'acl',attacl::text,
   'default',pg_get_expr(d.adbin,d.adrelid)) ORDER BY attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid=r.oid AND attnum>0 AND NOT attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),'validated',convalidated,
   'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname) FROM pg_constraint WHERE conrelid=r.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
   ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=r.oid),
  'policies',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',polname,'permissive',polpermissive,'command',polcmd::text,
   'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END COLLATE "C") FROM unnest(polroles) x),
   'qual',pg_get_expr(polqual,polrelid),'check',pg_get_expr(polwithcheck,polrelid)) ORDER BY polname),'[]'::jsonb)
   FROM pg_policy WHERE polrelid=r.oid),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',tgname,'enabled',tgenabled::text,
   'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(oid),'UTF8')),'hex')) ORDER BY tgname),'[]'::jsonb)
   FROM pg_trigger WHERE tgrelid=r.oid AND NOT tgisinternal),
  'rules',(SELECT coalesce(jsonb_agg(pg_get_ruledef(oid) ORDER BY rulename),'[]'::jsonb) FROM pg_rewrite WHERE ev_class=r.oid))
   ORDER BY relname),'[]'::jsonb) FROM rels r),
 'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',rolname,
  'private_schema',coalesce(has_schema_privilege(oid,(SELECT oid FROM ns),'USAGE,CREATE'),false),
  'tables',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',r.relname,
   'table',CASE WHEN r.relkind<>'S' THEN has_table_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN')
    ELSE has_sequence_privilege(roles.oid,r.oid,'USAGE,SELECT,UPDATE') END,
   'columns',CASE WHEN r.relkind<>'S' THEN has_any_column_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,REFERENCES') ELSE false END)
   ORDER BY r.relname),'[]'::jsonb) FROM rels r),
  'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',f.oid::regprocedure::text,
   'execute',has_function_privilege(roles.oid,f.oid,'EXECUTE')) ORDER BY f.oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs f)) ORDER BY rolname)
  FROM pg_roles roles WHERE rolname IN ('anon','authenticated','service_role')),
 'storage_policy',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',p.polname,
  'permissive',p.polpermissive,'command',p.polcmd::text,
  'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END COLLATE "C") FROM unnest(p.polroles) x),
  'qual',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY n.nspname,c.relname,p.polname),'[]'::jsonb)
  FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE p.polname LIKE 'advertising_drafts_%'),
 'outside_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,'enabled',t.tgenabled::text,
  'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY n.nspname,c.relname,t.tgname),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE NOT t.tgisinternal AND n.nspname<>'advertising_drafts_private'
   AND (t.tgname LIKE '%advertising_draft%' OR t.tgfoid IN (SELECT oid FROM funcs))),
 'extra_types',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',t.typname,'kind',t.typtype::text,
  'base',format_type(t.typbasetype,t.typtypmod),'default',t.typdefault) ORDER BY t.typname),'[]'::jsonb)
  FROM pg_type t JOIN ns ON ns.oid=t.typnamespace WHERE t.typrelid=0 AND t.typelem=0),
 'default_acls',(SELECT coalesce(jsonb_agg(jsonb_build_object('owner',pg_get_userbyid(d.defaclrole),
  'kind',d.defaclobjtype::text,'acl',d.defaclacl::text) ORDER BY pg_get_userbyid(d.defaclrole),d.defaclobjtype),'[]'::jsonb)
  FROM pg_default_acl d JOIN ns ON ns.oid=d.defaclnamespace),
 'extra_objects',jsonb_build_object(
  'operators',(SELECT count(*) FROM pg_operator o JOIN ns ON ns.oid=o.oprnamespace),
  'operator_classes',(SELECT count(*) FROM pg_opclass o JOIN ns ON ns.oid=o.opcnamespace),
  'operator_families',(SELECT count(*) FROM pg_opfamily o JOIN ns ON ns.oid=o.opfnamespace),
  'collations',(SELECT count(*) FROM pg_collation o JOIN ns ON ns.oid=o.collnamespace),
  'conversions',(SELECT count(*) FROM pg_conversion o JOIN ns ON ns.oid=o.connamespace),
  'text_search',(SELECT count(*) FROM pg_ts_config o JOIN ns ON ns.oid=o.cfgnamespace)+
   (SELECT count(*) FROM pg_ts_dict o JOIN ns ON ns.oid=o.dictnamespace)+
   (SELECT count(*) FROM pg_ts_parser o JOIN ns ON ns.oid=o.prsnamespace)+
   (SELECT count(*) FROM pg_ts_template o JOIN ns ON ns.oid=o.tmplnamespace))
) AS result
) SELECT jsonb_build_object('dependencies',dependencies.result,'advertising',advertising.result) AS result FROM dependencies,advertising
), administrator AS (
WITH columns(name) AS (VALUES ('is_active'),('user_id'))
SELECT jsonb_agg(jsonb_build_object('relation','public.admin_users','name',c.name,'type',format_type(a.atttypid,a.atttypmod)) ORDER BY c.name COLLATE "C") AS result
 FROM columns c LEFT JOIN pg_attribute a ON a.attrelid=to_regclass('public.admin_users') AND a.attname=c.name AND a.attnum>0 AND NOT a.attisdropped
), review AS (
-- Entire additive namespace, matching public RPC names and Storage policy.
-- Empty means exact absence; any unexpected overload, ACL, policy or object drifts.
WITH ns AS (SELECT * FROM pg_namespace WHERE nspname='advertising_review_private'),
 funcs AS (SELECT p.*,n.nspname,l.lanname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN pg_language l ON l.oid=p.prolang WHERE n.nspname='advertising_review_private' OR
  (n.nspname='public' AND p.proname LIKE '%advertising_review%')),
 rels AS (SELECT c.* FROM pg_class c JOIN ns ON ns.oid=c.relnamespace WHERE c.relkind IN ('r','p','v','m','S','f'))
SELECT jsonb_build_object(
 'schema',(SELECT jsonb_build_object('owner',pg_get_userbyid(nspowner),'acl',
  (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
  'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a)) FROM ns),
 'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',oid::regprocedure::text,'owner',pg_get_userbyid(proowner),
  'kind',prokind::text,'language',lanname,'definer',prosecdef,'volatility',provolatile::text,
  'strict',proisstrict,'parallel',proparallel::text,'leakproof',proleakproof,
  'definition_sha256',CASE WHEN prokind IN ('f','p') THEN encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex') END,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(proacl,acldefault('f',proowner))) a)) ORDER BY oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs),
 'relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,'owner',pg_get_userbyid(relowner),
  'rls',relrowsecurity,'force_rls',relforcerowsecurity,'options',reloptions,
  'view',CASE WHEN relkind IN ('v','m') THEN pg_get_viewdef(r.oid,true) END,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault(CASE WHEN relkind='S' THEN 'S'::"char" ELSE 'r'::"char" END,relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',attname,'type',format_type(atttypid,atttypmod),'not_null',attnotnull,
   'identity',attidentity::text,'generated',attgenerated::text,'acl',attacl::text,
   'default',pg_get_expr(d.adbin,d.adrelid)) ORDER BY attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid=r.oid AND attnum>0 AND NOT attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),'validated',convalidated,
   'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname) FROM pg_constraint WHERE conrelid=r.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
   ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=r.oid),
  'policies',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',polname,'permissive',polpermissive,'command',polcmd::text,
   'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END COLLATE "C") FROM unnest(polroles) x),
   'qual',pg_get_expr(polqual,polrelid),'check',pg_get_expr(polwithcheck,polrelid)) ORDER BY polname),'[]'::jsonb)
   FROM pg_policy WHERE polrelid=r.oid),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',tgname,'enabled',tgenabled::text,
   'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(oid),'UTF8')),'hex')) ORDER BY tgname),'[]'::jsonb)
   FROM pg_trigger WHERE tgrelid=r.oid AND NOT tgisinternal),
  'rules',(SELECT coalesce(jsonb_agg(pg_get_ruledef(oid) ORDER BY rulename),'[]'::jsonb) FROM pg_rewrite WHERE ev_class=r.oid))
   ORDER BY relname),'[]'::jsonb) FROM rels r),
 'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',rolname,
  'private_schema',coalesce(has_schema_privilege(oid,(SELECT oid FROM ns),'USAGE,CREATE'),false),
  'tables',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',r.relname,
   'table',CASE WHEN r.relkind<>'S' THEN has_table_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN')
    ELSE has_sequence_privilege(roles.oid,r.oid,'USAGE,SELECT,UPDATE') END,
   'columns',CASE WHEN r.relkind<>'S' THEN has_any_column_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,REFERENCES') ELSE false END)
   ORDER BY r.relname),'[]'::jsonb) FROM rels r),
  'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',f.oid::regprocedure::text,
   'execute',has_function_privilege(roles.oid,f.oid,'EXECUTE')) ORDER BY f.oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs f)) ORDER BY rolname)
  FROM pg_roles roles WHERE rolname IN ('anon','authenticated','service_role')),
 'storage_policy',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',p.polname,
  'permissive',p.polpermissive,'command',p.polcmd::text,
  'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END COLLATE "C") FROM unnest(p.polroles) x),
  'qual',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY n.nspname,c.relname,p.polname),'[]'::jsonb)
  FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE p.polname LIKE 'advertising_review_%'),
 'outside_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,'enabled',t.tgenabled::text,
  'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY n.nspname,c.relname,t.tgname),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE NOT t.tgisinternal AND n.nspname<>'advertising_review_private'
   AND (t.tgname LIKE '%advertising_review%' OR t.tgfoid IN (SELECT oid FROM funcs))),
 'extra_types',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',t.typname,'kind',t.typtype::text,
  'base',format_type(t.typbasetype,t.typtypmod),'default',t.typdefault) ORDER BY t.typname),'[]'::jsonb)
  FROM pg_type t JOIN ns ON ns.oid=t.typnamespace WHERE t.typrelid=0 AND t.typelem=0),
 'default_acls',(SELECT coalesce(jsonb_agg(jsonb_build_object('owner',pg_get_userbyid(d.defaclrole),
  'kind',d.defaclobjtype::text,'acl',d.defaclacl::text) ORDER BY pg_get_userbyid(d.defaclrole),d.defaclobjtype),'[]'::jsonb)
  FROM pg_default_acl d JOIN ns ON ns.oid=d.defaclnamespace),
 'extra_objects',jsonb_build_object(
  'operators',(SELECT count(*) FROM pg_operator o JOIN ns ON ns.oid=o.oprnamespace),
  'operator_classes',(SELECT count(*) FROM pg_opclass o JOIN ns ON ns.oid=o.opcnamespace),
  'operator_families',(SELECT count(*) FROM pg_opfamily o JOIN ns ON ns.oid=o.opfnamespace),
  'collations',(SELECT count(*) FROM pg_collation o JOIN ns ON ns.oid=o.collnamespace),
  'conversions',(SELECT count(*) FROM pg_conversion o JOIN ns ON ns.oid=o.connamespace),
  'text_search',(SELECT count(*) FROM pg_ts_config o JOIN ns ON ns.oid=o.cfgnamespace)+
   (SELECT count(*) FROM pg_ts_dict o JOIN ns ON ns.oid=o.dictnamespace)+
   (SELECT count(*) FROM pg_ts_parser o JOIN ns ON ns.oid=o.prsnamespace)+
   (SELECT count(*) FROM pg_ts_template o JOIN ns ON ns.oid=o.tmplnamespace))
) AS result
) SELECT jsonb_build_object('drafts',(SELECT result FROM drafts),'administrator',(SELECT result FROM administrator),'review',(SELECT result FROM review)) AS result
) SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') AS digest FROM catalog
) q;
 IF observed IS DISTINCT FROM 'd060a6752f8aa9073229e964389be468d7923de1f50fcbda4eb15865c86e62b5' THEN RAISE EXCEPTION 'ADVERTISING_REVIEW_VERIFICATION_FAILED' USING ERRCODE='55000'; END IF;
END; $advertising_review_guard$;
COMMIT;

-- ACK only after commit; the installer performs an independent catalog readback.
BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;
SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL statement_timeout='25s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='30s';
-- The existing project administrator executes one additive database release.
-- No role, administrator membership, Storage policy, bucket or object changes.
DO $advertising_review_authority$
BEGIN
 IF current_user<>'postgres' OR current_setting('server_version_num')::integer<>170006
  OR NOT has_database_privilege(current_user,current_database(),'CREATE')
  OR NOT coalesce(has_schema_privilege(current_user,to_regnamespace('public'),'CREATE'),false)
  OR NOT EXISTS(SELECT 1 FROM pg_proc WHERE oid=to_regprocedure('advertising_drafts_private.valid_fields(text)')
   AND pg_get_userbyid(proowner)=current_user AND prokind='f') THEN
  RAISE EXCEPTION 'ADVERTISING_REVIEW_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501';
 END IF;
END;
$advertising_review_authority$;
DO $advertising_review_guard$ DECLARE observed text; BEGIN
 SELECT digest INTO observed FROM (
WITH catalog AS (
WITH drafts AS (
-- Exact retained dependencies and the entire additive private draft surface.
WITH dependencies AS (
-- Metadata and the one existing private bucket only.
-- No users, profiles, draft text, destinations or Storage objects are read.
WITH wanted(signature) AS (VALUES
 ('auth.role()'),
 ('profile_location_private.lock_owner(uuid,uuid)'),
 ('profile_location_private.require_account(uuid)'),
 ('profile_location_private.valid_location(jsonb)')
), required_columns(relation,name) AS (VALUES
 ('auth.users','id'),('auth.users','created_at'),('auth.users','deleted_at'),('auth.users','banned_until'),
 ('account_lifecycle_private.account_states','account_user_id'),
 ('account_lifecycle_private.account_states','state'),('account_lifecycle_private.account_states','revision'),
 ('public.profiles','id'),('public.profiles','active_identity_id'),
 ('public.identities','id'),('public.identities','type'),('public.identities','status'),
 ('public.identities','user_id'),('public.identities','business_account_id'),
 ('public.business_accounts','id'),('public.business_accounts','owner_user_id'),('public.business_accounts','status'),
 ('public.business_members','business_account_id'),('public.business_members','user_id'),('public.business_members','status'),
 ('storage.objects','bucket_id'),('storage.objects','name'),('storage.buckets','id'),
 ('storage.buckets','public'),('storage.buckets','file_size_limit'),('storage.buckets','allowed_mime_types')
), canonical_relations AS (
 SELECT c.* FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname='discovery_private' AND c.relname IN ('countries','centers')
)
SELECT jsonb_build_object(
 'functions',(SELECT jsonb_agg(jsonb_build_object('signature',w.signature,
  'owner',pg_get_userbyid(p.proowner),
  'definition_sha256',CASE WHEN p.prokind='f' THEN encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex') END,
  'private_acl',CASE WHEN w.signature<>'auth.role()' THEN
   (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
    FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a) END,
  'private_api_execute',CASE WHEN w.signature<>'auth.role()' THEN
   (SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
    ORDER BY r.rolname) FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role')) END)
  ORDER BY w.signature COLLATE "C") FROM wanted w LEFT JOIN pg_proc p ON p.oid=to_regprocedure(w.signature)),
 'columns',(SELECT jsonb_agg(jsonb_build_object('relation',w.relation,'name',w.name,
  'type',format_type(a.atttypid,a.atttypmod)) ORDER BY w.relation COLLATE "C",w.name COLLATE "C")
  FROM required_columns w LEFT JOIN pg_attribute a ON a.attrelid=to_regclass(w.relation)
   AND a.attname=w.name AND a.attnum>0 AND NOT a.attisdropped),
 'unexpected_overloads',(SELECT coalesce(jsonb_agg(n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')'
  ORDER BY n.nspname COLLATE "C",p.proname COLLATE "C",oidvectortypes(p.proargtypes) COLLATE "C"),'[]'::jsonb)
  FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE EXISTS(SELECT 1 FROM wanted w WHERE split_part(w.signature,'(',1)=n.nspname||'.'||p.proname)
   AND NOT EXISTS(SELECT 1 FROM wanted w WHERE p.oid=to_regprocedure(w.signature))),
 'canonical_relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,
  'owner',pg_get_userbyid(relowner),'rls',relrowsecurity,'force_rls',relforcerowsecurity,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'privilege',a.privilege_type,'grantable',a.is_grantable)
   ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault('r',relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',format_type(a.atttypid,a.atttypmod),
    'not_null',a.attnotnull,'default',pg_get_expr(d.adbin,d.adrelid),'acl',a.attacl::text) ORDER BY a.attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
   WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),
    'validated',convalidated,'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname)
   FROM pg_constraint WHERE conrelid=c.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
    ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=c.oid),
  'policies',(SELECT count(*) FROM pg_policy WHERE polrelid=c.oid),
  'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,
    'schema',has_schema_privilege(r.oid,c.relnamespace,'USAGE,CREATE'),
    'table',has_table_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN'),
    'columns',has_any_column_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,REFERENCES')) ORDER BY r.rolname)
   FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role')))
  ORDER BY relname),'[]'::jsonb) FROM canonical_relations c),
 'private_bucket',(SELECT jsonb_build_object('id',id,'public',public,'file_size_limit',file_size_limit,
  'allowed_mime_types',(SELECT jsonb_agg(m ORDER BY m COLLATE "C") FROM unnest(allowed_mime_types) m))
  FROM storage.buckets WHERE id='listing-publication-private'),
 'storage_rls',(SELECT jsonb_build_object('rls',relrowsecurity,'force_rls',relforcerowsecurity)
  FROM pg_class WHERE oid=to_regclass('storage.objects')),
 'browser_roles',(SELECT jsonb_agg(jsonb_build_object('name',rolname,'superuser',rolsuper,'bypass_rls',rolbypassrls)
  ORDER BY rolname) FROM pg_roles WHERE rolname IN ('anon','authenticated'))
) AS result
), advertising AS (
-- Entire additive namespace, matching public RPC names and Storage policy.
-- Empty means exact absence; any unexpected overload, ACL, policy or object drifts.
WITH ns AS (SELECT * FROM pg_namespace WHERE nspname='advertising_drafts_private'),
 funcs AS (SELECT p.*,n.nspname,l.lanname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN pg_language l ON l.oid=p.prolang WHERE n.nspname='advertising_drafts_private' OR
  (n.nspname='public' AND p.proname LIKE '%advertising_draft%')),
 rels AS (SELECT c.* FROM pg_class c JOIN ns ON ns.oid=c.relnamespace WHERE c.relkind IN ('r','p','v','m','S','f'))
SELECT jsonb_build_object(
 'schema',(SELECT jsonb_build_object('owner',pg_get_userbyid(nspowner),'acl',
  (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
  'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a)) FROM ns),
 'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',oid::regprocedure::text,'owner',pg_get_userbyid(proowner),
  'kind',prokind::text,'language',lanname,'definer',prosecdef,'volatility',provolatile::text,
  'strict',proisstrict,'parallel',proparallel::text,'leakproof',proleakproof,
  'definition_sha256',CASE WHEN prokind IN ('f','p') THEN encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex') END,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(proacl,acldefault('f',proowner))) a)) ORDER BY oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs),
 'relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,'owner',pg_get_userbyid(relowner),
  'rls',relrowsecurity,'force_rls',relforcerowsecurity,'options',reloptions,
  'view',CASE WHEN relkind IN ('v','m') THEN pg_get_viewdef(r.oid,true) END,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault(CASE WHEN relkind='S' THEN 'S'::"char" ELSE 'r'::"char" END,relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',attname,'type',format_type(atttypid,atttypmod),'not_null',attnotnull,
   'identity',attidentity::text,'generated',attgenerated::text,'acl',attacl::text,
   'default',pg_get_expr(d.adbin,d.adrelid)) ORDER BY attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid=r.oid AND attnum>0 AND NOT attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),'validated',convalidated,
   'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname) FROM pg_constraint WHERE conrelid=r.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
   ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=r.oid),
  'policies',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',polname,'permissive',polpermissive,'command',polcmd::text,
   'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END COLLATE "C") FROM unnest(polroles) x),
   'qual',pg_get_expr(polqual,polrelid),'check',pg_get_expr(polwithcheck,polrelid)) ORDER BY polname),'[]'::jsonb)
   FROM pg_policy WHERE polrelid=r.oid),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',tgname,'enabled',tgenabled::text,
   'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(oid),'UTF8')),'hex')) ORDER BY tgname),'[]'::jsonb)
   FROM pg_trigger WHERE tgrelid=r.oid AND NOT tgisinternal),
  'rules',(SELECT coalesce(jsonb_agg(pg_get_ruledef(oid) ORDER BY rulename),'[]'::jsonb) FROM pg_rewrite WHERE ev_class=r.oid))
   ORDER BY relname),'[]'::jsonb) FROM rels r),
 'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',rolname,
  'private_schema',coalesce(has_schema_privilege(oid,(SELECT oid FROM ns),'USAGE,CREATE'),false),
  'tables',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',r.relname,
   'table',CASE WHEN r.relkind<>'S' THEN has_table_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN')
    ELSE has_sequence_privilege(roles.oid,r.oid,'USAGE,SELECT,UPDATE') END,
   'columns',CASE WHEN r.relkind<>'S' THEN has_any_column_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,REFERENCES') ELSE false END)
   ORDER BY r.relname),'[]'::jsonb) FROM rels r),
  'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',f.oid::regprocedure::text,
   'execute',has_function_privilege(roles.oid,f.oid,'EXECUTE')) ORDER BY f.oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs f)) ORDER BY rolname)
  FROM pg_roles roles WHERE rolname IN ('anon','authenticated','service_role')),
 'storage_policy',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',p.polname,
  'permissive',p.polpermissive,'command',p.polcmd::text,
  'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END COLLATE "C") FROM unnest(p.polroles) x),
  'qual',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY n.nspname,c.relname,p.polname),'[]'::jsonb)
  FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE p.polname LIKE 'advertising_drafts_%'),
 'outside_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,'enabled',t.tgenabled::text,
  'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY n.nspname,c.relname,t.tgname),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE NOT t.tgisinternal AND n.nspname<>'advertising_drafts_private'
   AND (t.tgname LIKE '%advertising_draft%' OR t.tgfoid IN (SELECT oid FROM funcs))),
 'extra_types',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',t.typname,'kind',t.typtype::text,
  'base',format_type(t.typbasetype,t.typtypmod),'default',t.typdefault) ORDER BY t.typname),'[]'::jsonb)
  FROM pg_type t JOIN ns ON ns.oid=t.typnamespace WHERE t.typrelid=0 AND t.typelem=0),
 'default_acls',(SELECT coalesce(jsonb_agg(jsonb_build_object('owner',pg_get_userbyid(d.defaclrole),
  'kind',d.defaclobjtype::text,'acl',d.defaclacl::text) ORDER BY pg_get_userbyid(d.defaclrole),d.defaclobjtype),'[]'::jsonb)
  FROM pg_default_acl d JOIN ns ON ns.oid=d.defaclnamespace),
 'extra_objects',jsonb_build_object(
  'operators',(SELECT count(*) FROM pg_operator o JOIN ns ON ns.oid=o.oprnamespace),
  'operator_classes',(SELECT count(*) FROM pg_opclass o JOIN ns ON ns.oid=o.opcnamespace),
  'operator_families',(SELECT count(*) FROM pg_opfamily o JOIN ns ON ns.oid=o.opfnamespace),
  'collations',(SELECT count(*) FROM pg_collation o JOIN ns ON ns.oid=o.collnamespace),
  'conversions',(SELECT count(*) FROM pg_conversion o JOIN ns ON ns.oid=o.connamespace),
  'text_search',(SELECT count(*) FROM pg_ts_config o JOIN ns ON ns.oid=o.cfgnamespace)+
   (SELECT count(*) FROM pg_ts_dict o JOIN ns ON ns.oid=o.dictnamespace)+
   (SELECT count(*) FROM pg_ts_parser o JOIN ns ON ns.oid=o.prsnamespace)+
   (SELECT count(*) FROM pg_ts_template o JOIN ns ON ns.oid=o.tmplnamespace))
) AS result
) SELECT jsonb_build_object('dependencies',dependencies.result,'advertising',advertising.result) AS result FROM dependencies,advertising
), administrator AS (
WITH columns(name) AS (VALUES ('is_active'),('user_id'))
SELECT jsonb_agg(jsonb_build_object('relation','public.admin_users','name',c.name,'type',format_type(a.atttypid,a.atttypmod)) ORDER BY c.name COLLATE "C") AS result
 FROM columns c LEFT JOIN pg_attribute a ON a.attrelid=to_regclass('public.admin_users') AND a.attname=c.name AND a.attnum>0 AND NOT a.attisdropped
), review AS (
-- Entire additive namespace, matching public RPC names and Storage policy.
-- Empty means exact absence; any unexpected overload, ACL, policy or object drifts.
WITH ns AS (SELECT * FROM pg_namespace WHERE nspname='advertising_review_private'),
 funcs AS (SELECT p.*,n.nspname,l.lanname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN pg_language l ON l.oid=p.prolang WHERE n.nspname='advertising_review_private' OR
  (n.nspname='public' AND p.proname LIKE '%advertising_review%')),
 rels AS (SELECT c.* FROM pg_class c JOIN ns ON ns.oid=c.relnamespace WHERE c.relkind IN ('r','p','v','m','S','f'))
SELECT jsonb_build_object(
 'schema',(SELECT jsonb_build_object('owner',pg_get_userbyid(nspowner),'acl',
  (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
  'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a)) FROM ns),
 'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',oid::regprocedure::text,'owner',pg_get_userbyid(proowner),
  'kind',prokind::text,'language',lanname,'definer',prosecdef,'volatility',provolatile::text,
  'strict',proisstrict,'parallel',proparallel::text,'leakproof',proleakproof,
  'definition_sha256',CASE WHEN prokind IN ('f','p') THEN encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex') END,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(proacl,acldefault('f',proowner))) a)) ORDER BY oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs),
 'relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,'owner',pg_get_userbyid(relowner),
  'rls',relrowsecurity,'force_rls',relforcerowsecurity,'options',reloptions,
  'view',CASE WHEN relkind IN ('v','m') THEN pg_get_viewdef(r.oid,true) END,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault(CASE WHEN relkind='S' THEN 'S'::"char" ELSE 'r'::"char" END,relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',attname,'type',format_type(atttypid,atttypmod),'not_null',attnotnull,
   'identity',attidentity::text,'generated',attgenerated::text,'acl',attacl::text,
   'default',pg_get_expr(d.adbin,d.adrelid)) ORDER BY attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid=r.oid AND attnum>0 AND NOT attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),'validated',convalidated,
   'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname) FROM pg_constraint WHERE conrelid=r.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
   ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=r.oid),
  'policies',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',polname,'permissive',polpermissive,'command',polcmd::text,
   'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END COLLATE "C") FROM unnest(polroles) x),
   'qual',pg_get_expr(polqual,polrelid),'check',pg_get_expr(polwithcheck,polrelid)) ORDER BY polname),'[]'::jsonb)
   FROM pg_policy WHERE polrelid=r.oid),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',tgname,'enabled',tgenabled::text,
   'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(oid),'UTF8')),'hex')) ORDER BY tgname),'[]'::jsonb)
   FROM pg_trigger WHERE tgrelid=r.oid AND NOT tgisinternal),
  'rules',(SELECT coalesce(jsonb_agg(pg_get_ruledef(oid) ORDER BY rulename),'[]'::jsonb) FROM pg_rewrite WHERE ev_class=r.oid))
   ORDER BY relname),'[]'::jsonb) FROM rels r),
 'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',rolname,
  'private_schema',coalesce(has_schema_privilege(oid,(SELECT oid FROM ns),'USAGE,CREATE'),false),
  'tables',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',r.relname,
   'table',CASE WHEN r.relkind<>'S' THEN has_table_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN')
    ELSE has_sequence_privilege(roles.oid,r.oid,'USAGE,SELECT,UPDATE') END,
   'columns',CASE WHEN r.relkind<>'S' THEN has_any_column_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,REFERENCES') ELSE false END)
   ORDER BY r.relname),'[]'::jsonb) FROM rels r),
  'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',f.oid::regprocedure::text,
   'execute',has_function_privilege(roles.oid,f.oid,'EXECUTE')) ORDER BY f.oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs f)) ORDER BY rolname)
  FROM pg_roles roles WHERE rolname IN ('anon','authenticated','service_role')),
 'storage_policy',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',p.polname,
  'permissive',p.polpermissive,'command',p.polcmd::text,
  'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END COLLATE "C") FROM unnest(p.polroles) x),
  'qual',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY n.nspname,c.relname,p.polname),'[]'::jsonb)
  FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE p.polname LIKE 'advertising_review_%'),
 'outside_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,'enabled',t.tgenabled::text,
  'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY n.nspname,c.relname,t.tgname),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE NOT t.tgisinternal AND n.nspname<>'advertising_review_private'
   AND (t.tgname LIKE '%advertising_review%' OR t.tgfoid IN (SELECT oid FROM funcs))),
 'extra_types',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',t.typname,'kind',t.typtype::text,
  'base',format_type(t.typbasetype,t.typtypmod),'default',t.typdefault) ORDER BY t.typname),'[]'::jsonb)
  FROM pg_type t JOIN ns ON ns.oid=t.typnamespace WHERE t.typrelid=0 AND t.typelem=0),
 'default_acls',(SELECT coalesce(jsonb_agg(jsonb_build_object('owner',pg_get_userbyid(d.defaclrole),
  'kind',d.defaclobjtype::text,'acl',d.defaclacl::text) ORDER BY pg_get_userbyid(d.defaclrole),d.defaclobjtype),'[]'::jsonb)
  FROM pg_default_acl d JOIN ns ON ns.oid=d.defaclnamespace),
 'extra_objects',jsonb_build_object(
  'operators',(SELECT count(*) FROM pg_operator o JOIN ns ON ns.oid=o.oprnamespace),
  'operator_classes',(SELECT count(*) FROM pg_opclass o JOIN ns ON ns.oid=o.opcnamespace),
  'operator_families',(SELECT count(*) FROM pg_opfamily o JOIN ns ON ns.oid=o.opfnamespace),
  'collations',(SELECT count(*) FROM pg_collation o JOIN ns ON ns.oid=o.collnamespace),
  'conversions',(SELECT count(*) FROM pg_conversion o JOIN ns ON ns.oid=o.connamespace),
  'text_search',(SELECT count(*) FROM pg_ts_config o JOIN ns ON ns.oid=o.cfgnamespace)+
   (SELECT count(*) FROM pg_ts_dict o JOIN ns ON ns.oid=o.dictnamespace)+
   (SELECT count(*) FROM pg_ts_parser o JOIN ns ON ns.oid=o.prsnamespace)+
   (SELECT count(*) FROM pg_ts_template o JOIN ns ON ns.oid=o.tmplnamespace))
) AS result
) SELECT jsonb_build_object('drafts',(SELECT result FROM drafts),'administrator',(SELECT result FROM administrator),'review',(SELECT result FROM review)) AS result
) SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') AS digest FROM catalog
) q;
 IF observed IS DISTINCT FROM 'd060a6752f8aa9073229e964389be468d7923de1f50fcbda4eb15865c86e62b5' THEN RAISE EXCEPTION 'ADVERTISING_REVIEW_VERIFICATION_FAILED' USING ERRCODE='55000'; END IF;
END; $advertising_review_guard$;
WITH observed AS (
WITH catalog AS (
WITH drafts AS (
-- Exact retained dependencies and the entire additive private draft surface.
WITH dependencies AS (
-- Metadata and the one existing private bucket only.
-- No users, profiles, draft text, destinations or Storage objects are read.
WITH wanted(signature) AS (VALUES
 ('auth.role()'),
 ('profile_location_private.lock_owner(uuid,uuid)'),
 ('profile_location_private.require_account(uuid)'),
 ('profile_location_private.valid_location(jsonb)')
), required_columns(relation,name) AS (VALUES
 ('auth.users','id'),('auth.users','created_at'),('auth.users','deleted_at'),('auth.users','banned_until'),
 ('account_lifecycle_private.account_states','account_user_id'),
 ('account_lifecycle_private.account_states','state'),('account_lifecycle_private.account_states','revision'),
 ('public.profiles','id'),('public.profiles','active_identity_id'),
 ('public.identities','id'),('public.identities','type'),('public.identities','status'),
 ('public.identities','user_id'),('public.identities','business_account_id'),
 ('public.business_accounts','id'),('public.business_accounts','owner_user_id'),('public.business_accounts','status'),
 ('public.business_members','business_account_id'),('public.business_members','user_id'),('public.business_members','status'),
 ('storage.objects','bucket_id'),('storage.objects','name'),('storage.buckets','id'),
 ('storage.buckets','public'),('storage.buckets','file_size_limit'),('storage.buckets','allowed_mime_types')
), canonical_relations AS (
 SELECT c.* FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname='discovery_private' AND c.relname IN ('countries','centers')
)
SELECT jsonb_build_object(
 'functions',(SELECT jsonb_agg(jsonb_build_object('signature',w.signature,
  'owner',pg_get_userbyid(p.proowner),
  'definition_sha256',CASE WHEN p.prokind='f' THEN encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex') END,
  'private_acl',CASE WHEN w.signature<>'auth.role()' THEN
   (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
    FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a) END,
  'private_api_execute',CASE WHEN w.signature<>'auth.role()' THEN
   (SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
    ORDER BY r.rolname) FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role')) END)
  ORDER BY w.signature COLLATE "C") FROM wanted w LEFT JOIN pg_proc p ON p.oid=to_regprocedure(w.signature)),
 'columns',(SELECT jsonb_agg(jsonb_build_object('relation',w.relation,'name',w.name,
  'type',format_type(a.atttypid,a.atttypmod)) ORDER BY w.relation COLLATE "C",w.name COLLATE "C")
  FROM required_columns w LEFT JOIN pg_attribute a ON a.attrelid=to_regclass(w.relation)
   AND a.attname=w.name AND a.attnum>0 AND NOT a.attisdropped),
 'unexpected_overloads',(SELECT coalesce(jsonb_agg(n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')'
  ORDER BY n.nspname COLLATE "C",p.proname COLLATE "C",oidvectortypes(p.proargtypes) COLLATE "C"),'[]'::jsonb)
  FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE EXISTS(SELECT 1 FROM wanted w WHERE split_part(w.signature,'(',1)=n.nspname||'.'||p.proname)
   AND NOT EXISTS(SELECT 1 FROM wanted w WHERE p.oid=to_regprocedure(w.signature))),
 'canonical_relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,
  'owner',pg_get_userbyid(relowner),'rls',relrowsecurity,'force_rls',relforcerowsecurity,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'privilege',a.privilege_type,'grantable',a.is_grantable)
   ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault('r',relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',format_type(a.atttypid,a.atttypmod),
    'not_null',a.attnotnull,'default',pg_get_expr(d.adbin,d.adrelid),'acl',a.attacl::text) ORDER BY a.attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
   WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),
    'validated',convalidated,'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname)
   FROM pg_constraint WHERE conrelid=c.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
    ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=c.oid),
  'policies',(SELECT count(*) FROM pg_policy WHERE polrelid=c.oid),
  'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,
    'schema',has_schema_privilege(r.oid,c.relnamespace,'USAGE,CREATE'),
    'table',has_table_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN'),
    'columns',has_any_column_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,REFERENCES')) ORDER BY r.rolname)
   FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role')))
  ORDER BY relname),'[]'::jsonb) FROM canonical_relations c),
 'private_bucket',(SELECT jsonb_build_object('id',id,'public',public,'file_size_limit',file_size_limit,
  'allowed_mime_types',(SELECT jsonb_agg(m ORDER BY m COLLATE "C") FROM unnest(allowed_mime_types) m))
  FROM storage.buckets WHERE id='listing-publication-private'),
 'storage_rls',(SELECT jsonb_build_object('rls',relrowsecurity,'force_rls',relforcerowsecurity)
  FROM pg_class WHERE oid=to_regclass('storage.objects')),
 'browser_roles',(SELECT jsonb_agg(jsonb_build_object('name',rolname,'superuser',rolsuper,'bypass_rls',rolbypassrls)
  ORDER BY rolname) FROM pg_roles WHERE rolname IN ('anon','authenticated'))
) AS result
), advertising AS (
-- Entire additive namespace, matching public RPC names and Storage policy.
-- Empty means exact absence; any unexpected overload, ACL, policy or object drifts.
WITH ns AS (SELECT * FROM pg_namespace WHERE nspname='advertising_drafts_private'),
 funcs AS (SELECT p.*,n.nspname,l.lanname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN pg_language l ON l.oid=p.prolang WHERE n.nspname='advertising_drafts_private' OR
  (n.nspname='public' AND p.proname LIKE '%advertising_draft%')),
 rels AS (SELECT c.* FROM pg_class c JOIN ns ON ns.oid=c.relnamespace WHERE c.relkind IN ('r','p','v','m','S','f'))
SELECT jsonb_build_object(
 'schema',(SELECT jsonb_build_object('owner',pg_get_userbyid(nspowner),'acl',
  (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
  'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a)) FROM ns),
 'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',oid::regprocedure::text,'owner',pg_get_userbyid(proowner),
  'kind',prokind::text,'language',lanname,'definer',prosecdef,'volatility',provolatile::text,
  'strict',proisstrict,'parallel',proparallel::text,'leakproof',proleakproof,
  'definition_sha256',CASE WHEN prokind IN ('f','p') THEN encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex') END,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(proacl,acldefault('f',proowner))) a)) ORDER BY oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs),
 'relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,'owner',pg_get_userbyid(relowner),
  'rls',relrowsecurity,'force_rls',relforcerowsecurity,'options',reloptions,
  'view',CASE WHEN relkind IN ('v','m') THEN pg_get_viewdef(r.oid,true) END,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault(CASE WHEN relkind='S' THEN 'S'::"char" ELSE 'r'::"char" END,relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',attname,'type',format_type(atttypid,atttypmod),'not_null',attnotnull,
   'identity',attidentity::text,'generated',attgenerated::text,'acl',attacl::text,
   'default',pg_get_expr(d.adbin,d.adrelid)) ORDER BY attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid=r.oid AND attnum>0 AND NOT attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),'validated',convalidated,
   'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname) FROM pg_constraint WHERE conrelid=r.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
   ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=r.oid),
  'policies',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',polname,'permissive',polpermissive,'command',polcmd::text,
   'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END COLLATE "C") FROM unnest(polroles) x),
   'qual',pg_get_expr(polqual,polrelid),'check',pg_get_expr(polwithcheck,polrelid)) ORDER BY polname),'[]'::jsonb)
   FROM pg_policy WHERE polrelid=r.oid),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',tgname,'enabled',tgenabled::text,
   'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(oid),'UTF8')),'hex')) ORDER BY tgname),'[]'::jsonb)
   FROM pg_trigger WHERE tgrelid=r.oid AND NOT tgisinternal),
  'rules',(SELECT coalesce(jsonb_agg(pg_get_ruledef(oid) ORDER BY rulename),'[]'::jsonb) FROM pg_rewrite WHERE ev_class=r.oid))
   ORDER BY relname),'[]'::jsonb) FROM rels r),
 'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',rolname,
  'private_schema',coalesce(has_schema_privilege(oid,(SELECT oid FROM ns),'USAGE,CREATE'),false),
  'tables',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',r.relname,
   'table',CASE WHEN r.relkind<>'S' THEN has_table_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN')
    ELSE has_sequence_privilege(roles.oid,r.oid,'USAGE,SELECT,UPDATE') END,
   'columns',CASE WHEN r.relkind<>'S' THEN has_any_column_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,REFERENCES') ELSE false END)
   ORDER BY r.relname),'[]'::jsonb) FROM rels r),
  'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',f.oid::regprocedure::text,
   'execute',has_function_privilege(roles.oid,f.oid,'EXECUTE')) ORDER BY f.oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs f)) ORDER BY rolname)
  FROM pg_roles roles WHERE rolname IN ('anon','authenticated','service_role')),
 'storage_policy',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',p.polname,
  'permissive',p.polpermissive,'command',p.polcmd::text,
  'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END COLLATE "C") FROM unnest(p.polroles) x),
  'qual',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY n.nspname,c.relname,p.polname),'[]'::jsonb)
  FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE p.polname LIKE 'advertising_drafts_%'),
 'outside_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,'enabled',t.tgenabled::text,
  'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY n.nspname,c.relname,t.tgname),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE NOT t.tgisinternal AND n.nspname<>'advertising_drafts_private'
   AND (t.tgname LIKE '%advertising_draft%' OR t.tgfoid IN (SELECT oid FROM funcs))),
 'extra_types',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',t.typname,'kind',t.typtype::text,
  'base',format_type(t.typbasetype,t.typtypmod),'default',t.typdefault) ORDER BY t.typname),'[]'::jsonb)
  FROM pg_type t JOIN ns ON ns.oid=t.typnamespace WHERE t.typrelid=0 AND t.typelem=0),
 'default_acls',(SELECT coalesce(jsonb_agg(jsonb_build_object('owner',pg_get_userbyid(d.defaclrole),
  'kind',d.defaclobjtype::text,'acl',d.defaclacl::text) ORDER BY pg_get_userbyid(d.defaclrole),d.defaclobjtype),'[]'::jsonb)
  FROM pg_default_acl d JOIN ns ON ns.oid=d.defaclnamespace),
 'extra_objects',jsonb_build_object(
  'operators',(SELECT count(*) FROM pg_operator o JOIN ns ON ns.oid=o.oprnamespace),
  'operator_classes',(SELECT count(*) FROM pg_opclass o JOIN ns ON ns.oid=o.opcnamespace),
  'operator_families',(SELECT count(*) FROM pg_opfamily o JOIN ns ON ns.oid=o.opfnamespace),
  'collations',(SELECT count(*) FROM pg_collation o JOIN ns ON ns.oid=o.collnamespace),
  'conversions',(SELECT count(*) FROM pg_conversion o JOIN ns ON ns.oid=o.connamespace),
  'text_search',(SELECT count(*) FROM pg_ts_config o JOIN ns ON ns.oid=o.cfgnamespace)+
   (SELECT count(*) FROM pg_ts_dict o JOIN ns ON ns.oid=o.dictnamespace)+
   (SELECT count(*) FROM pg_ts_parser o JOIN ns ON ns.oid=o.prsnamespace)+
   (SELECT count(*) FROM pg_ts_template o JOIN ns ON ns.oid=o.tmplnamespace))
) AS result
) SELECT jsonb_build_object('dependencies',dependencies.result,'advertising',advertising.result) AS result FROM dependencies,advertising
), administrator AS (
WITH columns(name) AS (VALUES ('is_active'),('user_id'))
SELECT jsonb_agg(jsonb_build_object('relation','public.admin_users','name',c.name,'type',format_type(a.atttypid,a.atttypmod)) ORDER BY c.name COLLATE "C") AS result
 FROM columns c LEFT JOIN pg_attribute a ON a.attrelid=to_regclass('public.admin_users') AND a.attname=c.name AND a.attnum>0 AND NOT a.attisdropped
), review AS (
-- Entire additive namespace, matching public RPC names and Storage policy.
-- Empty means exact absence; any unexpected overload, ACL, policy or object drifts.
WITH ns AS (SELECT * FROM pg_namespace WHERE nspname='advertising_review_private'),
 funcs AS (SELECT p.*,n.nspname,l.lanname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN pg_language l ON l.oid=p.prolang WHERE n.nspname='advertising_review_private' OR
  (n.nspname='public' AND p.proname LIKE '%advertising_review%')),
 rels AS (SELECT c.* FROM pg_class c JOIN ns ON ns.oid=c.relnamespace WHERE c.relkind IN ('r','p','v','m','S','f'))
SELECT jsonb_build_object(
 'schema',(SELECT jsonb_build_object('owner',pg_get_userbyid(nspowner),'acl',
  (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
  'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a)) FROM ns),
 'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',oid::regprocedure::text,'owner',pg_get_userbyid(proowner),
  'kind',prokind::text,'language',lanname,'definer',prosecdef,'volatility',provolatile::text,
  'strict',proisstrict,'parallel',proparallel::text,'leakproof',proleakproof,
  'definition_sha256',CASE WHEN prokind IN ('f','p') THEN encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex') END,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(proacl,acldefault('f',proowner))) a)) ORDER BY oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs),
 'relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,'owner',pg_get_userbyid(relowner),
  'rls',relrowsecurity,'force_rls',relforcerowsecurity,'options',reloptions,
  'view',CASE WHEN relkind IN ('v','m') THEN pg_get_viewdef(r.oid,true) END,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault(CASE WHEN relkind='S' THEN 'S'::"char" ELSE 'r'::"char" END,relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',attname,'type',format_type(atttypid,atttypmod),'not_null',attnotnull,
   'identity',attidentity::text,'generated',attgenerated::text,'acl',attacl::text,
   'default',pg_get_expr(d.adbin,d.adrelid)) ORDER BY attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid=r.oid AND attnum>0 AND NOT attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),'validated',convalidated,
   'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname) FROM pg_constraint WHERE conrelid=r.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
   ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=r.oid),
  'policies',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',polname,'permissive',polpermissive,'command',polcmd::text,
   'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END COLLATE "C") FROM unnest(polroles) x),
   'qual',pg_get_expr(polqual,polrelid),'check',pg_get_expr(polwithcheck,polrelid)) ORDER BY polname),'[]'::jsonb)
   FROM pg_policy WHERE polrelid=r.oid),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',tgname,'enabled',tgenabled::text,
   'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(oid),'UTF8')),'hex')) ORDER BY tgname),'[]'::jsonb)
   FROM pg_trigger WHERE tgrelid=r.oid AND NOT tgisinternal),
  'rules',(SELECT coalesce(jsonb_agg(pg_get_ruledef(oid) ORDER BY rulename),'[]'::jsonb) FROM pg_rewrite WHERE ev_class=r.oid))
   ORDER BY relname),'[]'::jsonb) FROM rels r),
 'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',rolname,
  'private_schema',coalesce(has_schema_privilege(oid,(SELECT oid FROM ns),'USAGE,CREATE'),false),
  'tables',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',r.relname,
   'table',CASE WHEN r.relkind<>'S' THEN has_table_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN')
    ELSE has_sequence_privilege(roles.oid,r.oid,'USAGE,SELECT,UPDATE') END,
   'columns',CASE WHEN r.relkind<>'S' THEN has_any_column_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,REFERENCES') ELSE false END)
   ORDER BY r.relname),'[]'::jsonb) FROM rels r),
  'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',f.oid::regprocedure::text,
   'execute',has_function_privilege(roles.oid,f.oid,'EXECUTE')) ORDER BY f.oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs f)) ORDER BY rolname)
  FROM pg_roles roles WHERE rolname IN ('anon','authenticated','service_role')),
 'storage_policy',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',p.polname,
  'permissive',p.polpermissive,'command',p.polcmd::text,
  'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END COLLATE "C") FROM unnest(p.polroles) x),
  'qual',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY n.nspname,c.relname,p.polname),'[]'::jsonb)
  FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE p.polname LIKE 'advertising_review_%'),
 'outside_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,'enabled',t.tgenabled::text,
  'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY n.nspname,c.relname,t.tgname),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE NOT t.tgisinternal AND n.nspname<>'advertising_review_private'
   AND (t.tgname LIKE '%advertising_review%' OR t.tgfoid IN (SELECT oid FROM funcs))),
 'extra_types',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',t.typname,'kind',t.typtype::text,
  'base',format_type(t.typbasetype,t.typtypmod),'default',t.typdefault) ORDER BY t.typname),'[]'::jsonb)
  FROM pg_type t JOIN ns ON ns.oid=t.typnamespace WHERE t.typrelid=0 AND t.typelem=0),
 'default_acls',(SELECT coalesce(jsonb_agg(jsonb_build_object('owner',pg_get_userbyid(d.defaclrole),
  'kind',d.defaclobjtype::text,'acl',d.defaclacl::text) ORDER BY pg_get_userbyid(d.defaclrole),d.defaclobjtype),'[]'::jsonb)
  FROM pg_default_acl d JOIN ns ON ns.oid=d.defaclnamespace),
 'extra_objects',jsonb_build_object(
  'operators',(SELECT count(*) FROM pg_operator o JOIN ns ON ns.oid=o.oprnamespace),
  'operator_classes',(SELECT count(*) FROM pg_opclass o JOIN ns ON ns.oid=o.opcnamespace),
  'operator_families',(SELECT count(*) FROM pg_opfamily o JOIN ns ON ns.oid=o.opfnamespace),
  'collations',(SELECT count(*) FROM pg_collation o JOIN ns ON ns.oid=o.collnamespace),
  'conversions',(SELECT count(*) FROM pg_conversion o JOIN ns ON ns.oid=o.connamespace),
  'text_search',(SELECT count(*) FROM pg_ts_config o JOIN ns ON ns.oid=o.cfgnamespace)+
   (SELECT count(*) FROM pg_ts_dict o JOIN ns ON ns.oid=o.dictnamespace)+
   (SELECT count(*) FROM pg_ts_parser o JOIN ns ON ns.oid=o.prsnamespace)+
   (SELECT count(*) FROM pg_ts_template o JOIN ns ON ns.oid=o.tmplnamespace))
) AS result
) SELECT jsonb_build_object('drafts',(SELECT result FROM drafts),'administrator',(SELECT result FROM administrator),'review',(SELECT result FROM review)) AS result
) SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') AS digest FROM catalog
), state AS (SELECT digest,CASE WHEN digest='6d11d8c1ebe0e4d13efaaa7879f2dd39438c81d577cee5d8c6a4d68ecb0d2822' THEN 'before' WHEN digest='d060a6752f8aa9073229e964389be468d7923de1f50fcbda4eb15865c86e62b5' THEN 'after' ELSE 'unknown' END AS state FROM observed)
SELECT jsonb_build_object('format','selqiro-profile-news-release-v1',
 'run_nonce','__RUN_NONCE__','stage','apply','state',state,
 'recognized',state IN('before','after'),'news_verified',state='after','authority_verified',state='after',
 'read_only',false,'baseline_sha256','6d11d8c1ebe0e4d13efaaa7879f2dd39438c81d577cee5d8c6a4d68ecb0d2822',
 'installed_sha256',CASE WHEN state='before' THEN NULL ELSE digest END) AS result FROM state;
ROLLBACK;
