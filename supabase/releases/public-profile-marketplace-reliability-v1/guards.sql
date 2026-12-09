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
 SELECT * INTO p FROM pg_proc WHERE oid=to_regprocedure('__TARGET_SIGNATURE__');
 IF NOT FOUND OR pg_get_userbyid(p.proowner)<>'postgres' OR NOT p.prosecdef
  OR p.prokind<>'f' OR p.prorettype<>'jsonb'::regtype OR p.proretset
  OR (SELECT count(*) FROM pg_proc f WHERE f.pronamespace=p.pronamespace AND f.proname=p.proname)<>1 THEN
  RAISE EXCEPTION 'public_profile_reliability_function_shape'; END IF;
 definition_sha:=encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex');
 IF definition_sha NOT IN ('__BEFORE_DEFINITION__','__AFTER_DEFINITION__')
  OR encode(sha256(convert_to(p.prosrc,'UTF8')),'hex') NOT IN ('__BEFORE_BODY__','__AFTER_BODY__') THEN
  RAISE EXCEPTION 'public_profile_reliability_function_drift'; END IF;
 IF NOT has_function_privilege('anon',p.oid,'EXECUTE')
  OR NOT has_function_privilege('authenticated',p.oid,'EXECUTE')
  OR EXISTS(SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
   WHERE a.grantee=0 OR (a.grantee IN ('anon'::regrole,'authenticated'::regrole) AND a.is_grantable)) THEN
  RAISE EXCEPTION 'public_profile_reliability_public_contract_grants'; END IF;
 FOR r IN SELECT * FROM jsonb_to_recordset(__MEDIA_HELPERS__) AS x(signature text,definition_sha256 text) LOOP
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
