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
