CREATE FUNCTION profile_announcements_private.valid_id(p_id uuid) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 SELECT p_id IS NOT NULL AND p_id::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$';
$fn$;
CREATE FUNCTION profile_announcements_private.require_actor(p_user uuid,p_identity uuid) RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
BEGIN
 IF auth.role() IS DISTINCT FROM 'authenticated' OR auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_user THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_AUTH_CHANGED' USING ERRCODE='42501'; END IF;
 IF NOT profile_announcements_private.valid_id(p_user) OR NOT profile_announcements_private.valid_id(p_identity) THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 PERFORM profile_location_private.lock_owner(p_user,p_identity);
END;
$fn$;
CREATE FUNCTION profile_announcements_private.require_service() RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' OR current_setting('role',true) IS DISTINCT FROM 'service_role' THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_SERVICE_REQUIRED' USING ERRCODE='42501'; END IF;
END;
$fn$;
CREATE FUNCTION profile_announcements_private.public_owner(p_identity uuid,p_viewer uuid) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 WITH target AS (
  SELECT CASE WHEN i.type='private' THEN i.user_id ELSE b.owner_user_id END owner_id
  FROM public.identities i LEFT JOIN public.business_accounts b ON b.id=i.business_account_id
  WHERE i.id=p_identity AND i.status='active'
   AND ((i.type='private' AND i.user_id IS NOT NULL AND i.business_account_id IS NULL)
    OR (i.type='business' AND b.status='active' AND b.owner_user_id IS NOT NULL))
   AND EXISTS(SELECT 1 FROM public.identity_profiles p WHERE p.identity_id=i.id)
 ) SELECT owner_id FROM target t
 WHERE account_lifecycle_private.account_is_available(t.owner_id)
  AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE p_viewer IS NOT NULL AND
   ((b.blocker_id=p_viewer AND b.blocked_id=t.owner_id) OR (b.blocked_id=p_viewer AND b.blocker_id=t.owner_id)));
$fn$;
CREATE FUNCTION profile_announcements_private.check_cursor(p_cursor jsonb,p_limit integer) RETURNS void
LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $fn$
DECLARE at_value timestamptz; id_value uuid;
BEGIN
 IF p_limit IS NULL OR p_limit<1 OR p_limit>10 THEN RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 IF p_cursor IS NULL THEN RETURN; END IF;
 IF jsonb_typeof(p_cursor) IS DISTINCT FROM 'object' OR (SELECT count(*) FROM jsonb_object_keys(p_cursor))<>2
  OR jsonb_typeof(p_cursor->'at') IS DISTINCT FROM 'string' OR jsonb_typeof(p_cursor->'id') IS DISTINCT FROM 'string'
  OR char_length(p_cursor->>'at')>40 OR (p_cursor->>'at')!~'^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?(Z|[+-]\d{2}:\d{2})$' THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 BEGIN at_value:=(p_cursor->>'at')::timestamptz; id_value:=(p_cursor->>'id')::uuid;
 EXCEPTION WHEN OTHERS THEN RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END;
 IF NOT isfinite(at_value) OR NOT profile_announcements_private.valid_id(id_value) THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
END;
$fn$;
CREATE FUNCTION profile_announcements_private.post_json(p_post profile_announcements_private.posts,p_owner boolean) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT jsonb_build_object('id',p_post.id,'identityId',p_post.identity_id,'text',p_post.text,
  'firstPublishedAt',p_post.first_published_at,'updatedAt',p_post.updated_at,
  'photos',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',a.id,'width',a.width,'height',a.height) ORDER BY chosen.position),'[]'::jsonb)
   FROM unnest(p_post.asset_ids) WITH ORDINALITY chosen(id,position)
   JOIN profile_announcements_private.assets a ON a.id=chosen.id AND a.announcement_id=p_post.id
    AND a.identity_id=p_post.identity_id AND a.user_id=p_post.user_id AND a.status='ready'))
  || CASE WHEN p_owner THEN jsonb_build_object('userId',p_post.user_id,'revision',p_post.revision,'state',p_post.state) ELSE '{}'::jsonb END;
$fn$;
CREATE FUNCTION profile_announcements_private.asset_json(p_asset profile_announcements_private.assets) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT jsonb_build_object('announcementId',p_asset.announcement_id,'assetId',p_asset.id,
  'userId',p_asset.user_id,'identityId',p_asset.identity_id,'objectPath',p_asset.object_path,'status',p_asset.status,
  'sourceSha256',p_asset.source_sha256,'sourceBytes',p_asset.source_bytes,'sha256',p_asset.sha256,
  'bytes',p_asset.bytes,'width',p_asset.width,'height',p_asset.height);
$fn$;
CREATE FUNCTION profile_announcements_private.media_json(p_asset profile_announcements_private.assets) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT jsonb_build_object('announcementId',p_asset.announcement_id,'assetId',p_asset.id,'identityId',p_asset.identity_id,
  'objectPath',p_asset.object_path,'sha256',p_asset.sha256,'bytes',p_asset.bytes,'width',p_asset.width,'height',p_asset.height);
$fn$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA profile_announcements_private FROM PUBLIC,anon,authenticated,service_role;
