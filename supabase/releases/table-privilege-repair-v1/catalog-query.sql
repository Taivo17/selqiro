-- Catalog metadata only. No application, account, bucket configuration or object rows.
-- All non-system function bodies are hashed, never returned as source text.
WITH namespaces AS (
 SELECT oid,nspname,nspowner,nspacl FROM pg_namespace
 WHERE nspname NOT IN ('pg_catalog','information_schema') AND nspname NOT LIKE 'pg_%'
), relations AS (
 SELECT c.*,n.nspname FROM pg_class c JOIN namespaces n ON n.oid=c.relnamespace
 WHERE c.relkind IN ('r','p','v','m','S','f')
)
SELECT jsonb_build_object(
 'format','selqiro-table-privilege-catalog-v1',
 'server_version_num',current_setting('server_version_num'),
 'database',(SELECT jsonb_build_object('name',datname,'owner',pg_get_userbyid(datdba),'acl',coalesce(datacl,acldefault('d',datdba))::text) FROM pg_database WHERE datname=current_database()),
 'roles',(SELECT jsonb_agg(jsonb_build_object('name',rolname,'super',rolsuper,'bypass_rls',rolbypassrls,'login',rolcanlogin,'inherit',rolinherit,'create_role',rolcreaterole,'create_db',rolcreatedb,'replication',rolreplication,'config_sha256',encode(sha256(convert_to(coalesce(rolconfig::text,''),'UTF8')),'hex')) ORDER BY rolname) FROM pg_roles),
 'membership',(SELECT coalesce(jsonb_agg(jsonb_build_object('role',pg_get_userbyid(roleid),'member',pg_get_userbyid(member),'grantor',pg_get_userbyid(grantor),'admin',admin_option,'inherit',inherit_option,'set',set_option) ORDER BY roleid,member),'[]'::jsonb) FROM pg_auth_members),
 'role_settings',(SELECT coalesce(jsonb_agg(jsonb_build_object('database',setdatabase::text,'role',setrole::text,'config_sha256',encode(sha256(convert_to(setconfig::text,'UTF8')),'hex')) ORDER BY setdatabase,setrole),'[]'::jsonb) FROM pg_db_role_setting),
 'storage_policy_authority',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',name,'context',context,'type',vartype,'value_sha256',encode(sha256(convert_to(setting,'UTF8')),'hex')) ORDER BY name),'[]'::jsonb) FROM pg_settings WHERE name='supautils.policy_grants'),
 'namespaces',(SELECT jsonb_agg(jsonb_build_object('name',nspname,'owner',pg_get_userbyid(nspowner),'acl',coalesce(nspacl,acldefault('n',nspowner))::text) ORDER BY nspname) FROM namespaces),
 'extensions',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',extname,'owner',pg_get_userbyid(extowner),'namespace',(SELECT nspname FROM pg_namespace WHERE oid=extnamespace),'version',extversion,'relocatable',extrelocatable,'config',extconfig,'condition',extcondition) ORDER BY extname),'[]'::jsonb) FROM pg_extension),
 'default_acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('owner',pg_get_userbyid(d.defaclrole),'namespace',n.nspname,'type',d.defaclobjtype,'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY a.grantee,a.grantor,a.privilege_type),'[]'::jsonb) FROM aclexplode(d.defaclacl) a)) ORDER BY d.defaclrole,d.defaclnamespace,d.defaclobjtype),'[]'::jsonb) FROM pg_default_acl d LEFT JOIN pg_namespace n ON n.oid=d.defaclnamespace),
 'relations',(SELECT jsonb_agg(jsonb_build_object(
  'name',c.nspname||'.'||c.relname,'owner',pg_get_userbyid(c.relowner),'kind',c.relkind,'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,'options',c.reloptions,
  'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY a.grantee,a.grantor,a.privilege_type),'[]'::jsonb) FROM aclexplode(coalesce(c.relacl,acldefault(CASE WHEN c.relkind='S' THEN 'S'::"char" ELSE 'r'::"char" END,c.relowner))) a),
  'columns',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',at.attname,'number',at.attnum,'type',format_type(at.atttypid,at.atttypmod),'not_null',at.attnotnull,'identity',at.attidentity,'generated',at.attgenerated,
   'default',pg_get_expr(ad.adbin,ad.adrelid),
   'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY a.grantee,a.grantor,a.privilege_type),'[]'::jsonb) FROM aclexplode(nullif(at.attacl,ARRAY[]::aclitem[])) a)) ORDER BY at.attnum),'[]'::jsonb)
   FROM pg_attribute at LEFT JOIN pg_attrdef ad ON ad.adrelid=at.attrelid AND ad.adnum=at.attnum WHERE at.attrelid=c.oid AND at.attnum>0 AND NOT at.attisdropped),
  'policies',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',p.polname,'command',p.polcmd,'permissive',p.polpermissive,'roles',ARRAY(SELECT CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END FROM unnest(p.polroles) x ORDER BY 1),'using',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY p.polname),'[]'::jsonb) FROM pg_policy p WHERE p.polrelid=c.oid),
  'constraints',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),'validated',convalidated) ORDER BY conname),'[]'::jsonb) FROM pg_constraint WHERE conrelid=c.oid),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',tgname,'enabled',tgenabled,'definition',pg_get_triggerdef(oid)) ORDER BY tgname),'[]'::jsonb) FROM pg_trigger WHERE tgrelid=c.oid AND NOT tgisinternal),
  'indexes',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',ic.relname,'definition',pg_get_indexdef(ix.indexrelid),'valid',ix.indisvalid,'ready',ix.indisready,'unique',ix.indisunique) ORDER BY ic.relname),'[]'::jsonb) FROM pg_index ix JOIN pg_class ic ON ic.oid=ix.indexrelid WHERE ix.indrelid=c.oid),
  'rules',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',rulename,'definition',pg_get_ruledef(oid)) ORDER BY rulename),'[]'::jsonb) FROM pg_rewrite WHERE ev_class=c.oid)
 ) ORDER BY c.nspname,c.relname) FROM relations c),
 'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object(
  'signature',n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')','owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',(SELECT lanname FROM pg_language WHERE oid=p.prolang),
  'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
  'cost',p.procost,'rows',p.prorows,'return_type',p.prorettype::regtype::text,'returns_set',p.proretset,
  'argnames',p.proargnames,'argmodes',p.proargmodes,'all_arg_types',p.proallargtypes,'arg_count',p.pronargs,'default_arg_count',p.pronargdefaults,
  'arg_defaults',pg_get_expr(p.proargdefaults,0),'variadic',p.provariadic::text,'support',p.prosupport::text,'transforms',p.protrftypes,
  'config_sha256',encode(sha256(convert_to(coalesce(p.proconfig::text,''),'UTF8')),'hex'),
  'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
  'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY a.grantee,a.grantor,a.privilege_type),'[]'::jsonb) FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
  'anon_execute',has_function_privilege('anon',p.oid,'EXECUTE'),'authenticated_execute',has_function_privilege('authenticated',p.oid,'EXECUTE'),
  'service_execute',has_function_privilege('service_role',p.oid,'EXECUTE'),'writer_execute',has_function_privilege('selqiro_listing_contact_writer_v1',p.oid,'EXECUTE')
 ) ORDER BY n.nspname,p.proname,oidvectortypes(p.proargtypes)),'[]'::jsonb) FROM pg_proc p JOIN namespaces n ON n.oid=p.pronamespace WHERE p.prokind IN ('f','p'))
) AS result;
