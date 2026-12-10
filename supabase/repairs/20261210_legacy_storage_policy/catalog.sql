-- Metadata only, plus the single non-user hosted project settings row.
-- Used before/after by build_release.py inside an anonymous block.
WITH storage_policy AS MATERIALIZED (
 SELECT p.oid,p.polrelid,p.polname,jsonb_build_object(
  'relation',n.nspname||'.'||c.relname,'name',p.polname,'command',p.polcmd,
  'permissive',p.polpermissive,'roles',(SELECT jsonb_agg(
   CASE WHEN r=0 THEN 'PUBLIC' ELSE pg_get_userbyid(r) END
   ORDER BY (CASE WHEN r=0 THEN 'PUBLIC' ELSE pg_get_userbyid(r) END) COLLATE "C") FROM unnest(p.polroles) r),
  'using_sha256',encode(sha256(convert_to(pg_get_expr(p.polqual,p.polrelid),'UTF8')),'hex'),
  'check_sha256',encode(sha256(convert_to(pg_get_expr(p.polwithcheck,p.polrelid),'UTF8')),'hex')) facts
 FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname='storage' AND c.relname IN('objects','buckets')
),relation_metadata AS MATERIALIZED (
 SELECT n.nspname||'.'||c.relname name,jsonb_build_object(
  'name',n.nspname||'.'||c.relname,'oid',c.oid::text,'kind',c.relkind,'persistence',c.relpersistence,
  'owner',pg_get_userbyid(c.relowner),'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,
  'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
    'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
    'privilege',x.privilege_type,'grantable',x.is_grantable)
    ORDER BY x.grantor,x.grantee,x.privilege_type),'[]'::jsonb)
    FROM aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) x),
  'columns',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',a.attname,
    'type',format_type(a.atttypid,a.atttypmod),'not_null',a.attnotnull,
    'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
      'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
      'privilege',x.privilege_type,'grantable',x.is_grantable)
      ORDER BY x.grantor,x.grantee,x.privilege_type),'[]'::jsonb) FROM aclexplode(a.attacl) x))
    ORDER BY a.attnum),'[]'::jsonb) FROM pg_attribute a
    WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped)) facts
 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE (n.nspname='storage' AND c.relname IN('objects','buckets'))
 OR (n.nspname='public' AND c.relname IN('messages','conversations','conversation_participants'))
),public_fences AS MATERIALIZED (
 SELECT p.polrelid::regclass::text relation,jsonb_build_object('relation',p.polrelid::regclass::text,
  'name',p.polname,'command',p.polcmd,'permissive',p.polpermissive,'roles',(SELECT jsonb_agg(
   pg_get_userbyid(r) ORDER BY pg_get_userbyid(r) COLLATE "C") FROM unnest(p.polroles) r),
  'using',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid)) facts
 FROM pg_policy p WHERE p.polrelid IN('public.messages'::regclass,'public.conversations'::regclass,
  'public.conversation_participants'::regclass) AND p.polname='legacy_browser_retired_v1'
),referenced_helpers AS MATERIALIZED (
 SELECT DISTINCT p.oid,p.oid::regprocedure::text signature,
  jsonb_build_object('signature',p.oid::regprocedure::text,'oid',p.oid::text,
   'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
   'owner',pg_get_userbyid(p.proowner),'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object(
    'grantor',pg_get_userbyid(x.grantor),'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
    'privilege',x.privilege_type,'grantable',x.is_grantable)
    ORDER BY x.grantor,x.grantee,x.privilege_type),'[]'::jsonb)
    FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x)) facts
 FROM storage_policy sp JOIN pg_depend d ON d.classid='pg_policy'::regclass AND d.objid=sp.oid
 JOIN pg_proc p ON d.refclassid='pg_proc'::regclass AND d.refobjid=p.oid
 WHERE sp.polname NOT IN('Participants can upload message images','Participants can view message images')
),role_metadata AS MATERIALIZED (
 SELECT oid,rolname,jsonb_build_object('name',rolname,'oid',oid::text,'super',rolsuper,
  'bypass_rls',rolbypassrls,'create_role',rolcreaterole,'create_db',rolcreatedb,
  'login',rolcanlogin,'inherit',rolinherit) facts
 FROM pg_roles WHERE rolname IN('postgres','supabase_storage_admin','anon','authenticated')
)
SELECT jsonb_build_object(
 'target',(SELECT coalesce(jsonb_agg(facts ORDER BY (facts->>'relation') COLLATE "C",polname COLLATE "C"),'[]'::jsonb)
  FROM storage_policy WHERE polname IN('Participants can upload message images','Participants can view message images')),
 'remaining',(SELECT coalesce(jsonb_agg(facts ORDER BY (facts->>'relation') COLLATE "C",polname COLLATE "C"),'[]'::jsonb)
  FROM storage_policy WHERE polname NOT IN('Participants can upload message images','Participants can view message images')),
 'relations',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM relation_metadata),
 'public_fences',(SELECT coalesce(jsonb_agg(facts ORDER BY relation COLLATE "C"),'[]'::jsonb) FROM public_fences),
 'helpers',(SELECT coalesce(jsonb_agg(facts ORDER BY signature COLLATE "C"),'[]'::jsonb) FROM referenced_helpers),
 'roles',(SELECT coalesce(jsonb_agg(facts ORDER BY rolname COLLATE "C"),'[]'::jsonb) FROM role_metadata),
 'memberships',(SELECT coalesce(jsonb_agg(jsonb_build_object('role',pg_get_userbyid(m.roleid),
   'member',pg_get_userbyid(m.member),'grantor',pg_get_userbyid(m.grantor),'admin',m.admin_option,
   'inherit',m.inherit_option,'set',m.set_option) ORDER BY m.roleid,m.member,m.grantor),'[]'::jsonb)
   FROM pg_auth_members m WHERE m.roleid IN(SELECT oid FROM role_metadata) OR m.member IN(SELECT oid FROM role_metadata)),
 'settings',(SELECT coalesce(jsonb_agg(jsonb_build_object('singleton',singleton,'project_ref',project_ref,
   'instance_id',instance_id,'release_id',release_id,'enabled',enabled,'release_ready',release_ready,
   'storage_authority_version',storage_authority_version) ORDER BY singleton),'[]'::jsonb)
   FROM listing_publication_private.hosted_preview_settings)
) INTO observed;
