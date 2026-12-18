-- Metadata only: retained authority and declared columns. No application rows.
WITH wanted(signature) AS (VALUES
 ('account_lifecycle_private.account_is_available(uuid)'),
 ('auth.role()'),
 ('auth.uid()'),
 ('discovery_private.admit()'),
 ('discovery_private.card(text, text)'),
 ('discovery_private.country_box(text, text)'),
 ('discovery_private.country_code(text)'),
 ('discovery_private.eligible(text, text, jsonb, uuid)'),
 ('discovery_private.filters(text, jsonb)'),
 ('discovery_private.metres(double precision)'),
 ('discovery_private.refresh(text, text)'),
 ('discovery_private.refresh_binding()'),
 ('discovery_private.refresh_source()'),
 ('discovery_private.search(text, text, uuid, jsonb, integer, jsonb)'),
 ('discovery_private.space_key(text, text)'),
 ('discovery_private.sphere_point(text, text, double precision, double precision)'),
 ('horse_publication_private.is_public(uuid)'),
 ('jobs_private.is_public(public.jobs)'),
 ('jobs_private.public_fields(public.jobs)'),
 ('jobs_private.visible_to_viewer(uuid)'),
 ('public.listing_actor_uid_hosted_v1()'),
 ('public.search_public_jobs_location_v1(text, uuid, jsonb, integer, jsonb)'),
 ('public.search_public_marketplace_location_v1(text, uuid, jsonb, integer, jsonb)'),
 ('public.search_public_services_location_v1(text, uuid, jsonb, integer, jsonb)'),
 ('service_publication_private.is_public(uuid)'),
 ('service_publication_private.public_fields(public.services)'),
 ('service_publication_private.visible_to_viewer(uuid)'),
 ('extensions.hmac(bytea,bytea,text)'),
 ('extensions.hmac(text,text,text)'),
 ('extensions.gen_random_bytes(integer)')
), required_columns(relation,name) AS (VALUES
 ('discovery_private.centers','country_code'),
 ('discovery_private.centers','id'),
 ('discovery_private.centers','location'),
 ('discovery_private.centers','location_hash'),
 ('discovery_private.countries','code'),
 ('discovery_private.offers','country_code'),
 ('discovery_private.offers','identity_id'),
 ('discovery_private.offers','kind'),
 ('discovery_private.offers','offer_id'),
 ('discovery_private.offers','point'),
 ('discovery_private.offers','precision'),
 ('discovery_private.offers','scope'),
 ('discovery_private.offers','sort_at'),
 ('public.admin_users','is_active'),
 ('public.admin_users','user_id'),
 ('public.profiles','active_identity_id'),
 ('public.profiles','id')
)
SELECT jsonb_build_object(
 'functions',(SELECT jsonb_agg(jsonb_build_object('signature',w.signature,'owner',pg_get_userbyid(p.proowner),
  'definition_sha256',CASE WHEN p.prokind='f' THEN encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex') END)
  ORDER BY w.signature COLLATE "C") FROM wanted w LEFT JOIN pg_proc p ON p.oid=to_regprocedure(w.signature)),
 'columns',(SELECT jsonb_agg(jsonb_build_object('relation',w.relation,'name',w.name,'type',format_type(a.atttypid,a.atttypmod))
  ORDER BY w.relation COLLATE "C",w.name COLLATE "C") FROM required_columns w LEFT JOIN pg_attribute a
  ON a.attrelid=to_regclass(w.relation) AND a.attname=w.name AND a.attnum>0 AND NOT a.attisdropped),
 'unexpected_overloads',(SELECT coalesce(jsonb_agg(n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')'
  ORDER BY n.nspname COLLATE "C",p.proname COLLATE "C",oidvectortypes(p.proargtypes) COLLATE "C"),'[]'::jsonb)
  FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE EXISTS(SELECT 1 FROM wanted w WHERE split_part(w.signature,'(',1)=n.nspname||'.'||p.proname)
   AND NOT EXISTS(SELECT 1 FROM wanted w WHERE p.oid=to_regprocedure(w.signature)))
) AS result;
