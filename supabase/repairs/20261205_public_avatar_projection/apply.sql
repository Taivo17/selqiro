-- One guarded mutation attempt. A returned SELECT is provisional, never commit proof.
-- Confirm only using verify.sql in a new transaction after this request has ended.
BEGIN ISOLATION LEVEL READ COMMITTED;
SET LOCAL statement_timeout = '15s';
SET LOCAL lock_timeout = '2s';
SET LOCAL idle_in_transaction_session_timeout = '20s';
SET LOCAL transaction_timeout = '30s';
SET LOCAL search_path = pg_catalog, pg_temp;
-- Targeted catalog row locks plus exact metadata: no application row is locked or changed.
DO $avatar_before$
DECLARE locked_count integer; snapshot jsonb;
BEGIN
 IF current_user<>'postgres' OR session_user<>'postgres' OR current_database()<>'postgres' THEN
  RAISE EXCEPTION 'avatar_projection_context_mismatch' USING ERRCODE='55000';
 END IF;
 PERFORM pg_advisory_xact_lock(7266389342175921);
 IF has_table_privilege(current_user,'pg_catalog.pg_proc','UPDATE') THEN
  PERFORM p.oid FROM pg_catalog.pg_proc p WHERE p.oid IN (to_regprocedure('public.get_public_listing_detail_v1(text)'),to_regprocedure('public.search_public_listings_v1(text,text,text,text,text,text,integer,integer)'),to_regprocedure('public.search_public_listings_v2(text,text,text,text,text,text,integer,integer)'),to_regprocedure('public.search_public_marketplace_v1(text,text,text,text,text,text,integer,integer,uuid)')) ORDER BY p.oid FOR UPDATE;
  GET DIAGNOSTICS locked_count=ROW_COUNT;
  IF locked_count<>4 THEN
   RAISE EXCEPTION 'avatar_projection_target_count_mismatch' USING ERRCODE='55000';
  END IF;
 END IF;
 SELECT result INTO snapshot FROM (WITH expected AS MATERIALIZED (
 SELECT $before$[{"acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_listing_id text","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp","TimeZone=UTC"],"signature":"public.get_public_listing_detail_v1(text)","volatility":"s","result_type":"jsonb","prosrc_bytes":4107,"resolved_acl":[{"grantee":"anon","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"definition_bytes":4358,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"8642afd2db29ea98366e05110788c397d106c3bac2c5e714b862dc2f313e1af7","effective_execute":[{"role":"anon","allowed":true},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":false}],"identity_arguments":"p_listing_id text","prosrc_sha256":"9cc8a99b3671d533331c0784658ae3719dcf5db4f9e37fcd5514ec6b3d6ef06f"},{"acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_search_query text DEFAULT ''::text, p_category text DEFAULT NULL::text, p_subcategory text DEFAULT NULL::text, p_detail_category text DEFAULT NULL::text, p_condition text DEFAULT NULL::text, p_location_query text DEFAULT ''::text, p_result_limit integer DEFAULT 24, p_result_offset integer DEFAULT 0","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp","plan_cache_mode=force_custom_plan"],"signature":"public.search_public_listings_v1(text,text,text,text,text,text,integer,integer)","volatility":"s","result_type":"jsonb","prosrc_bytes":6521,"resolved_acl":[{"grantee":"anon","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"service_role","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"definition_bytes":7072,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"5f5f9661634ffaa89bd0e7c179d0bcc080c02efc4c60261f75934ced98b9d931","effective_execute":[{"role":"anon","allowed":true},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":true}],"identity_arguments":"p_search_query text, p_category text, p_subcategory text, p_detail_category text, p_condition text, p_location_query text, p_result_limit integer, p_result_offset integer","prosrc_sha256":"f559889c618c118e7aa3629964aab0cfb100b41fae841093ff85d60cd6f4d188"},{"acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_search_query text DEFAULT ''::text, p_category text DEFAULT NULL::text, p_subcategory text DEFAULT NULL::text, p_detail_category text DEFAULT NULL::text, p_condition text DEFAULT NULL::text, p_location_query text DEFAULT ''::text, p_result_limit integer DEFAULT 24, p_result_offset integer DEFAULT 0","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp","plan_cache_mode=force_custom_plan"],"signature":"public.search_public_listings_v2(text,text,text,text,text,text,integer,integer)","volatility":"s","result_type":"jsonb","prosrc_bytes":6426,"resolved_acl":[{"grantee":"anon","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"definition_bytes":6977,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"7c0a101bc2fd2941c008caea7b5027aa77ae8572cef5ed1dbab7ccb428e791e2","effective_execute":[{"role":"anon","allowed":true},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":false}],"identity_arguments":"p_search_query text, p_category text, p_subcategory text, p_detail_category text, p_condition text, p_location_query text, p_result_limit integer, p_result_offset integer","prosrc_sha256":"22475d564bf59c0d7e8d7c21fc8bc8d481001086f867574c62d8fffb16797904"},{"acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_search_query text DEFAULT ''::text, p_category text DEFAULT NULL::text, p_subcategory text DEFAULT NULL::text, p_detail_category text DEFAULT NULL::text, p_condition text DEFAULT NULL::text, p_location_query text DEFAULT ''::text, p_result_limit integer DEFAULT 24, p_result_offset integer DEFAULT 0, p_identity_id uuid DEFAULT NULL::uuid","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp","plan_cache_mode=force_custom_plan"],"signature":"public.search_public_marketplace_v1(text,text,text,text,text,text,integer,integer,uuid)","volatility":"s","result_type":"jsonb","prosrc_bytes":7504,"resolved_acl":[{"grantee":"anon","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"definition_bytes":8097,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"8b7aa982e2abe1c28528043292c2224c3d9c24d196f4581cfab09ae404a12d1c","effective_execute":[{"role":"anon","allowed":true},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":false}],"identity_arguments":"p_search_query text, p_category text, p_subcategory text, p_detail_category text, p_condition text, p_location_query text, p_result_limit integer, p_result_offset integer, p_identity_id uuid","prosrc_sha256":"cca566dbf1dd1113822db23f0853726e2801823477a2d1c969611cff036a93e9"}]$before$::jsonb AS before_catalog,
        $after$[{"acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_listing_id text","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp","TimeZone=UTC"],"signature":"public.get_public_listing_detail_v1(text)","volatility":"s","result_type":"jsonb","prosrc_bytes":4178,"resolved_acl":[{"grantee":"anon","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"definition_bytes":4429,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"5eed1a2e616326e767a3743e050d5ee527a706cf53e9a8f0eef4961e7198665c","effective_execute":[{"role":"anon","allowed":true},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":false}],"identity_arguments":"p_listing_id text","prosrc_sha256":"6bc5962d36548c00b595210e29a0ab4d3fa603b95d712dc49beb6a402df16aa4"},{"acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_search_query text DEFAULT ''::text, p_category text DEFAULT NULL::text, p_subcategory text DEFAULT NULL::text, p_detail_category text DEFAULT NULL::text, p_condition text DEFAULT NULL::text, p_location_query text DEFAULT ''::text, p_result_limit integer DEFAULT 24, p_result_offset integer DEFAULT 0","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp","plan_cache_mode=force_custom_plan"],"signature":"public.search_public_listings_v1(text,text,text,text,text,text,integer,integer)","volatility":"s","result_type":"jsonb","prosrc_bytes":6588,"resolved_acl":[{"grantee":"anon","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"service_role","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"definition_bytes":7139,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"3f413f35b90f875b890f9520067d83616fbb8267c02666d932241392c958f6b8","effective_execute":[{"role":"anon","allowed":true},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":true}],"identity_arguments":"p_search_query text, p_category text, p_subcategory text, p_detail_category text, p_condition text, p_location_query text, p_result_limit integer, p_result_offset integer","prosrc_sha256":"32b835e66008e5e1554bdb7862b06474ef1bda3233766b6957f22266b08a427b"},{"acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_search_query text DEFAULT ''::text, p_category text DEFAULT NULL::text, p_subcategory text DEFAULT NULL::text, p_detail_category text DEFAULT NULL::text, p_condition text DEFAULT NULL::text, p_location_query text DEFAULT ''::text, p_result_limit integer DEFAULT 24, p_result_offset integer DEFAULT 0","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp","plan_cache_mode=force_custom_plan"],"signature":"public.search_public_listings_v2(text,text,text,text,text,text,integer,integer)","volatility":"s","result_type":"jsonb","prosrc_bytes":6493,"resolved_acl":[{"grantee":"anon","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"definition_bytes":7044,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"89049ca5f00faa32be87765ef638befedd51219dd188be9c5ce45853699ab748","effective_execute":[{"role":"anon","allowed":true},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":false}],"identity_arguments":"p_search_query text, p_category text, p_subcategory text, p_detail_category text, p_condition text, p_location_query text, p_result_limit integer, p_result_offset integer","prosrc_sha256":"9dc5eca36dbef0753477fab75326c0c14723f97b814cf3b33d685d19ef09c143"},{"acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_search_query text DEFAULT ''::text, p_category text DEFAULT NULL::text, p_subcategory text DEFAULT NULL::text, p_detail_category text DEFAULT NULL::text, p_condition text DEFAULT NULL::text, p_location_query text DEFAULT ''::text, p_result_limit integer DEFAULT 24, p_result_offset integer DEFAULT 0, p_identity_id uuid DEFAULT NULL::uuid","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp","plan_cache_mode=force_custom_plan"],"signature":"public.search_public_marketplace_v1(text,text,text,text,text,text,integer,integer,uuid)","volatility":"s","result_type":"jsonb","prosrc_bytes":7638,"resolved_acl":[{"grantee":"anon","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"definition_bytes":8231,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"0764e673e9b3f809c11dfd62d8386f38d50219f263d18c7a080024c5f32441e4","effective_execute":[{"role":"anon","allowed":true},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":false}],"identity_arguments":"p_search_query text, p_category text, p_subcategory text, p_detail_category text, p_condition text, p_location_query text, p_result_limit integer, p_result_offset integer, p_identity_id uuid","prosrc_sha256":"7c89242595d657d2895bebd3c1bce603b935cd89125f717342c0752f3106cf31"}]$after$::jsonb AS after_catalog
),
settings_probe AS MATERIALIZED (
 SELECT singleton,project_ref,release_id,instance_id,enabled,release_ready
 FROM listing_publication_private.hosted_preview_settings ORDER BY singleton LIMIT 2
), context AS MATERIALIZED (
 SELECT current_user::text AS current_role,session_user::text AS session_role,
 current_database() AS database_name,current_setting('server_version') AS server_version,
 current_setting('transaction_read_only') AS read_only,
 current_setting('transaction_isolation') AS isolation,
 has_table_privilege(current_user,'pg_catalog.pg_proc','UPDATE') AS catalog_row_lock_allowed,
 (current_user='postgres' AND session_user='postgres' AND current_database()='postgres'
  AND current_setting('server_version')='17.6'
  AND (SELECT relkind FROM pg_class WHERE oid=to_regclass('listing_publication_private.hosted_preview_settings'))='r'
  AND (SELECT count(*) FROM settings_probe)=1
  AND EXISTS(SELECT 1 FROM settings_probe WHERE singleton
   AND project_ref='vyjletlmwoiwxsnsunlm'
   AND release_id='listing-publication-hosted-preview-v1'
   AND instance_id='2d088814-0900-448a-a9d1-7b05470cb1d2'::uuid
   AND enabled AND release_ready)) AS scope_valid
), targets AS MATERIALIZED (
 SELECT b.value AS before_metadata,a.value AS after_metadata,b.value->>'signature' AS signature
 FROM expected e CROSS JOIN LATERAL jsonb_array_elements(e.before_catalog) b(value)
 JOIN LATERAL jsonb_array_elements(e.after_catalog) a(value)
 ON a.value->>'signature'=b.value->>'signature'
), catalog AS MATERIALIZED (
 SELECT t.*,p.oid,jsonb_build_object('signature',t.signature,'found',p.oid IS NOT NULL,
 'kind',p.prokind,'identity_arguments',pg_get_function_identity_arguments(p.oid),
 'arguments',pg_get_function_arguments(p.oid),'result_type',pg_get_function_result(p.oid),
 'owner',pg_get_userbyid(p.proowner),'language',l.lanname,'acl',p.proacl::text,'proconfig',p.proconfig,
 'volatility',p.provolatile,'security_definer',p.prosecdef,'strict',p.proisstrict,'leakproof',p.proleakproof,
 'parallel',p.proparallel,'cost',p.procost,'rows',p.prorows,'support_function',p.prosupport::regproc::text,
 'definition_bytes',octet_length(pg_get_functiondef(p.oid)),'prosrc_bytes',octet_length(p.prosrc),
 'body_within_limit',coalesce(octet_length(pg_get_functiondef(p.oid))<=65536 AND octet_length(p.prosrc)<=65536,false),
 'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
 'prosrc_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
 'resolved_acl',coalesce((SELECT jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(a.grantor),
  'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
  'privilege_type',a.privilege_type,'is_grantable',a.is_grantable)
  ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   pg_get_userbyid(a.grantor),a.privilege_type,a.is_grantable)
  FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),'[]'::jsonb),
 'effective_execute',coalesce((SELECT jsonb_agg(jsonb_build_object('role',r.rolname,
  'allowed',has_function_privilege(r.oid,p.oid,'EXECUTE')) ORDER BY r.rolname)
  FROM pg_roles r WHERE r.rolname IN('anon','authenticated','service_role')),'[]'::jsonb)
 ) AS metadata
 FROM targets t LEFT JOIN pg_proc p ON p.oid=to_regprocedure(t.signature)
 LEFT JOIN pg_language l ON l.oid=p.prolang
), comparison AS MATERIALIZED (
 SELECT c.*,metadata=before_metadata AS before_exact,metadata=after_metadata AS after_exact
 FROM catalog c
), summary AS MATERIALIZED (
 SELECT (CASE WHEN (SELECT scope_valid FROM context) IS NOT TRUE THEN 'mismatch'
  WHEN count(*)=4 AND bool_and(before_exact) THEN 'before'
  WHEN count(*)=4 AND bool_and(after_exact) THEN 'after' ELSE 'mismatch' END) AS state,
 encode(sha256(convert_to(jsonb_agg(metadata ORDER BY signature)::text,'UTF8')),'hex') AS fingerprint,
 jsonb_agg(jsonb_build_object('signature',signature,'found',oid IS NOT NULL,
  'before_exact',before_exact,'after_exact',after_exact,
  'metadata_sha256',encode(sha256(convert_to(metadata::text,'UTF8')),'hex'),
  'prosrc_sha256',metadata->'prosrc_sha256','definition_sha256',metadata->'definition_sha256',
  'mismatched_before_fields',coalesce((SELECT jsonb_agg(k ORDER BY k)
   FROM jsonb_object_keys(before_metadata) k WHERE metadata->k IS DISTINCT FROM before_metadata->k),'[]'::jsonb),
  'mismatched_after_fields',coalesce((SELECT jsonb_agg(k ORDER BY k)
   FROM jsonb_object_keys(after_metadata) k WHERE metadata->k IS DISTINCT FROM after_metadata->k),'[]'::jsonb))
  ORDER BY signature) AS functions
 FROM comparison
)

SELECT jsonb_build_object(
 'format','selqiro-public-avatar-repair-state-20261205-v1','schema_version',1,'run_nonce','guard-no-request','mode','guard',
 'state',s.state,'scope_valid',c.scope_valid,
 'expected_project_ref','vyjletlmwoiwxsnsunlm','expected_instance_id','2d088814-0900-448a-a9d1-7b05470cb1d2',
 'catalog_row_lock_allowed',c.catalog_row_lock_allowed,
 'context',jsonb_build_object('current_role',c.current_role,'session_role',c.session_role,
  'database_name',c.database_name,'server_version',c.server_version,
  'read_only',c.read_only,'isolation',c.isolation),
 'catalog_fingerprint_sha256',s.fingerprint,
 'before_fingerprint_sha256',encode(sha256(convert_to(e.before_catalog::text,'UTF8')),'hex'),
 'after_fingerprint_sha256',encode(sha256(convert_to(e.after_catalog::text,'UTF8')),'hex'),
 'source_report_sha256','87c0e45e3f61ebe301bc09ffb8c4cf06c2e1063dde88674bffaea597ada470e9','functions',s.functions,
 'commit_confirmed',false,'independent_readback_required',true,
 'application_data_writes',0,'storage_operations',0,
 'catalog_function_replacements',0
) AS result FROM summary s CROSS JOIN context c CROSS JOIN expected e) q;
 IF snapshot->>'state'<>'before' OR snapshot->>'catalog_fingerprint_sha256'<>'5023983daadc7781253a57743db9b9b5f640872979dcdba28f28edfd62a023d6' THEN
  RAISE EXCEPTION 'avatar_projection_before_catalog_mismatch' USING ERRCODE='55000';
 END IF;
END $avatar_before$;

-- New repair; whole function from the complete 2026-12-05 catalog.
-- Only inline data-URI avatar projection is changed; privileges are preserved.
CREATE OR REPLACE FUNCTION public.get_public_listing_detail_v1(p_listing_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth', 'pg_temp'
 SET "TimeZone" TO 'UTC'
AS $function$
DECLARE actor uuid:=public.listing_actor_uid_hosted_v1(); r public.listings%ROWTYPE; seller record; gallery jsonb; image_url text;
  detail_values jsonb; item jsonb:=NULL; has_more boolean:=false; id_value bigint;
BEGIN
  IF p_listing_id IS NULL OR char_length(p_listing_id)>20
     OR p_listing_id !~ '^(0|[1-9][0-9]*|-[1-9][0-9]*)$' THEN
    RAISE EXCEPTION 'public_listing_id_invalid' USING ERRCODE='22023';
  END IF;
  IF p_listing_id::numeric < -9223372036854775808
     OR p_listing_id::numeric > 9223372036854775807 THEN
    RAISE EXCEPTION 'public_listing_id_invalid' USING ERRCODE='22023';
  END IF;
  id_value:=p_listing_id::bigint;
  SELECT l.* INTO r FROM public.listings l
    JOIN public.identities i ON i.id=l.identity_id AND i.status='active'
    JOIN public.identity_profiles ip ON ip.identity_id=i.id
    LEFT JOIN public.business_accounts account_business ON account_business.id=i.business_account_id
    WHERE l.id=id_value AND l.status='active'
      -- Deliberately preserves public detail/search NULL-expiry semantics.
      AND (l.active_until IS NULL OR l.active_until>now())
      AND i.type IN ('private','business')
      AND account_lifecycle_private.account_is_available(
        CASE WHEN i.type='private' THEN i.user_id ELSE account_business.owner_user_id END)
      AND NOT EXISTS (SELECT 1 FROM public.user_blocks b WHERE actor IS NOT NULL
        AND ((b.blocker_id=actor AND b.blocked_id=l.user_id)
          OR (b.blocked_id=actor AND b.blocker_id=l.user_id)));
  IF FOUND THEN
    SELECT ip.display_name,ip.slug,ip.avatar_url,i.type INTO seller
      FROM public.identities i JOIN public.identity_profiles ip ON ip.identity_id=i.id
      WHERE i.id=r.identity_id AND i.status='active';
    -- Small bounded gallery, stable tiebreaks, identical first-image rule to search v2.
    WITH ordered AS (
      SELECT li.id,li.thumb_url,li.medium_url,li.original_url,li.is_primary,li.sort_order,
        row_number() OVER (ORDER BY li.is_primary DESC NULLS LAST,li.sort_order ASC NULLS LAST,
          li.created_at ASC NULLS LAST,li.id ASC) AS position
      FROM public.listing_images li WHERE li.listing_id=r.id
      ORDER BY li.is_primary DESC NULLS LAST,li.sort_order ASC NULLS LAST,
        li.created_at ASC NULLS LAST,li.id ASC LIMIT 11
    ) SELECT coalesce(jsonb_agg(jsonb_build_object('id',o.id::text,'thumb_url',o.thumb_url,
        'medium_url',o.medium_url,'original_url',o.original_url,'is_primary',o.is_primary,
        'sort_order',o.sort_order) ORDER BY o.position) FILTER (WHERE o.position<=10),'[]'::jsonb),
        coalesce(bool_or(o.position>10),false)
      INTO gallery,has_more FROM ordered o;
    image_url:=coalesce(gallery->0->>'thumb_url',gallery->0->>'medium_url',
      gallery->0->>'original_url',r.image);
    detail_values:=public.public_listing_detail_values_v1(r);
    item:=jsonb_build_object('content_type','listing','content_id',r.id::text,
      'title',left(r.title,4096),'description',left(r.description,32768),
      'title_truncated',coalesce(char_length(r.title)>4096,false),
      'description_truncated',coalesce(char_length(r.description)>32768,false),
      'price',public.listing_price_read_model_v1(r.price_kind,r.price_amount,r.currency,r.price_revision,r.price),
      'category',r.category,'subcategory',r.subcategory,
      'detail_category',CASE WHEN jsonb_typeof(r.details->'detailCategory')='string'
        THEN r.details->>'detailCategory' ELSE NULL END,
      'condition',r.condition,'country',r.country,'city',r.city,
      'image_url',image_url,'images',gallery,'images_has_more',has_more,
      'details',detail_values->'fields','details_truncated',detail_values->'truncated',
      'seller_name',seller.display_name,'seller_slug',seller.slug,'seller_avatar_url',CASE WHEN seller.avatar_url ~* '^[[:space:]]*data:' THEN NULL ELSE seller.avatar_url END,
      'seller_type',seller.type,'created_at',r.created_at,'active_until',r.active_until);
  END IF;
  -- Hidden, missing and blocked IDs are indistinguishable. No owner bypass here.
  RETURN jsonb_build_object('schema_version',1,'content_scope','public_ordinary_listing_detail',
    'requested_id',p_listing_id,'item',item);
END $function$;

-- New repair; whole function from the complete 2026-12-05 catalog.
-- Only inline data-URI avatar projection is changed; privileges are preserved.
CREATE OR REPLACE FUNCTION public.search_public_listings_v1(p_search_query text DEFAULT ''::text, p_category text DEFAULT NULL::text, p_subcategory text DEFAULT NULL::text, p_detail_category text DEFAULT NULL::text, p_condition text DEFAULT NULL::text, p_location_query text DEFAULT ''::text, p_result_limit integer DEFAULT 24, p_result_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth', 'pg_temp'
 SET plan_cache_mode TO 'force_custom_plan'
AS $function$
declare
  v_query text := btrim(coalesce(p_search_query, ''));
  v_location text := btrim(coalesce(p_location_query, ''));
  v_category text := nullif(btrim(p_category), '');
  v_subcategory text := nullif(btrim(p_subcategory), '');
  v_detail text := nullif(btrim(p_detail_category), '');
  v_condition text := nullif(btrim(p_condition), '');
  v_actor uuid := auth.uid();
  v_tsquery tsquery;
  v_result jsonb;
begin
  if char_length(v_query) > 160 or char_length(v_location) > 160 then
    raise exception 'listing_search_text_too_long' using errcode = '22023';
  end if;
  if p_result_limit is null or p_result_limit < 1 or p_result_limit > 60
    or p_result_offset is null or p_result_offset < 0 or p_result_offset > 100000 then
    raise exception 'listing_search_pagination_invalid' using errcode = '22023';
  end if;
  if (v_category is not null and (char_length(v_category) > 120 or v_category !~ '^[a-z][a-z0-9_]*$'))
    or (v_subcategory is not null and (char_length(v_subcategory) > 160 or v_subcategory !~ '^[a-z][a-z0-9_]*$'))
    or (v_detail is not null and (char_length(v_detail) > 160 or v_detail !~ '^[a-z][a-z0-9_]*$'))
    or (v_subcategory is not null and v_category is null)
    or (v_detail is not null and v_subcategory is null) then
    raise exception 'listing_search_category_path_invalid' using errcode = '22023';
  end if;
  if v_condition is not null and v_condition not in ('new', 'used', 'damaged') then
    raise exception 'listing_search_condition_invalid' using errcode = '22023';
  end if;
  -- Plain words are ANDed. No user-controlled SQL, FTS syntax or implicit AI query.
  -- The old search_vector contains raw location and arbitrary details: do not use it.
  v_tsquery := plainto_tsquery('pg_catalog.simple'::regconfig, v_query);
  with viewer_hidden AS MATERIALIZED (SELECT provider_identity_id FROM provider_controls_private.hidden_providers
 WHERE viewer_user_id=v_actor AND hidden_until>statement_timestamp()), matched as materialized (
    select l.id, l.created_at, l.title, left(l.description, 280) as description_preview,
      l.price, l.price_amount, l.category, l.subcategory, l.condition, l.country, l.city,
      case when jsonb_typeof(l.details -> 'detailCategory') = 'string'
        then l.details ->> 'detailCategory' else null end as detail_category,
      l.image as fallback_image, ip.display_name as seller_name, ip.slug as seller_slug,
      CASE WHEN ip.avatar_url ~* '^[[:space:]]*data:' THEN NULL ELSE ip.avatar_url END as seller_avatar_url, i.type as seller_type
    from public.listings l
    join lateral (
      select account_identity.* from public.identities account_identity
      left join public.business_accounts account_business on account_business.id = account_identity.business_account_id
      where account_identity.id = l.identity_id and account_identity.status = 'active'
        and account_identity.type in ('private','business')
        and account_lifecycle_private.account_is_available(
          case when account_identity.type = 'private' then account_identity.user_id else account_business.owner_user_id end)
      offset 0
    ) i on true
    join public.identity_profiles ip on ip.identity_id = i.id
    where NOT EXISTS(SELECT 1 FROM viewer_hidden vh WHERE vh.provider_identity_id=l.identity_id) and l.status = 'active'
      and (l.active_until is null or l.active_until > now())
      and (v_query = '' or
        public.public_listing_search_document_v1(l.title, l.description, l.category, l.subcategory, l.details) @@ v_tsquery)
      and (v_category is null or l.category = v_category)
      and (v_subcategory is null or l.subcategory = v_subcategory)
      and (v_detail is null or (jsonb_typeof(l.details -> 'detailCategory') = 'string'
        and l.details ->> 'detailCategory' = v_detail))
      and (v_condition is null or l.condition = v_condition)
      and (v_location = '' or strpos(lower(coalesce(l.city, '') || ' ' || coalesce(l.country, '')), lower(v_location)) > 0)
      -- Preserve the existing account-block meaning, now before count/pagination.
      -- This is not a new business/identity-level block policy.
      and not exists (
        select 1 from public.user_blocks b
        where v_actor is not null and (
          (b.blocker_id = v_actor and b.blocked_id = l.user_id)
          or (b.blocked_id = v_actor and b.blocker_id = l.user_id)
        )
      )
  ), page as (
    select m.* from matched m
    order by m.created_at desc, m.id desc
    limit p_result_limit offset p_result_offset
  ), cards as (
    select p.id, p.created_at, jsonb_build_object(
      'content_type', 'listing', 'content_id', p.id::text,
      'title', p.title, 'description_preview', p.description_preview,
      'price', p.price,
      'price_amount', case when p.price_amount >= 0 and p.price_amount::text not in ('NaN','Infinity','-Infinity')
        then p.price_amount::text else null end,
      -- Legacy listings have no canonical currency column. Never invent EUR.
      'currency', null,
      'category', p.category, 'subcategory', p.subcategory,
      'detail_category', p.detail_category, 'condition', p.condition,
      'country', p.country, 'city', p.city,
      'image_url', coalesce(img.thumb_url, img.medium_url, img.original_url, p.fallback_image),
      'seller_name', p.seller_name, 'seller_slug', p.seller_slug,
      'seller_avatar_url', p.seller_avatar_url, 'seller_type', p.seller_type,
      'created_at', p.created_at
    ) as card
    from page p
    left join lateral (
      select li.thumb_url, li.medium_url, li.original_url from public.listing_images li
      where li.listing_id = p.id
      order by li.is_primary desc nulls last, li.sort_order asc nulls last,
        li.created_at asc nulls last, li.id asc
      limit 1
    ) img on true
  ), totals as (select count(*) as n from matched)
  select jsonb_build_object(
    'schema_version', 1, 'content_scope', 'ordinary_listings', 'sort', 'newest',
    'items', coalesce((select jsonb_agg(c.card order by c.created_at desc, c.id desc) from cards c), '[]'::jsonb),
    'total_count', t.n::text, 'result_limit', p_result_limit, 'result_offset', p_result_offset,
    'has_more', t.n > p_result_offset::bigint + p_result_limit,
    'next_offset', case when t.n > p_result_offset::bigint + p_result_limit
      and p_result_offset + p_result_limit <= 100000 then p_result_offset + p_result_limit else null end,
    'window_limit_reached', t.n > p_result_offset::bigint + p_result_limit
      and p_result_offset + p_result_limit > 100000
  ) into v_result from totals t;
  return v_result;
end;
$function$;

-- New repair; whole function from the complete 2026-12-05 catalog.
-- Only inline data-URI avatar projection is changed; privileges are preserved.
CREATE OR REPLACE FUNCTION public.search_public_listings_v2(p_search_query text DEFAULT ''::text, p_category text DEFAULT NULL::text, p_subcategory text DEFAULT NULL::text, p_detail_category text DEFAULT NULL::text, p_condition text DEFAULT NULL::text, p_location_query text DEFAULT ''::text, p_result_limit integer DEFAULT 24, p_result_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth', 'pg_temp'
 SET plan_cache_mode TO 'force_custom_plan'
AS $function$
declare
  v_query text := btrim(coalesce(p_search_query, ''));
  v_location text := btrim(coalesce(p_location_query, ''));
  v_category text := nullif(btrim(p_category), '');
  v_subcategory text := nullif(btrim(p_subcategory), '');
  v_detail text := nullif(btrim(p_detail_category), '');
  v_condition text := nullif(btrim(p_condition), '');
  v_actor uuid := public.listing_actor_uid_hosted_v1();
  v_tsquery tsquery;
  v_result jsonb;
begin
  if char_length(v_query) > 160 or char_length(v_location) > 160 then
    raise exception 'listing_search_text_too_long' using errcode = '22023';
  end if;
  if p_result_limit is null or p_result_limit < 1 or p_result_limit > 60
    or p_result_offset is null or p_result_offset < 0 or p_result_offset > 100000 then
    raise exception 'listing_search_pagination_invalid' using errcode = '22023';
  end if;
  if (v_category is not null and (char_length(v_category) > 120 or v_category !~ '^[a-z][a-z0-9_]*$'))
    or (v_subcategory is not null and (char_length(v_subcategory) > 160 or v_subcategory !~ '^[a-z][a-z0-9_]*$'))
    or (v_detail is not null and (char_length(v_detail) > 160 or v_detail !~ '^[a-z][a-z0-9_]*$'))
    or (v_subcategory is not null and v_category is null)
    or (v_detail is not null and v_subcategory is null) then
    raise exception 'listing_search_category_path_invalid' using errcode = '22023';
  end if;
  if v_condition is not null and v_condition not in ('new', 'used', 'damaged') then
    raise exception 'listing_search_condition_invalid' using errcode = '22023';
  end if;
  -- Plain words are ANDed. No user-controlled SQL, FTS syntax or implicit AI query.
  -- The old search_vector contains raw location and arbitrary details: do not use it.
  v_tsquery := plainto_tsquery('pg_catalog.simple'::regconfig, v_query);
  with viewer_hidden AS MATERIALIZED (SELECT provider_identity_id FROM provider_controls_private.hidden_providers
 WHERE viewer_user_id=v_actor AND hidden_until>statement_timestamp()), matched as materialized (
    select l.id, l.created_at, l.title, left(l.description, 280) as description_preview,
      l.price, l.price_amount, l.price_kind, l.currency, l.price_revision, l.category, l.subcategory, l.condition, l.country, l.city,
      case when jsonb_typeof(l.details -> 'detailCategory') = 'string'
        then l.details ->> 'detailCategory' else null end as detail_category,
      l.image as fallback_image, ip.display_name as seller_name, ip.slug as seller_slug,
      CASE WHEN ip.avatar_url ~* '^[[:space:]]*data:' THEN NULL ELSE ip.avatar_url END as seller_avatar_url, i.type as seller_type
    from public.listings l
    join lateral (
      select account_identity.* from public.identities account_identity
      left join public.business_accounts account_business on account_business.id = account_identity.business_account_id
      where account_identity.id = l.identity_id and account_identity.status = 'active'
        and account_identity.type in ('private','business')
        and account_lifecycle_private.account_is_available(
          case when account_identity.type = 'private' then account_identity.user_id else account_business.owner_user_id end)
      offset 0
    ) i on true
    join public.identity_profiles ip on ip.identity_id = i.id
    where NOT EXISTS(SELECT 1 FROM viewer_hidden vh WHERE vh.provider_identity_id=l.identity_id) and l.status = 'active'
      and (l.active_until is null or l.active_until > now())
      and (v_query = '' or
        public.public_listing_search_document_v1(l.title, l.description, l.category, l.subcategory, l.details) @@ v_tsquery)
      and (v_category is null or l.category = v_category)
      and (v_subcategory is null or l.subcategory = v_subcategory)
      and (v_detail is null or (jsonb_typeof(l.details -> 'detailCategory') = 'string'
        and l.details ->> 'detailCategory' = v_detail))
      and (v_condition is null or l.condition = v_condition)
      and (v_location = '' or strpos(lower(coalesce(l.city, '') || ' ' || coalesce(l.country, '')), lower(v_location)) > 0)
      -- Preserve the existing account-block meaning, now before count/pagination.
      -- This is not a new business/identity-level block policy.
      and not exists (
        select 1 from public.user_blocks b
        where v_actor is not null and (
          (b.blocker_id = v_actor and b.blocked_id = l.user_id)
          or (b.blocked_id = v_actor and b.blocker_id = l.user_id)
        )
      )
  ), page as (
    select m.* from matched m
    order by m.created_at desc, m.id desc
    limit p_result_limit offset p_result_offset
  ), cards as (
    select p.id, p.created_at, jsonb_build_object(
      'content_type', 'listing', 'content_id', p.id::text,
      'title', p.title, 'description_preview', p.description_preview,
      'price', public.listing_price_read_model_v1(p.price_kind,p.price_amount,
        p.currency,p.price_revision,p.price),
      'category', p.category, 'subcategory', p.subcategory,
      'detail_category', p.detail_category, 'condition', p.condition,
      'country', p.country, 'city', p.city,
      'image_url', coalesce(img.thumb_url, img.medium_url, img.original_url, p.fallback_image),
      'seller_name', p.seller_name, 'seller_slug', p.seller_slug,
      'seller_avatar_url', p.seller_avatar_url, 'seller_type', p.seller_type,
      'created_at', p.created_at
    ) as card
    from page p
    left join lateral (
      select li.thumb_url, li.medium_url, li.original_url from public.listing_images li
      where li.listing_id = p.id
      order by li.is_primary desc nulls last, li.sort_order asc nulls last,
        li.created_at asc nulls last, li.id asc
      limit 1
    ) img on true
  ), totals as (select count(*) as n from matched)
  select jsonb_build_object(
    'schema_version', 2, 'content_scope', 'ordinary_listings', 'sort', 'newest',
    'items', coalesce((select jsonb_agg(c.card order by c.created_at desc, c.id desc) from cards c), '[]'::jsonb),
    'total_count', t.n::text, 'result_limit', p_result_limit, 'result_offset', p_result_offset,
    'has_more', t.n > p_result_offset::bigint + p_result_limit,
    'next_offset', case when t.n > p_result_offset::bigint + p_result_limit
      and p_result_offset + p_result_limit <= 100000 then p_result_offset + p_result_limit else null end,
    'window_limit_reached', t.n > p_result_offset::bigint + p_result_limit
      and p_result_offset + p_result_limit > 100000
  ) into v_result from totals t;
  return v_result;
end;
$function$;

-- New repair; whole function from the complete 2026-12-05 catalog.
-- Only inline data-URI avatar projection is changed; privileges are preserved.
CREATE OR REPLACE FUNCTION public.search_public_marketplace_v1(p_search_query text DEFAULT ''::text, p_category text DEFAULT NULL::text, p_subcategory text DEFAULT NULL::text, p_detail_category text DEFAULT NULL::text, p_condition text DEFAULT NULL::text, p_location_query text DEFAULT ''::text, p_result_limit integer DEFAULT 24, p_result_offset integer DEFAULT 0, p_identity_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth', 'pg_temp'
 SET plan_cache_mode TO 'force_custom_plan'
AS $function$
DECLARE q text:=btrim(coalesce(p_search_query,''));loc text:=btrim(coalesce(p_location_query,''));
 cat text:=nullif(btrim(p_category),'');sub text:=nullif(btrim(p_subcategory),'');
 detail text:=nullif(btrim(p_detail_category),'');cond text:=nullif(btrim(p_condition),'');
 actor uuid:=public.listing_actor_uid_hosted_v1();query tsquery;result jsonb;
BEGIN
 IF char_length(q)>160 OR char_length(loc)>160 OR p_result_limit IS NULL OR p_result_limit NOT BETWEEN 1 AND 60
  OR p_result_offset IS NULL OR p_result_offset NOT BETWEEN 0 AND 100000 THEN
  RAISE EXCEPTION 'marketplace_search_input' USING ERRCODE='22023'; END IF;
 IF (cat IS NOT NULL AND (length(cat)>120 OR cat!~'^[a-z][a-z0-9_]*$'))
  OR (sub IS NOT NULL AND (length(sub)>160 OR sub!~'^[a-z][a-z0-9_]*$' OR cat IS NULL))
  OR (detail IS NOT NULL AND (length(detail)>160 OR detail!~'^[a-z][a-z0-9_]*$' OR sub IS NULL))
  OR (cond IS NOT NULL AND cond NOT IN('new','used','damaged'))
  OR (cat='horses' AND (detail IS NOT NULL OR (sub IS NOT NULL AND sub NOT IN('sale','free_transfer','lease','co_rider','wanted')))) THEN
  RAISE EXCEPTION 'marketplace_search_filters' USING ERRCODE='22023'; END IF;
 query:=plainto_tsquery('pg_catalog.simple'::regconfig,q);
 WITH viewer_hidden AS MATERIALIZED (SELECT provider_identity_id FROM provider_controls_private.hidden_providers
 WHERE viewer_user_id=actor AND hidden_until>statement_timestamp()), ordinary AS MATERIALIZED(
  SELECT 'listing'::text content_type,l.id::text content_id,l.id numeric_id,NULL::uuid horse_id,l.created_at,
   jsonb_build_object('content_type','listing','content_id',l.id::text,'offer_type',NULL,
    'title',l.title,'description_preview',left(l.description,280),
    'price',public.listing_price_read_model_v1(l.price_kind,l.price_amount,l.currency,l.price_revision,l.price),
    'category',l.category,'subcategory',l.subcategory,
    'detail_category',CASE WHEN jsonb_typeof(l.details->'detailCategory')='string' THEN l.details->>'detailCategory' END,
    'condition',l.condition,'country',l.country,'city',l.city,
    'image_url',coalesce(img.thumb_url,img.medium_url,img.original_url,l.image),
    'seller_name',ip.display_name,'seller_slug',ip.slug,'seller_avatar_url',CASE WHEN ip.avatar_url ~* '^[[:space:]]*data:' THEN NULL ELSE ip.avatar_url END,'seller_type',i.type,'created_at',l.created_at) card
  FROM public.listings l JOIN LATERAL (
   SELECT account_identity.* FROM public.identities account_identity
   LEFT JOIN public.business_accounts account_business ON account_business.id=account_identity.business_account_id
   WHERE account_identity.id=l.identity_id AND account_identity.status='active'
    AND account_identity.type IN ('private','business')
    AND account_lifecycle_private.account_is_available(
     CASE WHEN account_identity.type='private' THEN account_identity.user_id ELSE account_business.owner_user_id END)
   OFFSET 0
  ) i ON true
  JOIN public.identity_profiles ip ON ip.identity_id=i.id
  LEFT JOIN LATERAL(SELECT li.thumb_url,li.medium_url,li.original_url FROM public.listing_images li WHERE li.listing_id=l.id
   ORDER BY li.is_primary DESC NULLS LAST,li.sort_order ASC NULLS LAST,li.created_at ASC NULLS LAST,li.id LIMIT 1) img ON true
  WHERE NOT EXISTS(SELECT 1 FROM viewer_hidden vh WHERE vh.provider_identity_id=l.identity_id) AND l.status='active' AND (l.active_until IS NULL OR l.active_until>now())
   AND (p_identity_id IS NULL OR l.identity_id=p_identity_id)
   AND (q='' OR public.public_listing_search_document_v1(l.title,l.description,l.category,l.subcategory,l.details)@@query)
   AND (cat IS NULL OR l.category=cat) AND (sub IS NULL OR l.subcategory=sub)
   AND (detail IS NULL OR (jsonb_typeof(l.details->'detailCategory')='string' AND l.details->>'detailCategory'=detail))
   AND (cond IS NULL OR l.condition=cond)
   AND (loc='' OR strpos(lower(coalesce(l.city,'')||' '||coalesce(l.country,'')),lower(loc))>0)
   AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE actor IS NOT NULL AND
    ((b.blocker_id=actor AND b.blocked_id=l.user_id) OR (b.blocked_id=actor AND b.blocker_id=l.user_id)))
 ), horses AS MATERIALIZED(
  SELECT 'horse_offer'::text content_type,h.id::text content_id,NULL::bigint numeric_id,h.id horse_id,h.created_at,
   jsonb_build_object('content_type','horse_offer','content_id',h.id,'offer_type',h.offer_type,
    'title',h.title,'description_preview',left(h.description,280),'price',horse_publication_private.public_price(h),
    'category','horses','subcategory',h.offer_type,'detail_category',NULL,'condition',NULL,'country','EE',
    'city',CASE WHEN h.offer_type='wanted' THEN h.details#>>'{wanted,search_area,city_or_municipality}' ELSE h.city END,
    'image_url',img.original_url,'seller_name',ip.display_name,'seller_slug',ip.slug,
    'seller_avatar_url',CASE WHEN ip.avatar_url ~* '^[[:space:]]*data:' THEN NULL ELSE ip.avatar_url END,'seller_type',i.type,'created_at',h.created_at) card
  FROM public.horse_offers h JOIN LATERAL (
   SELECT account_identity.* FROM public.identities account_identity
   LEFT JOIN public.business_accounts account_business ON account_business.id=account_identity.business_account_id
   WHERE account_identity.id=h.identity_id AND account_identity.status='active'
    AND account_identity.type IN ('private','business')
    AND account_lifecycle_private.account_is_available(
     CASE WHEN account_identity.type='private' THEN account_identity.user_id ELSE account_business.owner_user_id END)
   OFFSET 0
  ) i ON true
  JOIN public.identity_profiles ip ON ip.identity_id=i.id
  LEFT JOIN LATERAL(SELECT im.original_url FROM public.horse_offer_images im WHERE im.horse_offer_id=h.id
   ORDER BY im.is_primary DESC,im.sort_order,im.created_at,im.id LIMIT 1) img ON true
  WHERE NOT EXISTS(SELECT 1 FROM viewer_hidden vh WHERE vh.provider_identity_id=h.identity_id) AND horse_publication_private.is_public(h.id) AND (p_identity_id IS NULL OR h.identity_id=p_identity_id)
   AND (cat IS NULL OR cat='horses') AND (sub IS NULL OR h.offer_type=sub) AND detail IS NULL AND cond IS NULL
   AND (q='' OR to_tsvector('pg_catalog.simple'::regconfig,coalesce(h.title,'')||' '||coalesce(h.description,'')||' '||
    coalesce(h.breed,'')||' '||coalesce(h.discipline,'')||' '||coalesce(h.details#>>'{wanted,preferred_breed}',''))@@query)
   AND (loc='' OR strpos(lower(CASE WHEN h.offer_type='wanted' THEN coalesce(h.details#>>'{wanted,search_area,city_or_municipality}','')
     ELSE coalesce(h.city,'') END||' EE'),lower(loc))>0)
   AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE actor IS NOT NULL AND
    ((b.blocker_id=actor AND b.blocked_id=h.created_by_user_id) OR (b.blocked_id=actor AND b.blocker_id=h.created_by_user_id)))
 ), matched AS MATERIALIZED(SELECT * FROM ordinary UNION ALL SELECT * FROM horses),
 page AS(SELECT * FROM matched ORDER BY created_at DESC,content_type,numeric_id DESC,horse_id DESC LIMIT p_result_limit OFFSET p_result_offset),
 totals AS(SELECT count(*) n FROM matched)
 SELECT jsonb_build_object('schema_version',1,'content_scope','marketplace','sort','newest',
  'items',coalesce((SELECT jsonb_agg(card ORDER BY created_at DESC,content_type,numeric_id DESC,horse_id DESC) FROM page),'[]'::jsonb),
  'total_count',n::text,'result_limit',p_result_limit,'result_offset',p_result_offset,
  'has_more',n>p_result_offset::bigint+p_result_limit,
  'next_offset',CASE WHEN n>p_result_offset::bigint+p_result_limit AND p_result_offset+p_result_limit<=100000 THEN p_result_offset+p_result_limit END,
  'window_limit_reached',n>p_result_offset::bigint+p_result_limit AND p_result_offset+p_result_limit>100000)
 INTO result FROM totals;
 RETURN result;
END $function$;

-- Failure here aborts the same transaction and rolls back all four replacements.
DO $avatar_after$
DECLARE snapshot jsonb;
BEGIN
 SELECT result INTO snapshot FROM (WITH expected AS MATERIALIZED (
 SELECT $before$[{"acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_listing_id text","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp","TimeZone=UTC"],"signature":"public.get_public_listing_detail_v1(text)","volatility":"s","result_type":"jsonb","prosrc_bytes":4107,"resolved_acl":[{"grantee":"anon","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"definition_bytes":4358,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"8642afd2db29ea98366e05110788c397d106c3bac2c5e714b862dc2f313e1af7","effective_execute":[{"role":"anon","allowed":true},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":false}],"identity_arguments":"p_listing_id text","prosrc_sha256":"9cc8a99b3671d533331c0784658ae3719dcf5db4f9e37fcd5514ec6b3d6ef06f"},{"acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_search_query text DEFAULT ''::text, p_category text DEFAULT NULL::text, p_subcategory text DEFAULT NULL::text, p_detail_category text DEFAULT NULL::text, p_condition text DEFAULT NULL::text, p_location_query text DEFAULT ''::text, p_result_limit integer DEFAULT 24, p_result_offset integer DEFAULT 0","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp","plan_cache_mode=force_custom_plan"],"signature":"public.search_public_listings_v1(text,text,text,text,text,text,integer,integer)","volatility":"s","result_type":"jsonb","prosrc_bytes":6521,"resolved_acl":[{"grantee":"anon","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"service_role","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"definition_bytes":7072,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"5f5f9661634ffaa89bd0e7c179d0bcc080c02efc4c60261f75934ced98b9d931","effective_execute":[{"role":"anon","allowed":true},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":true}],"identity_arguments":"p_search_query text, p_category text, p_subcategory text, p_detail_category text, p_condition text, p_location_query text, p_result_limit integer, p_result_offset integer","prosrc_sha256":"f559889c618c118e7aa3629964aab0cfb100b41fae841093ff85d60cd6f4d188"},{"acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_search_query text DEFAULT ''::text, p_category text DEFAULT NULL::text, p_subcategory text DEFAULT NULL::text, p_detail_category text DEFAULT NULL::text, p_condition text DEFAULT NULL::text, p_location_query text DEFAULT ''::text, p_result_limit integer DEFAULT 24, p_result_offset integer DEFAULT 0","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp","plan_cache_mode=force_custom_plan"],"signature":"public.search_public_listings_v2(text,text,text,text,text,text,integer,integer)","volatility":"s","result_type":"jsonb","prosrc_bytes":6426,"resolved_acl":[{"grantee":"anon","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"definition_bytes":6977,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"7c0a101bc2fd2941c008caea7b5027aa77ae8572cef5ed1dbab7ccb428e791e2","effective_execute":[{"role":"anon","allowed":true},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":false}],"identity_arguments":"p_search_query text, p_category text, p_subcategory text, p_detail_category text, p_condition text, p_location_query text, p_result_limit integer, p_result_offset integer","prosrc_sha256":"22475d564bf59c0d7e8d7c21fc8bc8d481001086f867574c62d8fffb16797904"},{"acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_search_query text DEFAULT ''::text, p_category text DEFAULT NULL::text, p_subcategory text DEFAULT NULL::text, p_detail_category text DEFAULT NULL::text, p_condition text DEFAULT NULL::text, p_location_query text DEFAULT ''::text, p_result_limit integer DEFAULT 24, p_result_offset integer DEFAULT 0, p_identity_id uuid DEFAULT NULL::uuid","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp","plan_cache_mode=force_custom_plan"],"signature":"public.search_public_marketplace_v1(text,text,text,text,text,text,integer,integer,uuid)","volatility":"s","result_type":"jsonb","prosrc_bytes":7504,"resolved_acl":[{"grantee":"anon","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"definition_bytes":8097,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"8b7aa982e2abe1c28528043292c2224c3d9c24d196f4581cfab09ae404a12d1c","effective_execute":[{"role":"anon","allowed":true},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":false}],"identity_arguments":"p_search_query text, p_category text, p_subcategory text, p_detail_category text, p_condition text, p_location_query text, p_result_limit integer, p_result_offset integer, p_identity_id uuid","prosrc_sha256":"cca566dbf1dd1113822db23f0853726e2801823477a2d1c969611cff036a93e9"}]$before$::jsonb AS before_catalog,
        $after$[{"acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_listing_id text","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp","TimeZone=UTC"],"signature":"public.get_public_listing_detail_v1(text)","volatility":"s","result_type":"jsonb","prosrc_bytes":4178,"resolved_acl":[{"grantee":"anon","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"definition_bytes":4429,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"5eed1a2e616326e767a3743e050d5ee527a706cf53e9a8f0eef4961e7198665c","effective_execute":[{"role":"anon","allowed":true},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":false}],"identity_arguments":"p_listing_id text","prosrc_sha256":"6bc5962d36548c00b595210e29a0ab4d3fa603b95d712dc49beb6a402df16aa4"},{"acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_search_query text DEFAULT ''::text, p_category text DEFAULT NULL::text, p_subcategory text DEFAULT NULL::text, p_detail_category text DEFAULT NULL::text, p_condition text DEFAULT NULL::text, p_location_query text DEFAULT ''::text, p_result_limit integer DEFAULT 24, p_result_offset integer DEFAULT 0","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp","plan_cache_mode=force_custom_plan"],"signature":"public.search_public_listings_v1(text,text,text,text,text,text,integer,integer)","volatility":"s","result_type":"jsonb","prosrc_bytes":6588,"resolved_acl":[{"grantee":"anon","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"service_role","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"definition_bytes":7139,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"3f413f35b90f875b890f9520067d83616fbb8267c02666d932241392c958f6b8","effective_execute":[{"role":"anon","allowed":true},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":true}],"identity_arguments":"p_search_query text, p_category text, p_subcategory text, p_detail_category text, p_condition text, p_location_query text, p_result_limit integer, p_result_offset integer","prosrc_sha256":"32b835e66008e5e1554bdb7862b06474ef1bda3233766b6957f22266b08a427b"},{"acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_search_query text DEFAULT ''::text, p_category text DEFAULT NULL::text, p_subcategory text DEFAULT NULL::text, p_detail_category text DEFAULT NULL::text, p_condition text DEFAULT NULL::text, p_location_query text DEFAULT ''::text, p_result_limit integer DEFAULT 24, p_result_offset integer DEFAULT 0","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp","plan_cache_mode=force_custom_plan"],"signature":"public.search_public_listings_v2(text,text,text,text,text,text,integer,integer)","volatility":"s","result_type":"jsonb","prosrc_bytes":6493,"resolved_acl":[{"grantee":"anon","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"definition_bytes":7044,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"89049ca5f00faa32be87765ef638befedd51219dd188be9c5ce45853699ab748","effective_execute":[{"role":"anon","allowed":true},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":false}],"identity_arguments":"p_search_query text, p_category text, p_subcategory text, p_detail_category text, p_condition text, p_location_query text, p_result_limit integer, p_result_offset integer","prosrc_sha256":"9dc5eca36dbef0753477fab75326c0c14723f97b814cf3b33d685d19ef09c143"},{"acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_search_query text DEFAULT ''::text, p_category text DEFAULT NULL::text, p_subcategory text DEFAULT NULL::text, p_detail_category text DEFAULT NULL::text, p_condition text DEFAULT NULL::text, p_location_query text DEFAULT ''::text, p_result_limit integer DEFAULT 24, p_result_offset integer DEFAULT 0, p_identity_id uuid DEFAULT NULL::uuid","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp","plan_cache_mode=force_custom_plan"],"signature":"public.search_public_marketplace_v1(text,text,text,text,text,text,integer,integer,uuid)","volatility":"s","result_type":"jsonb","prosrc_bytes":7638,"resolved_acl":[{"grantee":"anon","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"definition_bytes":8231,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"0764e673e9b3f809c11dfd62d8386f38d50219f263d18c7a080024c5f32441e4","effective_execute":[{"role":"anon","allowed":true},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":false}],"identity_arguments":"p_search_query text, p_category text, p_subcategory text, p_detail_category text, p_condition text, p_location_query text, p_result_limit integer, p_result_offset integer, p_identity_id uuid","prosrc_sha256":"7c89242595d657d2895bebd3c1bce603b935cd89125f717342c0752f3106cf31"}]$after$::jsonb AS after_catalog
),
settings_probe AS MATERIALIZED (
 SELECT singleton,project_ref,release_id,instance_id,enabled,release_ready
 FROM listing_publication_private.hosted_preview_settings ORDER BY singleton LIMIT 2
), context AS MATERIALIZED (
 SELECT current_user::text AS current_role,session_user::text AS session_role,
 current_database() AS database_name,current_setting('server_version') AS server_version,
 current_setting('transaction_read_only') AS read_only,
 current_setting('transaction_isolation') AS isolation,
 has_table_privilege(current_user,'pg_catalog.pg_proc','UPDATE') AS catalog_row_lock_allowed,
 (current_user='postgres' AND session_user='postgres' AND current_database()='postgres'
  AND current_setting('server_version')='17.6'
  AND (SELECT relkind FROM pg_class WHERE oid=to_regclass('listing_publication_private.hosted_preview_settings'))='r'
  AND (SELECT count(*) FROM settings_probe)=1
  AND EXISTS(SELECT 1 FROM settings_probe WHERE singleton
   AND project_ref='vyjletlmwoiwxsnsunlm'
   AND release_id='listing-publication-hosted-preview-v1'
   AND instance_id='2d088814-0900-448a-a9d1-7b05470cb1d2'::uuid
   AND enabled AND release_ready)) AS scope_valid
), targets AS MATERIALIZED (
 SELECT b.value AS before_metadata,a.value AS after_metadata,b.value->>'signature' AS signature
 FROM expected e CROSS JOIN LATERAL jsonb_array_elements(e.before_catalog) b(value)
 JOIN LATERAL jsonb_array_elements(e.after_catalog) a(value)
 ON a.value->>'signature'=b.value->>'signature'
), catalog AS MATERIALIZED (
 SELECT t.*,p.oid,jsonb_build_object('signature',t.signature,'found',p.oid IS NOT NULL,
 'kind',p.prokind,'identity_arguments',pg_get_function_identity_arguments(p.oid),
 'arguments',pg_get_function_arguments(p.oid),'result_type',pg_get_function_result(p.oid),
 'owner',pg_get_userbyid(p.proowner),'language',l.lanname,'acl',p.proacl::text,'proconfig',p.proconfig,
 'volatility',p.provolatile,'security_definer',p.prosecdef,'strict',p.proisstrict,'leakproof',p.proleakproof,
 'parallel',p.proparallel,'cost',p.procost,'rows',p.prorows,'support_function',p.prosupport::regproc::text,
 'definition_bytes',octet_length(pg_get_functiondef(p.oid)),'prosrc_bytes',octet_length(p.prosrc),
 'body_within_limit',coalesce(octet_length(pg_get_functiondef(p.oid))<=65536 AND octet_length(p.prosrc)<=65536,false),
 'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
 'prosrc_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
 'resolved_acl',coalesce((SELECT jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(a.grantor),
  'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
  'privilege_type',a.privilege_type,'is_grantable',a.is_grantable)
  ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   pg_get_userbyid(a.grantor),a.privilege_type,a.is_grantable)
  FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),'[]'::jsonb),
 'effective_execute',coalesce((SELECT jsonb_agg(jsonb_build_object('role',r.rolname,
  'allowed',has_function_privilege(r.oid,p.oid,'EXECUTE')) ORDER BY r.rolname)
  FROM pg_roles r WHERE r.rolname IN('anon','authenticated','service_role')),'[]'::jsonb)
 ) AS metadata
 FROM targets t LEFT JOIN pg_proc p ON p.oid=to_regprocedure(t.signature)
 LEFT JOIN pg_language l ON l.oid=p.prolang
), comparison AS MATERIALIZED (
 SELECT c.*,metadata=before_metadata AS before_exact,metadata=after_metadata AS after_exact
 FROM catalog c
), summary AS MATERIALIZED (
 SELECT (CASE WHEN (SELECT scope_valid FROM context) IS NOT TRUE THEN 'mismatch'
  WHEN count(*)=4 AND bool_and(before_exact) THEN 'before'
  WHEN count(*)=4 AND bool_and(after_exact) THEN 'after' ELSE 'mismatch' END) AS state,
 encode(sha256(convert_to(jsonb_agg(metadata ORDER BY signature)::text,'UTF8')),'hex') AS fingerprint,
 jsonb_agg(jsonb_build_object('signature',signature,'found',oid IS NOT NULL,
  'before_exact',before_exact,'after_exact',after_exact,
  'metadata_sha256',encode(sha256(convert_to(metadata::text,'UTF8')),'hex'),
  'prosrc_sha256',metadata->'prosrc_sha256','definition_sha256',metadata->'definition_sha256',
  'mismatched_before_fields',coalesce((SELECT jsonb_agg(k ORDER BY k)
   FROM jsonb_object_keys(before_metadata) k WHERE metadata->k IS DISTINCT FROM before_metadata->k),'[]'::jsonb),
  'mismatched_after_fields',coalesce((SELECT jsonb_agg(k ORDER BY k)
   FROM jsonb_object_keys(after_metadata) k WHERE metadata->k IS DISTINCT FROM after_metadata->k),'[]'::jsonb))
  ORDER BY signature) AS functions
 FROM comparison
)

SELECT jsonb_build_object(
 'format','selqiro-public-avatar-repair-state-20261205-v1','schema_version',1,'run_nonce','guard-no-request','mode','guard',
 'state',s.state,'scope_valid',c.scope_valid,
 'expected_project_ref','vyjletlmwoiwxsnsunlm','expected_instance_id','2d088814-0900-448a-a9d1-7b05470cb1d2',
 'catalog_row_lock_allowed',c.catalog_row_lock_allowed,
 'context',jsonb_build_object('current_role',c.current_role,'session_role',c.session_role,
  'database_name',c.database_name,'server_version',c.server_version,
  'read_only',c.read_only,'isolation',c.isolation),
 'catalog_fingerprint_sha256',s.fingerprint,
 'before_fingerprint_sha256',encode(sha256(convert_to(e.before_catalog::text,'UTF8')),'hex'),
 'after_fingerprint_sha256',encode(sha256(convert_to(e.after_catalog::text,'UTF8')),'hex'),
 'source_report_sha256','87c0e45e3f61ebe301bc09ffb8c4cf06c2e1063dde88674bffaea597ada470e9','functions',s.functions,
 'commit_confirmed',false,'independent_readback_required',true,
 'application_data_writes',0,'storage_operations',0,
 'catalog_function_replacements',0
) AS result FROM summary s CROSS JOIN context c CROSS JOIN expected e) q;
 IF snapshot->>'state'<>'after' OR snapshot->>'catalog_fingerprint_sha256'<>'a0e0e47e08dd9cf65170ac02228bf842cc78ce72c3940e36988158e27f55221a' THEN
  RAISE EXCEPTION 'avatar_projection_after_catalog_mismatch' USING ERRCODE='55000';
 END IF;
END $avatar_after$;

WITH expected AS MATERIALIZED (
 SELECT $before$[{"acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_listing_id text","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp","TimeZone=UTC"],"signature":"public.get_public_listing_detail_v1(text)","volatility":"s","result_type":"jsonb","prosrc_bytes":4107,"resolved_acl":[{"grantee":"anon","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"definition_bytes":4358,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"8642afd2db29ea98366e05110788c397d106c3bac2c5e714b862dc2f313e1af7","effective_execute":[{"role":"anon","allowed":true},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":false}],"identity_arguments":"p_listing_id text","prosrc_sha256":"9cc8a99b3671d533331c0784658ae3719dcf5db4f9e37fcd5514ec6b3d6ef06f"},{"acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_search_query text DEFAULT ''::text, p_category text DEFAULT NULL::text, p_subcategory text DEFAULT NULL::text, p_detail_category text DEFAULT NULL::text, p_condition text DEFAULT NULL::text, p_location_query text DEFAULT ''::text, p_result_limit integer DEFAULT 24, p_result_offset integer DEFAULT 0","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp","plan_cache_mode=force_custom_plan"],"signature":"public.search_public_listings_v1(text,text,text,text,text,text,integer,integer)","volatility":"s","result_type":"jsonb","prosrc_bytes":6521,"resolved_acl":[{"grantee":"anon","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"service_role","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"definition_bytes":7072,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"5f5f9661634ffaa89bd0e7c179d0bcc080c02efc4c60261f75934ced98b9d931","effective_execute":[{"role":"anon","allowed":true},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":true}],"identity_arguments":"p_search_query text, p_category text, p_subcategory text, p_detail_category text, p_condition text, p_location_query text, p_result_limit integer, p_result_offset integer","prosrc_sha256":"f559889c618c118e7aa3629964aab0cfb100b41fae841093ff85d60cd6f4d188"},{"acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_search_query text DEFAULT ''::text, p_category text DEFAULT NULL::text, p_subcategory text DEFAULT NULL::text, p_detail_category text DEFAULT NULL::text, p_condition text DEFAULT NULL::text, p_location_query text DEFAULT ''::text, p_result_limit integer DEFAULT 24, p_result_offset integer DEFAULT 0","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp","plan_cache_mode=force_custom_plan"],"signature":"public.search_public_listings_v2(text,text,text,text,text,text,integer,integer)","volatility":"s","result_type":"jsonb","prosrc_bytes":6426,"resolved_acl":[{"grantee":"anon","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"definition_bytes":6977,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"7c0a101bc2fd2941c008caea7b5027aa77ae8572cef5ed1dbab7ccb428e791e2","effective_execute":[{"role":"anon","allowed":true},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":false}],"identity_arguments":"p_search_query text, p_category text, p_subcategory text, p_detail_category text, p_condition text, p_location_query text, p_result_limit integer, p_result_offset integer","prosrc_sha256":"22475d564bf59c0d7e8d7c21fc8bc8d481001086f867574c62d8fffb16797904"},{"acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_search_query text DEFAULT ''::text, p_category text DEFAULT NULL::text, p_subcategory text DEFAULT NULL::text, p_detail_category text DEFAULT NULL::text, p_condition text DEFAULT NULL::text, p_location_query text DEFAULT ''::text, p_result_limit integer DEFAULT 24, p_result_offset integer DEFAULT 0, p_identity_id uuid DEFAULT NULL::uuid","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp","plan_cache_mode=force_custom_plan"],"signature":"public.search_public_marketplace_v1(text,text,text,text,text,text,integer,integer,uuid)","volatility":"s","result_type":"jsonb","prosrc_bytes":7504,"resolved_acl":[{"grantee":"anon","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"definition_bytes":8097,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"8b7aa982e2abe1c28528043292c2224c3d9c24d196f4581cfab09ae404a12d1c","effective_execute":[{"role":"anon","allowed":true},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":false}],"identity_arguments":"p_search_query text, p_category text, p_subcategory text, p_detail_category text, p_condition text, p_location_query text, p_result_limit integer, p_result_offset integer, p_identity_id uuid","prosrc_sha256":"cca566dbf1dd1113822db23f0853726e2801823477a2d1c969611cff036a93e9"}]$before$::jsonb AS before_catalog,
        $after$[{"acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_listing_id text","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp","TimeZone=UTC"],"signature":"public.get_public_listing_detail_v1(text)","volatility":"s","result_type":"jsonb","prosrc_bytes":4178,"resolved_acl":[{"grantee":"anon","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"definition_bytes":4429,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"5eed1a2e616326e767a3743e050d5ee527a706cf53e9a8f0eef4961e7198665c","effective_execute":[{"role":"anon","allowed":true},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":false}],"identity_arguments":"p_listing_id text","prosrc_sha256":"6bc5962d36548c00b595210e29a0ab4d3fa603b95d712dc49beb6a402df16aa4"},{"acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_search_query text DEFAULT ''::text, p_category text DEFAULT NULL::text, p_subcategory text DEFAULT NULL::text, p_detail_category text DEFAULT NULL::text, p_condition text DEFAULT NULL::text, p_location_query text DEFAULT ''::text, p_result_limit integer DEFAULT 24, p_result_offset integer DEFAULT 0","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp","plan_cache_mode=force_custom_plan"],"signature":"public.search_public_listings_v1(text,text,text,text,text,text,integer,integer)","volatility":"s","result_type":"jsonb","prosrc_bytes":6588,"resolved_acl":[{"grantee":"anon","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"service_role","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"definition_bytes":7139,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"3f413f35b90f875b890f9520067d83616fbb8267c02666d932241392c958f6b8","effective_execute":[{"role":"anon","allowed":true},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":true}],"identity_arguments":"p_search_query text, p_category text, p_subcategory text, p_detail_category text, p_condition text, p_location_query text, p_result_limit integer, p_result_offset integer","prosrc_sha256":"32b835e66008e5e1554bdb7862b06474ef1bda3233766b6957f22266b08a427b"},{"acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_search_query text DEFAULT ''::text, p_category text DEFAULT NULL::text, p_subcategory text DEFAULT NULL::text, p_detail_category text DEFAULT NULL::text, p_condition text DEFAULT NULL::text, p_location_query text DEFAULT ''::text, p_result_limit integer DEFAULT 24, p_result_offset integer DEFAULT 0","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp","plan_cache_mode=force_custom_plan"],"signature":"public.search_public_listings_v2(text,text,text,text,text,text,integer,integer)","volatility":"s","result_type":"jsonb","prosrc_bytes":6493,"resolved_acl":[{"grantee":"anon","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"definition_bytes":7044,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"89049ca5f00faa32be87765ef638befedd51219dd188be9c5ce45853699ab748","effective_execute":[{"role":"anon","allowed":true},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":false}],"identity_arguments":"p_search_query text, p_category text, p_subcategory text, p_detail_category text, p_condition text, p_location_query text, p_result_limit integer, p_result_offset integer","prosrc_sha256":"9dc5eca36dbef0753477fab75326c0c14723f97b814cf3b33d685d19ef09c143"},{"acl":"{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres}","cost":100,"kind":"f","rows":0,"found":true,"owner":"postgres","strict":false,"language":"plpgsql","parallel":"u","arguments":"p_search_query text DEFAULT ''::text, p_category text DEFAULT NULL::text, p_subcategory text DEFAULT NULL::text, p_detail_category text DEFAULT NULL::text, p_condition text DEFAULT NULL::text, p_location_query text DEFAULT ''::text, p_result_limit integer DEFAULT 24, p_result_offset integer DEFAULT 0, p_identity_id uuid DEFAULT NULL::uuid","leakproof":false,"proconfig":["search_path=pg_catalog, public, auth, pg_temp","plan_cache_mode=force_custom_plan"],"signature":"public.search_public_marketplace_v1(text,text,text,text,text,text,integer,integer,uuid)","volatility":"s","result_type":"jsonb","prosrc_bytes":7638,"resolved_acl":[{"grantee":"anon","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"authenticated","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"},{"grantee":"postgres","grantor":"postgres","is_grantable":false,"privilege_type":"EXECUTE"}],"definition_bytes":8231,"security_definer":true,"support_function":"-","body_within_limit":true,"definition_sha256":"0764e673e9b3f809c11dfd62d8386f38d50219f263d18c7a080024c5f32441e4","effective_execute":[{"role":"anon","allowed":true},{"role":"authenticated","allowed":true},{"role":"service_role","allowed":false}],"identity_arguments":"p_search_query text, p_category text, p_subcategory text, p_detail_category text, p_condition text, p_location_query text, p_result_limit integer, p_result_offset integer, p_identity_id uuid","prosrc_sha256":"7c89242595d657d2895bebd3c1bce603b935cd89125f717342c0752f3106cf31"}]$after$::jsonb AS after_catalog
),
settings_probe AS MATERIALIZED (
 SELECT singleton,project_ref,release_id,instance_id,enabled,release_ready
 FROM listing_publication_private.hosted_preview_settings ORDER BY singleton LIMIT 2
), context AS MATERIALIZED (
 SELECT current_user::text AS current_role,session_user::text AS session_role,
 current_database() AS database_name,current_setting('server_version') AS server_version,
 current_setting('transaction_read_only') AS read_only,
 current_setting('transaction_isolation') AS isolation,
 has_table_privilege(current_user,'pg_catalog.pg_proc','UPDATE') AS catalog_row_lock_allowed,
 (current_user='postgres' AND session_user='postgres' AND current_database()='postgres'
  AND current_setting('server_version')='17.6'
  AND (SELECT relkind FROM pg_class WHERE oid=to_regclass('listing_publication_private.hosted_preview_settings'))='r'
  AND (SELECT count(*) FROM settings_probe)=1
  AND EXISTS(SELECT 1 FROM settings_probe WHERE singleton
   AND project_ref='vyjletlmwoiwxsnsunlm'
   AND release_id='listing-publication-hosted-preview-v1'
   AND instance_id='2d088814-0900-448a-a9d1-7b05470cb1d2'::uuid
   AND enabled AND release_ready)) AS scope_valid
), targets AS MATERIALIZED (
 SELECT b.value AS before_metadata,a.value AS after_metadata,b.value->>'signature' AS signature
 FROM expected e CROSS JOIN LATERAL jsonb_array_elements(e.before_catalog) b(value)
 JOIN LATERAL jsonb_array_elements(e.after_catalog) a(value)
 ON a.value->>'signature'=b.value->>'signature'
), catalog AS MATERIALIZED (
 SELECT t.*,p.oid,jsonb_build_object('signature',t.signature,'found',p.oid IS NOT NULL,
 'kind',p.prokind,'identity_arguments',pg_get_function_identity_arguments(p.oid),
 'arguments',pg_get_function_arguments(p.oid),'result_type',pg_get_function_result(p.oid),
 'owner',pg_get_userbyid(p.proowner),'language',l.lanname,'acl',p.proacl::text,'proconfig',p.proconfig,
 'volatility',p.provolatile,'security_definer',p.prosecdef,'strict',p.proisstrict,'leakproof',p.proleakproof,
 'parallel',p.proparallel,'cost',p.procost,'rows',p.prorows,'support_function',p.prosupport::regproc::text,
 'definition_bytes',octet_length(pg_get_functiondef(p.oid)),'prosrc_bytes',octet_length(p.prosrc),
 'body_within_limit',coalesce(octet_length(pg_get_functiondef(p.oid))<=65536 AND octet_length(p.prosrc)<=65536,false),
 'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
 'prosrc_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
 'resolved_acl',coalesce((SELECT jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(a.grantor),
  'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
  'privilege_type',a.privilege_type,'is_grantable',a.is_grantable)
  ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   pg_get_userbyid(a.grantor),a.privilege_type,a.is_grantable)
  FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),'[]'::jsonb),
 'effective_execute',coalesce((SELECT jsonb_agg(jsonb_build_object('role',r.rolname,
  'allowed',has_function_privilege(r.oid,p.oid,'EXECUTE')) ORDER BY r.rolname)
  FROM pg_roles r WHERE r.rolname IN('anon','authenticated','service_role')),'[]'::jsonb)
 ) AS metadata
 FROM targets t LEFT JOIN pg_proc p ON p.oid=to_regprocedure(t.signature)
 LEFT JOIN pg_language l ON l.oid=p.prolang
), comparison AS MATERIALIZED (
 SELECT c.*,metadata=before_metadata AS before_exact,metadata=after_metadata AS after_exact
 FROM catalog c
), summary AS MATERIALIZED (
 SELECT (CASE WHEN (SELECT scope_valid FROM context) IS NOT TRUE THEN 'mismatch'
  WHEN count(*)=4 AND bool_and(before_exact) THEN 'before'
  WHEN count(*)=4 AND bool_and(after_exact) THEN 'after' ELSE 'mismatch' END) AS state,
 encode(sha256(convert_to(jsonb_agg(metadata ORDER BY signature)::text,'UTF8')),'hex') AS fingerprint,
 jsonb_agg(jsonb_build_object('signature',signature,'found',oid IS NOT NULL,
  'before_exact',before_exact,'after_exact',after_exact,
  'metadata_sha256',encode(sha256(convert_to(metadata::text,'UTF8')),'hex'),
  'prosrc_sha256',metadata->'prosrc_sha256','definition_sha256',metadata->'definition_sha256',
  'mismatched_before_fields',coalesce((SELECT jsonb_agg(k ORDER BY k)
   FROM jsonb_object_keys(before_metadata) k WHERE metadata->k IS DISTINCT FROM before_metadata->k),'[]'::jsonb),
  'mismatched_after_fields',coalesce((SELECT jsonb_agg(k ORDER BY k)
   FROM jsonb_object_keys(after_metadata) k WHERE metadata->k IS DISTINCT FROM after_metadata->k),'[]'::jsonb))
  ORDER BY signature) AS functions
 FROM comparison
)

SELECT jsonb_build_object(
 'format','selqiro-public-avatar-repair-state-20261205-v1','schema_version',1,'run_nonce','__SELQIRO_QUERY_NONCE__','mode','apply',
 'state',s.state,'scope_valid',c.scope_valid,
 'expected_project_ref','vyjletlmwoiwxsnsunlm','expected_instance_id','2d088814-0900-448a-a9d1-7b05470cb1d2',
 'catalog_row_lock_allowed',c.catalog_row_lock_allowed,
 'context',jsonb_build_object('current_role',c.current_role,'session_role',c.session_role,
  'database_name',c.database_name,'server_version',c.server_version,
  'read_only',c.read_only,'isolation',c.isolation),
 'catalog_fingerprint_sha256',s.fingerprint,
 'before_fingerprint_sha256',encode(sha256(convert_to(e.before_catalog::text,'UTF8')),'hex'),
 'after_fingerprint_sha256',encode(sha256(convert_to(e.after_catalog::text,'UTF8')),'hex'),
 'source_report_sha256','87c0e45e3f61ebe301bc09ffb8c4cf06c2e1063dde88674bffaea597ada470e9','functions',s.functions,
 'commit_confirmed',false,'independent_readback_required',true,
 'application_data_writes',0,'storage_operations',0,
 'catalog_function_replacements',4
) AS result FROM summary s CROSS JOIN context c CROSS JOIN expected e;
COMMIT;
