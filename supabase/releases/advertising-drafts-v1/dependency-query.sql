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
) AS result;
