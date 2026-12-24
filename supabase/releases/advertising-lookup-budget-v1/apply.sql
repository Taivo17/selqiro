BEGIN ISOLATION LEVEL READ COMMITTED;
SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL datestyle='ISO, MDY';
SET LOCAL jit=off;
SET LOCAL statement_timeout='25s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='30s';
-- Existing project administrator, exact retained engine and schema authority.
-- No role, administrator membership, Storage policy, bucket or object changes.
DO $advertising_review_hardening_authority$
BEGIN
 IF current_user<>'postgres' OR current_setting('server_version_num')::integer<>170006
  OR NOT has_database_privilege(current_user,current_database(),'CREATE')
  OR NOT coalesce(has_schema_privilege(current_user,to_regnamespace('public'),'CREATE'),false)
  OR NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass('advertising_drafts_private.drafts')
   AND pg_get_userbyid(relowner)=current_user AND relkind='r')
  OR NOT EXISTS(SELECT 1 FROM pg_proc WHERE oid=to_regprocedure('advertising_drafts_private.valid_fields(text)')
   AND pg_get_userbyid(proowner)=current_user AND prokind='f') THEN
  RAISE EXCEPTION 'ADVERTISING_REVIEW_HARDENING_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501';
 END IF;
END;
$advertising_review_hardening_authority$;
DO $lookup_budget_lock$ BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-drafts-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-review-decision-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-review-ai-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-mobile-image-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-link-safety-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-review-hardening-v1',0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-lookup-budget-v1',0));
END; $lookup_budget_lock$;
DO $lookup_budget_guard$
DECLARE observed text;
BEGIN
 SELECT digest INTO STRICT observed FROM (
WITH catalog AS (
WITH retained AS (
WITH retained AS (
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
), ai AS (
-- Entire additive namespace, matching public RPC names and Storage policy.
-- Empty means exact absence; any unexpected overload, ACL, policy or object drifts.
WITH ns AS (SELECT * FROM pg_namespace WHERE nspname='advertising_review_ai_private'),
 funcs AS (SELECT p.*,n.nspname,l.lanname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN pg_language l ON l.oid=p.prolang WHERE n.nspname='advertising_review_ai_private'),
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
  WHERE p.polname LIKE 'advertising_review_ai_%'),
 'outside_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,'enabled',t.tgenabled::text,
  'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY n.nspname,c.relname,t.tgname),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE NOT t.tgisinternal AND n.nspname<>'advertising_review_ai_private'
   AND (t.tgname LIKE '%advertising_review_ai%' OR t.tgfoid IN (SELECT oid FROM funcs))),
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
) SELECT retained.result||jsonb_build_object('ai',ai.result) AS result FROM retained,ai
), link_safety AS (
-- Entire additive namespace, matching public RPC names and Storage policy.
-- Empty means exact absence; any unexpected overload, ACL, policy or object drifts.
WITH ns AS (SELECT * FROM pg_namespace WHERE nspname='advertising_link_safety_private'),
 funcs AS (SELECT p.*,n.nspname,l.lanname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN pg_language l ON l.oid=p.prolang WHERE n.nspname='advertising_link_safety_private' OR (n.nspname='public' AND p.proname LIKE '%advertising_link_safety%')),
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
  WHERE p.polname LIKE 'advertising_link_safety_%'),
 'outside_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,'enabled',t.tgenabled::text,
  'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY n.nspname,c.relname,t.tgname),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE NOT t.tgisinternal AND n.nspname<>'advertising_link_safety_private'
   AND (t.tgname LIKE '%advertising_link_safety%' OR t.tgfoid IN (SELECT oid FROM funcs))),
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
) SELECT retained.result||jsonb_build_object('linkSafety',link_safety.result) AS result FROM retained,link_safety
) SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') AS digest FROM catalog
 ) q;
 IF observed IS DISTINCT FROM 'f14d41133e26f23ba65f83f0b69a8fa6b2f79a30d2fca495b258c10fd86508f2' THEN
  RAISE EXCEPTION 'LOOKUP_BUDGET_BASELINE_CHANGED' USING ERRCODE='55000';
 END IF;
 IF observed IN ('f14d41133e26f23ba65f83f0b69a8fa6b2f79a30d2fca495b258c10fd86508f2','73ab925de5054add0fa1eaaef926bf7cb66153845d3d7b09069d350c9200e1bf') THEN
  IF NOT EXISTS (SELECT 1 FROM advertising_link_safety_private.provider_state WHERE singleton) THEN
   RAISE EXCEPTION 'LOOKUP_BUDGET_PROVIDER_STATE_MISSING' USING ERRCODE='55000';
  END IF;
 END IF;
 IF observed = '73ab925de5054add0fa1eaaef926bf7cb66153845d3d7b09069d350c9200e1bf' THEN
  IF NOT EXISTS (
   SELECT 1 FROM advertising_link_safety_private.lookup_budget b
   WHERE b.singleton AND b.utc_day <= (clock_timestamp() AT TIME ZONE 'UTC')::date
    AND b.reservations BETWEEN 0 AND 500
    AND b.reservations >= (
     SELECT count(*) FROM advertising_link_safety_private.jobs j
     WHERE j.source='lookup' AND j.created_at >= (b.utc_day - DATE '1970-01-01')::bigint * 86400000)
    AND NOT EXISTS (
     SELECT 1 FROM advertising_link_safety_private.jobs j
     WHERE j.source='lookup' AND j.created_at >= (b.utc_day - DATE '1970-01-01' + 1)::bigint * 86400000)
  ) THEN RAISE EXCEPTION 'LOOKUP_BUDGET_STATE_INVALID' USING ERRCODE='55000'; END IF;
 END IF;
 -- Local to this transaction. The receipt uses the checked observation once.
 PERFORM set_config('selqiro.lookup_budget_digest',observed,true);
