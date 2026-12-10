-- supabase/migrations/20260722173530_baseline_20260722.sql
create policy "Participants can upload message images"
  on "storage"."objects"
  as permissive
  for insert
  to authenticated
with check (((bucket_id = 'messages'::text) AND (EXISTS ( SELECT 1
   FROM public.conversation_participants cp
  WHERE ((cp.conversation_id = (split_part(objects.name, '/'::text, 1))::bigint) AND (cp.user_id = auth.uid()))))));

-- supabase/migrations/20260722173530_baseline_20260722.sql
create policy "Participants can view message images"
  on "storage"."objects"
  as permissive
  for select
  to authenticated
using (((bucket_id = 'messages'::text) AND (EXISTS ( SELECT 1
   FROM public.conversation_participants cp
  WHERE ((cp.conversation_id = (split_part(objects.name, '/'::text, 1))::bigint) AND (cp.user_id = auth.uid()))))));
