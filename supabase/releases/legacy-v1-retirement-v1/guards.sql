-- Shared, read-only catalog assertions. Generated wrappers supply pinned JSON.
DO $guard$
DECLARE r record; p record; relation regclass; roles oid[];
BEGIN
 IF current_user <> 'postgres' OR current_setting('server_version_num')::integer < 170000 THEN
  RAISE EXCEPTION 'legacy_retirement_execution_context'; END IF;
 IF (SELECT count(*) FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role','selqiro_listing_contact_writer_v1')) <> 4
 OR EXISTS(SELECT 1 FROM pg_roles WHERE rolname IN ('anon','authenticated') AND (rolsuper OR rolbypassrls OR rolcreaterole))
 OR EXISTS(SELECT 1 FROM pg_roles WHERE rolname='selqiro_listing_contact_writer_v1' AND (rolcanlogin OR rolsuper OR rolbypassrls))
 OR NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='service_role' AND rolbypassrls) THEN
  RAISE EXCEPTION 'legacy_retirement_role_shape'; END IF;
 FOR r IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon','authenticated') LOOP
  IF pg_has_role(r.rolname,'selqiro_listing_contact_writer_v1','MEMBER')
   OR pg_has_role('selqiro_listing_contact_writer_v1',r.rolname,'MEMBER')
   OR pg_has_role(r.rolname,'postgres','MEMBER') OR pg_has_role(r.rolname,'service_role','MEMBER') THEN
   RAISE EXCEPTION 'legacy_retirement_role_membership'; END IF;
 END LOOP;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='selqiro_listing_final_writer_v1' AND
  (rolcanlogin OR rolsuper OR rolbypassrls OR pg_has_role(oid,'anon','MEMBER') OR pg_has_role(oid,'authenticated','MEMBER')
   OR pg_has_role('anon',oid,'MEMBER') OR pg_has_role('authenticated',oid,'MEMBER'))) THEN
  RAISE EXCEPTION 'legacy_retirement_final_writer_role_shape'; END IF;
 FOR r IN SELECT unnest(ARRAY['public.messages','public.conversations','public.conversation_participants','storage.objects','storage.buckets']) name LOOP
  relation := to_regclass(r.name);
  IF relation IS NULL OR NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=relation AND relkind='r' AND relrowsecurity) THEN
   RAISE EXCEPTION 'legacy_retirement_relation_shape: %',r.name; END IF;
  IF r.name LIKE 'public.%' AND NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=relation AND relowner='postgres'::regrole AND NOT relforcerowsecurity) THEN
   RAISE EXCEPTION 'legacy_retirement_relation_owner: %',r.name; END IF;
  IF EXISTS(SELECT 1 FROM pg_class c WHERE c.oid=relation AND (pg_has_role('anon',c.relowner,'MEMBER') OR pg_has_role('authenticated',c.relowner,'MEMBER'))) THEN
   RAISE EXCEPTION 'legacy_retirement_browser_table_owner: %',r.name; END IF;
 END LOOP;
 IF (SELECT count(*) FROM storage.buckets WHERE id IN ('messages','message-attachments-v2','identity-media','listing-images')) <> 4
 OR NOT EXISTS(SELECT 1 FROM storage.buckets WHERE id='message-attachments-v2' AND public=false
  AND file_size_limit=2000000 AND allowed_mime_types=ARRAY['image/webp']::text[])
 OR NOT EXISTS(SELECT 1 FROM storage.buckets WHERE id='messages' AND public=false)
 OR NOT EXISTS(SELECT 1 FROM storage.buckets WHERE id='identity-media' AND public=true) THEN
  RAISE EXCEPTION 'legacy_retirement_bucket_contract'; END IF;
 FOR r IN SELECT * FROM jsonb_to_recordset(__MANAGED__) AS x(signature text,owner text,definer boolean,body_sha256 text,config jsonb,definition_sha256 text) LOOP
  SELECT * INTO p FROM pg_proc WHERE oid=to_regprocedure(r.signature);
  IF NOT FOUND OR pg_get_userbyid(p.proowner) <> r.owner OR p.prosecdef IS DISTINCT FROM true
   OR encode(sha256(convert_to(p.prosrc,'UTF8')),'hex') <> r.body_sha256
   OR coalesce(to_jsonb(p.proconfig),'null'::jsonb) IS DISTINCT FROM coalesce(r.config,'null'::jsonb)
   OR (r.definition_sha256 IS NOT NULL AND encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex') <> r.definition_sha256)
   OR NOT has_function_privilege('authenticated',p.oid,'EXECUTE') OR has_function_privilege('anon',p.oid,'EXECUTE') THEN
   RAISE EXCEPTION 'legacy_retirement_managed_function_drift: %',r.signature; END IF;
 END LOOP;
 FOR r IN SELECT * FROM jsonb_to_recordset(__RETIRED__) AS x(signature text,owner text,definer boolean,body_sha256 text,config jsonb) LOOP
  SELECT * INTO p FROM pg_proc WHERE oid=to_regprocedure(r.signature);
  IF NOT FOUND OR pg_get_userbyid(p.proowner) <> r.owner OR p.prosecdef IS DISTINCT FROM true
   OR encode(sha256(convert_to(p.prosrc,'UTF8')),'hex') <> r.body_sha256
   OR to_jsonb(p.proconfig) IS DISTINCT FROM r.config THEN
   RAISE EXCEPTION 'legacy_retirement_legacy_function_drift: %',r.signature; END IF;
 END LOOP;
 -- This earlier profile write path is already retired; never reopen it here.
 IF to_regprocedure('public.save_my_active_identity_profile(text,text,text,text,text,text)') IS NULL
 OR has_function_privilege('anon','public.save_my_active_identity_profile(text,text,text,text,text,text)','EXECUTE')
 OR has_function_privilege('authenticated','public.save_my_active_identity_profile(text,text,text,text,text,text)','EXECUTE') THEN
  RAISE EXCEPTION 'legacy_retirement_old_profile_exposure'; END IF;
 -- Managed SECURITY DEFINER ownership must stay independent of browser roles.
 FOR r IN SELECT unnest(ARRAY['public.messages','public.conversations','public.conversation_participants']) name LOOP
  IF NOT has_table_privilege('selqiro_listing_contact_writer_v1',r.name,'SELECT')
   OR NOT has_table_privilege('selqiro_listing_contact_writer_v1',r.name,'INSERT') THEN
   RAISE EXCEPTION 'legacy_retirement_managed_table_privilege: %',r.name; END IF;
 END LOOP;
 IF NOT has_column_privilege('selqiro_listing_contact_writer_v1','public.conversation_participants','last_read_at','UPDATE')
  OR NOT has_column_privilege('selqiro_listing_contact_writer_v1','public.conversation_participants','deleted_at','UPDATE')
  OR NOT has_column_privilege('selqiro_listing_contact_writer_v1','public.conversation_participants','custom_title','UPDATE') THEN
  RAISE EXCEPTION 'legacy_retirement_managed_participant_privilege'; END IF;
 SELECT array_agg(oid ORDER BY oid) INTO roles FROM pg_roles WHERE rolname IN ('anon','authenticated');
 IF NOT EXISTS(SELECT 1 FROM pg_policy WHERE polrelid='storage.objects'::regclass
  AND polname='message_attachments_v2_server_only' AND NOT polpermissive AND polcmd='*' AND polroles=roles
  AND pg_get_expr(polqual,polrelid)='(bucket_id <> ''message-attachments-v2''::text)'
  AND pg_get_expr(polwithcheck,polrelid)='(bucket_id <> ''message-attachments-v2''::text)') THEN
  RAISE EXCEPTION 'legacy_retirement_v2_private_media_fence_missing'; END IF;
 FOR r IN SELECT * FROM (VALUES
  ('public.messages','legacy_browser_retired_v1','*','false','false'),
  ('public.conversations','legacy_browser_retired_v1','*','false','false'),
  ('public.conversation_participants','legacy_browser_retired_v1','*','false','false'),
  ('storage.objects','legacy_messages_retired_v1','*','(bucket_id <> ''messages''::text)','(bucket_id <> ''messages''::text)'),
  ('storage.buckets','legacy_messages_bucket_retired_v1','*','(id <> ALL (ARRAY[''messages''::text, ''message-attachments-v2''::text]))','(id <> ALL (ARRAY[''messages''::text, ''message-attachments-v2''::text]))'),
  ('storage.objects','legacy_media_insert_retired_v1','a',NULL,'(bucket_id <> ALL (ARRAY[''listing-images''::text, ''identity-media''::text]))'),
  ('storage.objects','legacy_media_update_retired_v1','w','(bucket_id <> ALL (ARRAY[''listing-images''::text, ''identity-media''::text]))','(bucket_id <> ALL (ARRAY[''listing-images''::text, ''identity-media''::text]))'),
  ('storage.objects','legacy_media_delete_retired_v1','d','(bucket_id <> ALL (ARRAY[''listing-images''::text, ''identity-media''::text]))',NULL)
 ) x(rel,name,command,using_expr,check_expr) LOOP
  SELECT * INTO p FROM pg_policy WHERE polrelid=to_regclass(r.rel) AND polname=r.name;
  IF FOUND AND (p.polpermissive OR p.polcmd::text <> r.command OR p.polroles <> roles
   OR pg_get_expr(p.polqual,p.polrelid) IS DISTINCT FROM r.using_expr
   OR pg_get_expr(p.polwithcheck,p.polrelid) IS DISTINCT FROM r.check_expr) THEN
   RAISE EXCEPTION 'legacy_retirement_policy_collision: %.%',r.rel,r.name; END IF;
 END LOOP;
 IF (SELECT count(*) FROM pg_policy WHERE
  (polrelid IN ('public.messages'::regclass,'public.conversations'::regclass,'public.conversation_participants'::regclass) AND polname='legacy_browser_retired_v1') OR
  (polrelid='storage.objects'::regclass AND polname IN ('legacy_messages_retired_v1','legacy_media_insert_retired_v1','legacy_media_update_retired_v1','legacy_media_delete_retired_v1')) OR
  (polrelid='storage.buckets'::regclass AND polname='legacy_messages_bucket_retired_v1')) NOT IN (0,8) THEN
  RAISE EXCEPTION 'legacy_retirement_partial_install'; END IF;
END $guard$;
