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
) AS result;
