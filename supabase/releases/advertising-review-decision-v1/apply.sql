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
DO $advertising_review_decision_lock$ BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-drafts-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-review-v1',0));
END; $advertising_review_decision_lock$;
DO $advertising_review_decision_guard$ DECLARE observed text; BEGIN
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
 IF observed IS DISTINCT FROM 'd060a6752f8aa9073229e964389be468d7923de1f50fcbda4eb15865c86e62b5' THEN RAISE EXCEPTION 'ADVERTISING_REVIEW_DECISION_BASELINE_CHANGED' USING ERRCODE='55000'; END IF;
END; $advertising_review_decision_guard$;
-- Approval needs no explanation. A correction still needs a bounded reason.
-- Preserve every existing row, grant, timestamp constraint and request binding.
ALTER TABLE advertising_review_private.reviews DROP CONSTRAINT reviews_check1;
ALTER TABLE advertising_review_private.reviews ADD CONSTRAINT reviews_check1 CHECK(
 (status='pending' AND decided_at IS NULL AND reason IS NULL AND decided_by IS NULL)
 OR (status='needs_changes' AND decided_at IS NOT NULL AND reason IS NOT NULL AND decided_by IS NOT NULL)
 OR (status='approved' AND decided_at IS NOT NULL AND decided_by IS NOT NULL)
);

CREATE OR REPLACE FUNCTION public.decide_advertising_review_v1(p_actor_user_id uuid,p_identity_id uuid,p_review_id uuid,
 p_expected_version uuid,p_decision text,p_reason text,p_request_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE; c advertising_review_private.commands%ROWTYPE;
 command_hash text; now_value bigint;
BEGIN
 PERFORM advertising_review_private.require_admin(p_actor_user_id,p_identity_id);
 IF NOT advertising_drafts_private.valid_id(p_review_id) OR NOT advertising_drafts_private.valid_id(p_expected_version)
  OR NOT advertising_drafts_private.valid_id(p_request_id) OR p_expected_version=p_request_id OR p_decision IS NULL
  OR p_decision NOT IN ('approved','needs_changes')
  OR (p_decision='needs_changes' AND p_reason IS NULL)
  OR (p_reason IS NOT NULL AND (p_reason<>btrim(p_reason,E' \t\r\n\f\v'||U&'\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF')
  OR advertising_drafts_private.utf16_length(p_reason) NOT BETWEEN 10 AND 1000
  OR regexp_replace(p_reason,E'[\t\r\n]','','g') ~ '[[:cntrl:]]')) THEN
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

DO $advertising_review_decision_guard$ DECLARE observed text; BEGIN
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
 IF observed IS DISTINCT FROM 'ffd4c8f3321bbda22e34307bd76126b9ff37e012ae9daacfd24e48115b0f5202' THEN RAISE EXCEPTION 'ADVERTISING_REVIEW_DECISION_VERIFICATION_FAILED' USING ERRCODE='55000'; END IF;
END; $advertising_review_decision_guard$;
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
DO $advertising_review_decision_guard$ DECLARE observed text; BEGIN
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
 IF observed IS DISTINCT FROM 'ffd4c8f3321bbda22e34307bd76126b9ff37e012ae9daacfd24e48115b0f5202' THEN RAISE EXCEPTION 'ADVERTISING_REVIEW_DECISION_VERIFICATION_FAILED' USING ERRCODE='55000'; END IF;
END; $advertising_review_decision_guard$;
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
), state AS (SELECT digest,CASE WHEN digest='d060a6752f8aa9073229e964389be468d7923de1f50fcbda4eb15865c86e62b5' THEN 'before' WHEN digest='ffd4c8f3321bbda22e34307bd76126b9ff37e012ae9daacfd24e48115b0f5202' THEN 'after' ELSE 'unknown' END AS state FROM observed)
SELECT jsonb_build_object('format','selqiro-profile-news-release-v1',
 'run_nonce','__RUN_NONCE__','stage','apply','state',state,
 'recognized',state IN('before','after'),'news_verified',state='after','authority_verified',state='after',
 'read_only',false,'baseline_sha256','d060a6752f8aa9073229e964389be468d7923de1f50fcbda4eb15865c86e62b5',
 'installed_sha256',CASE WHEN state='before' THEN NULL ELSE digest END) AS result FROM state;
ROLLBACK;
