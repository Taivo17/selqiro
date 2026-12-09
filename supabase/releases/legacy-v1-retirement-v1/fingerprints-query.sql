-- Embedded catalog query contains metadata-only SQL. Exact raw catalog is bound before write.
-- Authority normalizes only the explicitly allowed changes and remains stable.
WITH raw AS (__CATALOG__), normalized AS (
 SELECT result, result || jsonb_build_object(
  'relations',(SELECT jsonb_agg(v || jsonb_build_object(
   'acl',CASE WHEN v->>'name' IN ('public.messages','public.conversations','public.conversation_participants') THEN
    (SELECT coalesce(jsonb_agg(a ORDER BY ord),'[]'::jsonb) FROM jsonb_array_elements(v->'acl') WITH ORDINALITY t(a,ord) WHERE a->>'grantee' NOT IN ('PUBLIC','anon','authenticated')) ELSE v->'acl' END,
   'columns',CASE WHEN v->>'name' IN ('public.messages','public.conversations','public.conversation_participants') THEN
    (SELECT jsonb_agg(c || jsonb_build_object('acl',(SELECT coalesce(jsonb_agg(a ORDER BY ord),'[]'::jsonb) FROM jsonb_array_elements(c->'acl') WITH ORDINALITY t(a,ord) WHERE a->>'grantee' NOT IN ('PUBLIC','anon','authenticated'))) ORDER BY (c->>'number')::integer) FROM jsonb_array_elements(v->'columns') c) ELSE v->'columns' END,
   'policies',(SELECT coalesce(jsonb_agg(p ORDER BY p->>'name'),'[]'::jsonb) FROM jsonb_array_elements(v->'policies') p WHERE NOT (
    (v->>'name' IN ('public.messages','public.conversations','public.conversation_participants') AND p->>'name'='legacy_browser_retired_v1') OR
    (v->>'name'='storage.objects' AND p->>'name' IN ('legacy_messages_retired_v1','legacy_media_insert_retired_v1','legacy_media_update_retired_v1','legacy_media_delete_retired_v1')) OR
    (v->>'name'='storage.buckets' AND p->>'name'='legacy_messages_bucket_retired_v1')
   ))) ORDER BY v->>'name') FROM jsonb_array_elements(result->'relations') v),
  'functions',(SELECT jsonb_agg(CASE WHEN replace(v->>'signature',' ','') IN ('public.archive_conversation_if_all_deleted(bigint)','public.restore_conversation_for_participants(bigint)') THEN
   (v-ARRAY['anon_execute','authenticated_execute','service_execute','writer_execute']) || jsonb_build_object('acl',(SELECT coalesce(jsonb_agg(a ORDER BY ord),'[]'::jsonb) FROM jsonb_array_elements(v->'acl') WITH ORDINALITY t(a,ord) WHERE a->>'grantee' NOT IN ('PUBLIC','anon','authenticated')))
   ELSE v END ORDER BY v->>'signature') FROM jsonb_array_elements(result->'functions') v)
 ) authority FROM raw
)
SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') target_fingerprint,
 encode(sha256(convert_to(authority::text,'UTF8')),'hex') authority_fingerprint FROM normalized;
