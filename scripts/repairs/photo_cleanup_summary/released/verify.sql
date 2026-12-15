BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;
SET LOCAL search_path=pg_catalog;
SET LOCAL statement_timeout='5s';
SET LOCAL lock_timeout='1s';
SET LOCAL idle_in_transaction_session_timeout='45s';
DO $initialize$
DECLARE result jsonb:='{"authorization_tested":false,"catalog":{"oid_preserved":null,"retained_catalog_sha256":null,"retained_matches":false,"summary_body_sha256":null,"summary_configuration_sha256":null,"summary_matches":"missing","summary_owner_acl_matches":false},"changed":null,"contract_sha256":"a6c9d879694f659568a74e90fed6592e59c9c3ed1f9569629734c807b7273662","database":{"authority_matches":false,"bucket_contract_matches":false,"hosted_ready":false,"installer_role_matches":false,"postgres_major_matches":false},"error_sqlstate":null,"format":"selqiro-photo-cleanup-summary-install-v1","gateway_tested":false,"observations":[{"elapsed_ms":0,"slot":1,"sqlstate":null,"status":"not_requested","summary":null},{"elapsed_ms":0,"slot":2,"sqlstate":null,"status":"not_requested","summary":null},{"elapsed_ms":0,"slot":3,"sqlstate":null,"status":"not_requested","summary":null}],"query_family":"verify","release":"photo-cleanup-summary-v1","run_nonce":"__RUN_NONCE__","scope":{"allowed_actor_count":0,"limit_exceeded":false,"selected_profile_count":0},"state":"unavailable","storage_actions_performed":false,"target":{"instance_matches":false,"project_matches":false,"release_matches":false}}'::jsonb;
BEGIN
 IF result->>'run_nonce' !~ '^[0-9a-f]{32}$' THEN RAISE EXCEPTION 'PHOTO_SUMMARY_NONCE_INVALID'; END IF;
 PERFORM set_config('selqiro.photo_summary_result',result::text,true);
 PERFORM set_config('selqiro.photo_summary_selected','[]',true);
