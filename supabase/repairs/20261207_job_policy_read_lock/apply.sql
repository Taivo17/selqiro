BEGIN ISOLATION LEVEL READ COMMITTED READ WRITE;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL lock_timeout='3s';
SET LOCAL statement_timeout='45s';
SET LOCAL idle_in_transaction_session_timeout='10s';
SET LOCAL transaction_timeout='60s';
DO $serial$ BEGIN PERFORM pg_advisory_xact_lock(hashtextextended('selqiro:job-policy-read:20261207',0)); END $serial$;
LOCK TABLE public.profiles IN ACCESS SHARE MODE;
LOCK TABLE public.identities IN ACCESS SHARE MODE;
LOCK TABLE public.business_accounts IN ACCESS SHARE MODE;
LOCK TABLE public.business_members IN ACCESS SHARE MODE;
LOCK TABLE listing_publication_private.hosted_preview_settings IN ACCESS SHARE MODE;
LOCK TABLE listing_publication_private.hosted_preview_actors IN ACCESS SHARE MODE;
LOCK TABLE storage.buckets IN ACCESS SHARE MODE;
LOCK TABLE public.publication_policy_documents IN ACCESS SHARE MODE;
LOCK TABLE public.user_publication_policy_acceptances IN ACCESS SHARE MODE;
LOCK TABLE auth.users IN ACCESS SHARE MODE;
LOCK TABLE account_lifecycle_private.account_states IN ACCESS SHARE MODE;
CREATE TEMP TABLE job_policy_before ON COMMIT DROP AS WITH functions AS MATERIALIZED (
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
) SELECT * FROM measured;
DO $before$ DECLARE b record; BEGIN
 SELECT * INTO STRICT b FROM pg_temp.job_policy_before;
 IF NOT b.authority_contract_ready OR NOT b.context_ready OR b.b IS DISTINCT FROM '{"functions":[{"acl":[{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"b5fd31f59d4c397e5b98df051981ded007792c0a62667f599073df2d57a14461","owner":"postgres","config":["search_path=pg_catalog, pg_temp","TimeZone=UTC"],"result":"void","strict":false,"definer":true,"defaults":null,"language":"plpgsql","parallel":"u","arguments":["p_user","p_identity","p_shown"],"leakproof":false,"signature":"jobs_private.accept_policies(uuid,uuid,jsonb)","volatility":"v"},{"acl":[{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"bdaa26eb07747302c5de5f4907dbcd99ffd5777b990c4f611d5f0a9d673992a2","owner":"postgres","config":["search_path=pg_catalog, pg_temp","TimeZone=UTC"],"result":"jsonb","strict":false,"definer":true,"defaults":null,"language":"plpgsql","parallel":"u","arguments":null,"leakproof":false,"signature":"jobs_private.current_policies()","volatility":"v"},{"acl":[{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"326ee6f4270f0032ccc4e80a7e4e2a528b19262b5f04c25bbc8ec801bbb0f678","owner":"postgres","config":["search_path=pg_catalog, pg_temp","TimeZone=UTC","lock_timeout=2s"],"result":"jsonb","strict":false,"definer":true,"defaults":null,"language":"plpgsql","parallel":"u","arguments":["p_user","p_identity","p_key","p_operation","p_request"],"leakproof":false,"signature":"jobs_private.mutate(uuid,uuid,uuid,text,jsonb)","volatility":"v"},{"acl":[{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"88114de75eaa42b8ef1d30fc90a3a0e6552941178cd39e462e12d40a8f1fc30b","owner":"postgres","config":["search_path=pg_catalog, pg_temp","TimeZone=UTC"],"result":"void","strict":false,"definer":true,"defaults":null,"language":"plpgsql","parallel":"u","arguments":["p_user","p_identity"],"leakproof":false,"signature":"jobs_private.require_actor(uuid,uuid)","volatility":"v"},{"acl":[{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"95fa4091eade87dd25b39d33f705f52ab38fe618a8bca02227c38f6164b33eb5","owner":"postgres","config":["search_path=pg_catalog","lock_timeout=2s"],"result":"void","strict":false,"definer":true,"defaults":null,"language":"plpgsql","parallel":"u","arguments":["p_actor","p_owner"],"leakproof":false,"signature":"jobs_private.require_available_accounts_v1(uuid,uuid)","volatility":"v"},{"acl":[{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"selqiro_listing_contact_writer_v1","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"307f98bf3584f0394697bbb1a4d60c54454c69b193f5c2bba0cf68701d7babc2","owner":"postgres","config":["search_path=pg_catalog, pg_temp","lock_timeout=2s"],"result":"void","strict":false,"definer":true,"defaults":null,"language":"plpgsql","parallel":"u","arguments":["p_actor"],"leakproof":false,"signature":"listing_publication_private.assert_hosted_preview_actor(uuid)","volatility":"v"},{"acl":[{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"2e41806725b8c4f9af82e4541d8fc4a17faae54aa36dc5d63be1c40c753f841f","owner":"postgres","config":["search_path=pg_catalog, pg_temp"],"result":"boolean","strict":false,"definer":true,"defaults":null,"language":"sql","parallel":"u","arguments":null,"leakproof":false,"signature":"listing_publication_private.hosted_storage_contract_ready()","volatility":"s"},{"acl":[{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"selqiro_listing_contact_writer_v1","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"9a86e4ca817793a77420dfc2e74d9e2df18298436638a7bf241428fca2c9a3f0","owner":"postgres","config":["search_path=pg_catalog, public, auth, pg_temp"],"result":"uuid","strict":false,"definer":false,"defaults":null,"language":"plpgsql","parallel":"u","arguments":["p_expected_user_id","p_expected_identity_id"],"leakproof":false,"signature":"listing_publication_private.require_actor(uuid,uuid)","volatility":"v"},{"acl":[{"grantee":"authenticated","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"selqiro_listing_contact_writer_v1","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"selqiro_listing_price_writer_v1","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"service_role","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"b708d7abdfac00c7341979f4ff6dfae2ab2bfb55d311f27c7cc2935167224027","owner":"postgres","config":["search_path=public, auth, pg_temp"],"result":"boolean","strict":false,"definer":true,"defaults":null,"language":"sql","parallel":"u","arguments":["p_identity_id"],"leakproof":false,"signature":"public.current_user_has_identity_access(uuid)","volatility":"s"},{"acl":[{"grantee":"anon","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"selqiro_listing_contact_writer_v1","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"selqiro_listing_price_writer_v1","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"service_role","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"ff7f6ce615280095930c983468c5ce5a6c3982bc4f540e4929bb0baf904ce88d","owner":"postgres","config":["search_path=pg_catalog, pg_temp"],"result":"uuid","strict":false,"definer":true,"defaults":null,"language":"sql","parallel":"u","arguments":null,"leakproof":false,"signature":"public.listing_actor_uid_hosted_v1()","volatility":"s"},{"acl":[{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"selqiro_listing_contact_writer_v1","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"45c3cd15d8181606e839e83978b114bced5dd5480781a956ed40d96cd62802d8","owner":"postgres","config":["search_path=pg_catalog, public, auth, pg_temp"],"result":"uuid","strict":false,"definer":false,"defaults":null,"language":"plpgsql","parallel":"u","arguments":["p_expected_identity_id"],"leakproof":false,"signature":"public.lock_listing_creation_actor_v1(uuid)","volatility":"v"}]}'::jsonb
 OR b.t IS DISTINCT FROM '{"functions":[{"acl":[{"grantee":"authenticated","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"f24b497a7d625e17d162578d6601ec1d8ef5a5e665890bef570c4ea80c778260","owner":"postgres","config":["search_path=pg_catalog, pg_temp","TimeZone=UTC","lock_timeout=2s"],"result":"jsonb","strict":false,"definer":true,"defaults":null,"language":"plpgsql","parallel":"u","arguments":["p_expected_user_id","p_expected_identity_id"],"leakproof":false,"signature":"public.get_my_job_policies_v1(uuid,uuid)","volatility":"v"}]}'::jsonb THEN
 RAISE EXCEPTION 'JOB_POLICY_READ_BEFORE_STATE_MISMATCH' USING ERRCODE='55000'; END IF;