END;
$lookup_budget_guard$;
-- Run inside the guarded, READ COMMITTED release transaction.
-- Wait for old writes, then seed and attach the trigger without a write gap.
LOCK TABLE advertising_link_safety_private.jobs IN SHARE ROW EXCLUSIVE MODE;

CREATE TABLE advertising_link_safety_private.lookup_budget (
 singleton boolean PRIMARY KEY CHECK (singleton),
 utc_day date NOT NULL CHECK (isfinite(utc_day) AND utc_day >= DATE '1970-01-01'),
 reservations integer NOT NULL CHECK (reservations BETWEEN 0 AND 500)
);
ALTER TABLE advertising_link_safety_private.lookup_budget ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON advertising_link_safety_private.lookup_budget FROM PUBLIC, anon, authenticated, service_role;

DO $seed$
DECLARE
 d date := (clock_timestamp() AT TIME ZONE 'UTC')::date;
 starts bigint := (d - DATE '1970-01-01')::bigint * 86400000;
BEGIN
 IF current_setting('transaction_isolation') <> 'read committed'
    OR EXISTS (SELECT 1 FROM advertising_link_safety_private.jobs
                WHERE source = 'lookup' AND created_at >= starts + 86400000) THEN
  RAISE EXCEPTION 'AD_LINK_SAFETY_UNAVAILABLE' USING ERRCODE = '55000';
 END IF;
 INSERT INTO advertising_link_safety_private.lookup_budget(singleton, utc_day, reservations)
 SELECT true, d, count(*) FROM advertising_link_safety_private.jobs
 WHERE source = 'lookup' AND created_at >= starts AND created_at < starts + 86400000;
END;
$seed$;

-- Every actual insert is counted once, even by an old claim in flight at
-- installation. A rollback undoes both writes. Completion and deletion never
-- decrement the singleton. The claim runs as the owner of the private tables.
CREATE FUNCTION advertising_link_safety_private.charge_lookup()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $charge$
DECLARE
 d date := DATE '1970-01-01' + (NEW.created_at / 86400000)::integer;
