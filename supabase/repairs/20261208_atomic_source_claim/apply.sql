BEGIN ISOLATION LEVEL READ COMMITTED READ WRITE;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL lock_timeout='3s';
SET LOCAL statement_timeout='45s';
SET LOCAL idle_in_transaction_session_timeout='10s';
SET LOCAL transaction_timeout='60s';
DO $serial$ BEGIN PERFORM pg_advisory_xact_lock(hashtextextended('selqiro:atomic-source-claim:20261208',0)); END $serial$;
LOCK TABLE public.profiles IN ACCESS SHARE MODE;
LOCK TABLE public.identities IN ACCESS SHARE MODE;
LOCK TABLE public.business_accounts IN ACCESS SHARE MODE;
LOCK TABLE public.business_members IN ACCESS SHARE MODE;
LOCK TABLE public.publication_policy_documents IN ACCESS SHARE MODE;
LOCK TABLE public.user_publication_policy_acceptances IN ACCESS SHARE MODE;
LOCK TABLE listing_publication_private.hosted_preview_settings IN ACCESS SHARE MODE;
LOCK TABLE listing_publication_private.hosted_preview_actors IN ACCESS SHARE MODE;
LOCK TABLE listing_publication_private.attempts IN ACCESS SHARE MODE;
LOCK TABLE listing_publication_private.slots IN ACCESS SHARE MODE;
LOCK TABLE listing_publication_private.objects IN ACCESS SHARE MODE;
LOCK TABLE listing_publication_private.multipart_sessions IN ACCESS SHARE MODE;
LOCK TABLE listing_publication_private.web_images IN ACCESS SHARE MODE;
LOCK TABLE storage.objects IN ACCESS SHARE MODE;
LOCK TABLE storage.buckets IN ACCESS SHARE MODE;
CREATE TEMP TABLE atomic_source_claim_before ON COMMIT DROP AS WITH functions AS MATERIALIZED (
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
 WHERE n.nspname||'.'||p.proname=ANY(ARRAY['horse_publication_private.current_policies','horse_publication_private.guard_image_request_key','horse_publication_private.require_policies','listing_publication_private.assert_hosted_preview_actor','listing_publication_private.assert_non_horse_attempt_v1','listing_publication_private.hosted_storage_contract_ready','listing_publication_private.lock_multipart_context','listing_publication_private.lock_multipart_object','listing_publication_private.lock_upload_service_actor','listing_publication_private.lock_web_context','listing_publication_private.multipart_binding','listing_publication_private.protect_multipart_session','listing_publication_private.protect_web_image','listing_publication_private.require_actor','listing_publication_private.require_attempt_policies_v1','listing_publication_private.require_policies','listing_publication_private.require_upload_service','listing_publication_private.web_binding','listing_publication_private.web_receipt','public.claim_listing_web_image_v1','public.current_user_has_identity_access','public.get_required_publication_policies_v1','public.listing_actor_uid_hosted_v1','public.lock_listing_creation_actor_v1','public.record_listing_multipart_source_claim_v1','public.record_listing_multipart_verified_v2','public.record_listing_multipart_web_ready_v1','public.record_listing_web_ready_v1','public.require_my_current_publication_policy_acceptance_v1','service_publication_private.current_policies','service_publication_private.guard_image_request_key','service_publication_private.require_policies']::text[])
),observed AS MATERIALIZED (
 SELECT jsonb_build_object('functions',(SELECT coalesce(jsonb_agg(facts ORDER BY signature COLLATE "C"),'[]'::jsonb)
 FROM functions WHERE name<>'public.record_listing_multipart_source_claim_v1'),'auth_uid',(SELECT coalesce(jsonb_agg(jsonb_build_object(
 'name',n.nspname||'.'||p.proname,'owner',pg_get_userbyid(p.proowner),
 'grants',(SELECT coalesce(jsonb_agg(jsonb_build_object('role',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'grantable',x.is_grantable,'privilege',x.privilege_type) ORDER BY (CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type),'[]'::jsonb)
 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x),
 'result',pg_get_function_result(p.oid),'strict',p.proisstrict,'definer',p.prosecdef,'defaults',p.pronargdefaults>0,
 'language',l.lanname,'parallel',p.proparallel,'arguments',coalesce(to_jsonb(p.proargnames),'[]'::jsonb),
 'leakproof',p.proleakproof,'volatility',p.provolatile,'body_sha256',encode(sha256(convert_to((p.prosrc)::text,'UTF8')),'hex'),
 'config_sha256',CASE WHEN p.proconfig IS NULL THEN NULL ELSE encode(sha256(convert_to((to_jsonb(p.proconfig))::text,'UTF8')),'hex') END,
 'definition_sha256',encode(sha256(convert_to((pg_get_functiondef(p.oid))::text,'UTF8')),'hex')) ORDER BY p.oid::regprocedure::text COLLATE "C"),'[]'::jsonb)
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang
 WHERE n.nspname='auth' AND p.proname='uid')) b,
 jsonb_build_object('functions',(SELECT coalesce(jsonb_agg(facts ORDER BY signature COLLATE "C"),'[]'::jsonb)
 FROM functions WHERE name='public.record_listing_multipart_source_claim_v1')) t
),authority AS MATERIALIZED (WITH relations AS MATERIALIZED (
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
 'persistence',c.relpersistence,'options',c.reloptions,'partition_key',pg_get_partkeydef(c.oid),
 'partition_bound',pg_get_expr(c.relpartbound,c.oid),
 'inherits',(SELECT coalesce(jsonb_agg(i.inhparent::regclass::text ORDER BY i.inhseqno),'[]'::jsonb) FROM pg_inherits i WHERE i.inhrelid=c.oid),
 'rules',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',r.rulename,'definition',pg_get_ruledef(r.oid)) ORDER BY r.rulename COLLATE "C"),'[]'::jsonb)
 FROM pg_rewrite r WHERE r.ev_class=c.oid)) facts
 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname=ANY(ARRAY['public','auth','storage','listing_publication_private','horse_publication_private','service_publication_private','account_lifecycle_private']::text[]) AND c.relkind IN('r','p','v','m','f')
),functions AS MATERIALIZED (
 SELECT p.oid::regprocedure::text signature,jsonb_build_object('signature',p.oid::regprocedure::text,'owner',pg_get_userbyid(p.proowner),
 'language',l.lanname,'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,
 'leakproof',p.proleakproof,'parallel',p.proparallel,'result',pg_get_function_result(p.oid),
 'arguments',p.proargnames,'defaults',pg_get_expr(p.proargdefaults,0),'config',p.proconfig,
 'body',encode(sha256(convert_to((p.prosrc)::text,'UTF8')),'hex'),'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
 'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'privilege',x.privilege_type,'grantable',x.is_grantable)
 ORDER BY pg_get_userbyid(x.grantor) COLLATE "C",(CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type COLLATE "C"),'[]'::jsonb)
 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x))||jsonb_build_object(
 'kind',p.prokind,'returns_set',p.proretset,'cost',p.procost,'rows',p.prorows,
 'support',p.prosupport::regproc::text,'variadic',p.provariadic::regtype::text,
 'argument_modes',p.proargmodes,'transforms',p.protrftypes::text,
 'definition_sha256',encode(sha256(convert_to((pg_get_functiondef(p.oid))::text,'UTF8')),'hex')) facts
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang
 WHERE p.prokind IN('f','p') AND n.nspname||'.'||p.proname<>'public.record_listing_multipart_source_claim_v1'
 AND (n.nspname=ANY(ARRAY['public','auth','storage','listing_publication_private','horse_publication_private','service_publication_private','account_lifecycle_private']::text[]) OR EXISTS(SELECT 1 FROM pg_event_trigger e WHERE e.evtfoid=p.oid)
 OR EXISTS(SELECT 1 FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace s ON s.oid=c.relnamespace
 WHERE t.tgfoid=p.oid AND s.nspname=ANY(ARRAY['public','auth','storage','listing_publication_private','horse_publication_private','service_publication_private','account_lifecycle_private']::text[])))
),observed AS MATERIALIZED (
 SELECT jsonb_build_object(
 'relations',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM relations),
 'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY signature COLLATE "C"),'[]'::jsonb) FROM functions),
 'schemas',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',n.nspname,'owner',pg_get_userbyid(n.nspowner),
 'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
 'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'privilege',x.privilege_type,'grantable',x.is_grantable)
 ORDER BY pg_get_userbyid(x.grantor) COLLATE "C",(CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type COLLATE "C"),'[]'::jsonb)
 FROM aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) x)) ORDER BY n.nspname COLLATE "C"),'[]'::jsonb)
 FROM pg_namespace n WHERE n.nspname=ANY(ARRAY['public','auth','storage','listing_publication_private','horse_publication_private','service_publication_private','account_lifecycle_private']::text[])),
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
 WHERE d.defaclnamespace=0 OR n.nspname=ANY(ARRAY['public','auth','storage','listing_publication_private','horse_publication_private','service_publication_private','account_lifecycle_private']::text[])),
 'role_database_settings',(SELECT coalesce(jsonb_agg(jsonb_build_object('role',CASE WHEN s.setrole=0 THEN 'ALL' ELSE pg_get_userbyid(s.setrole) END,
 'database',CASE WHEN s.setdatabase=0 THEN 'ALL' ELSE current_database() END,'settings_sha256',encode(sha256(convert_to((to_jsonb(s.setconfig))::text,'UTF8')),'hex'))
 ORDER BY s.setdatabase=0,CASE WHEN s.setrole=0 THEN 'ALL' ELSE pg_get_userbyid(s.setrole) END COLLATE "C"),'[]'::jsonb)
 FROM pg_db_role_setting s WHERE s.setdatabase=0 OR s.setdatabase=(SELECT oid FROM pg_database WHERE datname=current_database())),
 'event_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',e.evtname,'event',e.evtevent,
 'owner',pg_get_userbyid(e.evtowner),'function',e.evtfoid::regprocedure::text,'enabled',e.evtenabled,'tags',e.evttags)
 ORDER BY e.evtname COLLATE "C"),'[]'::jsonb) FROM pg_event_trigger e)) authority_facts,
 (current_user='postgres'
 AND current_setting('server_version_num')::integer>=170000
 AND current_setting('transaction_isolation')='read committed'
 AND NOT EXISTS(SELECT 1 FROM unnest(ARRAY['public.profiles','public.identities','public.business_accounts','public.business_members','public.publication_policy_documents','public.user_publication_policy_acceptances','listing_publication_private.hosted_preview_settings','listing_publication_private.hosted_preview_actors','listing_publication_private.attempts','listing_publication_private.slots','listing_publication_private.objects','listing_publication_private.multipart_sessions','listing_publication_private.web_images','storage.objects','storage.buckets']::text[]) r(name) WHERE to_regclass(r.name) IS NULL)
 AND EXISTS(SELECT 1 FROM pg_roles WHERE rolname='selqiro_listing_final_writer_v1'
 AND NOT rolcanlogin AND NOT rolsuper AND NOT rolcreaterole AND NOT rolcreatedb AND NOT rolbypassrls AND NOT rolinherit)
 AND NOT EXISTS(SELECT 1 FROM pg_roles r WHERE r.rolname IN('anon','authenticated','service_role','authenticator')
 AND (pg_has_role(r.oid,'postgres','MEMBER') OR pg_has_role(r.oid,'selqiro_listing_final_writer_v1','MEMBER')))
 AND NOT EXISTS(SELECT 1 FROM unnest(ARRAY['anon','authenticated','service_role']) r(name)
 WHERE has_schema_privilege(r.name,'listing_publication_private','USAGE') OR has_schema_privilege(r.name,'public','CREATE'))
 AND NOT EXISTS(SELECT 1 FROM (VALUES
 ('listing_publication_private.multipart_sessions','protect_multipart_session','listing_publication_private.protect_multipart_session()',31),
 ('listing_publication_private.multipart_sessions','protect_multipart_session_truncate','listing_publication_private.protect_multipart_session()',34),
 ('listing_publication_private.web_images','guard_horse_web_key','horse_publication_private.guard_image_request_key()',7),
 ('listing_publication_private.web_images','guard_service_web_key','service_publication_private.guard_image_request_key()',7),
 ('listing_publication_private.web_images','protect_web_image','listing_publication_private.protect_web_image()',27),
 ('listing_publication_private.web_images','protect_web_image_truncate','listing_publication_private.protect_web_image()',34)) e(relation_name,name,function_name,trigger_type)
 WHERE NOT EXISTS(SELECT 1 FROM pg_trigger t WHERE t.tgrelid=to_regclass(e.relation_name) AND t.tgname=e.name
 AND t.tgfoid=to_regprocedure(e.function_name) AND t.tgtype=e.trigger_type AND t.tgenabled='O' AND NOT t.tgisinternal))
 AND NOT EXISTS(SELECT 1 FROM pg_proc p WHERE p.pronamespace='public'::regnamespace
 AND p.proname='record_listing_multipart_source_claim_v1' AND
 (p.prokind<>'f' OR p.proretset OR p.procost<>100 OR p.prorows<>0 OR p.prosupport<>0 OR p.provariadic<>0
 OR p.proargmodes IS NOT NULL OR p.protrftypes IS NOT NULL OR p.prosqlbody IS NOT NULL
 OR EXISTS(SELECT 1 FROM pg_depend d WHERE d.classid='pg_proc'::regclass AND d.objid=p.oid
 AND d.refclassid='pg_extension'::regclass AND d.deptype='e')))) authority_contract_ready
),measured AS (SELECT *,encode(sha256(convert_to((authority_facts)::text,'UTF8')),'hex') authority_sha256 FROM observed)
 SELECT authority_facts,authority_contract_ready,authority_sha256 FROM measured),measured AS MATERIALIZED (
 SELECT observed.*,authority.*,encode(sha256(convert_to((b)::text,'UTF8')),'hex') base_fingerprint,encode(sha256(convert_to((t)::text,'UTF8')),'hex') target_fingerprint,
 EXISTS(SELECT 1 FROM listing_publication_private.hosted_preview_settings s WHERE singleton
 AND s.project_ref='vyjletlmwoiwxsnsunlm' AND s.instance_id='2d088814-0900-448a-a9d1-7b05470cb1d2'::uuid
 AND s.release_id='listing-publication-hosted-preview-v1' AND s.enabled AND s.release_ready
 AND s.storage_authority_version='source-part-rfc3986-v1') context_ready
 FROM observed CROSS JOIN authority
) SELECT * FROM measured;
DO $before$ DECLARE b record; BEGIN
 SELECT * INTO STRICT b FROM pg_temp.atomic_source_claim_before;
 IF NOT b.authority_contract_ready OR NOT b.context_ready
 OR b.base_fingerprint IS DISTINCT FROM 'cc2727c82da98020d7c5c61598279ed23ae3aedb27e9d2d157ad718ec481b022'
 OR b.target_fingerprint IS DISTINCT FROM '123da9d0a1139109891490bd64ec6edbd10dc42ebc8185ca28c6289c30141b73'
 OR b.authority_sha256 IS DISTINCT FROM '__SELQIRO_AUTHORITY_FINGERPRINT__' THEN
 RAISE EXCEPTION 'ATOMIC_SOURCE_CLAIM_BEFORE_STATE_MISMATCH' USING ERRCODE='55000'; END IF;