END $before$;
-- Read-only job form policy snapshot. Mutation authority and consent checks
-- keep their existing transaction locks; this RPC takes no row/table write lock.
CREATE OR REPLACE FUNCTION public.get_my_job_policies_v1(
 p_expected_user_id uuid,p_expected_identity_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path=pg_catalog,pg_temp SET timezone='UTC' SET lock_timeout='2s' AS $f$
DECLARE
 actor uuid;
 active_id uuid;
 identity_row public.identities%ROWTYPE;
 config listing_publication_private.hosted_preview_settings%ROWTYPE;
 documents jsonb;
 read_time timestamptz:=statement_timestamp();
BEGIN
 -- Preserve the shared actor contract and its refusal order without taking row locks.
 IF current_setting('transaction_isolation')<>'read committed' THEN
  RAISE EXCEPTION 'publication_read_committed_required' USING ERRCODE='25001';
 END IF;
 actor:=public.listing_actor_uid_hosted_v1();
 IF actor IS NULL OR p_expected_user_id IS NULL OR actor IS DISTINCT FROM p_expected_user_id THEN
  RAISE EXCEPTION 'publication_account_changed' USING ERRCODE='42501';
 END IF;

 SELECT * INTO config FROM listing_publication_private.hosted_preview_settings WHERE singleton;
 IF NOT FOUND OR NOT config.enabled OR NOT config.release_ready
  OR config.storage_authority_version IS DISTINCT FROM 'source-part-rfc3986-v1'
  OR NOT listing_publication_private.hosted_storage_contract_ready() THEN
  RAISE EXCEPTION 'publication_hosted_preview_disabled' USING ERRCODE='55000';
 END IF;
 PERFORM 1 FROM listing_publication_private.hosted_preview_actors WHERE actor_user_id=actor;
 IF NOT FOUND THEN
  RAISE EXCEPTION 'publication_hosted_preview_actor_forbidden' USING ERRCODE='42501';
 END IF;
 IF p_expected_identity_id IS NULL THEN
  RAISE EXCEPTION 'listing_price_identity_required' USING ERRCODE='42501';
 END IF;

 SELECT p.active_identity_id INTO active_id FROM public.profiles p WHERE p.id=actor;
 IF active_id IS NULL OR active_id IS DISTINCT FROM p_expected_identity_id THEN
  RAISE EXCEPTION 'listing_price_identity_changed' USING ERRCODE='42501';
 END IF;
 SELECT i.* INTO identity_row FROM public.identities i WHERE i.id=active_id AND i.status='active';
 IF NOT FOUND THEN
  RAISE EXCEPTION 'listing_price_identity_forbidden' USING ERRCODE='42501';
 END IF;
 IF identity_row.type='business' THEN
  PERFORM 1 FROM public.business_members m WHERE m.business_account_id=identity_row.business_account_id
   AND m.user_id=actor AND m.status='active';
  IF NOT FOUND THEN
   RAISE EXCEPTION 'listing_price_identity_forbidden' USING ERRCODE='42501';
  END IF;
 END IF;
 IF public.current_user_has_identity_access(active_id) IS DISTINCT FROM true THEN
  RAISE EXCEPTION 'listing_price_identity_forbidden' USING ERRCODE='42501';
 END IF;

 -- Preserve the job-specific private/business rules after the shared checks.
 IF identity_row.type='private' THEN
  IF identity_row.user_id IS DISTINCT FROM p_expected_user_id OR identity_row.business_account_id IS NOT NULL THEN
   RAISE EXCEPTION 'job_identity_forbidden' USING ERRCODE='42501';
  END IF;
  PERFORM 1 FROM public.profiles WHERE id=p_expected_user_id;
  IF NOT FOUND THEN
   RAISE EXCEPTION 'job_identity_unavailable' USING ERRCODE='42501';
  END IF;
 ELSIF identity_row.type='business' THEN
  PERFORM 1 FROM public.business_accounts WHERE id=identity_row.business_account_id AND status='active';
  IF NOT FOUND THEN
   RAISE EXCEPTION 'job_business_unavailable' USING ERRCODE='42501';
  END IF;
  PERFORM 1 FROM public.business_members WHERE business_account_id=identity_row.business_account_id
   AND user_id=p_expected_user_id AND status='active';
  IF NOT FOUND THEN
   RAISE EXCEPTION 'job_business_forbidden' USING ERRCODE='42501';
  END IF;
 ELSE
  RAISE EXCEPTION 'job_identity_forbidden' USING ERRCODE='42501';
 END IF;

 -- Only a statement snapshot is needed to show the current policy text.
 -- Save/publish recheck the user's exact consent against current locked policy
 -- versions; a returned snapshot never grants permission to publish by itself.
 IF EXISTS(SELECT 1 FROM public.publication_policy_documents p WHERE p.status='active'
 AND 'job'=ANY(p.applies_to_content_types) AND p.effective_from<=read_time
 AND (p.effective_until IS NULL OR p.effective_until>read_time) AND p.country_code IS NOT NULL) THEN
  RAISE EXCEPTION 'job_policy_country_scope_unresolved' USING ERRCODE='55000';
 END IF;
 SELECT coalesce(jsonb_agg(jsonb_build_object('documentId',p.id,'version',p.policy_version,'contentHash',p.content_hash,
 'title',p.title,'body',p.body_text,'locale',p.locale) ORDER BY p.id),'[]'::jsonb) INTO documents
 FROM public.publication_policy_documents p WHERE p.status='active' AND p.locale='et-EE' AND p.country_code IS NULL
 AND 'job'=ANY(p.applies_to_content_types) AND p.requires_user_acceptance AND p.effective_from<=read_time
 AND (p.effective_until IS NULL OR p.effective_until>read_time);
 IF jsonb_array_length(documents) NOT BETWEEN 1 AND 20 OR NOT EXISTS(SELECT 1 FROM public.publication_policy_documents p
 WHERE p.policy_key='marketplace-general' AND p.id IN(SELECT (x->>'documentId')::uuid FROM jsonb_array_elements(documents) x)) THEN
  RAISE EXCEPTION 'job_policy_unavailable' USING ERRCODE='55000';
 END IF;
 RETURN jsonb_build_object('schema_version',1,'actor_user_id',p_expected_user_id,'identity_id',p_expected_identity_id,
  'documents',documents);
END $f$;

CREATE TEMP TABLE job_policy_after ON COMMIT DROP AS WITH functions AS MATERIALIZED (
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
) SELECT * FROM measured;
DO $after$ DECLARE b record; a record; BEGIN
 SELECT * INTO STRICT b FROM pg_temp.job_policy_before;
 SELECT * INTO STRICT a FROM pg_temp.job_policy_after;
 IF NOT a.authority_contract_ready OR NOT a.context_ready OR a.b IS DISTINCT FROM b.b
 OR a.t IS DISTINCT FROM '{"functions":[{"acl":[{"grantee":"authenticated","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"546ca084da0d05d44d1f592910495afb890e61d575bea59bea8d417b65f2fe7f","owner":"postgres","config":["search_path=pg_catalog, pg_temp","TimeZone=UTC","lock_timeout=2s"],"result":"jsonb","strict":false,"definer":true,"defaults":null,"language":"plpgsql","parallel":"u","arguments":["p_expected_user_id","p_expected_identity_id"],"leakproof":false,"signature":"public.get_my_job_policies_v1(uuid,uuid)","volatility":"s"}]}'::jsonb OR a.authority_facts IS DISTINCT FROM b.authority_facts THEN
 RAISE EXCEPTION 'JOB_POLICY_READ_AFTER_STATE_MISMATCH' USING ERRCODE='55000'; END IF;
END $after$;
NOTIFY pgrst,'reload schema';
COMMIT;
-- Receipt is emitted only after the schema transaction committed.
BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL lock_timeout='3s';
SET LOCAL statement_timeout='20s';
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
), expected AS (SELECT '{"functions":[{"acl":[{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"b5fd31f59d4c397e5b98df051981ded007792c0a62667f599073df2d57a14461","owner":"postgres","config":["search_path=pg_catalog, pg_temp","TimeZone=UTC"],"result":"void","strict":false,"definer":true,"defaults":null,"language":"plpgsql","parallel":"u","arguments":["p_user","p_identity","p_shown"],"leakproof":false,"signature":"jobs_private.accept_policies(uuid,uuid,jsonb)","volatility":"v"},{"acl":[{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"bdaa26eb07747302c5de5f4907dbcd99ffd5777b990c4f611d5f0a9d673992a2","owner":"postgres","config":["search_path=pg_catalog, pg_temp","TimeZone=UTC"],"result":"jsonb","strict":false,"definer":true,"defaults":null,"language":"plpgsql","parallel":"u","arguments":null,"leakproof":false,"signature":"jobs_private.current_policies()","volatility":"v"},{"acl":[{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"326ee6f4270f0032ccc4e80a7e4e2a528b19262b5f04c25bbc8ec801bbb0f678","owner":"postgres","config":["search_path=pg_catalog, pg_temp","TimeZone=UTC","lock_timeout=2s"],"result":"jsonb","strict":false,"definer":true,"defaults":null,"language":"plpgsql","parallel":"u","arguments":["p_user","p_identity","p_key","p_operation","p_request"],"leakproof":false,"signature":"jobs_private.mutate(uuid,uuid,uuid,text,jsonb)","volatility":"v"},{"acl":[{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"88114de75eaa42b8ef1d30fc90a3a0e6552941178cd39e462e12d40a8f1fc30b","owner":"postgres","config":["search_path=pg_catalog, pg_temp","TimeZone=UTC"],"result":"void","strict":false,"definer":true,"defaults":null,"language":"plpgsql","parallel":"u","arguments":["p_user","p_identity"],"leakproof":false,"signature":"jobs_private.require_actor(uuid,uuid)","volatility":"v"},{"acl":[{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"95fa4091eade87dd25b39d33f705f52ab38fe618a8bca02227c38f6164b33eb5","owner":"postgres","config":["search_path=pg_catalog","lock_timeout=2s"],"result":"void","strict":false,"definer":true,"defaults":null,"language":"plpgsql","parallel":"u","arguments":["p_actor","p_owner"],"leakproof":false,"signature":"jobs_private.require_available_accounts_v1(uuid,uuid)","volatility":"v"},{"acl":[{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"selqiro_listing_contact_writer_v1","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"307f98bf3584f0394697bbb1a4d60c54454c69b193f5c2bba0cf68701d7babc2","owner":"postgres","config":["search_path=pg_catalog, pg_temp","lock_timeout=2s"],"result":"void","strict":false,"definer":true,"defaults":null,"language":"plpgsql","parallel":"u","arguments":["p_actor"],"leakproof":false,"signature":"listing_publication_private.assert_hosted_preview_actor(uuid)","volatility":"v"},{"acl":[{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"2e41806725b8c4f9af82e4541d8fc4a17faae54aa36dc5d63be1c40c753f841f","owner":"postgres","config":["search_path=pg_catalog, pg_temp"],"result":"boolean","strict":false,"definer":true,"defaults":null,"language":"sql","parallel":"u","arguments":null,"leakproof":false,"signature":"listing_publication_private.hosted_storage_contract_ready()","volatility":"s"},{"acl":[{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"selqiro_listing_contact_writer_v1","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"9a86e4ca817793a77420dfc2e74d9e2df18298436638a7bf241428fca2c9a3f0","owner":"postgres","config":["search_path=pg_catalog, public, auth, pg_temp"],"result":"uuid","strict":false,"definer":false,"defaults":null,"language":"plpgsql","parallel":"u","arguments":["p_expected_user_id","p_expected_identity_id"],"leakproof":false,"signature":"listing_publication_private.require_actor(uuid,uuid)","volatility":"v"},{"acl":[{"grantee":"authenticated","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"selqiro_listing_contact_writer_v1","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"selqiro_listing_price_writer_v1","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"service_role","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"b708d7abdfac00c7341979f4ff6dfae2ab2bfb55d311f27c7cc2935167224027","owner":"postgres","config":["search_path=public, auth, pg_temp"],"result":"boolean","strict":false,"definer":true,"defaults":null,"language":"sql","parallel":"u","arguments":["p_identity_id"],"leakproof":false,"signature":"public.current_user_has_identity_access(uuid)","volatility":"s"},{"acl":[{"grantee":"anon","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"selqiro_listing_contact_writer_v1","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"selqiro_listing_price_writer_v1","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"service_role","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"ff7f6ce615280095930c983468c5ce5a6c3982bc4f540e4929bb0baf904ce88d","owner":"postgres","config":["search_path=pg_catalog, pg_temp"],"result":"uuid","strict":false,"definer":true,"defaults":null,"language":"sql","parallel":"u","arguments":null,"leakproof":false,"signature":"public.listing_actor_uid_hosted_v1()","volatility":"s"},{"acl":[{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"selqiro_listing_contact_writer_v1","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"45c3cd15d8181606e839e83978b114bced5dd5480781a956ed40d96cd62802d8","owner":"postgres","config":["search_path=pg_catalog, public, auth, pg_temp"],"result":"uuid","strict":false,"definer":false,"defaults":null,"language":"plpgsql","parallel":"u","arguments":["p_expected_identity_id"],"leakproof":false,"signature":"public.lock_listing_creation_actor_v1(uuid)","volatility":"v"}]}'::jsonb b,'{"functions":[{"acl":[{"grantee":"authenticated","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"f24b497a7d625e17d162578d6601ec1d8ef5a5e665890bef570c4ea80c778260","owner":"postgres","config":["search_path=pg_catalog, pg_temp","TimeZone=UTC","lock_timeout=2s"],"result":"jsonb","strict":false,"definer":true,"defaults":null,"language":"plpgsql","parallel":"u","arguments":["p_expected_user_id","p_expected_identity_id"],"leakproof":false,"signature":"public.get_my_job_policies_v1(uuid,uuid)","volatility":"v"}]}'::jsonb before_t,'{"functions":[{"acl":[{"grantee":"authenticated","grantor":"postgres","grantable":false,"privilege":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","grantable":false,"privilege":"EXECUTE"}],"body":"546ca084da0d05d44d1f592910495afb890e61d575bea59bea8d417b65f2fe7f","owner":"postgres","config":["search_path=pg_catalog, pg_temp","TimeZone=UTC","lock_timeout=2s"],"result":"jsonb","strict":false,"definer":true,"defaults":null,"language":"plpgsql","parallel":"u","arguments":["p_expected_user_id","p_expected_identity_id"],"leakproof":false,"signature":"public.get_my_job_policies_v1(uuid,uuid)","volatility":"s"}]}'::jsonb after_t),
 checked AS (SELECT measured.*,CASE WHEN authority_contract_ready AND context_ready AND measured.b=expected.b
 AND measured.t=expected.before_t THEN 'before' WHEN authority_contract_ready AND context_ready AND measured.b=expected.b
 AND measured.t=expected.after_t THEN 'after' ELSE 'unknown' END state FROM measured CROSS JOIN expected)
 SELECT jsonb_build_object('format','selqiro-job-policy-read-lock-20261207-v1','stage','apply','state',state,
 'run_nonce','__SELQIRO_QUERY_NONCE__',
 'recognized',state<>'unknown','read_only',current_setting('transaction_read_only')='on',
 'context_verified',context_ready,'authority_verified',authority_contract_ready,
 'base_fingerprint',base_fingerprint,'target_fingerprint',target_fingerprint,'authority_fingerprint',authority_sha256,
 'account_rows_read',false,'account_rows_exported',false,'apply_committed',true) result FROM checked;
COMMIT;
