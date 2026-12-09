-- Catalog/ACL changes only. Bucket privacy is prepared through the Storage API. No application row or Storage object deletion.
DO $change$
DECLARE r record; a record; cols text;
BEGIN
 IF EXISTS(SELECT 1 FROM pg_policy WHERE polrelid='public.messages'::regclass AND polname='legacy_browser_retired_v1') THEN
  -- The complete installation is verified below. Never repair partial drift.
  RETURN;
 END IF;
 FOR r IN SELECT unnest(ARRAY['public.messages','public.conversations','public.conversation_participants']) name LOOP
  EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE %s FROM PUBLIC,anon,authenticated',r.name);
  -- Table revocation alone does not remove column-level grants.
  SELECT string_agg(quote_ident(attname),',' ORDER BY attnum) INTO cols FROM pg_attribute
   WHERE attrelid=r.name::regclass AND attnum>0 AND NOT attisdropped;
  EXECUTE format('REVOKE SELECT (%1$s), INSERT (%1$s), UPDATE (%1$s), REFERENCES (%1$s) ON TABLE %2$s FROM PUBLIC,anon,authenticated',cols,r.name);
  EXECUTE format('CREATE POLICY legacy_browser_retired_v1 ON %s AS RESTRICTIVE FOR ALL TO anon,authenticated USING(false) WITH CHECK(false)',r.name);
 END LOOP;
 CREATE POLICY legacy_messages_retired_v1 ON storage.objects AS RESTRICTIVE FOR ALL TO anon,authenticated
  USING(bucket_id <> 'messages') WITH CHECK(bucket_id <> 'messages');
 CREATE POLICY legacy_messages_bucket_retired_v1 ON storage.buckets AS RESTRICTIVE FOR ALL TO anon,authenticated
  USING(id <> ALL(ARRAY['messages','message-attachments-v2'])) WITH CHECK(id <> ALL(ARRAY['messages','message-attachments-v2']));
 CREATE POLICY legacy_media_insert_retired_v1 ON storage.objects AS RESTRICTIVE FOR INSERT TO anon,authenticated
  WITH CHECK(bucket_id <> ALL(ARRAY['listing-images','identity-media']));
 CREATE POLICY legacy_media_update_retired_v1 ON storage.objects AS RESTRICTIVE FOR UPDATE TO anon,authenticated
  USING(bucket_id <> ALL(ARRAY['listing-images','identity-media'])) WITH CHECK(bucket_id <> ALL(ARRAY['listing-images','identity-media']));
 CREATE POLICY legacy_media_delete_retired_v1 ON storage.objects AS RESTRICTIVE FOR DELETE TO anon,authenticated
  USING(bucket_id <> ALL(ARRAY['listing-images','identity-media']));
 REVOKE ALL ON FUNCTION public.archive_conversation_if_all_deleted(bigint),public.restore_conversation_for_participants(bigint) FROM PUBLIC,anon,authenticated;
END $change$;