END $initialize$;
-- Expanded by build.py; no permanent observer function or table is created.
DO $metadata$
DECLARE result jsonb:=current_setting('selqiro.photo_summary_result')::jsonb;
 expected jsonb:='[{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"909b805840eb8e0b4f96ceed334a954cc3368c2befd8487d95e966be87362042","configuration":["search_path=pg_catalog, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":true,"signature":"horse_publication_private.retired_web_deleted(uuid)","strict":false,"support_function":0,"volatility":"s"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_contact_writer_v1","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"307f98bf3584f0394697bbb1a4d60c54454c69b193f5c2bba0cf68701d7babc2","configuration":["search_path=pg_catalog, pg_temp","lock_timeout=2s"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"plpgsql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":true,"signature":"listing_publication_private.assert_hosted_preview_actor(uuid)","strict":false,"support_function":0,"volatility":"v"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"fe3615797208d37fe30522c62fef4e7ac29ffc89ff4fedb52d33908c94e59791","configuration":["search_path=pg_catalog, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":false,"signature":"listing_publication_private.hosted_completed_source_deleted_v1(uuid)","strict":false,"support_function":0,"volatility":"v"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"a66d809f5f840520b12140225f31a9313ff71c501f6731c9e44ae4a7479bb5a9","configuration":["search_path=pg_catalog, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":false,"signature":"listing_publication_private.hosted_retired_web_deleted_v1(uuid)","strict":false,"support_function":0,"volatility":"v"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"2e41806725b8c4f9af82e4541d8fc4a17faae54aa36dc5d63be1c40c753f841f","configuration":["search_path=pg_catalog, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":true,"signature":"listing_publication_private.hosted_storage_contract_ready()","strict":false,"support_function":0,"volatility":"s"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"f8a3745da338f161672e01279bcbf68ec5ff30628244de2d6a7d34cb38ba3818","configuration":["search_path=pg_catalog, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":true,"signature":"listing_publication_private.hosted_terminal_web_deleted_v1(uuid)","strict":false,"support_function":0,"volatility":"s"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"da52bce397d85abf784763784bd458e63189eeb10e68d4e5dfd33579e6b3d043","configuration":["search_path=pg_catalog, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":false,"signature":"listing_publication_private.managed_image_origins_v1(uuid)","strict":false,"support_function":0,"volatility":"s"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"b298c2f1969266f7378a1f87da9ef22553826b4a57e6f2b8d790f8d7ff2f7cfb","configuration":["search_path=pg_catalog, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":false,"signature":"listing_publication_private.managed_image_root_v1(uuid)","strict":false,"support_function":0,"volatility":"s"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"1baa454f4ae7fab15390498173b9aeb7ca7474d88852b2a2a8d498b0861eee9d","configuration":["search_path=pg_catalog, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":false,"signature":"listing_publication_private.multipart_object_fully_deleted(uuid)","strict":false,"support_function":0,"volatility":"v"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_contact_writer_v1","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"9a86e4ca817793a77420dfc2e74d9e2df18298436638a7bf241428fca2c9a3f0","configuration":["search_path=pg_catalog, public, auth, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"plpgsql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":false,"signature":"listing_publication_private.require_actor(uuid,uuid)","strict":false,"support_function":0,"volatility":"v"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"f9c2e59bbe6566169f4f4967eb9d4ca87a119361efa830db42042c2105c9232f","configuration":["search_path=pg_catalog, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":true,"signature":"listing_publication_private.terminal_upload_absent_v1(uuid)","strict":false,"support_function":0,"volatility":"s"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"d24c072f4d985a83e6f6dd8cf7aa2ec502420c81677b8fe15037ef88689546f0","configuration":["search_path=pg_catalog, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":true,"signature":"listing_publication_private.terminal_upload_lineage_v1(uuid)","strict":false,"support_function":0,"volatility":"s"},{"acl":[{"grantable":false,"grantee":"authenticated","grantor":"postgres"},{"grantable":false,"grantee":"postgres","grantor":"postgres"}],"binary":null,"body_sha256":"b988ffe959458ebe85dfa77221c13c5ed6c369e325c9e72814c288df413ff71a","configuration":["search_path=pg_catalog, public, auth, pg_temp","lock_timeout=2s"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":true,"selqiro_listing_final_writer_v1":false,"service_role":false},"exists":true,"kind":"f","language":"plpgsql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":true,"signature":"public.get_my_listing_cleanup_summary_v1(uuid,uuid)","strict":false,"support_function":0,"volatility":"v"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"service_role","grantor":"postgres"}],"binary":null,"body_sha256":"39cd23cb54420adec4df25852a7f78ed4bc8914602fa4e83656e401cb7d1c4be","configuration":["search_path=pg_catalog, pg_temp"],"cost":100,"default_count":1,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":false,"service_role":true},"exists":true,"kind":"f","language":"plpgsql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":true,"signature":"public.get_selqiro_hosted_preview_readiness_v1(text,text,uuid,uuid)","strict":false,"support_function":0,"volatility":"s"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_contact_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"45c3cd15d8181606e839e83978b114bced5dd5480781a956ed40d96cd62802d8","configuration":["search_path=pg_catalog, public, auth, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":false,"service_role":false},"exists":true,"kind":"f","language":"plpgsql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":false,"signature":"public.lock_listing_creation_actor_v1(uuid)","strict":false,"support_function":0,"volatility":"v"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"8499bf5c028efdd7071a1622ce7e991ed3da6eaacd051f8637ba6a8b3c7c3735","configuration":["search_path=pg_catalog, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":true,"signature":"service_publication_private.retired_web_deleted(uuid)","strict":false,"support_function":0,"volatility":"s"}]'::jsonb;
 expected_views jsonb:='[{"definition_sha256":"95b585ba46caa63216086d267f9b9b47181b805b250689d547f6eef924e80a85","exists":true,"kind":"v","name":"listing_publication_private.hosted_s3_multipart_uploads","options":["security_barrier=true"],"owner":"postgres"},{"definition_sha256":"cfb3ca1f0e72f89f7f62699b724f2e1ded05ed4c1d8474e6a426567b17ed8226","exists":true,"kind":"v","name":"listing_publication_private.hosted_s3_multipart_uploads_parts","options":["security_barrier=true"],"owner":"postgres"},{"definition_sha256":"2901a151da6f9c9079b151442c7cfe8f1afa966a64ca6c333c52f65329c2ba1d","exists":true,"kind":"v","name":"listing_publication_private.hosted_storage_objects","options":["security_barrier=true"],"owner":"postgres"}]'::jsonb;
 old_summary jsonb:='{"acl":[{"grantable":false,"grantee":"authenticated","grantor":"postgres"},{"grantable":false,"grantee":"postgres","grantor":"postgres"}],"binary":null,"body_sha256":"b988ffe959458ebe85dfa77221c13c5ed6c369e325c9e72814c288df413ff71a","configuration":["search_path=pg_catalog, public, auth, pg_temp","lock_timeout=2s"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":true,"selqiro_listing_final_writer_v1":false,"service_role":false},"exists":true,"kind":"f","language":"plpgsql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":true,"signature":"public.get_my_listing_cleanup_summary_v1(uuid,uuid)","strict":false,"support_function":0,"volatility":"v"}'::jsonb;
 new_summary jsonb:='{"acl":[{"grantable":false,"grantee":"authenticated","grantor":"postgres"},{"grantable":false,"grantee":"postgres","grantor":"postgres"}],"binary":null,"body_sha256":"b6e4ed2e5092758a0cc1dd9407c3aa6a584168b1c0483e7756dd8df0c6455b97","configuration":["search_path=pg_catalog, public, auth, pg_temp","lock_timeout=2s","join_collapse_limit=1"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":true,"selqiro_listing_final_writer_v1":false,"service_role":false},"exists":true,"kind":"f","language":"plpgsql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":true,"signature":"public.get_my_listing_cleanup_summary_v1(uuid,uuid)","strict":false,"support_function":0,"volatility":"v"}'::jsonb;
 functions jsonb; views jsonb; retained jsonb; summary jsonb; config jsonb;
 selected jsonb:='[]'; actor_count integer:=0; retained_ok boolean:=false;
 summary_state text:='missing'; summary_boundary boolean:=false;
 error_code text;
