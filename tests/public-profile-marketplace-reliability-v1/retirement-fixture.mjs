/** Metadata-only fixture for the required, already-retired V1 authority surface.
 * These are deliberately empty tables and revoked no-op RPCs, not a copy of the
 * production message schema, user messages, Storage configuration or objects. */
export const retirementFences=[
 {relation:'public.messages',name:'legacy_browser_retired_v1',command:'ALL',using:'false',check:'false'},
 {relation:'public.conversations',name:'legacy_browser_retired_v1',command:'ALL',using:'false',check:'false'},
 {relation:'public.conversation_participants',name:'legacy_browser_retired_v1',command:'ALL',using:'false',check:'false'},
 {relation:'storage.objects',name:'legacy_messages_retired_v1',command:'ALL',using:"bucket_id<>'messages'",check:"bucket_id<>'messages'"},
 {relation:'storage.buckets',name:'legacy_messages_bucket_retired_v1',command:'ALL',using:"id<>ALL(ARRAY['messages'::text,'message-attachments-v2'::text])",check:"id<>ALL(ARRAY['messages'::text,'message-attachments-v2'::text])"},
 {relation:'storage.objects',name:'legacy_media_insert_retired_v1',command:'INSERT',check:"bucket_id<>ALL(ARRAY['listing-images'::text,'identity-media'::text])"},
 {relation:'storage.objects',name:'legacy_media_update_retired_v1',command:'UPDATE',using:"bucket_id<>ALL(ARRAY['listing-images'::text,'identity-media'::text])",check:"bucket_id<>ALL(ARRAY['listing-images'::text,'identity-media'::text])"},
 {relation:'storage.objects',name:'legacy_media_delete_retired_v1',command:'DELETE',using:"bucket_id<>ALL(ARRAY['listing-images'::text,'identity-media'::text])"},
 {relation:'storage.objects',name:'message_attachments_v2_server_only',command:'ALL',using:"bucket_id<>'message-attachments-v2'",check:"bucket_id<>'message-attachments-v2'"},
];
export const fenceSql=f=>`CREATE POLICY ${f.name} ON ${f.relation} AS RESTRICTIVE FOR ${f.command} TO anon,authenticated${f.using?' USING('+f.using+')':''}${f.check?' WITH CHECK('+f.check+')':''};`;
export async function setupRetirementMetadata(db) {
 await db.exec(`
 CREATE ROLE selqiro_listing_contact_writer_v1 NOLOGIN;
 CREATE SCHEMA storage;
 CREATE TABLE storage.objects(id uuid,bucket_id text);
 CREATE TABLE storage.buckets(id text);
 CREATE TABLE public.messages(id bigint);
 CREATE TABLE public.conversations(id bigint);
 CREATE TABLE public.conversation_participants(id bigint);
 ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
 ALTER TABLE storage.buckets ENABLE ROW LEVEL SECURITY;
 ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
 ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
 ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;
 REVOKE ALL ON storage.objects,storage.buckets,public.messages,public.conversations,public.conversation_participants FROM PUBLIC,anon,authenticated;
 ${retirementFences.map(fenceSql).join('\n')}
 CREATE FUNCTION public.archive_conversation_if_all_deleted(bigint) RETURNS void LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$ BEGIN RETURN;END $fn$;
 CREATE FUNCTION public.restore_conversation_for_participants(bigint) RETURNS void LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$ BEGIN RETURN;END $fn$;
 CREATE FUNCTION public.save_my_active_identity_profile(text,text,text,text,text,text) RETURNS void LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$ BEGIN RETURN;END $fn$;
 REVOKE ALL ON FUNCTION public.archive_conversation_if_all_deleted(bigint),public.restore_conversation_for_participants(bigint),public.save_my_active_identity_profile(text,text,text,text,text,text) FROM PUBLIC,anon,authenticated;
 `);
}
