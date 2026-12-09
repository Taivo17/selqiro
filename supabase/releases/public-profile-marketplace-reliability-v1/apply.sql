BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL lock_timeout='2s';
SET LOCAL statement_timeout='15s';
SET LOCAL idle_in_transaction_session_timeout='20s';
SET LOCAL transaction_timeout='45s';
SET LOCAL TimeZone='UTC';
SET LOCAL selqiro_profile_reliability.run_nonce='__SELQIRO_QUERY_NONCE__';
DO $nonce$ BEGIN
 IF current_setting('selqiro_profile_reliability.run_nonce') !~ '^[0-9a-f]{32}$' THEN
  RAISE EXCEPTION 'public_profile_reliability_unbound_nonce'; END IF;
END $nonce$;
-- Catalog assertions only. No application, account or Storage object rows.
DO $guard$
DECLARE r record; p record; role_name text; roles oid[]; definition_sha text;
BEGIN
 IF current_user <> 'postgres' OR current_database() <> 'postgres'
  OR current_setting('server_version_num')::integer < 170000 THEN
  RAISE EXCEPTION 'public_profile_reliability_execution_context'; END IF;
 IF (SELECT count(*) FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role','selqiro_listing_contact_writer_v1')) <> 4
  OR EXISTS(SELECT 1 FROM pg_roles WHERE rolname IN ('anon','authenticated') AND (rolsuper OR rolbypassrls OR rolcreaterole))
  OR EXISTS(SELECT 1 FROM pg_roles WHERE rolname='selqiro_listing_contact_writer_v1' AND (rolcanlogin OR rolsuper OR rolbypassrls))
  OR NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='service_role' AND rolbypassrls) THEN
  RAISE EXCEPTION 'public_profile_reliability_role_shape'; END IF;
 FOREACH role_name IN ARRAY ARRAY['anon','authenticated'] LOOP
  IF pg_has_role(role_name,'postgres','MEMBER') OR pg_has_role(role_name,'service_role','MEMBER')
   OR pg_has_role(role_name,'selqiro_listing_contact_writer_v1','MEMBER')
   OR pg_has_role('selqiro_listing_contact_writer_v1',role_name,'MEMBER')
   OR has_schema_privilege(role_name,'profile_media_private','CREATE') THEN
   RAISE EXCEPTION 'public_profile_reliability_browser_authority'; END IF;
 END LOOP;
 SELECT * INTO p FROM pg_proc WHERE oid=to_regprocedure('public.get_public_profile_marketplace_v2(text,uuid,integer,integer)');
 IF NOT FOUND OR pg_get_userbyid(p.proowner)<>'postgres' OR NOT p.prosecdef
  OR p.prokind<>'f' OR p.prorettype<>'jsonb'::regtype OR p.proretset
  OR (SELECT count(*) FROM pg_proc f WHERE f.pronamespace=p.pronamespace AND f.proname=p.proname)<>1 THEN
  RAISE EXCEPTION 'public_profile_reliability_function_shape'; END IF;
 definition_sha:=encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex');
 IF definition_sha NOT IN ('b9e924557ecc177805238677e2780dff7378e19a52d5338a6010ac42fe436a1b','51e5d020a7d9bec703884f10c29934eeb360f0e86f0051b5b76c6ca7f656a49f')
  OR encode(sha256(convert_to(p.prosrc,'UTF8')),'hex') NOT IN ('7d1966261139a11a95e9a08817d720f42614834e7e8d20a35adaea3bb9d51754','c56e13a94e4bb7d03c6b9a2c674feb84e813ae16fe046be07abcde8a50f1fd4a') THEN
  RAISE EXCEPTION 'public_profile_reliability_function_drift'; END IF;
 IF NOT has_function_privilege('anon',p.oid,'EXECUTE')
  OR NOT has_function_privilege('authenticated',p.oid,'EXECUTE')
  OR EXISTS(SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
   WHERE a.grantee=0 OR (a.grantee IN ('anon'::regrole,'authenticated'::regrole) AND a.is_grantable)) THEN
  RAISE EXCEPTION 'public_profile_reliability_public_contract_grants'; END IF;
 FOR r IN SELECT * FROM jsonb_to_recordset('[{"signature":"profile_media_private.public_url(text)","definition_sha256":"3684d4186c316a1a357ed0da0260d80413e04cd698898f66782c6a9e5f8256a7"},{"signature":"profile_media_private.slot_asset(uuid,text)","definition_sha256":"1854ad13b647f7ee040bff34bbdcda5f8ed5d7780a570c12229a541d1a17b29a"},{"signature":"profile_media_private.slot_url(uuid,text)","definition_sha256":"23e6949c3bc210117f921eedff34bb59f445e9ebe5d0e11b69734cb20acebfc3"}]'::jsonb) AS x(signature text,definition_sha256 text) LOOP
  SELECT * INTO p FROM pg_proc WHERE oid=to_regprocedure(r.signature);
  IF NOT FOUND OR pg_get_userbyid(p.proowner)<>'postgres' OR p.prosecdef OR p.prokind<>'f'
   OR encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex')<>r.definition_sha256
   OR (SELECT count(*) FROM pg_proc f WHERE f.pronamespace=p.pronamespace AND f.proname=p.proname)<>1
   OR has_function_privilege('anon',p.oid,'EXECUTE') OR has_function_privilege('authenticated',p.oid,'EXECUTE')
   OR EXISTS(SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE a.grantee=0) THEN
   RAISE EXCEPTION 'public_profile_reliability_media_helper_drift: %',r.signature; END IF;
 END LOOP;
 -- This package requires the already accepted V1 retirement. It cannot repair,
 -- remove or recreate those fences and never calls the Storage management API.
 SELECT array_agg(oid ORDER BY oid) INTO roles FROM pg_roles WHERE rolname IN ('anon','authenticated');
 FOR r IN SELECT * FROM (VALUES
  ('public.messages','legacy_browser_retired_v1','*','false','false'),
  ('public.conversations','legacy_browser_retired_v1','*','false','false'),
  ('public.conversation_participants','legacy_browser_retired_v1','*','false','false'),
  ('storage.objects','legacy_messages_retired_v1','*','(bucket_id <> ''messages''::text)','(bucket_id <> ''messages''::text)'),
  ('storage.buckets','legacy_messages_bucket_retired_v1','*','(id <> ALL (ARRAY[''messages''::text, ''message-attachments-v2''::text]))','(id <> ALL (ARRAY[''messages''::text, ''message-attachments-v2''::text]))'),
  ('storage.objects','legacy_media_insert_retired_v1','a',NULL,'(bucket_id <> ALL (ARRAY[''listing-images''::text, ''identity-media''::text]))'),
  ('storage.objects','legacy_media_update_retired_v1','w','(bucket_id <> ALL (ARRAY[''listing-images''::text, ''identity-media''::text]))','(bucket_id <> ALL (ARRAY[''listing-images''::text, ''identity-media''::text]))'),
  ('storage.objects','legacy_media_delete_retired_v1','d','(bucket_id <> ALL (ARRAY[''listing-images''::text, ''identity-media''::text]))',NULL),
  ('storage.objects','message_attachments_v2_server_only','*','(bucket_id <> ''message-attachments-v2''::text)','(bucket_id <> ''message-attachments-v2''::text)')
 ) x(rel,name,command,using_expr,check_expr) LOOP
  IF to_regclass(r.rel) IS NULL OR NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass(r.rel) AND relrowsecurity) THEN
   RAISE EXCEPTION 'public_profile_reliability_retired_relation_drift: %',r.rel; END IF;
  SELECT * INTO p FROM pg_policy WHERE polrelid=to_regclass(r.rel) AND polname=r.name;
  IF NOT FOUND OR p.polpermissive OR p.polcmd::text<>r.command OR p.polroles<>roles
   OR pg_get_expr(p.polqual,p.polrelid) IS DISTINCT FROM r.using_expr
   OR pg_get_expr(p.polwithcheck,p.polrelid) IS DISTINCT FROM r.check_expr THEN
   RAISE EXCEPTION 'public_profile_reliability_retirement_fence_drift: %.%',r.rel,r.name; END IF;
 END LOOP;
 FOREACH role_name IN ARRAY ARRAY['anon','authenticated'] LOOP
  FOR r IN SELECT unnest(ARRAY['public.messages','public.conversations','public.conversation_participants']) name LOOP
   IF has_table_privilege(role_name,r.name,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
    OR has_any_column_privilege(role_name,r.name,'SELECT,INSERT,UPDATE,REFERENCES') THEN
    RAISE EXCEPTION 'public_profile_reliability_legacy_table_exposure: %.%',role_name,r.name; END IF;
  END LOOP;
  FOR r IN SELECT unnest(ARRAY['public.archive_conversation_if_all_deleted(bigint)',
   'public.restore_conversation_for_participants(bigint)',
   'public.save_my_active_identity_profile(text,text,text,text,text,text)']) signature LOOP
   IF to_regprocedure(r.signature) IS NULL OR has_function_privilege(role_name,r.signature,'EXECUTE') THEN
    RAISE EXCEPTION 'public_profile_reliability_legacy_rpc_exposure: %',r.signature; END IF;
  END LOOP;
 END LOOP;
END $guard$;
DO $before$ BEGIN
 IF encode(sha256(convert_to(pg_get_functiondef('public.get_public_profile_marketplace_v2(text,uuid,integer,integer)'::regprocedure),'UTF8')),'hex')<>'b9e924557ecc177805238677e2780dff7378e19a52d5338a6010ac42fe436a1b' THEN
  RAISE EXCEPTION 'public_profile_reliability_apply_requires_before'; END IF;
 IF NOT pg_try_advisory_xact_lock(20261209,9914) THEN
  RAISE EXCEPTION 'public_profile_reliability_apply_busy' USING ERRCODE='55P03'; END IF;
END $before$;
CREATE TEMP TABLE profile_reliability_before ON COMMIT DROP AS -- Full fresh catalog is bound before replacement. The authority digest ignores
-- only the two pinned code hashes of the one explicitly replaced function.
WITH raw AS (-- Catalog metadata only. No application, account, bucket configuration or object rows.
-- All non-system function bodies are hashed, never returned as source text.
WITH namespaces AS (
 SELECT oid,nspname,nspowner,nspacl FROM pg_namespace
 WHERE nspname NOT IN ('pg_catalog','information_schema') AND nspname NOT LIKE 'pg_%'
), relations AS (
 SELECT c.*,n.nspname FROM pg_class c JOIN namespaces n ON n.oid=c.relnamespace
 WHERE c.relkind IN ('r','p','v','m','S','f')
)
SELECT jsonb_build_object(
 'format','selqiro-public-profile-marketplace-catalog-v1',
 'server_version_num',current_setting('server_version_num'),
 'database',(SELECT jsonb_build_object('name',datname,'owner',pg_get_userbyid(datdba),'acl',coalesce(datacl,acldefault('d',datdba))::text) FROM pg_database WHERE datname=current_database()),
 'roles',(SELECT jsonb_agg(jsonb_build_object('name',rolname,'super',rolsuper,'bypass_rls',rolbypassrls,'login',rolcanlogin,'inherit',rolinherit,'create_role',rolcreaterole,'create_db',rolcreatedb,'replication',rolreplication,'config_sha256',encode(sha256(convert_to(coalesce(rolconfig::text,''),'UTF8')),'hex')) ORDER BY rolname) FROM pg_roles),
 'membership',(SELECT coalesce(jsonb_agg(jsonb_build_object('role',pg_get_userbyid(roleid),'member',pg_get_userbyid(member),'grantor',pg_get_userbyid(grantor),'admin',admin_option,'inherit',inherit_option,'set',set_option) ORDER BY roleid,member),'[]'::jsonb) FROM pg_auth_members),
 'role_settings',(SELECT coalesce(jsonb_agg(jsonb_build_object('database',setdatabase::text,'role',setrole::text,'config_sha256',encode(sha256(convert_to(setconfig::text,'UTF8')),'hex')) ORDER BY setdatabase,setrole),'[]'::jsonb) FROM pg_db_role_setting),
 'storage_policy_authority',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',name,'context',context,'type',vartype,'value_sha256',encode(sha256(convert_to(setting,'UTF8')),'hex')) ORDER BY name),'[]'::jsonb) FROM pg_settings WHERE name='supautils.policy_grants'),
 'namespaces',(SELECT jsonb_agg(jsonb_build_object('name',nspname,'owner',pg_get_userbyid(nspowner),'acl',coalesce(nspacl,acldefault('n',nspowner))::text) ORDER BY nspname) FROM namespaces),
 'default_acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('owner',pg_get_userbyid(d.defaclrole),'namespace',n.nspname,'type',d.defaclobjtype,'acl',d.defaclacl::text) ORDER BY d.defaclrole,d.defaclnamespace,d.defaclobjtype),'[]'::jsonb) FROM pg_default_acl d LEFT JOIN pg_namespace n ON n.oid=d.defaclnamespace),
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
) AS result), normalized AS (
 SELECT result, result || jsonb_build_object(
  'functions',(SELECT jsonb_agg(
   CASE WHEN replace(v->>'signature',' ','')='public.get_public_profile_marketplace_v2(text,uuid,integer,integer)'
    THEN v-ARRAY['body_sha256','definition_sha256'] ELSE v END
   ORDER BY v->>'signature') FROM jsonb_array_elements(result->'functions') v)
 ) authority FROM raw
)
SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') target_fingerprint,
 encode(sha256(convert_to(authority::text,'UTF8')),'hex') authority_fingerprint FROM normalized;
DO $bound$ BEGIN
 IF '__SELQIRO_AUTHORITY_FINGERPRINT__' IS DISTINCT FROM (SELECT authority_fingerprint FROM pg_temp.profile_reliability_before)
  OR '__SELQIRO_TARGET_FINGERPRINT__' IS DISTINCT FROM (SELECT target_fingerprint FROM pg_temp.profile_reliability_before) THEN
  RAISE EXCEPTION 'public_profile_reliability_catalog_changed_before_apply'; END IF;
END $bound$;
-- The existing public contract and eligibility checks are retained.
-- Resolve the current avatar once; build bounded public cards after paging.
CREATE OR REPLACE FUNCTION public.get_public_profile_marketplace_v2(p_seller_slug text, p_store_category_id uuid DEFAULT NULL::uuid, p_result_limit integer DEFAULT 24, p_result_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth', 'pg_temp'
 SET plan_cache_mode TO 'force_custom_plan'
 SET "TimeZone" TO 'UTC'
AS $function$
DECLARE actor uuid:=public.listing_actor_uid_hosted_v1();
 identity_value uuid;profile_identities uuid[];result jsonb;
 account_owner uuid; avatar_value text;
BEGIN
 IF p_seller_slug IS NULL OR char_length(p_seller_slug)<1 OR char_length(p_seller_slug)>160
  OR p_seller_slug<>btrim(p_seller_slug) THEN
  RAISE EXCEPTION 'public_profile_slug_invalid' USING ERRCODE='22023';END IF;
 IF p_result_limit IS NULL OR p_result_limit<1 OR p_result_limit>60
  OR p_result_offset IS NULL OR p_result_offset<0 OR p_result_offset>100000 THEN
  RAISE EXCEPTION 'public_profile_pagination_invalid' USING ERRCODE='22023';END IF;
 -- Reject ambiguous legacy slugs without merging identities or depending on
 -- the viewer's selected identity. Two matching rows are enough to reject.
 SELECT array_agg(candidate.identity_id) INTO profile_identities FROM (
  SELECT ip.identity_id FROM public.identity_profiles ip
  JOIN public.identities i ON i.id=ip.identity_id AND i.status='active'
  WHERE ip.slug=p_seller_slug LIMIT 2
 ) candidate;
 IF cardinality(profile_identities)=1 THEN identity_value:=profile_identities[1];END IF;
 -- Resolve the sole viewed profile's account once, before any content/category read.
 -- A creator or member never substitutes for the canonical business owner.
 IF identity_value IS NOT NULL THEN
  SELECT CASE WHEN account_identity.type='private' THEN account_identity.user_id
   WHEN account_identity.type='business' THEN account_business.owner_user_id END
  INTO account_owner
  FROM public.identities account_identity
  LEFT JOIN public.business_accounts account_business ON account_business.id=account_identity.business_account_id
  WHERE account_identity.id=identity_value;
  IF NOT account_lifecycle_private.account_is_available(account_owner) THEN identity_value:=NULL;END IF;
 END IF;
 -- A replaced/removed managed avatar must not fall back to stale inline V1 bytes.
 -- This is the same media source used by the public profile header.
 IF identity_value IS NOT NULL THEN
  avatar_value:=profile_media_private.slot_url(identity_value,'avatar');
  IF octet_length(avatar_value)>2048 OR avatar_value !~ '^https://'
   OR avatar_value ~ '[[:cntrl:]]' THEN avatar_value:=NULL;END IF;
 END IF;
 WITH RECURSIVE category_scope(id) AS (
  SELECT c.id FROM public.store_categories c
   WHERE c.id=p_store_category_id AND c.identity_id=identity_value
  UNION
  SELECT c.id FROM public.store_categories c JOIN category_scope s ON c.parent_id=s.id
   WHERE c.identity_id=identity_value
 ), ordinary AS MATERIALIZED (
  SELECT 'listing'::text content_type,l.id numeric_id,NULL::uuid horse_id,l.created_at,
   i.type seller_type,ip.display_name seller_name,ip.slug seller_slug
  FROM public.listings l
  JOIN public.identities i ON i.id=l.identity_id AND i.status='active'
  JOIN public.identity_profiles ip ON ip.identity_id=i.id
  WHERE l.identity_id=identity_value AND l.status='active' AND l.active_until>now()
   AND NOT EXISTS (SELECT 1 FROM public.user_blocks b WHERE actor IS NOT NULL
    AND ((b.blocker_id=actor AND b.blocked_id=l.user_id) OR (b.blocked_id=actor AND b.blocker_id=l.user_id)))
   AND (p_store_category_id IS NULL OR EXISTS (
    SELECT 1 FROM public.listing_store_categories x JOIN category_scope s ON s.id=x.store_category_id
    WHERE x.listing_id=l.id))
 ), horses AS MATERIALIZED (
  SELECT 'horse_offer'::text content_type,NULL::bigint numeric_id,h.id horse_id,h.created_at,
   i.type seller_type,ip.display_name seller_name,ip.slug seller_slug
  FROM public.horse_offers h JOIN public.identities i ON i.id=h.identity_id AND i.status='active'
  JOIN public.identity_profiles ip ON ip.identity_id=i.id
  WHERE h.identity_id=identity_value AND horse_publication_private.is_public(h.id)
   AND (p_store_category_id IS NULL OR EXISTS (
    SELECT 1 FROM public.horse_offer_store_categories x JOIN category_scope s ON s.id=x.store_category_id
    WHERE x.horse_offer_id=h.id))
   AND NOT EXISTS (SELECT 1 FROM public.user_blocks b WHERE actor IS NOT NULL
    AND ((b.blocker_id=actor AND b.blocked_id=h.created_by_user_id)
     OR (b.blocked_id=actor AND b.blocker_id=h.created_by_user_id)))
 ), matched AS MATERIALIZED (SELECT * FROM ordinary UNION ALL SELECT * FROM horses),
 page AS MATERIALIZED (
  SELECT * FROM matched ORDER BY created_at DESC,content_type,numeric_id DESC,horse_id DESC
  LIMIT p_result_limit OFFSET p_result_offset
 ), hydrated AS (
  SELECT p.content_type,p.numeric_id,p.horse_id,p.created_at,
   CASE WHEN p.content_type='listing' THEN
    jsonb_build_object('content_type','listing','content_id',l.id::text,'offer_type',NULL,
     'terms',listing_terms_private.project_terms(terms.transaction_kind,terms.rental_period),
     'title',l.title,'description_preview',left(l.description,280),
     'price',public.listing_price_read_model_v1(l.price_kind,l.price_amount,l.currency,l.price_revision,l.price),
     'category',l.category,'subcategory',l.subcategory,
     'detail_category',CASE WHEN jsonb_typeof(l.details->'detailCategory')='string' THEN l.details->>'detailCategory' END,
     'condition',l.condition,'country',l.country,'city',l.city,
     'image_url',coalesce(ordinary_image.thumb_url,ordinary_image.medium_url,ordinary_image.original_url,l.image),
     'seller_name',p.seller_name,'seller_slug',p.seller_slug,'seller_avatar_url',avatar_value,
     'seller_type',p.seller_type,'created_at',p.created_at)
   ELSE
    jsonb_build_object('content_type','horse_offer','content_id',h.id,'offer_type',h.offer_type,'terms',NULL,
     'title',h.title,'description_preview',left(h.description,280),'price',horse_publication_private.public_price(h),
     'category','horses','subcategory',h.offer_type,'detail_category',NULL,'condition',NULL,'country','EE',
     'city',CASE WHEN h.offer_type='wanted' THEN h.details#>>'{wanted,search_area,city_or_municipality}' ELSE h.city END,
     'image_url',horse_image.original_url,'seller_name',p.seller_name,'seller_slug',p.seller_slug,
     'seller_avatar_url',avatar_value,'seller_type',p.seller_type,'created_at',p.created_at)
   END card
  FROM page p
  LEFT JOIN public.listings l ON p.content_type='listing' AND l.id=p.numeric_id
  LEFT JOIN listing_terms_private.listing_terms terms ON terms.listing_id=l.id
  LEFT JOIN public.horse_offers h ON p.content_type='horse_offer' AND h.id=p.horse_id
  LEFT JOIN LATERAL (
   SELECT li.thumb_url,li.medium_url,li.original_url FROM public.listing_images li
   WHERE li.listing_id=l.id
   ORDER BY li.is_primary DESC NULLS LAST,li.sort_order ASC NULLS LAST,li.created_at ASC NULLS LAST,li.id ASC LIMIT 1
  ) ordinary_image ON true
  LEFT JOIN LATERAL (
   SELECT im.original_url FROM public.horse_offer_images im WHERE im.horse_offer_id=h.id
   ORDER BY im.is_primary DESC,im.sort_order,im.created_at,im.id LIMIT 1
  ) horse_image ON true
 ), totals AS (SELECT count(*) n FROM matched)
 SELECT jsonb_build_object('schema_version',3,'content_scope','public_profile_marketplace',
  'seller_slug',p_seller_slug,'profile_available',identity_value IS NOT NULL,
  'store_category_id',p_store_category_id::text,'sort','newest',
  'items',coalesce((SELECT jsonb_agg(card ORDER BY created_at DESC,content_type,numeric_id DESC,horse_id DESC) FROM hydrated),'[]'::jsonb),
  'total_count',n::text,'result_limit',p_result_limit,'result_offset',p_result_offset,
  'has_more',n>p_result_offset::bigint+p_result_limit,
  'next_offset',CASE WHEN n>p_result_offset::bigint+p_result_limit AND p_result_offset+p_result_limit<=100000
   THEN p_result_offset+p_result_limit ELSE NULL END,
  'window_limit_reached',n>p_result_offset::bigint+p_result_limit AND p_result_offset+p_result_limit>100000)
 INTO result FROM totals;
 RETURN result;
END $function$;
-- Catalog assertions only. No application, account or Storage object rows.
DO $guard$
DECLARE r record; p record; role_name text; roles oid[]; definition_sha text;
BEGIN
 IF current_user <> 'postgres' OR current_database() <> 'postgres'
  OR current_setting('server_version_num')::integer < 170000 THEN
  RAISE EXCEPTION 'public_profile_reliability_execution_context'; END IF;
 IF (SELECT count(*) FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role','selqiro_listing_contact_writer_v1')) <> 4
  OR EXISTS(SELECT 1 FROM pg_roles WHERE rolname IN ('anon','authenticated') AND (rolsuper OR rolbypassrls OR rolcreaterole))
  OR EXISTS(SELECT 1 FROM pg_roles WHERE rolname='selqiro_listing_contact_writer_v1' AND (rolcanlogin OR rolsuper OR rolbypassrls))
  OR NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='service_role' AND rolbypassrls) THEN
  RAISE EXCEPTION 'public_profile_reliability_role_shape'; END IF;
 FOREACH role_name IN ARRAY ARRAY['anon','authenticated'] LOOP
  IF pg_has_role(role_name,'postgres','MEMBER') OR pg_has_role(role_name,'service_role','MEMBER')
   OR pg_has_role(role_name,'selqiro_listing_contact_writer_v1','MEMBER')
   OR pg_has_role('selqiro_listing_contact_writer_v1',role_name,'MEMBER')
   OR has_schema_privilege(role_name,'profile_media_private','CREATE') THEN
   RAISE EXCEPTION 'public_profile_reliability_browser_authority'; END IF;
 END LOOP;
 SELECT * INTO p FROM pg_proc WHERE oid=to_regprocedure('public.get_public_profile_marketplace_v2(text,uuid,integer,integer)');
 IF NOT FOUND OR pg_get_userbyid(p.proowner)<>'postgres' OR NOT p.prosecdef
  OR p.prokind<>'f' OR p.prorettype<>'jsonb'::regtype OR p.proretset
  OR (SELECT count(*) FROM pg_proc f WHERE f.pronamespace=p.pronamespace AND f.proname=p.proname)<>1 THEN
  RAISE EXCEPTION 'public_profile_reliability_function_shape'; END IF;
 definition_sha:=encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex');
 IF definition_sha NOT IN ('b9e924557ecc177805238677e2780dff7378e19a52d5338a6010ac42fe436a1b','51e5d020a7d9bec703884f10c29934eeb360f0e86f0051b5b76c6ca7f656a49f')
  OR encode(sha256(convert_to(p.prosrc,'UTF8')),'hex') NOT IN ('7d1966261139a11a95e9a08817d720f42614834e7e8d20a35adaea3bb9d51754','c56e13a94e4bb7d03c6b9a2c674feb84e813ae16fe046be07abcde8a50f1fd4a') THEN
  RAISE EXCEPTION 'public_profile_reliability_function_drift'; END IF;
 IF NOT has_function_privilege('anon',p.oid,'EXECUTE')
  OR NOT has_function_privilege('authenticated',p.oid,'EXECUTE')
  OR EXISTS(SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
   WHERE a.grantee=0 OR (a.grantee IN ('anon'::regrole,'authenticated'::regrole) AND a.is_grantable)) THEN
  RAISE EXCEPTION 'public_profile_reliability_public_contract_grants'; END IF;
 FOR r IN SELECT * FROM jsonb_to_recordset('[{"signature":"profile_media_private.public_url(text)","definition_sha256":"3684d4186c316a1a357ed0da0260d80413e04cd698898f66782c6a9e5f8256a7"},{"signature":"profile_media_private.slot_asset(uuid,text)","definition_sha256":"1854ad13b647f7ee040bff34bbdcda5f8ed5d7780a570c12229a541d1a17b29a"},{"signature":"profile_media_private.slot_url(uuid,text)","definition_sha256":"23e6949c3bc210117f921eedff34bb59f445e9ebe5d0e11b69734cb20acebfc3"}]'::jsonb) AS x(signature text,definition_sha256 text) LOOP
  SELECT * INTO p FROM pg_proc WHERE oid=to_regprocedure(r.signature);
  IF NOT FOUND OR pg_get_userbyid(p.proowner)<>'postgres' OR p.prosecdef OR p.prokind<>'f'
   OR encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex')<>r.definition_sha256
   OR (SELECT count(*) FROM pg_proc f WHERE f.pronamespace=p.pronamespace AND f.proname=p.proname)<>1
   OR has_function_privilege('anon',p.oid,'EXECUTE') OR has_function_privilege('authenticated',p.oid,'EXECUTE')
   OR EXISTS(SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE a.grantee=0) THEN
   RAISE EXCEPTION 'public_profile_reliability_media_helper_drift: %',r.signature; END IF;
 END LOOP;
 -- This package requires the already accepted V1 retirement. It cannot repair,
 -- remove or recreate those fences and never calls the Storage management API.
 SELECT array_agg(oid ORDER BY oid) INTO roles FROM pg_roles WHERE rolname IN ('anon','authenticated');
 FOR r IN SELECT * FROM (VALUES
  ('public.messages','legacy_browser_retired_v1','*','false','false'),
  ('public.conversations','legacy_browser_retired_v1','*','false','false'),
  ('public.conversation_participants','legacy_browser_retired_v1','*','false','false'),
  ('storage.objects','legacy_messages_retired_v1','*','(bucket_id <> ''messages''::text)','(bucket_id <> ''messages''::text)'),
  ('storage.buckets','legacy_messages_bucket_retired_v1','*','(id <> ALL (ARRAY[''messages''::text, ''message-attachments-v2''::text]))','(id <> ALL (ARRAY[''messages''::text, ''message-attachments-v2''::text]))'),
  ('storage.objects','legacy_media_insert_retired_v1','a',NULL,'(bucket_id <> ALL (ARRAY[''listing-images''::text, ''identity-media''::text]))'),
  ('storage.objects','legacy_media_update_retired_v1','w','(bucket_id <> ALL (ARRAY[''listing-images''::text, ''identity-media''::text]))','(bucket_id <> ALL (ARRAY[''listing-images''::text, ''identity-media''::text]))'),
  ('storage.objects','legacy_media_delete_retired_v1','d','(bucket_id <> ALL (ARRAY[''listing-images''::text, ''identity-media''::text]))',NULL),
  ('storage.objects','message_attachments_v2_server_only','*','(bucket_id <> ''message-attachments-v2''::text)','(bucket_id <> ''message-attachments-v2''::text)')
 ) x(rel,name,command,using_expr,check_expr) LOOP
  IF to_regclass(r.rel) IS NULL OR NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass(r.rel) AND relrowsecurity) THEN
   RAISE EXCEPTION 'public_profile_reliability_retired_relation_drift: %',r.rel; END IF;
  SELECT * INTO p FROM pg_policy WHERE polrelid=to_regclass(r.rel) AND polname=r.name;
  IF NOT FOUND OR p.polpermissive OR p.polcmd::text<>r.command OR p.polroles<>roles
   OR pg_get_expr(p.polqual,p.polrelid) IS DISTINCT FROM r.using_expr
   OR pg_get_expr(p.polwithcheck,p.polrelid) IS DISTINCT FROM r.check_expr THEN
   RAISE EXCEPTION 'public_profile_reliability_retirement_fence_drift: %.%',r.rel,r.name; END IF;
 END LOOP;
 FOREACH role_name IN ARRAY ARRAY['anon','authenticated'] LOOP
  FOR r IN SELECT unnest(ARRAY['public.messages','public.conversations','public.conversation_participants']) name LOOP
   IF has_table_privilege(role_name,r.name,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
    OR has_any_column_privilege(role_name,r.name,'SELECT,INSERT,UPDATE,REFERENCES') THEN
    RAISE EXCEPTION 'public_profile_reliability_legacy_table_exposure: %.%',role_name,r.name; END IF;
  END LOOP;
  FOR r IN SELECT unnest(ARRAY['public.archive_conversation_if_all_deleted(bigint)',
   'public.restore_conversation_for_participants(bigint)',
   'public.save_my_active_identity_profile(text,text,text,text,text,text)']) signature LOOP
   IF to_regprocedure(r.signature) IS NULL OR has_function_privilege(role_name,r.signature,'EXECUTE') THEN
    RAISE EXCEPTION 'public_profile_reliability_legacy_rpc_exposure: %',r.signature; END IF;
  END LOOP;
 END LOOP;
END $guard$;
DO $after$ BEGIN
 IF encode(sha256(convert_to(pg_get_functiondef('public.get_public_profile_marketplace_v2(text,uuid,integer,integer)'::regprocedure),'UTF8')),'hex')<>'51e5d020a7d9bec703884f10c29934eeb360f0e86f0051b5b76c6ca7f656a49f' THEN
  RAISE EXCEPTION 'public_profile_reliability_after_missing'; END IF;
END $after$;
CREATE TEMP TABLE profile_reliability_after ON COMMIT DROP AS SELECT f.*,current_setting('selqiro_profile_reliability.run_nonce') run_nonce FROM (-- Full fresh catalog is bound before replacement. The authority digest ignores
-- only the two pinned code hashes of the one explicitly replaced function.
WITH raw AS (-- Catalog metadata only. No application, account, bucket configuration or object rows.
-- All non-system function bodies are hashed, never returned as source text.
WITH namespaces AS (
 SELECT oid,nspname,nspowner,nspacl FROM pg_namespace
 WHERE nspname NOT IN ('pg_catalog','information_schema') AND nspname NOT LIKE 'pg_%'
), relations AS (
 SELECT c.*,n.nspname FROM pg_class c JOIN namespaces n ON n.oid=c.relnamespace
 WHERE c.relkind IN ('r','p','v','m','S','f')
)
SELECT jsonb_build_object(
 'format','selqiro-public-profile-marketplace-catalog-v1',
 'server_version_num',current_setting('server_version_num'),
 'database',(SELECT jsonb_build_object('name',datname,'owner',pg_get_userbyid(datdba),'acl',coalesce(datacl,acldefault('d',datdba))::text) FROM pg_database WHERE datname=current_database()),
 'roles',(SELECT jsonb_agg(jsonb_build_object('name',rolname,'super',rolsuper,'bypass_rls',rolbypassrls,'login',rolcanlogin,'inherit',rolinherit,'create_role',rolcreaterole,'create_db',rolcreatedb,'replication',rolreplication,'config_sha256',encode(sha256(convert_to(coalesce(rolconfig::text,''),'UTF8')),'hex')) ORDER BY rolname) FROM pg_roles),
 'membership',(SELECT coalesce(jsonb_agg(jsonb_build_object('role',pg_get_userbyid(roleid),'member',pg_get_userbyid(member),'grantor',pg_get_userbyid(grantor),'admin',admin_option,'inherit',inherit_option,'set',set_option) ORDER BY roleid,member),'[]'::jsonb) FROM pg_auth_members),
 'role_settings',(SELECT coalesce(jsonb_agg(jsonb_build_object('database',setdatabase::text,'role',setrole::text,'config_sha256',encode(sha256(convert_to(setconfig::text,'UTF8')),'hex')) ORDER BY setdatabase,setrole),'[]'::jsonb) FROM pg_db_role_setting),
 'storage_policy_authority',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',name,'context',context,'type',vartype,'value_sha256',encode(sha256(convert_to(setting,'UTF8')),'hex')) ORDER BY name),'[]'::jsonb) FROM pg_settings WHERE name='supautils.policy_grants'),
 'namespaces',(SELECT jsonb_agg(jsonb_build_object('name',nspname,'owner',pg_get_userbyid(nspowner),'acl',coalesce(nspacl,acldefault('n',nspowner))::text) ORDER BY nspname) FROM namespaces),
 'default_acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('owner',pg_get_userbyid(d.defaclrole),'namespace',n.nspname,'type',d.defaclobjtype,'acl',d.defaclacl::text) ORDER BY d.defaclrole,d.defaclnamespace,d.defaclobjtype),'[]'::jsonb) FROM pg_default_acl d LEFT JOIN pg_namespace n ON n.oid=d.defaclnamespace),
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
) AS result), normalized AS (
 SELECT result, result || jsonb_build_object(
  'functions',(SELECT jsonb_agg(
   CASE WHEN replace(v->>'signature',' ','')='public.get_public_profile_marketplace_v2(text,uuid,integer,integer)'
    THEN v-ARRAY['body_sha256','definition_sha256'] ELSE v END
   ORDER BY v->>'signature') FROM jsonb_array_elements(result->'functions') v)
 ) authority FROM raw
)
SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') target_fingerprint,
 encode(sha256(convert_to(authority::text,'UTF8')),'hex') authority_fingerprint FROM normalized) f;
DO $preserved$ BEGIN
 IF (SELECT authority_fingerprint FROM pg_temp.profile_reliability_after) IS DISTINCT FROM
    (SELECT authority_fingerprint FROM pg_temp.profile_reliability_before) THEN
  RAISE EXCEPTION 'public_profile_reliability_unrelated_metadata_changed'; END IF;
END $preserved$;
DO $receipt$ DECLARE value jsonb; BEGIN SELECT result INTO value FROM (SELECT jsonb_build_object(
 'format','selqiro-public-profile-marketplace-reliability-v1','stage','apply',
 'state','after','recognized',true,
 'read_only',true,'context_verified',true,'authority_verified',true,
 'base_fingerprint','a3e81e779719d5f9a21e3fe115468c980a6cdc27d30a44f490d4278780fb42a0','target_fingerprint',f.target_fingerprint,
 'authority_fingerprint',f.authority_fingerprint,
 'account_rows_read',false,'account_rows_exported',false,
 'apply_committed',true,'run_nonce',f.run_nonce
) AS result FROM (SELECT target_fingerprint,authority_fingerprint,run_nonce FROM pg_temp.profile_reliability_after) f) r; PERFORM set_config('selqiro_profile_reliability.committed_receipt',value::text,false); END $receipt$;
-- Emit success only after commit; a lost response requires independent readback.
COMMIT;
SELECT current_setting('selqiro_profile_reliability.committed_receipt')::jsonb AS result;