END $before$;
-- Compose only the existing SOURCE verified record and WEB processing claim.
-- The trusted server must first complete the bounded authenticated full-object
-- GET, byte count and SHA-256 comparison. No provider IO occurs in SQL.
-- SECURITY INVOKER adds no table or private-schema authority: the retained
-- SECURITY DEFINER APIs execute under their existing, distinct owners.
CREATE FUNCTION public.record_listing_multipart_source_claim_v1(
 p_expected_user_id uuid,p_expected_identity_id uuid,p_attempt_id uuid,
 p_slot_id uuid,p_request_key uuid,p_observed_sha256 text,p_observed_bytes integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER
SET search_path=pg_catalog,pg_temp SET lock_timeout='2s' SET timezone='UTC' AS $f$
DECLARE verified_session jsonb; claimed_image jsonb;
BEGIN
 IF current_setting('role',true) IS DISTINCT FROM 'service_role' THEN
  RAISE EXCEPTION 'publication_upload_service_required' USING ERRCODE='42501';
 END IF;
 verified_session:=public.record_listing_multipart_verified_v2(
  p_expected_user_id,p_expected_identity_id,p_attempt_id,p_slot_id,p_request_key,
  'source',p_observed_sha256,p_observed_bytes);
 claimed_image:=public.claim_listing_web_image_v1(
  p_expected_user_id,p_expected_identity_id,p_attempt_id,p_slot_id,p_request_key);
 RETURN jsonb_build_object('session',verified_session,'claim',claimed_image);
END $f$;
ALTER FUNCTION public.record_listing_multipart_source_claim_v1(uuid,uuid,uuid,uuid,uuid,text,integer) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.record_listing_multipart_source_claim_v1(uuid,uuid,uuid,uuid,uuid,text,integer)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.record_listing_multipart_source_claim_v1(uuid,uuid,uuid,uuid,uuid,text,integer)
 TO service_role;

CREATE TEMP TABLE atomic_source_claim_after ON COMMIT DROP AS WITH functions AS MATERIALIZED (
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
 WHERE n.nspname||'.'||p.proname=ANY(ARRAY['horse_publication_private.current_policies','horse_publication_private.guard_image_request_key','horse_publication_private.require_policies','listing_publication_private.assert_hosted_preview_actor','listing_publication_private.assert_non_horse_attempt_v1','listing_publication_private.hosted_storage_contract_ready','listing_publication_private.lock_multipart_context','listing_publication_private.lock_multipart_object','listing_publication_private.lock_upload_service_actor','listing_publication_private.lock_web_context','listing_publication_private.multipart_binding','listing_publication_private.protect_multipart_session','listing_publication_private.protect_web_image','listing_publication_private.require_actor','listing_publication_private.require_attempt_policies_v1','listing_publication_private.require_policies','listing_publication_private.require_upload_service','listing_publication_private.web_binding','listing_publication_private.web_receipt','public.claim_listing_web_image_v1','public.current_user_has_identity_access','public.get_required_publication_policies_v1','public.listing_actor_uid_hosted_v1','public.lock_listing_creation_actor_v1','public.record_listing_multipart_source_claim_v1','public.record_listing_multipart_verified_v2','public.record_listing_multipart_web_ready_v1','public.record_listing_web_ready_v1','public.require_my_current_publication_policy_acceptance_v1','service_publication_private.current_policies','service_publication_private.guard_image_request_key','service_publication_private.require_policies']::text[])
),observed AS MATERIALIZED (
 SELECT jsonb_build_object('functions',(SELECT coalesce(jsonb_agg(facts ORDER BY signature COLLATE "C"),'[]'::jsonb)
 FROM functions WHERE name<>'public.record_listing_multipart_source_claim_v1'),'auth_uid',(SELECT coalesce(jsonb_agg(jsonb_build_object(
 'name',n.nspname||'.'||p.proname,'owner',pg_get_userbyid(p.proowner),
 'grants',(SELECT coalesce(jsonb_agg(jsonb_build_object('role',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'grantable',x.is_grantable,'privilege',x.privilege_type) ORDER BY (CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type),'[]'::jsonb)
 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x),
 'result',pg_get_function_result(p.oid),'strict',p.proisstrict,'definer',p.prosecdef,'defaults',p.pronargdefaults>0,
 'language',l.lanname,'parallel',p.proparallel,'arguments',coalesce(to_jsonb(p.proargnames),'[]'::jsonb),
 'leakproof',p.proleakproof,'volatility',p.provolatile,'body_sha256',encode(sha256(convert_to((p.prosrc)::text,'UTF8')),'hex'),
 'config_sha256',CASE WHEN p.proconfig IS NULL THEN NULL ELSE encode(sha256(convert_to((to_jsonb(p.proconfig))::text,'UTF8')),'hex') END,
 'definition_sha256',encode(sha256(convert_to((pg_get_functiondef(p.oid))::text,'UTF8')),'hex')) ORDER BY p.oid::regprocedure::text COLLATE "C"),'[]'::jsonb)
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang
 WHERE n.nspname='auth' AND p.proname='uid')) b,
 jsonb_build_object('functions',(SELECT coalesce(jsonb_agg(facts ORDER BY signature COLLATE "C"),'[]'::jsonb)
 FROM functions WHERE name='public.record_listing_multipart_source_claim_v1')) t
),authority AS MATERIALIZED (WITH relations AS MATERIALIZED (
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
 'persistence',c.relpersistence,'options',c.reloptions,'partition_key',pg_get_partkeydef(c.oid),
 'partition_bound',pg_get_expr(c.relpartbound,c.oid),
 'inherits',(SELECT coalesce(jsonb_agg(i.inhparent::regclass::text ORDER BY i.inhseqno),'[]'::jsonb) FROM pg_inherits i WHERE i.inhrelid=c.oid),
 'rules',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',r.rulename,'definition',pg_get_ruledef(r.oid)) ORDER BY r.rulename COLLATE "C"),'[]'::jsonb)
 FROM pg_rewrite r WHERE r.ev_class=c.oid)) facts
 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname=ANY(ARRAY['public','auth','storage','listing_publication_private','horse_publication_private','service_publication_private','account_lifecycle_private']::text[]) AND c.relkind IN('r','p','v','m','f')
),functions AS MATERIALIZED (
 SELECT p.oid::regprocedure::text signature,jsonb_build_object('signature',p.oid::regprocedure::text,'owner',pg_get_userbyid(p.proowner),
 'language',l.lanname,'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,
 'leakproof',p.proleakproof,'parallel',p.proparallel,'result',pg_get_function_result(p.oid),
 'arguments',p.proargnames,'defaults',pg_get_expr(p.proargdefaults,0),'config',p.proconfig,
 'body',encode(sha256(convert_to((p.prosrc)::text,'UTF8')),'hex'),'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
 'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'privilege',x.privilege_type,'grantable',x.is_grantable)
 ORDER BY pg_get_userbyid(x.grantor) COLLATE "C",(CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type COLLATE "C"),'[]'::jsonb)
 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x))||jsonb_build_object(
 'kind',p.prokind,'returns_set',p.proretset,'cost',p.procost,'rows',p.prorows,
 'support',p.prosupport::regproc::text,'variadic',p.provariadic::regtype::text,
 'argument_modes',p.proargmodes,'transforms',p.protrftypes::text,
 'definition_sha256',encode(sha256(convert_to((pg_get_functiondef(p.oid))::text,'UTF8')),'hex')) facts
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang
 WHERE p.prokind IN('f','p') AND n.nspname||'.'||p.proname<>'public.record_listing_multipart_source_claim_v1'
 AND (n.nspname=ANY(ARRAY['public','auth','storage','listing_publication_private','horse_publication_private','service_publication_private','account_lifecycle_private']::text[]) OR EXISTS(SELECT 1 FROM pg_event_trigger e WHERE e.evtfoid=p.oid)
 OR EXISTS(SELECT 1 FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace s ON s.oid=c.relnamespace
 WHERE t.tgfoid=p.oid AND s.nspname=ANY(ARRAY['public','auth','storage','listing_publication_private','horse_publication_private','service_publication_private','account_lifecycle_private']::text[])))
),observed AS MATERIALIZED (
 SELECT jsonb_build_object(
 'relations',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM relations),
 'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY signature COLLATE "C"),'[]'::jsonb) FROM functions),
 'schemas',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',n.nspname,'owner',pg_get_userbyid(n.nspowner),
 'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
 'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'privilege',x.privilege_type,'grantable',x.is_grantable)
 ORDER BY pg_get_userbyid(x.grantor) COLLATE "C",(CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type COLLATE "C"),'[]'::jsonb)
 FROM aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) x)) ORDER BY n.nspname COLLATE "C"),'[]'::jsonb)
 FROM pg_namespace n WHERE n.nspname=ANY(ARRAY['public','auth','storage','listing_publication_private','horse_publication_private','service_publication_private','account_lifecycle_private']::text[])),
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
 WHERE d.defaclnamespace=0 OR n.nspname=ANY(ARRAY['public','auth','storage','listing_publication_private','horse_publication_private','service_publication_private','account_lifecycle_private']::text[])),
 'role_database_settings',(SELECT coalesce(jsonb_agg(jsonb_build_object('role',CASE WHEN s.setrole=0 THEN 'ALL' ELSE pg_get_userbyid(s.setrole) END,
 'database',CASE WHEN s.setdatabase=0 THEN 'ALL' ELSE current_database() END,'settings_sha256',encode(sha256(convert_to((to_jsonb(s.setconfig))::text,'UTF8')),'hex'))
 ORDER BY s.setdatabase=0,CASE WHEN s.setrole=0 THEN 'ALL' ELSE pg_get_userbyid(s.setrole) END COLLATE "C"),'[]'::jsonb)
 FROM pg_db_role_setting s WHERE s.setdatabase=0 OR s.setdatabase=(SELECT oid FROM pg_database WHERE datname=current_database())),
 'event_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',e.evtname,'event',e.evtevent,
 'owner',pg_get_userbyid(e.evtowner),'function',e.evtfoid::regprocedure::text,'enabled',e.evtenabled,'tags',e.evttags)
 ORDER BY e.evtname COLLATE "C"),'[]'::jsonb) FROM pg_event_trigger e)) authority_facts,
 (current_user='postgres'
 AND current_setting('server_version_num')::integer>=170000
 AND current_setting('transaction_isolation')='read committed'
 AND NOT EXISTS(SELECT 1 FROM unnest(ARRAY['public.profiles','public.identities','public.business_accounts','public.business_members','public.publication_policy_documents','public.user_publication_policy_acceptances','listing_publication_private.hosted_preview_settings','listing_publication_private.hosted_preview_actors','listing_publication_private.attempts','listing_publication_private.slots','listing_publication_private.objects','listing_publication_private.multipart_sessions','listing_publication_private.web_images','storage.objects','storage.buckets']::text[]) r(name) WHERE to_regclass(r.name) IS NULL)
 AND EXISTS(SELECT 1 FROM pg_roles WHERE rolname='selqiro_listing_final_writer_v1'
 AND NOT rolcanlogin AND NOT rolsuper AND NOT rolcreaterole AND NOT rolcreatedb AND NOT rolbypassrls AND NOT rolinherit)
 AND NOT EXISTS(SELECT 1 FROM pg_roles r WHERE r.rolname IN('anon','authenticated','service_role','authenticator')
 AND (pg_has_role(r.oid,'postgres','MEMBER') OR pg_has_role(r.oid,'selqiro_listing_final_writer_v1','MEMBER')))
 AND NOT EXISTS(SELECT 1 FROM unnest(ARRAY['anon','authenticated','service_role']) r(name)
 WHERE has_schema_privilege(r.name,'listing_publication_private','USAGE') OR has_schema_privilege(r.name,'public','CREATE'))
 AND NOT EXISTS(SELECT 1 FROM (VALUES
 ('listing_publication_private.multipart_sessions','protect_multipart_session','listing_publication_private.protect_multipart_session()',31),
 ('listing_publication_private.multipart_sessions','protect_multipart_session_truncate','listing_publication_private.protect_multipart_session()',34),
 ('listing_publication_private.web_images','guard_horse_web_key','horse_publication_private.guard_image_request_key()',7),
 ('listing_publication_private.web_images','guard_service_web_key','service_publication_private.guard_image_request_key()',7),
 ('listing_publication_private.web_images','protect_web_image','listing_publication_private.protect_web_image()',27),
 ('listing_publication_private.web_images','protect_web_image_truncate','listing_publication_private.protect_web_image()',34)) e(relation_name,name,function_name,trigger_type)
 WHERE NOT EXISTS(SELECT 1 FROM pg_trigger t WHERE t.tgrelid=to_regclass(e.relation_name) AND t.tgname=e.name
 AND t.tgfoid=to_regprocedure(e.function_name) AND t.tgtype=e.trigger_type AND t.tgenabled='O' AND NOT t.tgisinternal))
 AND NOT EXISTS(SELECT 1 FROM pg_proc p WHERE p.pronamespace='public'::regnamespace
 AND p.proname='record_listing_multipart_source_claim_v1' AND
 (p.prokind<>'f' OR p.proretset OR p.procost<>100 OR p.prorows<>0 OR p.prosupport<>0 OR p.provariadic<>0
 OR p.proargmodes IS NOT NULL OR p.protrftypes IS NOT NULL OR p.prosqlbody IS NOT NULL
 OR EXISTS(SELECT 1 FROM pg_depend d WHERE d.classid='pg_proc'::regclass AND d.objid=p.oid
 AND d.refclassid='pg_extension'::regclass AND d.deptype='e')))) authority_contract_ready
),measured AS (SELECT *,encode(sha256(convert_to((authority_facts)::text,'UTF8')),'hex') authority_sha256 FROM observed)
 SELECT authority_facts,authority_contract_ready,authority_sha256 FROM measured),measured AS MATERIALIZED (
 SELECT observed.*,authority.*,encode(sha256(convert_to((b)::text,'UTF8')),'hex') base_fingerprint,encode(sha256(convert_to((t)::text,'UTF8')),'hex') target_fingerprint,
 EXISTS(SELECT 1 FROM listing_publication_private.hosted_preview_settings s WHERE singleton
 AND s.project_ref='vyjletlmwoiwxsnsunlm' AND s.instance_id='2d088814-0900-448a-a9d1-7b05470cb1d2'::uuid
 AND s.release_id='listing-publication-hosted-preview-v1' AND s.enabled AND s.release_ready
 AND s.storage_authority_version='source-part-rfc3986-v1') context_ready
 FROM observed CROSS JOIN authority
) SELECT * FROM measured;
DO $after$ DECLARE b record; a record; BEGIN
 SELECT * INTO STRICT b FROM pg_temp.atomic_source_claim_before;
 SELECT * INTO STRICT a FROM pg_temp.atomic_source_claim_after;
 IF NOT a.authority_contract_ready OR NOT a.context_ready OR a.b IS DISTINCT FROM b.b
 OR a.target_fingerprint IS DISTINCT FROM '6405c9367a681e74b8cd8f82dbfacaaca08e627cfe161518307e09bada15004c'
 OR a.authority_facts IS DISTINCT FROM b.authority_facts THEN
 RAISE EXCEPTION 'ATOMIC_SOURCE_CLAIM_AFTER_STATE_MISMATCH' USING ERRCODE='55000'; END IF;
