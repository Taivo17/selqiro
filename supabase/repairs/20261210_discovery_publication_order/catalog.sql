-- Catalog metadata and one non-user hosted-settings/installation row only.
-- Target definition hashes are separated; their owner, ACL and other attributes remain in authority.
WITH funcs AS MATERIALIZED (
 SELECT p.*,n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')' signature,
  encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex') definition_sha256,
  n.nspname='discovery_private' AND p.proname IN('refresh','search') target
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname='discovery_private' OR (n.nspname='public' AND p.proname IN(
  'search_public_marketplace_location_v1','search_public_services_location_v1','search_public_jobs_location_v1'))
),relations AS MATERIALIZED (
 SELECT c.*,n.nspname||'.'||c.relname name FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE c.oid IN('discovery_private.offers'::regclass,'discovery_private.installation'::regclass,
  'public.horse_offers'::regclass,'offer_location_private.horse_locations'::regclass,
  'offer_location_private.command_locations'::regclass,'listing_publication_private.hosted_preview_settings'::regclass)
)
SELECT jsonb_build_object(
 'target',(SELECT jsonb_agg(jsonb_build_object('signature',signature,'owner',pg_get_userbyid(proowner),
  'definition_sha256',definition_sha256) ORDER BY signature COLLATE "C") FROM funcs WHERE target),
 'protected',(SELECT jsonb_agg(jsonb_build_object('signature',signature,'owner',pg_get_userbyid(proowner),
  'definition_sha256',definition_sha256) ORDER BY signature COLLATE "C") FROM funcs WHERE NOT target),
 'functions',(SELECT jsonb_agg(jsonb_build_object('signature',signature,'oid',oid::text,
  'owner',pg_get_userbyid(proowner),'acl',proacl::text,'config',proconfig,'definer',prosecdef,
  'volatility',provolatile,'parallel',proparallel,'strict',proisstrict,'leakproof',proleakproof,
  'kind',prokind,'language',(SELECT lanname FROM pg_language WHERE oid=prolang),'cost',procost,'rows',prorows,
  'support',prosupport::text,'definition',CASE WHEN target THEN NULL ELSE definition_sha256 END)
  ORDER BY signature COLLATE "C") FROM funcs),
 'projection',jsonb_build_object(
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',attname,'type',format_type(atttypid,atttypmod),
   'not_null',attnotnull,'collation',CASE WHEN attcollation=0 THEN NULL ELSE attcollation::regcollation::text END)
   ORDER BY attnum) FROM pg_attribute WHERE attrelid='discovery_private.offers'::regclass AND attnum>0 AND NOT attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),
   'validated',convalidated,'deferrable',condeferrable,'initially_deferred',condeferred) ORDER BY conname)
   FROM pg_constraint WHERE conrelid='discovery_private.offers'::regclass),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('name',c.relname,'definition',pg_get_indexdef(c.oid),
   'valid',i.indisvalid,'ready',i.indisready,'live',i.indislive) ORDER BY c.relname)
   FROM pg_index i JOIN pg_class c ON c.oid=i.indexrelid WHERE i.indrelid='discovery_private.offers'::regclass)),
 'relations',(SELECT jsonb_agg(jsonb_build_object('name',r.name,'oid',r.oid::text,
  'owner',pg_get_userbyid(r.relowner),'kind',r.relkind,'persistence',r.relpersistence,'acl',r.relacl::text,
  'rls',r.relrowsecurity,'force_rls',r.relforcerowsecurity,'partition',r.relispartition,
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',attname,'type',format_type(atttypid,atttypmod),
    'not_null',attnotnull,'acl',attacl::text,'identity',attidentity,'generated',attgenerated) ORDER BY attnum)
    FROM pg_attribute WHERE attrelid=r.oid AND attnum>0 AND NOT attisdropped),
  'constraints',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),
    'validated',convalidated) ORDER BY conname),'[]'::jsonb) FROM pg_constraint WHERE conrelid=r.oid),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',tgname,'definition',pg_get_triggerdef(oid),
    'enabled',tgenabled) ORDER BY tgname),'[]'::jsonb) FROM pg_trigger WHERE tgrelid=r.oid AND NOT tgisinternal),
  'policies',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',polname,'command',polcmd,
    'permissive',polpermissive,'roles',polroles::text,'using',pg_get_expr(polqual,polrelid),
    'check',pg_get_expr(polwithcheck,polrelid)) ORDER BY polname),'[]'::jsonb) FROM pg_policy WHERE polrelid=r.oid))
  ORDER BY r.name COLLATE "C") FROM relations r),
 'triggers',(SELECT jsonb_agg(jsonb_build_object('relation',tgrelid::regclass::text,'name',tgname,
  'definition',pg_get_triggerdef(oid),'enabled',tgenabled) ORDER BY tgrelid::regclass::text COLLATE "C",tgname COLLATE "C")
  FROM pg_trigger WHERE (tgrelid='public.horse_offers'::regclass AND tgname='zz_discovery_horse_source')
   OR (tgrelid='offer_location_private.horse_locations'::regclass AND tgname='discovery_horse_binding')),
 'schemas',(SELECT jsonb_agg(jsonb_build_object('name',nspname,'oid',oid::text,'owner',pg_get_userbyid(nspowner),
  'acl',nspacl::text) ORDER BY nspname) FROM pg_namespace WHERE nspname IN('discovery_private','discovery_geo_private')),
 'roles',(SELECT jsonb_agg(jsonb_build_object('name',rolname,'oid',oid::text,'super',rolsuper,'bypass_rls',rolbypassrls,
  'create_role',rolcreaterole,'create_db',rolcreatedb,'login',rolcanlogin,'inherit',rolinherit) ORDER BY rolname)
  FROM pg_roles WHERE rolname IN('postgres','anon','authenticated','service_role')),
 'memberships',(SELECT coalesce(jsonb_agg(jsonb_build_object('role',pg_get_userbyid(roleid),
  'member',pg_get_userbyid(member),'grantor',pg_get_userbyid(grantor),'admin',admin_option,
  'inherit',inherit_option,'set',set_option) ORDER BY roleid,member,grantor),'[]'::jsonb)
  FROM pg_auth_members WHERE roleid IN(SELECT oid FROM pg_roles WHERE rolname IN('postgres','anon','authenticated','service_role'))
   OR member IN(SELECT oid FROM pg_roles WHERE rolname IN('postgres','anon','authenticated','service_role'))),
 'installation',(SELECT coalesce(jsonb_agg(to_jsonb(i) ORDER BY singleton),'[]'::jsonb) FROM discovery_private.installation i),
 'settings',(SELECT coalesce(jsonb_agg(jsonb_build_object('singleton',singleton,'project_ref',project_ref,
  'instance_id',instance_id,'release_id',release_id,'enabled',enabled,'release_ready',release_ready,
  'storage_authority_version',storage_authority_version) ORDER BY singleton),'[]'::jsonb)
  FROM listing_publication_private.hosted_preview_settings)
) INTO observed;
