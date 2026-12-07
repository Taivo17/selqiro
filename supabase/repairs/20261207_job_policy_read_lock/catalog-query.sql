WITH functions AS MATERIALIZED (
 SELECT n.nspname||'.'||p.proname name,p.oid::regprocedure::text signature,jsonb_build_object('signature',p.oid::regprocedure::text,'owner',pg_get_userbyid(p.proowner),
 'language',l.lanname,'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,
 'leakproof',p.proleakproof,'parallel',p.proparallel,'result',pg_get_function_result(p.oid),
 'arguments',p.proargnames,'defaults',pg_get_expr(p.proargdefaults,0),'config',p.proconfig,
 'body',encode(sha256(convert_to((p.prosrc)::text,'UTF8')),'hex'),'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
 'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'privilege',x.privilege_type,'grantable',x.is_grantable)
 ORDER BY pg_get_userbyid(x.grantor) COLLATE "C",(CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type COLLATE "C"),'[]'::jsonb)
 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x)) facts
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang
 WHERE n.nspname||'.'||p.proname=ANY(ARRAY['jobs_private.accept_policies','jobs_private.current_policies','jobs_private.mutate','jobs_private.require_actor','jobs_private.require_available_accounts_v1','listing_publication_private.assert_hosted_preview_actor','listing_publication_private.hosted_storage_contract_ready','listing_publication_private.require_actor','public.current_user_has_identity_access','public.get_my_job_policies_v1','public.listing_actor_uid_hosted_v1','public.lock_listing_creation_actor_v1']::text[])
), observed AS MATERIALIZED (
 SELECT jsonb_build_object('functions',(SELECT coalesce(jsonb_agg(facts ORDER BY signature COLLATE "C"),'[]'::jsonb)
 FROM functions WHERE name<>'public.get_my_job_policies_v1')) b,
 jsonb_build_object('functions',(SELECT coalesce(jsonb_agg(facts ORDER BY signature COLLATE "C"),'[]'::jsonb)
 FROM functions WHERE name='public.get_my_job_policies_v1')) t
), authority AS MATERIALIZED (WITH authority_relations AS MATERIALIZED (
 SELECT n.nspname||'.'||c.relname name,jsonb_build_object('name',n.nspname||'.'||c.relname,'kind',c.relkind,
 'owner',pg_get_userbyid(c.relowner),'rls',c.relrowsecurity,'forced',c.relforcerowsecurity,
 'columns',(SELECT coalesce(jsonb_agg(jsonb_build_object('position',a.attnum,'name',a.attname,
 'type',format_type(a.atttypid,a.atttypmod),'notnull',a.attnotnull,'identity',a.attidentity,'generated',a.attgenerated,
 'default',pg_get_expr(d.adbin,d.adrelid),'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
 'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'privilege',x.privilege_type,'grantable',x.is_grantable)
 ORDER BY pg_get_userbyid(x.grantor) COLLATE "C",(CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type COLLATE "C"),'[]'::jsonb)
 FROM aclexplode(a.attacl) x)) ORDER BY a.attnum),'[]'::jsonb)
 FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
 WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
 'constraints',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',q.conname,'type',q.contype,
 'definition',pg_get_constraintdef(q.oid),'validated',q.convalidated) ORDER BY q.conname COLLATE "C"),'[]'::jsonb)
 FROM pg_constraint q WHERE q.conrelid=c.oid AND q.contype<>'n'),
 'indexes',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',i.indexrelid::regclass::text,
 'definition',pg_get_indexdef(i.indexrelid),'valid',i.indisvalid,'ready',i.indisready,'unique',i.indisunique)
 ORDER BY (i.indexrelid::regclass::text) COLLATE "C"),'[]'::jsonb) FROM pg_index i WHERE i.indrelid=c.oid),
 'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',t.tgname,'enabled',t.tgenabled,
 'definition',pg_get_triggerdef(t.oid)) ORDER BY t.tgname COLLATE "C"),'[]'::jsonb)
 FROM pg_trigger t WHERE t.tgrelid=c.oid AND NOT t.tgisinternal),
 'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
 'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'privilege',x.privilege_type,'grantable',x.is_grantable)
 ORDER BY pg_get_userbyid(x.grantor) COLLATE "C",(CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type COLLATE "C"),'[]'::jsonb)
 FROM aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) x),
 'policies',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',p.polname,'command',p.polcmd,'permissive',p.polpermissive,
 'roles',(SELECT jsonb_agg(CASE WHEN r=0 THEN 'PUBLIC' ELSE pg_get_userbyid(r) END
 ORDER BY (CASE WHEN r=0 THEN 'PUBLIC' ELSE pg_get_userbyid(r) END) COLLATE "C") FROM unnest(p.polroles) r),
 'using',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid))
 ORDER BY p.polname COLLATE "C"),'[]'::jsonb) FROM pg_policy p WHERE p.polrelid=c.oid))||jsonb_build_object(
 'persistence',c.relpersistence,'options',c.reloptions,
 'partition_key',pg_get_partkeydef(c.oid),'partition_bound',pg_get_expr(c.relpartbound,c.oid),
 'inherits',(SELECT coalesce(jsonb_agg(i.inhparent::regclass::text ORDER BY (i.inhparent::regclass::text) COLLATE "C"),'[]'::jsonb)
 FROM pg_inherits i WHERE i.inhrelid=c.oid),
 'rules',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',r.rulename,'definition',pg_get_ruledef(r.oid))
 ORDER BY r.rulename COLLATE "C"),'[]'::jsonb) FROM pg_rewrite r WHERE r.ev_class=c.oid)) facts
 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname||'.'||c.relname=ANY(ARRAY['public.profiles','public.identities','public.business_accounts','public.business_members','listing_publication_private.hosted_preview_settings','listing_publication_private.hosted_preview_actors','storage.buckets','public.publication_policy_documents','public.user_publication_policy_acceptances','auth.users','account_lifecycle_private.account_states']::text[])
),authority_functions AS MATERIALIZED (
 SELECT p.oid::regprocedure::text signature,jsonb_build_object('signature',p.oid::regprocedure::text,'owner',pg_get_userbyid(p.proowner),
 'language',l.lanname,'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,
 'leakproof',p.proleakproof,'parallel',p.proparallel,'result',pg_get_function_result(p.oid),
 'arguments',p.proargnames,'defaults',pg_get_expr(p.proargdefaults,0),'config',p.proconfig,
 'body',encode(sha256(convert_to((p.prosrc)::text,'UTF8')),'hex'),'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
 'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'privilege',x.privilege_type,'grantable',x.is_grantable)
 ORDER BY pg_get_userbyid(x.grantor) COLLATE "C",(CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type COLLATE "C"),'[]'::jsonb)
 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x))||jsonb_build_object(
 'returns_set',p.proretset,'cost',p.procost,'rows',p.prorows,'support',p.prosupport::regproc::text) facts
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang
 WHERE (n.nspname='auth' AND p.proname IN('uid','jwt','role'))
 OR EXISTS(SELECT 1 FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace s ON s.oid=c.relnamespace
 WHERE t.tgfoid=p.oid AND NOT t.tgisinternal AND s.nspname||'.'||c.relname=ANY(ARRAY['public.profiles','public.identities','public.business_accounts','public.business_members','listing_publication_private.hosted_preview_settings','listing_publication_private.hosted_preview_actors','storage.buckets','public.publication_policy_documents','public.user_publication_policy_acceptances','auth.users','account_lifecycle_private.account_states']::text[]))
 OR EXISTS(SELECT 1 FROM pg_event_trigger e WHERE e.evtfoid=p.oid)
),authority_observed AS MATERIALIZED (
 SELECT jsonb_build_object(
 'tables',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM authority_relations),
 'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY signature COLLATE "C"),'[]'::jsonb) FROM authority_functions),
 'schema',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',n.nspname,'owner',pg_get_userbyid(n.nspowner),
 'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
 'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'privilege',x.privilege_type,'grantable',x.is_grantable)
 ORDER BY pg_get_userbyid(x.grantor) COLLATE "C",(CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type COLLATE "C"),'[]'::jsonb)
 FROM aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) x)) ORDER BY n.nspname COLLATE "C"),'[]'::jsonb)
 FROM pg_namespace n WHERE n.nspname=ANY(ARRAY['auth','public','listing_publication_private','storage']::text[])),
 'roles',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',r.rolname,'super',r.rolsuper,'inherit',r.rolinherit,
 'create_role',r.rolcreaterole,'create_db',r.rolcreatedb,'login',r.rolcanlogin,'replication',r.rolreplication,
 'bypass_rls',r.rolbypassrls,'connection_limit',r.rolconnlimit,'valid_until',r.rolvaliduntil,
 'config_sha256',encode(sha256(convert_to((to_jsonb(r.rolconfig))::text,'UTF8')),'hex')) ORDER BY r.rolname COLLATE "C"),'[]'::jsonb) FROM pg_roles r),
 'memberships',(SELECT coalesce(jsonb_agg(jsonb_build_object('role',pg_get_userbyid(m.roleid),
 'member',pg_get_userbyid(m.member),'grantor',pg_get_userbyid(m.grantor),'admin',m.admin_option,
 'inherit',m.inherit_option,'set',m.set_option) ORDER BY pg_get_userbyid(m.roleid) COLLATE "C",
 pg_get_userbyid(m.member) COLLATE "C",pg_get_userbyid(m.grantor) COLLATE "C"),'[]'::jsonb) FROM pg_auth_members m),
 'default_acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('role',pg_get_userbyid(d.defaclrole),
 'schema',coalesce(n.nspname,'*'),'type',d.defaclobjtype,'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
 'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'privilege',x.privilege_type,'grantable',x.is_grantable)
 ORDER BY pg_get_userbyid(x.grantor) COLLATE "C",(CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type COLLATE "C"),'[]'::jsonb)
 FROM aclexplode(d.defaclacl) x))
 ORDER BY pg_get_userbyid(d.defaclrole) COLLATE "C",coalesce(n.nspname,'*') COLLATE "C",d.defaclobjtype),'[]'::jsonb)
 FROM pg_default_acl d LEFT JOIN pg_namespace n ON n.oid=d.defaclnamespace
 WHERE d.defaclnamespace=0 OR n.nspname=ANY(ARRAY['auth','public','listing_publication_private','storage']::text[])),
 'role_database_settings',(SELECT coalesce(jsonb_agg(jsonb_build_object('role',CASE WHEN s.setrole=0 THEN 'ALL' ELSE pg_get_userbyid(s.setrole) END,
 'database',CASE WHEN s.setdatabase=0 THEN 'ALL' ELSE current_database() END,'settings_sha256',encode(sha256(convert_to((to_jsonb(s.setconfig))::text,'UTF8')),'hex'))
 ORDER BY s.setdatabase=0,CASE WHEN s.setrole=0 THEN 'ALL' ELSE pg_get_userbyid(s.setrole) END COLLATE "C"),'[]'::jsonb)
 FROM pg_db_role_setting s WHERE s.setdatabase=0 OR s.setdatabase=(SELECT oid FROM pg_database WHERE datname=current_database())),
 'event_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',e.evtname,'event',e.evtevent,
 'owner',pg_get_userbyid(e.evtowner),'function',e.evtfoid::regprocedure::text,'enabled',e.evtenabled,'tags',e.evttags)
 ORDER BY e.evtname COLLATE "C"),'[]'::jsonb) FROM pg_event_trigger e),
 'target_extra_properties',(SELECT jsonb_build_object('kind',p.prokind,'returns_set',p.proretset,
 'cost',p.procost,'rows',p.prorows,'support',p.prosupport::regproc::text,'variadic',p.provariadic::regtype::text,
 'argument_modes',p.proargmodes,'transforms',p.protrftypes::text,'sql_body',p.prosqlbody IS NOT NULL)
 FROM pg_proc p WHERE p.oid=to_regprocedure('public.get_my_job_policies_v1(uuid,uuid)'))
 ) authority_facts,
 (
 current_setting('server_version_num')::integer>=170000
 AND current_user='postgres'
 AND NOT EXISTS(SELECT 1 FROM (VALUES ('id','uuid'),('policy_key','text'),('policy_version','text'),('content_hash','text'),('title','text'),('body_text','text'),('locale','text'),('status','text'),('country_code','text'),('applies_to_content_types','text[]'),('requires_user_acceptance','boolean'),('effective_from','timestamp with time zone'),('effective_until','timestamp with time zone')) e(name,type_name)
 WHERE NOT EXISTS(SELECT 1 FROM pg_attribute a WHERE a.attrelid=to_regclass('public.publication_policy_documents')
 AND a.attname=e.name AND a.atttypid=to_regtype(e.type_name) AND a.attnum>0 AND NOT a.attisdropped))
 AND EXISTS(SELECT 1 FROM pg_attribute a JOIN pg_index i ON i.indrelid=a.attrelid
 WHERE a.attrelid=to_regclass('public.publication_policy_documents') AND a.attname='id' AND a.attnotnull
 AND i.indisunique AND i.indisvalid AND i.indisready AND i.indnkeyatts=1 AND i.indkey[0]=a.attnum
 AND i.indexprs IS NULL AND i.indpred IS NULL)
 AND current_setting('transaction_isolation')='read committed'
 AND NOT EXISTS(SELECT 1 FROM (VALUES ('public.profiles','id','uuid'),
('public.profiles','active_identity_id','uuid'),
('public.identities','id','uuid'),
('public.identities','type','text'),
('public.identities','user_id','uuid'),
('public.identities','business_account_id','uuid'),
('public.identities','status','text'),
('public.business_accounts','id','uuid'),
('public.business_accounts','status','text'),
('public.business_members','business_account_id','uuid'),
('public.business_members','user_id','uuid'),
('public.business_members','status','text'),
('listing_publication_private.hosted_preview_settings','singleton','boolean'),
('listing_publication_private.hosted_preview_settings','project_ref','text'),
('listing_publication_private.hosted_preview_settings','instance_id','uuid'),
('listing_publication_private.hosted_preview_settings','release_id','text'),
('listing_publication_private.hosted_preview_settings','enabled','boolean'),
('listing_publication_private.hosted_preview_settings','release_ready','boolean'),
('listing_publication_private.hosted_preview_settings','storage_authority_version','text'),
('listing_publication_private.hosted_preview_actors','actor_user_id','uuid')) e(relation_name,column_name,type_name)
 WHERE NOT EXISTS(SELECT 1 FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid
 WHERE a.attrelid=to_regclass(e.relation_name) AND c.relkind IN('r','p') AND a.attnum>0 AND NOT a.attisdropped
 AND a.attname=e.column_name AND a.atttypid=to_regtype(e.type_name)))
 AND NOT EXISTS(SELECT 1 FROM (VALUES ('public.profiles','id'),
('public.identities','id'),
('public.business_accounts','id'),
('listing_publication_private.hosted_preview_settings','singleton'),
('listing_publication_private.hosted_preview_actors','actor_user_id')) e(relation_name,column_name)
 WHERE NOT EXISTS(SELECT 1 FROM pg_attribute a JOIN pg_index i ON i.indrelid=a.attrelid
 WHERE a.attrelid=to_regclass(e.relation_name) AND a.attname=e.column_name AND a.attnotnull AND NOT a.attisdropped
 AND i.indisunique AND i.indisvalid AND i.indisready AND i.indnkeyatts=1 AND i.indkey[0]=a.attnum
 AND i.indexprs IS NULL AND i.indpred IS NULL))
 AND NOT EXISTS(SELECT 1 FROM unnest(ARRAY['public.profiles','public.identities','public.business_accounts','public.business_members','listing_publication_private.hosted_preview_settings','listing_publication_private.hosted_preview_actors']::text[]) e(name)
 WHERE NOT EXISTS(SELECT 1 FROM pg_class c WHERE c.oid=to_regclass(e.name) AND c.relrowsecurity))
 AND EXISTS(SELECT 1 FROM pg_proc p WHERE p.oid=to_regprocedure('auth.uid()') AND p.prorettype='uuid'::regtype
 AND p.provolatile IN('s','i') AND NOT p.proretset)
 AND EXISTS(SELECT 1 FROM pg_proc p WHERE p.oid=to_regprocedure('public.get_my_job_policies_v1(uuid,uuid)')
 AND p.prokind='f' AND NOT p.proretset AND p.procost=100 AND p.prorows=0 AND p.prosupport=0 AND p.provariadic=0
 AND p.proargmodes IS NULL AND p.protrftypes IS NULL AND p.prosqlbody IS NULL
 AND NOT EXISTS(SELECT 1 FROM pg_depend d WHERE d.classid='pg_proc'::regclass AND d.objid=p.oid
 AND d.refclassid='pg_extension'::regclass AND d.deptype='e'))
 AND NOT EXISTS(SELECT 1 FROM pg_roles r WHERE r.rolname IN('anon','authenticated','service_role','authenticator')
 AND pg_has_role(r.oid,'postgres','MEMBER'))
 AND coalesce(has_function_privilege('authenticated',to_regprocedure('public.get_my_job_policies_v1(uuid,uuid)'),'EXECUTE'),false)
 AND NOT coalesce(has_function_privilege('anon',to_regprocedure('public.get_my_job_policies_v1(uuid,uuid)'),'EXECUTE'),true)
 AND NOT coalesce(has_function_privilege('service_role',to_regprocedure('public.get_my_job_policies_v1(uuid,uuid)'),'EXECUTE'),true)) authority_contract_ready
),authority_measured AS MATERIALIZED (SELECT *,encode(sha256(convert_to((authority_facts)::text,'UTF8')),'hex') authority_sha256 FROM authority_observed)
 SELECT authority_facts,authority_contract_ready,authority_sha256 FROM authority_measured), measured AS MATERIALIZED (
 SELECT observed.*,authority.*,encode(sha256(convert_to((b)::text,'UTF8')),'hex') base_fingerprint,encode(sha256(convert_to((t)::text,'UTF8')),'hex') target_fingerprint,
 EXISTS(SELECT 1 FROM listing_publication_private.hosted_preview_settings s WHERE singleton
 AND s.project_ref='vyjletlmwoiwxsnsunlm' AND s.instance_id='2d088814-0900-448a-a9d1-7b05470cb1d2'::uuid
 AND s.release_id='listing-publication-hosted-preview-v1' AND s.enabled AND s.release_ready
 AND s.storage_authority_version='source-part-rfc3986-v1') context_ready
 FROM observed CROSS JOIN authority
) SELECT b,t,base_fingerprint,target_fingerprint,authority_contract_ready,context_ready,authority_sha256 FROM measured;
