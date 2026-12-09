DO $installed$
DECLARE r record; role_name text;
BEGIN
 IF (SELECT count(*) FROM pg_policy WHERE
  (polrelid IN ('public.messages'::regclass,'public.conversations'::regclass,'public.conversation_participants'::regclass) AND polname='legacy_browser_retired_v1') OR
  (polrelid='storage.objects'::regclass AND polname IN ('legacy_messages_retired_v1','legacy_media_insert_retired_v1','legacy_media_update_retired_v1','legacy_media_delete_retired_v1')) OR
  (polrelid='storage.buckets'::regclass AND polname='legacy_messages_bucket_retired_v1')) <> 8
 OR NOT EXISTS(SELECT 1 FROM storage.buckets WHERE id='messages' AND public=false) THEN
  RAISE EXCEPTION 'legacy_retirement_not_installed'; END IF;
 FOREACH role_name IN ARRAY ARRAY['anon','authenticated'] LOOP
  FOR r IN SELECT unnest(ARRAY['public.messages','public.conversations','public.conversation_participants']) name LOOP
   IF has_table_privilege(role_name,r.name,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
    OR has_any_column_privilege(role_name,r.name,'SELECT,INSERT,UPDATE,REFERENCES') THEN
    RAISE EXCEPTION 'legacy_retirement_direct_privilege_remains: %.%',role_name,r.name; END IF;
  END LOOP;
  IF has_function_privilege(role_name,'public.archive_conversation_if_all_deleted(bigint)','EXECUTE')
   OR has_function_privilege(role_name,'public.restore_conversation_for_participants(bigint)','EXECUTE') THEN
   RAISE EXCEPTION 'legacy_retirement_legacy_rpc_exposed'; END IF;
 END LOOP;
END $installed$;