BEGIN
 UPDATE advertising_link_safety_private.lookup_budget
 SET utc_day = d, reservations = CASE WHEN utc_day = d THEN reservations + 1 ELSE 1 END
 WHERE singleton AND (utc_day < d OR (utc_day = d AND reservations < 500));
 -- A claim crossing UTC midnight must not spend yesterday's unused capacity.
 IF NOT FOUND OR d <> (clock_timestamp() AT TIME ZONE 'UTC')::date THEN
  RAISE EXCEPTION 'AD_LINK_SAFETY_UNAVAILABLE' USING ERRCODE = '55000';
 END IF;
 RETURN NULL;
END;
$charge$;
REVOKE ALL ON FUNCTION advertising_link_safety_private.charge_lookup()
 FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER advertising_lookup_budget
 AFTER INSERT ON advertising_link_safety_private.jobs
 FOR EACH ROW WHEN (NEW.source = 'lookup')
 EXECUTE FUNCTION advertising_link_safety_private.charge_lookup();

CREATE OR REPLACE FUNCTION public.claim_advertising_link_safety_v1(p_actor_user_id uuid, p_identity_id uuid, p_actor_mode text, p_review_id uuid, p_expected_version uuid, p_request_id uuid, p_policy_version text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
 SET lock_timeout TO '2s'
 SET statement_timeout TO '10s'
AS $function$
DECLARE r advertising_review_private.reviews%ROWTYPE; j advertising_link_safety_private.jobs%ROWTYPE;
 cached advertising_link_safety_private.jobs%ROWTYPE; running advertising_link_safety_private.jobs%ROWTYPE; cached_result jsonb;
 url_hash text; h text; n bigint:=floor(extract(epoch FROM statement_timestamp())*1000)::bigint; day_start bigint;
 blocked bigint;
 request_day date := DATE '1970-01-01' + (n/86400000)::integer;
 budget_day date; used_slots integer;
BEGIN
 r:=advertising_link_safety_private.authorize(p_actor_user_id,p_identity_id,p_actor_mode,p_review_id);
 IF NOT advertising_drafts_private.valid_id(p_expected_version) OR NOT advertising_drafts_private.valid_id(p_request_id)
  OR p_policy_version IS DISTINCT FROM 'web-risk-lookup-v1' THEN RAISE EXCEPTION 'AD_LINK_SAFETY_INVALID' USING ERRCODE='22023'; END IF;
 IF r.version<>p_expected_version OR r.status NOT IN ('pending','approved') OR NOT advertising_review_private.is_current(r) THEN
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='PT409'; END IF;
 url_hash:=advertising_link_safety_private.destination(r);
 IF url_hash IS NULL THEN RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='PT409'; END IF;
 h:=encode(sha256(convert_to(jsonb_build_object('actor',p_actor_user_id,'identity',p_identity_id,'mode',p_actor_mode,
  'review',p_review_id,'version',p_expected_version,'policy',p_policy_version,'destination',url_hash)::text,'UTF8')),'hex');
 PERFORM pg_advisory_xact_lock(hashtextextended('advertising-link-safety-request:'||p_request_id::text,0));
 SELECT * INTO j FROM advertising_link_safety_private.jobs WHERE id=p_request_id;
 IF FOUND THEN
  IF j.command_sha256<>h THEN RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='PT409'; END IF;
  RETURN jsonb_build_object('outcome','existing','job',advertising_link_safety_private.job_projection(j));
 END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('advertising-link-safety-url:'||url_hash||':'||p_policy_version,0));
 -- A current positive provider response must be reused until its exact expiry.
 -- A no-match conclusion is reusable only for this identical saved review.
 SELECT * INTO cached FROM advertising_link_safety_private.jobs WHERE destination_sha256=url_hash AND policy_version=p_policy_version
  AND ((cached_threat IS NOT NULL AND (cached_threat->>'expiresAt')::bigint>n)
   OR (state='completed' AND (result->>'expiresAt')::bigint>n
    AND (result->>'verdict'='threat_detected' OR (review_id=r.id AND draft_revision=r.draft_revision AND snapshot_sha256=r.snapshot_sha256))))
  ORDER BY (coalesce(cached_threat,result)->>'verdict'='threat_detected') DESC,created_at DESC,id DESC LIMIT 1;
 SELECT * INTO running FROM advertising_link_safety_private.jobs WHERE destination_sha256=url_hash AND policy_version=p_policy_version
  AND source='lookup' AND state='running' ORDER BY created_at DESC,id DESC LIMIT 1 FOR UPDATE;
 IF running.id IS NOT NULL AND running.created_at>n-60000 THEN
  IF running.review_id=r.id AND running.draft_revision=r.draft_revision AND running.snapshot_sha256=r.snapshot_sha256 THEN
   RETURN jsonb_build_object('outcome','existing','job',advertising_link_safety_private.job_projection(running)); END IF;
  RETURN jsonb_build_object('outcome','limited','job',NULL);
 END IF;
 IF running.id IS NOT NULL THEN
  -- Only an explicit fresh claim retires an interrupted reservation. A read or
  -- the passage of time alone never schedules another provider operation.
  UPDATE advertising_link_safety_private.jobs SET state='unknown',finished_at=n,error='interrupted',
   finish_sha256=encode(sha256(convert_to('interrupted:'||id::text,'UTF8')),'hex') WHERE id=running.id;
  PERFORM advertising_link_safety_private.backoff(running.created_at,60000);
 END IF;
 -- All admission counts, including uncertain requests, are serialized before I/O.
 SELECT blocked_until INTO blocked FROM advertising_link_safety_private.provider_state WHERE singleton FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'AD_LINK_SAFETY_UNAVAILABLE' USING ERRCODE='55000'; END IF;
 day_start:=(n/86400000)*86400000;
 IF (SELECT count(*) FROM advertising_link_safety_private.jobs WHERE created_at>=day_start)>=2000
  OR (SELECT count(*) FROM advertising_link_safety_private.jobs WHERE actor_user_id=p_actor_user_id AND created_at>=day_start)>=100 THEN
  RETURN jsonb_build_object('outcome','limited','job',NULL); END IF;
 IF cached.id IS NOT NULL THEN
  cached_result:=coalesce(cached.cached_threat,cached.result);
  INSERT INTO advertising_link_safety_private.jobs(id,actor_user_id,actor_identity_id,actor_mode,review_id,claim_review_version,
   draft_revision,snapshot_sha256,destination_sha256,policy_version,command_sha256,source,state,created_at,finished_at,result,finish_sha256)
  VALUES(p_request_id,p_actor_user_id,p_identity_id,p_actor_mode,r.id,r.version,r.draft_revision,r.snapshot_sha256,url_hash,p_policy_version,h,
   'cache','completed',n,greatest(n,(cached_result->>'checkedAt')::bigint),cached_result,
   encode(sha256(convert_to(cached_result::text,'UTF8')),'hex')) RETURNING * INTO j;
  RETURN jsonb_build_object('outcome','existing','job',advertising_link_safety_private.job_projection(j));
 END IF;
 -- Lock order stays provider_state -> lookup_budget. Missing or inconsistent
 -- accounting cannot grant an external lookup. Cached reads above cost nothing.
 SELECT utc_day, reservations INTO budget_day, used_slots
 FROM advertising_link_safety_private.lookup_budget WHERE singleton FOR UPDATE;
 IF NOT FOUND OR budget_day > request_day OR request_day <> (clock_timestamp() AT TIME ZONE 'UTC')::date THEN
  RAISE EXCEPTION 'AD_LINK_SAFETY_UNAVAILABLE' USING ERRCODE='55000';
 END IF;
 IF budget_day < request_day THEN used_slots:=0; END IF;
 IF (SELECT count(*) FROM advertising_link_safety_private.jobs WHERE source='lookup' AND created_at>=day_start)>used_slots THEN
  RAISE EXCEPTION 'AD_LINK_SAFETY_UNAVAILABLE' USING ERRCODE='55000';
 END IF;
 IF blocked>n OR used_slots>=500
  OR (SELECT count(*) FROM advertising_link_safety_private.jobs WHERE source='lookup' AND actor_user_id=p_actor_user_id AND created_at>=day_start)>=20
  OR EXISTS(SELECT 1 FROM advertising_link_safety_private.jobs WHERE destination_sha256=url_hash AND policy_version=p_policy_version
    AND source='lookup' AND created_at>n-60000) THEN RETURN jsonb_build_object('outcome','limited','job',NULL); END IF;
 INSERT INTO advertising_link_safety_private.jobs(id,actor_user_id,actor_identity_id,actor_mode,review_id,claim_review_version,
  draft_revision,snapshot_sha256,destination_sha256,policy_version,command_sha256,source,state,created_at)
 VALUES(p_request_id,p_actor_user_id,p_identity_id,p_actor_mode,r.id,r.version,r.draft_revision,r.snapshot_sha256,url_hash,p_policy_version,h,'lookup','running',n) RETURNING * INTO j;
 -- Do not grant the caller a dispatch if the trigger is missing or disabled.
 IF NOT EXISTS (SELECT 1 FROM advertising_link_safety_private.lookup_budget
               WHERE singleton AND utc_day=request_day AND reservations=used_slots+1) THEN
  RAISE EXCEPTION 'AD_LINK_SAFETY_UNAVAILABLE' USING ERRCODE='55000';
 END IF;
 RETURN jsonb_build_object('outcome','claimed','job',advertising_link_safety_private.job_projection(j));