BEGIN
 BEGIN
  IF current_user<>'postgres' OR session_user<>'postgres'
    OR current_setting('transaction_isolation')<>'read committed' THEN
   RAISE EXCEPTION 'PHOTO_SUMMARY_OBSERVER_REQUIRED' USING ERRCODE='42501'; END IF;
  WITH names AS (SELECT value AS expected FROM jsonb_array_elements(expected)),
  observed AS (SELECT n.expected,p.*,l.lanname
   FROM names n LEFT JOIN pg_proc p ON p.oid=to_regprocedure(n.expected->>'signature')
   LEFT JOIN pg_language l ON l.oid=p.prolang)
  SELECT jsonb_agg(jsonb_build_object(
   'signature',o.expected->>'signature','exists',o.oid IS NOT NULL,
   'owner',pg_get_userbyid(o.proowner),'language',o.lanname,
   'body_sha256',encode(sha256(convert_to(o.prosrc,'UTF8')),'hex'),
   'security_definer',o.prosecdef,'volatility',o.provolatile,
   'configuration',coalesce(to_jsonb(o.proconfig),'[]'::jsonb),
   'kind',o.prokind,'strict',o.proisstrict,'leakproof',o.proleakproof,
   'parallel',o.proparallel,'cost',o.procost,'default_count',o.pronargdefaults,
   'support_function',o.prosupport::oid::bigint,'binary',o.probin,
   'acl',coalesce((SELECT jsonb_agg(jsonb_build_object(
      'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
      'grantor',pg_get_userbyid(a.grantor),'grantable',a.is_grantable)
      ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,pg_get_userbyid(a.grantor))
      FROM aclexplode(coalesce(o.proacl,acldefault('f',o.proowner))) a),'[]'::jsonb),
   'effective_execute',(SELECT jsonb_object_agg(r.name,CASE WHEN p.oid IS NULL OR o.oid IS NULL THEN NULL
      ELSE has_function_privilege(p.oid,o.oid,'EXECUTE') END)
      FROM unnest(ARRAY['anon','authenticated','service_role','selqiro_listing_final_writer_v1']) r(name)
      LEFT JOIN pg_roles p ON p.rolname=r.name)) ORDER BY o.expected->>'signature')
   INTO functions FROM observed o;
  IF EXISTS(SELECT 1 FROM jsonb_array_elements(functions) f WHERE jsonb_array_length(f->'acl')>64) THEN
   RAISE EXCEPTION 'PHOTO_SUMMARY_CATALOG_BOUND' USING ERRCODE='54000'; END IF;
  WITH names AS (SELECT value AS expected FROM jsonb_array_elements(expected_views))
  SELECT jsonb_agg(jsonb_build_object('name',n.expected->>'name','exists',c.oid IS NOT NULL,
   'owner',pg_get_userbyid(c.relowner),'kind',c.relkind,'options',to_jsonb(c.reloptions),
   'definition_sha256',CASE WHEN c.relkind='v' THEN encode(sha256(convert_to(pg_get_viewdef(c.oid),'UTF8')),'hex') ELSE NULL END)
   ORDER BY n.expected->>'name') INTO views FROM names n LEFT JOIN pg_class c ON c.oid=to_regclass(n.expected->>'name');
  SELECT value INTO summary FROM jsonb_array_elements(functions) WHERE value->>'signature'='public.get_my_listing_cleanup_summary_v1(uuid,uuid)';
  SELECT jsonb_build_object('functions',jsonb_agg(value ORDER BY value->>'signature'),'views',views)
   INTO retained FROM jsonb_array_elements(functions) WHERE value->>'signature'<>'public.get_my_listing_cleanup_summary_v1(uuid,uuid)';
  retained_ok:=retained='{"functions":[{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"909b805840eb8e0b4f96ceed334a954cc3368c2befd8487d95e966be87362042","configuration":["search_path=pg_catalog, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":true,"signature":"horse_publication_private.retired_web_deleted(uuid)","strict":false,"support_function":0,"volatility":"s"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_contact_writer_v1","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"307f98bf3584f0394697bbb1a4d60c54454c69b193f5c2bba0cf68701d7babc2","configuration":["search_path=pg_catalog, pg_temp","lock_timeout=2s"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"plpgsql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":true,"signature":"listing_publication_private.assert_hosted_preview_actor(uuid)","strict":false,"support_function":0,"volatility":"v"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"fe3615797208d37fe30522c62fef4e7ac29ffc89ff4fedb52d33908c94e59791","configuration":["search_path=pg_catalog, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":false,"signature":"listing_publication_private.hosted_completed_source_deleted_v1(uuid)","strict":false,"support_function":0,"volatility":"v"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"a66d809f5f840520b12140225f31a9313ff71c501f6731c9e44ae4a7479bb5a9","configuration":["search_path=pg_catalog, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":false,"signature":"listing_publication_private.hosted_retired_web_deleted_v1(uuid)","strict":false,"support_function":0,"volatility":"v"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"2e41806725b8c4f9af82e4541d8fc4a17faae54aa36dc5d63be1c40c753f841f","configuration":["search_path=pg_catalog, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":true,"signature":"listing_publication_private.hosted_storage_contract_ready()","strict":false,"support_function":0,"volatility":"s"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"f8a3745da338f161672e01279bcbf68ec5ff30628244de2d6a7d34cb38ba3818","configuration":["search_path=pg_catalog, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":true,"signature":"listing_publication_private.hosted_terminal_web_deleted_v1(uuid)","strict":false,"support_function":0,"volatility":"s"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"da52bce397d85abf784763784bd458e63189eeb10e68d4e5dfd33579e6b3d043","configuration":["search_path=pg_catalog, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":false,"signature":"listing_publication_private.managed_image_origins_v1(uuid)","strict":false,"support_function":0,"volatility":"s"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"b298c2f1969266f7378a1f87da9ef22553826b4a57e6f2b8d790f8d7ff2f7cfb","configuration":["search_path=pg_catalog, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":false,"signature":"listing_publication_private.managed_image_root_v1(uuid)","strict":false,"support_function":0,"volatility":"s"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"1baa454f4ae7fab15390498173b9aeb7ca7474d88852b2a2a8d498b0861eee9d","configuration":["search_path=pg_catalog, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":false,"signature":"listing_publication_private.multipart_object_fully_deleted(uuid)","strict":false,"support_function":0,"volatility":"v"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_contact_writer_v1","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"9a86e4ca817793a77420dfc2e74d9e2df18298436638a7bf241428fca2c9a3f0","configuration":["search_path=pg_catalog, public, auth, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"plpgsql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":false,"signature":"listing_publication_private.require_actor(uuid,uuid)","strict":false,"support_function":0,"volatility":"v"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"f9c2e59bbe6566169f4f4967eb9d4ca87a119361efa830db42042c2105c9232f","configuration":["search_path=pg_catalog, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":true,"signature":"listing_publication_private.terminal_upload_absent_v1(uuid)","strict":false,"support_function":0,"volatility":"s"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"d24c072f4d985a83e6f6dd8cf7aa2ec502420c81677b8fe15037ef88689546f0","configuration":["search_path=pg_catalog, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":true,"signature":"listing_publication_private.terminal_upload_lineage_v1(uuid)","strict":false,"support_function":0,"volatility":"s"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"service_role","grantor":"postgres"}],"binary":null,"body_sha256":"39cd23cb54420adec4df25852a7f78ed4bc8914602fa4e83656e401cb7d1c4be","configuration":["search_path=pg_catalog, pg_temp"],"cost":100,"default_count":1,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":false,"service_role":true},"exists":true,"kind":"f","language":"plpgsql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":true,"signature":"public.get_selqiro_hosted_preview_readiness_v1(text,text,uuid,uuid)","strict":false,"support_function":0,"volatility":"s"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_contact_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"45c3cd15d8181606e839e83978b114bced5dd5480781a956ed40d96cd62802d8","configuration":["search_path=pg_catalog, public, auth, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":false,"service_role":false},"exists":true,"kind":"f","language":"plpgsql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":false,"signature":"public.lock_listing_creation_actor_v1(uuid)","strict":false,"support_function":0,"volatility":"v"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres"}],"binary":null,"body_sha256":"8499bf5c028efdd7071a1622ce7e991ed3da6eaacd051f8637ba6a8b3c7c3735","configuration":["search_path=pg_catalog, pg_temp"],"cost":100,"default_count":0,"effective_execute":{"anon":false,"authenticated":false,"selqiro_listing_final_writer_v1":true,"service_role":false},"exists":true,"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","security_definer":true,"signature":"service_publication_private.retired_web_deleted(uuid)","strict":false,"support_function":0,"volatility":"s"}],"views":[{"definition_sha256":"95b585ba46caa63216086d267f9b9b47181b805b250689d547f6eef924e80a85","exists":true,"kind":"v","name":"listing_publication_private.hosted_s3_multipart_uploads","options":["security_barrier=true"],"owner":"postgres"},{"definition_sha256":"cfb3ca1f0e72f89f7f62699b724f2e1ded05ed4c1d8474e6a426567b17ed8226","exists":true,"kind":"v","name":"listing_publication_private.hosted_s3_multipart_uploads_parts","options":["security_barrier=true"],"owner":"postgres"},{"definition_sha256":"2901a151da6f9c9079b151442c7cfe8f1afa966a64ca6c333c52f65329c2ba1d","exists":true,"kind":"v","name":"listing_publication_private.hosted_storage_objects","options":["security_barrier=true"],"owner":"postgres"}]}'::jsonb;
  summary_boundary:=(summary-ARRAY['body_sha256','configuration'])=(old_summary-ARRAY['body_sha256','configuration']);
  IF summary=old_summary THEN summary_state:='baseline';
  ELSIF summary=new_summary THEN summary_state:='installed';
  ELSIF summary->>'exists'='true' THEN summary_state:='drift'; END IF;
  -- The only replaced function must also retain its complete call/return shape.
  IF NOT coalesce((SELECT p.proargnames=ARRAY['p_expected_user_id','p_expected_identity_id']::text[]
     AND p.prorettype='jsonb'::regtype AND NOT p.proretset AND p.prorows=0
     AND p.proargmodes IS NULL AND p.proallargtypes IS NULL AND p.provariadic=0
     FROM pg_proc p WHERE p.oid=to_regprocedure('public.get_my_listing_cleanup_summary_v1(uuid,uuid)')),false) THEN
   summary_boundary:=false;
   IF summary_state<>'missing' THEN summary_state:='drift'; END IF;
  END IF;
  result:=jsonb_set(result,'{catalog}',jsonb_build_object(
   'retained_matches',retained_ok,
   'retained_catalog_sha256',encode(sha256(convert_to(retained::text,'UTF8')),'hex'),
   'summary_matches',summary_state,'summary_body_sha256',summary->'body_sha256',
   'summary_configuration_sha256',CASE WHEN summary->>'exists'='true'
      THEN encode(sha256(convert_to((summary->'configuration')::text,'UTF8')),'hex') ELSE NULL END,
   'summary_owner_acl_matches',summary_boundary,
   'oid_preserved',result#>'{catalog,oid_preserved}'));
  SELECT jsonb_build_object('project_matches',s.project_ref='vyjletlmwoiwxsnsunlm',
   'release_matches',s.release_id='listing-publication-hosted-preview-v1',
   'instance_matches',s.instance_id='2d088814-0900-448a-a9d1-7b05470cb1d2'::uuid,
   'hosted_ready',s.enabled AND s.release_ready,
   'authority_matches',s.storage_authority_version IS NOT DISTINCT FROM 'source-part-rfc3986-v1')
   INTO config FROM listing_publication_private.hosted_preview_settings s WHERE singleton;
  IF config IS NULL OR (SELECT count(*) FROM listing_publication_private.hosted_preview_settings)<>1 THEN
   RAISE EXCEPTION 'PHOTO_SUMMARY_TARGET_UNAVAILABLE' USING ERRCODE='55000'; END IF;
  result:=jsonb_set(result,'{target}',config-ARRAY['hosted_ready','authority_matches']);
  result:=jsonb_set(result,'{database}',jsonb_build_object(
   'postgres_major_matches',current_setting('server_version_num')::integer BETWEEN 170000 AND 179999,
   'installer_role_matches',EXISTS(SELECT 1 FROM pg_roles WHERE rolname='postgres' AND NOT rolsuper AND rolcreaterole AND rolbypassrls)
      AND NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname IN('anon','authenticated','service_role','authenticator')
       AND pg_has_role(oid,'postgres','MEMBER')),
   'bucket_contract_matches',EXISTS(SELECT 1 FROM storage.buckets b WHERE b.id='listing-publication-private'
      AND b.public IS FALSE AND b.file_size_limit=26214400 AND cardinality(b.allowed_mime_types)=2
      AND b.allowed_mime_types @> ARRAY['application/octet-stream','image/webp']::text[]
      AND b.allowed_mime_types <@ ARRAY['application/octet-stream','image/webp']::text[]),
   'hosted_ready',(config->>'hosted_ready')::boolean,'authority_matches',(config->>'authority_matches')::boolean));
  SELECT count(*) INTO actor_count FROM (SELECT 1 FROM listing_publication_private.hosted_preview_actors LIMIT 4) bounded;
  IF actor_count BETWEEN 1 AND 3 THEN
   SELECT coalesce(jsonb_agg(jsonb_build_object('actor',a.actor_user_id,'identity',p.active_identity_id)
      ORDER BY a.actor_user_id),'[]'::jsonb) INTO selected
   FROM (SELECT actor_user_id FROM listing_publication_private.hosted_preview_actors ORDER BY actor_user_id LIMIT 3) a
   JOIN public.profiles p ON p.id=a.actor_user_id
   JOIN public.identities i ON i.id=p.active_identity_id AND i.status='active';
  END IF;
  result:=jsonb_set(result,'{scope}',jsonb_build_object('allowed_actor_count',actor_count,
   'selected_profile_count',jsonb_array_length(selected),'limit_exceeded',actor_count>3));
  IF retained_ok AND summary_boundary AND summary_state IN('baseline','installed')
   AND NOT EXISTS(SELECT 1 FROM jsonb_each_text(result->'target') WHERE value IS DISTINCT FROM 'true')
   AND NOT EXISTS(SELECT 1 FROM jsonb_each_text(result->'database') WHERE value IS DISTINCT FROM 'true') THEN
   result:=jsonb_set(result,'{state}',to_jsonb(summary_state));
  ELSE result:=jsonb_set(result,'{state}','"drift"'); END IF;
 EXCEPTION WHEN query_canceled THEN
  error_code:=SQLSTATE;
  result:=jsonb_set(result,'{state}','"unavailable"');
  result:=jsonb_set(result,'{error_sqlstate}',to_jsonb(error_code));selected:='[]';
 WHEN OTHERS THEN
  error_code:=SQLSTATE;
  result:=jsonb_set(result,'{state}','"unavailable"');
  result:=jsonb_set(result,'{error_sqlstate}',to_jsonb(error_code));selected:='[]';
 END;
 PERFORM set_config('selqiro.photo_summary_selected',selected::text,true);
 PERFORM set_config('selqiro.photo_summary_result',result::text,true);
END $metadata$;
SET LOCAL statement_timeout='7s';
SET LOCAL join_collapse_limit=1;
DO $observe$
DECLARE result jsonb:=current_setting('selqiro.photo_summary_result')::jsonb;
 selected jsonb:=current_setting('selqiro.photo_summary_selected')::jsonb;
 actor uuid; identity_id uuid; summary jsonb:=NULL; status text:='not_selected';
 error_code text:=NULL; started timestamptz:=clock_timestamp(); elapsed integer:=0;
BEGIN
 IF result->>'state'<>'installed' OR result->>'error_sqlstate' IS NOT NULL
   OR (result#>>'{scope,limit_exceeded}')::boolean THEN status:='skipped';
 ELSIF jsonb_array_length(selected)>=1 THEN
  actor:=(selected->(1-1)->>'actor')::uuid;
  identity_id:=(selected->(1-1)->>'identity')::uuid;
  BEGIN
   IF current_user<>'postgres' OR current_setting('transaction_read_only')<>'on' THEN
    RAISE EXCEPTION 'PHOTO_SUMMARY_READ_ONLY_REQUIRED' USING ERRCODE='25006'; END IF;
   IF NOT EXISTS(SELECT 1 FROM listing_publication_private.hosted_preview_actors a
     JOIN public.profiles p ON p.id=a.actor_user_id JOIN public.identities i ON i.id=p.active_identity_id
     WHERE a.actor_user_id=actor AND p.active_identity_id=identity_id AND i.status='active') THEN
    RAISE EXCEPTION 'PHOTO_SUMMARY_SCOPE_CHANGED' USING ERRCODE='40001'; END IF;
   EXECUTE $summary$WITH scoped_objects AS MATERIALIZED (
   SELECT o.id,o.reserved_bytes,c.state,c.enqueued_at,m.problem
   FROM listing_publication_private.attempts a
   JOIN listing_publication_private.objects o ON o.attempt_id=a.id
   LEFT JOIN listing_publication_private.cleanup c ON c.object_id=o.id
   LEFT JOIN listing_publication_private.multipart_sessions m ON m.object_id=o.id
   WHERE a.actor_user_id=$1 AND a.identity_id=$2
  ), observed_objects AS MATERIALIZED (
   SELECT s.*,listing_publication_private.multipart_object_fully_deleted(s.id) AS fully_deleted
   FROM scoped_objects s
  )
  SELECT jsonb_build_object('schema_version',1,
   'pending',count(*) FILTER(WHERE state IN('pending','retry_wait','in_flight')
      OR (state='deleted' AND NOT fully_deleted)),
   'blocked',count(*) FILTER(WHERE state='blocked_write_settlement'),
   'needs_attention',count(*) FILTER(WHERE state='needs_attention'
      OR (problem IS NOT NULL AND NOT fully_deleted)),
   'oldest_pending_seconds',coalesce(floor(extract(epoch FROM clock_timestamp()
      -min(enqueued_at) FILTER(WHERE NOT fully_deleted)))::bigint,0),
   'reserved_bytes',coalesce(sum(reserved_bytes) FILTER(WHERE NOT fully_deleted),0))
  FROM observed_objects$summary$ INTO summary USING actor,identity_id;
   status:='ok';
  EXCEPTION WHEN query_canceled THEN status:='query_canceled';error_code:=SQLSTATE;summary:=NULL;
  WHEN OTHERS THEN status:='error';error_code:=SQLSTATE;summary:=NULL;
  END;
  elapsed:=greatest(0,least(60000,floor(extract(epoch FROM clock_timestamp()-started)*1000)))::integer;
 END IF;
 result:=jsonb_set(result,ARRAY['observations','0'],jsonb_build_object(
   'slot',1,'status',status,'sqlstate',error_code,'elapsed_ms',elapsed,'summary',summary));
 PERFORM set_config('selqiro.photo_summary_result',result::text,true);
END $observe$;
SET LOCAL statement_timeout='7s';
SET LOCAL join_collapse_limit=1;
DO $observe$
DECLARE result jsonb:=current_setting('selqiro.photo_summary_result')::jsonb;
 selected jsonb:=current_setting('selqiro.photo_summary_selected')::jsonb;
 actor uuid; identity_id uuid; summary jsonb:=NULL; status text:='not_selected';
 error_code text:=NULL; started timestamptz:=clock_timestamp(); elapsed integer:=0;
BEGIN
 IF result->>'state'<>'installed' OR result->>'error_sqlstate' IS NOT NULL
   OR (result#>>'{scope,limit_exceeded}')::boolean THEN status:='skipped';
 ELSIF jsonb_array_length(selected)>=2 THEN
  actor:=(selected->(2-1)->>'actor')::uuid;
  identity_id:=(selected->(2-1)->>'identity')::uuid;
  BEGIN
   IF current_user<>'postgres' OR current_setting('transaction_read_only')<>'on' THEN
    RAISE EXCEPTION 'PHOTO_SUMMARY_READ_ONLY_REQUIRED' USING ERRCODE='25006'; END IF;
   IF NOT EXISTS(SELECT 1 FROM listing_publication_private.hosted_preview_actors a
     JOIN public.profiles p ON p.id=a.actor_user_id JOIN public.identities i ON i.id=p.active_identity_id
     WHERE a.actor_user_id=actor AND p.active_identity_id=identity_id AND i.status='active') THEN
    RAISE EXCEPTION 'PHOTO_SUMMARY_SCOPE_CHANGED' USING ERRCODE='40001'; END IF;
   EXECUTE $summary$WITH scoped_objects AS MATERIALIZED (
   SELECT o.id,o.reserved_bytes,c.state,c.enqueued_at,m.problem
   FROM listing_publication_private.attempts a
   JOIN listing_publication_private.objects o ON o.attempt_id=a.id
   LEFT JOIN listing_publication_private.cleanup c ON c.object_id=o.id
   LEFT JOIN listing_publication_private.multipart_sessions m ON m.object_id=o.id
   WHERE a.actor_user_id=$1 AND a.identity_id=$2
  ), observed_objects AS MATERIALIZED (
   SELECT s.*,listing_publication_private.multipart_object_fully_deleted(s.id) AS fully_deleted
   FROM scoped_objects s
  )
  SELECT jsonb_build_object('schema_version',1,
   'pending',count(*) FILTER(WHERE state IN('pending','retry_wait','in_flight')
      OR (state='deleted' AND NOT fully_deleted)),
   'blocked',count(*) FILTER(WHERE state='blocked_write_settlement'),
   'needs_attention',count(*) FILTER(WHERE state='needs_attention'
      OR (problem IS NOT NULL AND NOT fully_deleted)),
   'oldest_pending_seconds',coalesce(floor(extract(epoch FROM clock_timestamp()
      -min(enqueued_at) FILTER(WHERE NOT fully_deleted)))::bigint,0),
   'reserved_bytes',coalesce(sum(reserved_bytes) FILTER(WHERE NOT fully_deleted),0))
  FROM observed_objects$summary$ INTO summary USING actor,identity_id;
   status:='ok';
  EXCEPTION WHEN query_canceled THEN status:='query_canceled';error_code:=SQLSTATE;summary:=NULL;
  WHEN OTHERS THEN status:='error';error_code:=SQLSTATE;summary:=NULL;
  END;
  elapsed:=greatest(0,least(60000,floor(extract(epoch FROM clock_timestamp()-started)*1000)))::integer;
 END IF;
 result:=jsonb_set(result,ARRAY['observations','1'],jsonb_build_object(
   'slot',2,'status',status,'sqlstate',error_code,'elapsed_ms',elapsed,'summary',summary));
 PERFORM set_config('selqiro.photo_summary_result',result::text,true);
END $observe$;
SET LOCAL statement_timeout='7s';
SET LOCAL join_collapse_limit=1;
DO $observe$
DECLARE result jsonb:=current_setting('selqiro.photo_summary_result')::jsonb;
 selected jsonb:=current_setting('selqiro.photo_summary_selected')::jsonb;
 actor uuid; identity_id uuid; summary jsonb:=NULL; status text:='not_selected';
 error_code text:=NULL; started timestamptz:=clock_timestamp(); elapsed integer:=0;
BEGIN
 IF result->>'state'<>'installed' OR result->>'error_sqlstate' IS NOT NULL
   OR (result#>>'{scope,limit_exceeded}')::boolean THEN status:='skipped';
 ELSIF jsonb_array_length(selected)>=3 THEN
  actor:=(selected->(3-1)->>'actor')::uuid;
  identity_id:=(selected->(3-1)->>'identity')::uuid;
  BEGIN
   IF current_user<>'postgres' OR current_setting('transaction_read_only')<>'on' THEN
    RAISE EXCEPTION 'PHOTO_SUMMARY_READ_ONLY_REQUIRED' USING ERRCODE='25006'; END IF;
   IF NOT EXISTS(SELECT 1 FROM listing_publication_private.hosted_preview_actors a
     JOIN public.profiles p ON p.id=a.actor_user_id JOIN public.identities i ON i.id=p.active_identity_id
     WHERE a.actor_user_id=actor AND p.active_identity_id=identity_id AND i.status='active') THEN
    RAISE EXCEPTION 'PHOTO_SUMMARY_SCOPE_CHANGED' USING ERRCODE='40001'; END IF;
   EXECUTE $summary$WITH scoped_objects AS MATERIALIZED (
   SELECT o.id,o.reserved_bytes,c.state,c.enqueued_at,m.problem
   FROM listing_publication_private.attempts a
   JOIN listing_publication_private.objects o ON o.attempt_id=a.id
   LEFT JOIN listing_publication_private.cleanup c ON c.object_id=o.id
   LEFT JOIN listing_publication_private.multipart_sessions m ON m.object_id=o.id
   WHERE a.actor_user_id=$1 AND a.identity_id=$2
  ), observed_objects AS MATERIALIZED (
   SELECT s.*,listing_publication_private.multipart_object_fully_deleted(s.id) AS fully_deleted
   FROM scoped_objects s
  )
  SELECT jsonb_build_object('schema_version',1,
   'pending',count(*) FILTER(WHERE state IN('pending','retry_wait','in_flight')
      OR (state='deleted' AND NOT fully_deleted)),
   'blocked',count(*) FILTER(WHERE state='blocked_write_settlement'),
   'needs_attention',count(*) FILTER(WHERE state='needs_attention'
      OR (problem IS NOT NULL AND NOT fully_deleted)),
   'oldest_pending_seconds',coalesce(floor(extract(epoch FROM clock_timestamp()
      -min(enqueued_at) FILTER(WHERE NOT fully_deleted)))::bigint,0),
   'reserved_bytes',coalesce(sum(reserved_bytes) FILTER(WHERE NOT fully_deleted),0))
  FROM observed_objects$summary$ INTO summary USING actor,identity_id;
   status:='ok';
  EXCEPTION WHEN query_canceled THEN status:='query_canceled';error_code:=SQLSTATE;summary:=NULL;
  WHEN OTHERS THEN status:='error';error_code:=SQLSTATE;summary:=NULL;
  END;
  elapsed:=greatest(0,least(60000,floor(extract(epoch FROM clock_timestamp()-started)*1000)))::integer;
 END IF;
 result:=jsonb_set(result,ARRAY['observations','2'],jsonb_build_object(
   'slot',3,'status',status,'sqlstate',error_code,'elapsed_ms',elapsed,'summary',summary));
 PERFORM set_config('selqiro.photo_summary_result',result::text,true);
END $observe$;
SELECT current_setting('selqiro.photo_summary_result')::jsonb AS result;
ROLLBACK;