END $after$;
NOTIFY pgrst,'reload schema';
COMMIT;
-- Receipt is emitted only after the new capability transaction committed.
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
 WHERE n.nspname||'.'||p.proname=ANY(ARRAY['horse_publication_private.current_policies','horse_publication_private.guard_image_request_key','horse_publication_private.require_policies','listing_publication_private.assert_hosted_preview_actor','listing_publication_private.assert_non_horse_attempt_v1','listing_publication_private.hosted_storage_contract_ready','listing_publication_private.lock_multipart_context','listing_publication_private.lock_multipart_object','listing_publication_private.lock_upload_service_actor','listing_publication_private.lock_web_context','listing_publication_private.multipart_binding','listing_publication_private.protect_multipart_session','listing_publication_private.protect_web_image','listing_publication_private.require_actor','listing_publication_private.require_attempt_policies_v1','listing_publication_private.require_policies','listing_publication_private.require_upload_service','listing_publication_private.web_binding','listing_publication_private.web_receipt','public.claim_listing_web_image_v1','public.current_user_has_identity_access','public.get_required_publication_policies_v1','public.listing_actor_uid_hosted_v1','public.lock_listing_creation_actor_v1','public.record_listing_multipart_source_claim_v1','public.record_listing_multipart_verified_v2','public.record_listing_multipart_web_ready_v1','public.record_listing_web_ready_v1','public.require_my_current_publication_policy_acceptance_v1','service_publication_private.current_policies','service_publication_private.guard_image_request_key','service_publication_private.require_policies']::text[])
),observed AS MATERIALIZED (
 SELECT jsonb_build_object('functions',(SELECT coalesce(jsonb_agg(facts ORDER BY signature COLLATE "C"),'[]'::jsonb)
 FROM functions WHERE name<>'public.record_listing_multipart_source_claim_v1'),'auth_uid',(SELECT coalesce(jsonb_agg(jsonb_build_object(
 'name',n.nspname||'.'||p.proname,'owner',pg_get_userbyid(p.proowner),
 'grants',(SELECT coalesce(jsonb_agg(jsonb_build_object('role',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'grantable',x.is_grantable,'privilege',x.privilege_type) ORDER BY (CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type),'[]'::jsonb)
 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x),
 'result',pg_get_function_result(p.oid),'strict',p.proisstrict,'definer',p.prosecdef,'defaults',p.pronargdefaults>0,
 'language',l.lanname,'parallel',p.proparallel,'arguments',coalesce(to_jsonb(p.proargnames),'[]'::jsonb),
 'leakproof',p.proleakproof,'volatility',p.provolatile,'body_sha256',encode(sha256(convert_to((p.prosrc)::text,'UTF8')),'hex'),
 'config_sha256',CASE WHEN p.proconfig IS NULL THEN NULL ELSE encode(sha256(convert_to((to_jsonb(p.proconfig))::text,'UTF8')),'hex') END,
 'definition_sha256',encode(sha256(convert_to((pg_get_functiondef(p.oid))::text,'UTF8')),'hex')) ORDER BY p.oid::regprocedure::text COLLATE "C"),'[]'::jsonb)
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang
 WHERE n.nspname='auth' AND p.proname='uid')) b,
 jsonb_build_object('functions',(SELECT coalesce(jsonb_agg(facts ORDER BY signature COLLATE "C"),'[]'::jsonb)
 FROM functions WHERE name='public.record_listing_multipart_source_claim_v1')) t
),authority AS MATERIALIZED (WITH relations AS MATERIALIZED (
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
 'persistence',c.relpersistence,'options',c.reloptions,'partition_key',pg_get_partkeydef(c.oid),
 'partition_bound',pg_get_expr(c.relpartbound,c.oid),
 'inherits',(SELECT coalesce(jsonb_agg(i.inhparent::regclass::text ORDER BY i.inhseqno),'[]'::jsonb) FROM pg_inherits i WHERE i.inhrelid=c.oid),
 'rules',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',r.rulename,'definition',pg_get_ruledef(r.oid)) ORDER BY r.rulename COLLATE "C"),'[]'::jsonb)
 FROM pg_rewrite r WHERE r.ev_class=c.oid)) facts
 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname=ANY(ARRAY['public','auth','storage','listing_publication_private','horse_publication_private','service_publication_private','account_lifecycle_private']::text[]) AND c.relkind IN('r','p','v','m','f')
),functions AS MATERIALIZED (
 SELECT p.oid::regprocedure::text signature,jsonb_build_object('signature',p.oid::regprocedure::text,'owner',pg_get_userbyid(p.proowner),
 'language',l.lanname,'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,
 'leakproof',p.proleakproof,'parallel',p.proparallel,'result',pg_get_function_result(p.oid),
 'arguments',p.proargnames,'defaults',pg_get_expr(p.proargdefaults,0),'config',p.proconfig,
 'body',encode(sha256(convert_to((p.prosrc)::text,'UTF8')),'hex'),'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
 'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'privilege',x.privilege_type,'grantable',x.is_grantable)
 ORDER BY pg_get_userbyid(x.grantor) COLLATE "C",(CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type COLLATE "C"),'[]'::jsonb)
 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x))||jsonb_build_object(
 'kind',p.prokind,'returns_set',p.proretset,'cost',p.procost,'rows',p.prorows,
 'support',p.prosupport::regproc::text,'variadic',p.provariadic::regtype::text,
 'argument_modes',p.proargmodes,'transforms',p.protrftypes::text,
 'definition_sha256',encode(sha256(convert_to((pg_get_functiondef(p.oid))::text,'UTF8')),'hex')) facts
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang
 WHERE p.prokind IN('f','p') AND n.nspname||'.'||p.proname<>'public.record_listing_multipart_source_claim_v1'
 AND (n.nspname=ANY(ARRAY['public','auth','storage','listing_publication_private','horse_publication_private','service_publication_private','account_lifecycle_private']::text[]) OR EXISTS(SELECT 1 FROM pg_event_trigger e WHERE e.evtfoid=p.oid)
 OR EXISTS(SELECT 1 FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace s ON s.oid=c.relnamespace
 WHERE t.tgfoid=p.oid AND s.nspname=ANY(ARRAY['public','auth','storage','listing_publication_private','horse_publication_private','service_publication_private','account_lifecycle_private']::text[])))
),observed AS MATERIALIZED (
 SELECT jsonb_build_object(
 'relations',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM relations),
 'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY signature COLLATE "C"),'[]'::jsonb) FROM functions),
 'schemas',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',n.nspname,'owner',pg_get_userbyid(n.nspowner),
 'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(x.grantor),
 'grantee',CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END,
 'privilege',x.privilege_type,'grantable',x.is_grantable)
 ORDER BY pg_get_userbyid(x.grantor) COLLATE "C",(CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END) COLLATE "C",x.privilege_type COLLATE "C"),'[]'::jsonb)
 FROM aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) x)) ORDER BY n.nspname COLLATE "C"),'[]'::jsonb)
 FROM pg_namespace n WHERE n.nspname=ANY(ARRAY['public','auth','storage','listing_publication_private','horse_publication_private','service_publication_private','account_lifecycle_private']::text[])),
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
 WHERE d.defaclnamespace=0 OR n.nspname=ANY(ARRAY['public','auth','storage','listing_publication_private','horse_publication_private','service_publication_private','account_lifecycle_private']::text[])),
 'role_database_settings',(SELECT coalesce(jsonb_agg(jsonb_build_object('role',CASE WHEN s.setrole=0 THEN 'ALL' ELSE pg_get_userbyid(s.setrole) END,
 'database',CASE WHEN s.setdatabase=0 THEN 'ALL' ELSE current_database() END,'settings_sha256',encode(sha256(convert_to((to_jsonb(s.setconfig))::text,'UTF8')),'hex'))
 ORDER BY s.setdatabase=0,CASE WHEN s.setrole=0 THEN 'ALL' ELSE pg_get_userbyid(s.setrole) END COLLATE "C"),'[]'::jsonb)
 FROM pg_db_role_setting s WHERE s.setdatabase=0 OR s.setdatabase=(SELECT oid FROM pg_database WHERE datname=current_database())),
 'event_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',e.evtname,'event',e.evtevent,
 'owner',pg_get_userbyid(e.evtowner),'function',e.evtfoid::regprocedure::text,'enabled',e.evtenabled,'tags',e.evttags)
 ORDER BY e.evtname COLLATE "C"),'[]'::jsonb) FROM pg_event_trigger e)) authority_facts,
 (current_user='postgres'
 AND current_setting('server_version_num')::integer>=170000
 AND current_setting('transaction_isolation')='read committed'
 AND NOT EXISTS(SELECT 1 FROM unnest(ARRAY['public.profiles','public.identities','public.business_accounts','public.business_members','public.publication_policy_documents','public.user_publication_policy_acceptances','listing_publication_private.hosted_preview_settings','listing_publication_private.hosted_preview_actors','listing_publication_private.attempts','listing_publication_private.slots','listing_publication_private.objects','listing_publication_private.multipart_sessions','listing_publication_private.web_images','storage.objects','storage.buckets']::text[]) r(name) WHERE to_regclass(r.name) IS NULL)
 AND EXISTS(SELECT 1 FROM pg_roles WHERE rolname='selqiro_listing_final_writer_v1'
 AND NOT rolcanlogin AND NOT rolsuper AND NOT rolcreaterole AND NOT rolcreatedb AND NOT rolbypassrls AND NOT rolinherit)
 AND NOT EXISTS(SELECT 1 FROM pg_roles r WHERE r.rolname IN('anon','authenticated','service_role','authenticator')
 AND (pg_has_role(r.oid,'postgres','MEMBER') OR pg_has_role(r.oid,'selqiro_listing_final_writer_v1','MEMBER')))
 AND NOT EXISTS(SELECT 1 FROM unnest(ARRAY['anon','authenticated','service_role']) r(name)
 WHERE has_schema_privilege(r.name,'listing_publication_private','USAGE') OR has_schema_privilege(r.name,'public','CREATE'))
 AND NOT EXISTS(SELECT 1 FROM (VALUES
 ('listing_publication_private.multipart_sessions','protect_multipart_session','listing_publication_private.protect_multipart_session()',31),
 ('listing_publication_private.multipart_sessions','protect_multipart_session_truncate','listing_publication_private.protect_multipart_session()',34),
 ('listing_publication_private.web_images','guard_horse_web_key','horse_publication_private.guard_image_request_key()',7),
 ('listing_publication_private.web_images','guard_service_web_key','service_publication_private.guard_image_request_key()',7),
 ('listing_publication_private.web_images','protect_web_image','listing_publication_private.protect_web_image()',27),
 ('listing_publication_private.web_images','protect_web_image_truncate','listing_publication_private.protect_web_image()',34)) e(relation_name,name,function_name,trigger_type)
 WHERE NOT EXISTS(SELECT 1 FROM pg_trigger t WHERE t.tgrelid=to_regclass(e.relation_name) AND t.tgname=e.name
 AND t.tgfoid=to_regprocedure(e.function_name) AND t.tgtype=e.trigger_type AND t.tgenabled='O' AND NOT t.tgisinternal))
 AND NOT EXISTS(SELECT 1 FROM pg_proc p WHERE p.pronamespace='public'::regnamespace
 AND p.proname='record_listing_multipart_source_claim_v1' AND
 (p.prokind<>'f' OR p.proretset OR p.procost<>100 OR p.prorows<>0 OR p.prosupport<>0 OR p.provariadic<>0
 OR p.proargmodes IS NOT NULL OR p.protrftypes IS NOT NULL OR p.prosqlbody IS NOT NULL
 OR EXISTS(SELECT 1 FROM pg_depend d WHERE d.classid='pg_proc'::regclass AND d.objid=p.oid
 AND d.refclassid='pg_extension'::regclass AND d.deptype='e')))) authority_contract_ready
),measured AS (SELECT *,encode(sha256(convert_to((authority_facts)::text,'UTF8')),'hex') authority_sha256 FROM observed)
 SELECT authority_facts,authority_contract_ready,authority_sha256 FROM measured),measured AS MATERIALIZED (
 SELECT observed.*,authority.*,encode(sha256(convert_to((b)::text,'UTF8')),'hex') base_fingerprint,encode(sha256(convert_to((t)::text,'UTF8')),'hex') target_fingerprint,
 EXISTS(SELECT 1 FROM listing_publication_private.hosted_preview_settings s WHERE singleton
 AND s.project_ref='vyjletlmwoiwxsnsunlm' AND s.instance_id='2d088814-0900-448a-a9d1-7b05470cb1d2'::uuid
 AND s.release_id='listing-publication-hosted-preview-v1' AND s.enabled AND s.release_ready
 AND s.storage_authority_version='source-part-rfc3986-v1') context_ready
 FROM observed CROSS JOIN authority
),checked AS (
 SELECT *,CASE WHEN authority_contract_ready AND context_ready AND base_fingerprint='cc2727c82da98020d7c5c61598279ed23ae3aedb27e9d2d157ad718ec481b022'
 AND target_fingerprint='123da9d0a1139109891490bd64ec6edbd10dc42ebc8185ca28c6289c30141b73' THEN 'before'
 WHEN authority_contract_ready AND context_ready AND base_fingerprint='cc2727c82da98020d7c5c61598279ed23ae3aedb27e9d2d157ad718ec481b022'
 AND target_fingerprint='6405c9367a681e74b8cd8f82dbfacaaca08e627cfe161518307e09bada15004c' THEN 'after' ELSE 'unknown' END state FROM measured)
 SELECT jsonb_build_object('format','selqiro-atomic-source-claim-20261208-v1','stage','apply','state',state,
 'run_nonce','__SELQIRO_QUERY_NONCE__','recognized',state<>'unknown',
 'read_only',current_setting('transaction_read_only')='on','context_verified',context_ready,
 'authority_verified',authority_contract_ready,'base_fingerprint',base_fingerprint,
 'target_fingerprint',target_fingerprint,'authority_fingerprint',authority_sha256,
 'account_rows_read',false,'account_rows_exported',false,'apply_committed',true) result FROM checked;
COMMIT;