END;
$function$;
DO $lookup_budget_guard$
DECLARE observed text;
BEGIN
 SELECT digest INTO STRICT observed FROM (
WITH catalog AS (
WITH retained AS (
WITH retained AS (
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
), ai AS (
-- Entire additive namespace, matching public RPC names and Storage policy.
-- Empty means exact absence; any unexpected overload, ACL, policy or object drifts.
WITH ns AS (SELECT * FROM pg_namespace WHERE nspname='advertising_review_ai_private'),
 funcs AS (SELECT p.*,n.nspname,l.lanname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN pg_language l ON l.oid=p.prolang WHERE n.nspname='advertising_review_ai_private'),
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
  WHERE p.polname LIKE 'advertising_review_ai_%'),
 'outside_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,'enabled',t.tgenabled::text,
  'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY n.nspname,c.relname,t.tgname),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE NOT t.tgisinternal AND n.nspname<>'advertising_review_ai_private'
   AND (t.tgname LIKE '%advertising_review_ai%' OR t.tgfoid IN (SELECT oid FROM funcs))),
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
) SELECT retained.result||jsonb_build_object('ai',ai.result) AS result FROM retained,ai
), link_safety AS (
-- Entire additive namespace, matching public RPC names and Storage policy.
-- Empty means exact absence; any unexpected overload, ACL, policy or object drifts.
WITH ns AS (SELECT * FROM pg_namespace WHERE nspname='advertising_link_safety_private'),
 funcs AS (SELECT p.*,n.nspname,l.lanname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN pg_language l ON l.oid=p.prolang WHERE n.nspname='advertising_link_safety_private' OR (n.nspname='public' AND p.proname LIKE '%advertising_link_safety%')),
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
  WHERE p.polname LIKE 'advertising_link_safety_%'),
 'outside_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,'enabled',t.tgenabled::text,
  'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY n.nspname,c.relname,t.tgname),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE NOT t.tgisinternal AND n.nspname<>'advertising_link_safety_private'
   AND (t.tgname LIKE '%advertising_link_safety%' OR t.tgfoid IN (SELECT oid FROM funcs))),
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
) SELECT retained.result||jsonb_build_object('linkSafety',link_safety.result) AS result FROM retained,link_safety
) SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') AS digest FROM catalog
 ) q;
 IF observed IS DISTINCT FROM '73ab925de5054add0fa1eaaef926bf7cb66153845d3d7b09069d350c9200e1bf' THEN
  RAISE EXCEPTION 'LOOKUP_BUDGET_VERIFICATION_FAILED' USING ERRCODE='55000';
 END IF;
 IF observed IN ('f14d41133e26f23ba65f83f0b69a8fa6b2f79a30d2fca495b258c10fd86508f2','73ab925de5054add0fa1eaaef926bf7cb66153845d3d7b09069d350c9200e1bf') THEN
  IF NOT EXISTS (SELECT 1 FROM advertising_link_safety_private.provider_state WHERE singleton) THEN
   RAISE EXCEPTION 'LOOKUP_BUDGET_PROVIDER_STATE_MISSING' USING ERRCODE='55000';
  END IF;
 END IF;
 IF observed = '73ab925de5054add0fa1eaaef926bf7cb66153845d3d7b09069d350c9200e1bf' THEN
  IF NOT EXISTS (
   SELECT 1 FROM advertising_link_safety_private.lookup_budget b
   WHERE b.singleton AND b.utc_day <= (clock_timestamp() AT TIME ZONE 'UTC')::date
    AND b.reservations BETWEEN 0 AND 500
    AND b.reservations = (
     SELECT count(*) FROM advertising_link_safety_private.jobs j
     WHERE j.source='lookup' AND j.created_at >= (b.utc_day - DATE '1970-01-01')::bigint * 86400000)
    AND NOT EXISTS (
     SELECT 1 FROM advertising_link_safety_private.jobs j
     WHERE j.source='lookup' AND j.created_at >= (b.utc_day - DATE '1970-01-01' + 1)::bigint * 86400000)
  ) THEN RAISE EXCEPTION 'LOOKUP_BUDGET_STATE_INVALID' USING ERRCODE='55000'; END IF;
 END IF;
 -- Local to this transaction. The receipt uses the checked observation once.
 PERFORM set_config('selqiro.lookup_budget_digest',observed,true);
