-- Intentional shared presentation fix: all retained and new News readers use
-- the current public media projection. Managed removal/missing assets are NULL;
-- only the canonical helper may choose a valid unmanaged legacy fallback.
-- No media object, profile row, event, ordering key or publication time changes.
CREATE OR REPLACE FUNCTION profile_news_private.publisher(p_identity uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT jsonb_build_object('identityId',i.id,'slug',ip.slug,
  'displayName',coalesce(nullif(btrim(ip.display_name),''),nullif(btrim(i.display_name),''),'Selqiro'),
  'avatarUrl',profile_media_private.slot_url(i.id,'avatar'))
 FROM public.identities i JOIN public.identity_profiles ip ON ip.identity_id=i.id WHERE i.id=p_identity;
$fn$;
REVOKE ALL ON FUNCTION profile_news_private.publisher(uuid) FROM PUBLIC,anon,authenticated,service_role;