END;
$lookup_budget_guard$;
COMMIT;

-- ACK only after commit. A separate verify.sql readback is still required.
BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;
SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL datestyle='ISO, MDY';
SET LOCAL jit=off;
SET LOCAL statement_timeout='25s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='30s';
-- Existing project administrator, exact retained engine and schema authority.
-- No role, administrator membership, Storage policy, bucket or object changes.
DO $advertising_review_hardening_authority$
BEGIN
 IF current_user<>'postgres' OR current_setting('server_version_num')::integer<>170006
  OR NOT has_database_privilege(current_user,current_database(),'CREATE')
  OR NOT coalesce(has_schema_privilege(current_user,to_regnamespace('public'),'CREATE'),false)
  OR NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass('advertising_drafts_private.drafts')
   AND pg_get_userbyid(relowner)=current_user AND relkind='r')
  OR NOT EXISTS(SELECT 1 FROM pg_proc WHERE oid=to_regprocedure('advertising_drafts_private.valid_fields(text)')
   AND pg_get_userbyid(proowner)=current_user AND prokind='f') THEN
  RAISE EXCEPTION 'ADVERTISING_REVIEW_HARDENING_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501';
 END IF;
END;
$advertising_review_hardening_authority$;
DO $lookup_budget_guard$
DECLARE observed text;
BEGIN
 SELECT digest INTO STRICT observed FROM (
WITH catalog AS (
WITH retained AS (
WITH retained AS (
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
), ai AS (
-- Entire additive namespace, matching public RPC names and Storage policy.
-- Empty means exact absence; any unexpected overload, ACL, policy or object drifts.
WITH ns AS (SELECT * FROM pg_namespace WHERE nspname='advertising_review_ai_private'),
 funcs AS (SELECT p.*,n.nspname,l.lanname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN pg_language l ON l.oid=p.prolang WHERE n.nspname='advertising_review_ai_private'),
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
  WHERE p.polname LIKE 'advertising_review_ai_%'),
 'outside_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,'enabled',t.tgenabled::text,
  'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY n.nspname,c.relname,t.tgname),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE NOT t.tgisinternal AND n.nspname<>'advertising_review_ai_private'
   AND (t.tgname LIKE '%advertising_review_ai%' OR t.tgfoid IN (SELECT oid FROM funcs))),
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
) SELECT retained.result||jsonb_build_object('ai',ai.result) AS result FROM retained,ai
), link_safety AS (
-- Entire additive namespace, matching public RPC names and Storage policy.
-- Empty means exact absence; any unexpected overload, ACL, policy or object drifts.
WITH ns AS (SELECT * FROM pg_namespace WHERE nspname='advertising_link_safety_private'),
 funcs AS (SELECT p.*,n.nspname,l.lanname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN pg_language l ON l.oid=p.prolang WHERE n.nspname='advertising_link_safety_private' OR (n.nspname='public' AND p.proname LIKE '%advertising_link_safety%')),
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
  WHERE p.polname LIKE 'advertising_link_safety_%'),
 'outside_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,'enabled',t.tgenabled::text,
  'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY n.nspname,c.relname,t.tgname),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE NOT t.tgisinternal AND n.nspname<>'advertising_link_safety_private'
   AND (t.tgname LIKE '%advertising_link_safety%' OR t.tgfoid IN (SELECT oid FROM funcs))),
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
) SELECT retained.result||jsonb_build_object('linkSafety',link_safety.result) AS result FROM retained,link_safety
) SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') AS digest FROM catalog
 ) q;
 IF observed IS DISTINCT FROM '73ab925de5054add0fa1eaaef926bf7cb66153845d3d7b09069d350c9200e1bf' THEN
  RAISE EXCEPTION 'LOOKUP_BUDGET_VERIFICATION_FAILED' USING ERRCODE='55000';
 END IF;
 IF observed IN ('f14d41133e26f23ba65f83f0b69a8fa6b2f79a30d2fca495b258c10fd86508f2','73ab925de5054add0fa1eaaef926bf7cb66153845d3d7b09069d350c9200e1bf') THEN
  IF NOT EXISTS (SELECT 1 FROM advertising_link_safety_private.provider_state WHERE singleton) THEN
   RAISE EXCEPTION 'LOOKUP_BUDGET_PROVIDER_STATE_MISSING' USING ERRCODE='55000';
  END IF;
 END IF;
 IF observed = '73ab925de5054add0fa1eaaef926bf7cb66153845d3d7b09069d350c9200e1bf' THEN
  IF NOT EXISTS (
   SELECT 1 FROM advertising_link_safety_private.lookup_budget b
   WHERE b.singleton AND b.utc_day <= (clock_timestamp() AT TIME ZONE 'UTC')::date
    AND b.reservations BETWEEN 0 AND 500
    AND b.reservations >= (
     SELECT count(*) FROM advertising_link_safety_private.jobs j
     WHERE j.source='lookup' AND j.created_at >= (b.utc_day - DATE '1970-01-01')::bigint * 86400000)
    AND NOT EXISTS (
     SELECT 1 FROM advertising_link_safety_private.jobs j
     WHERE j.source='lookup' AND j.created_at >= (b.utc_day - DATE '1970-01-01' + 1)::bigint * 86400000)
  ) THEN RAISE EXCEPTION 'LOOKUP_BUDGET_STATE_INVALID' USING ERRCODE='55000'; END IF;
 END IF;
 -- Local to this transaction. The receipt uses the checked observation once.
 PERFORM set_config('selqiro.lookup_budget_digest',observed,true);
END;
$lookup_budget_guard$;
WITH observed AS (SELECT current_setting('selqiro.lookup_budget_digest') AS digest),
 state AS (SELECT digest,CASE WHEN digest='f14d41133e26f23ba65f83f0b69a8fa6b2f79a30d2fca495b258c10fd86508f2' THEN 'before'
 WHEN digest='73ab925de5054add0fa1eaaef926bf7cb66153845d3d7b09069d350c9200e1bf' THEN 'after' ELSE 'unknown' END AS state FROM observed)
SELECT jsonb_build_object('format','selqiro-profile-news-release-v1',
 'run_nonce','__RUN_NONCE__','stage','apply','state',state,
 'recognized',state IN('before','after'),'news_verified',state='after','authority_verified',state='after',
 'read_only',false,'baseline_sha256','f14d41133e26f23ba65f83f0b69a8fa6b2f79a30d2fca495b258c10fd86508f2',
 'installed_sha256',CASE WHEN state='before' THEN NULL ELSE digest END) AS result FROM state;
ROLLBACK;
