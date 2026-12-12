CREATE FUNCTION public.begin_my_profile_announcement_photo_v1(p_expected_user_id uuid,p_expected_identity_id uuid,
 p_announcement_id uuid,p_expected_revision uuid,p_asset_id uuid,p_source_sha256 text,p_source_bytes integer)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE p profile_announcements_private.posts%ROWTYPE; a profile_announcements_private.assets%ROWTYPE;
BEGIN
 PERFORM profile_announcements_private.require_actor(p_expected_user_id,p_expected_identity_id);
 IF NOT profile_announcements_private.valid_id(p_announcement_id) OR NOT profile_announcements_private.valid_id(p_expected_revision)
  OR NOT profile_announcements_private.valid_id(p_asset_id) OR p_source_sha256 IS NULL OR p_source_sha256!~'^[0-9a-f]{64}$'
  OR p_source_bytes IS NULL OR p_source_bytes NOT BETWEEN 1 AND 2097152 THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO p FROM profile_announcements_private.posts WHERE id=p_announcement_id FOR UPDATE;
 IF NOT FOUND OR p.user_id IS DISTINCT FROM p_expected_user_id OR p.identity_id IS DISTINCT FROM p_expected_identity_id OR p.state='removed' THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_UNAVAILABLE' USING ERRCODE='42501'; END IF;
 IF p.revision IS DISTINCT FROM p_expected_revision THEN RAISE EXCEPTION 'ANNOUNCEMENT_REVISION_CONFLICT' USING ERRCODE='40001'; END IF;
 SELECT * INTO a FROM profile_announcements_private.assets WHERE id=p_asset_id FOR UPDATE;
 IF FOUND THEN
  IF a.announcement_id IS DISTINCT FROM p.id OR a.user_id IS DISTINCT FROM p_expected_user_id OR a.identity_id IS DISTINCT FROM p_expected_identity_id
   OR a.source_sha256 IS DISTINCT FROM p_source_sha256 OR a.source_bytes IS DISTINCT FROM p_source_bytes OR a.status='retired' THEN
   RAISE EXCEPTION 'ANNOUNCEMENT_ASSET_CONFLICT' USING ERRCODE='42501'; END IF;
 ELSE
  IF (SELECT count(*) FROM (SELECT 1 FROM profile_announcements_private.assets WHERE announcement_id=p.id AND status<>'retired' LIMIT 20) bound)>=20
   OR (SELECT count(*) FROM (SELECT 1 FROM profile_announcements_private.assets WHERE user_id=p_expected_user_id AND attached_at IS NULL AND status<>'retired' LIMIT 200) bound)>=200 THEN
   RAISE EXCEPTION 'ANNOUNCEMENT_PHOTO_LIMIT' USING ERRCODE='54000'; END IF;
  INSERT INTO profile_announcements_private.assets(id,announcement_id,user_id,identity_id,object_path,source_sha256,source_bytes,status,created_at)
   VALUES(p_asset_id,p.id,p_expected_user_id,p_expected_identity_id,
    'announcements-v1/'||p_expected_identity_id::text||'/'||p_asset_id::text||'.webp',p_source_sha256,p_source_bytes,'reserved',clock_timestamp()) RETURNING * INTO a;
 END IF;
 RETURN profile_announcements_private.asset_json(a);
END;
$fn$;
CREATE FUNCTION public.get_my_profile_announcement_photo_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_announcement_id uuid,p_asset_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE a profile_announcements_private.assets%ROWTYPE;
BEGIN
 PERFORM profile_announcements_private.require_actor(p_expected_user_id,p_expected_identity_id);
 IF NOT profile_announcements_private.valid_id(p_announcement_id) OR NOT profile_announcements_private.valid_id(p_asset_id) THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT a0.* INTO a FROM profile_announcements_private.assets a0 JOIN profile_announcements_private.posts p ON p.id=a0.announcement_id
 WHERE a0.id=p_asset_id AND p.id=p_announcement_id AND p.user_id=p_expected_user_id AND p.identity_id=p_expected_identity_id AND p.state<>'removed'
  AND a0.user_id=p_expected_user_id AND a0.identity_id=p_expected_identity_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'ANNOUNCEMENT_UNAVAILABLE' USING ERRCODE='42501'; END IF;
 RETURN profile_announcements_private.asset_json(a);
END;
$fn$;
CREATE FUNCTION public.prepare_profile_announcement_photo_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_announcement_id uuid,p_asset_id uuid,
 p_source_sha256 text,p_source_bytes integer,p_sha256 text,p_bytes integer,p_width integer,p_height integer,p_write_token uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE p profile_announcements_private.posts%ROWTYPE; a profile_announcements_private.assets%ROWTYPE; allowed_value boolean:=false; now_value timestamptz;
BEGIN
 PERFORM profile_announcements_private.require_service();
 IF NOT profile_announcements_private.valid_id(p_expected_user_id) OR NOT profile_announcements_private.valid_id(p_expected_identity_id)
  OR NOT profile_announcements_private.valid_id(p_announcement_id) OR NOT profile_announcements_private.valid_id(p_asset_id)
  OR NOT profile_announcements_private.valid_id(p_write_token) OR p_source_sha256 IS NULL OR p_source_sha256!~'^[0-9a-f]{64}$'
  OR p_source_bytes IS NULL OR p_source_bytes NOT BETWEEN 1 AND 2097152 OR p_sha256 IS NULL OR p_sha256!~'^[0-9a-f]{64}$'
  OR p_bytes IS NULL OR p_bytes NOT BETWEEN 1 AND 4194304 OR p_width IS NULL OR p_width NOT BETWEEN 1 AND 2048
  OR p_height IS NULL OR p_height NOT BETWEEN 1 AND 2048 THEN RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 PERFORM profile_location_private.lock_owner(p_expected_user_id,p_expected_identity_id);
 SELECT * INTO p FROM profile_announcements_private.posts WHERE id=p_announcement_id FOR UPDATE;
 IF NOT FOUND OR p.user_id IS DISTINCT FROM p_expected_user_id OR p.identity_id IS DISTINCT FROM p_expected_identity_id OR p.state='removed' THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_UNAVAILABLE' USING ERRCODE='42501'; END IF;
 SELECT * INTO a FROM profile_announcements_private.assets WHERE id=p_asset_id FOR UPDATE;
 IF NOT FOUND OR a.announcement_id IS DISTINCT FROM p_announcement_id OR a.user_id IS DISTINCT FROM p_expected_user_id
  OR a.identity_id IS DISTINCT FROM p_expected_identity_id OR a.source_sha256 IS DISTINCT FROM p_source_sha256
  OR a.source_bytes IS DISTINCT FROM p_source_bytes OR a.status='retired' THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_ASSET_CONFLICT' USING ERRCODE='42501'; END IF;
 IF a.status='reserved' THEN
  now_value:=clock_timestamp();
  UPDATE profile_announcements_private.assets SET status='writing',sha256=p_sha256,bytes=p_bytes,width=p_width,height=p_height,
   write_token=p_write_token,write_started_at=now_value,write_deadline=now_value+interval '2 minutes' WHERE id=a.id RETURNING * INTO a;
  allowed_value:=true;
 ELSIF a.sha256 IS DISTINCT FROM p_sha256 OR a.bytes IS DISTINCT FROM p_bytes OR a.width IS DISTINCT FROM p_width OR a.height IS DISTINCT FROM p_height THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_ASSET_CONFLICT' USING ERRCODE='42501'; END IF;
 -- A reservation permits one dispatch only. A timeout/retry can read and
 -- reconcile immutable bytes; it never creates another grant to overwrite.
 RETURN profile_announcements_private.asset_json(a)||jsonb_build_object('writeAllowed',allowed_value);
END;
$fn$;
CREATE FUNCTION public.finish_profile_announcement_photo_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_announcement_id uuid,p_asset_id uuid,
 p_sha256 text,p_bytes integer,p_width integer,p_height integer)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE p profile_announcements_private.posts%ROWTYPE; a profile_announcements_private.assets%ROWTYPE;
BEGIN
 PERFORM profile_announcements_private.require_service();
 PERFORM profile_location_private.lock_owner(p_expected_user_id,p_expected_identity_id);
 SELECT * INTO p FROM profile_announcements_private.posts WHERE id=p_announcement_id FOR UPDATE;
 IF NOT FOUND OR p.user_id IS DISTINCT FROM p_expected_user_id OR p.identity_id IS DISTINCT FROM p_expected_identity_id OR p.state='removed' THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_UNAVAILABLE' USING ERRCODE='42501'; END IF;
 SELECT * INTO a FROM profile_announcements_private.assets WHERE id=p_asset_id FOR UPDATE;
 IF NOT FOUND OR a.announcement_id IS DISTINCT FROM p_announcement_id OR a.user_id IS DISTINCT FROM p_expected_user_id
  OR a.identity_id IS DISTINCT FROM p_expected_identity_id OR a.status NOT IN ('writing','ready')
  OR a.sha256 IS DISTINCT FROM p_sha256 OR a.bytes IS DISTINCT FROM p_bytes OR a.width IS DISTINCT FROM p_width OR a.height IS DISTINCT FROM p_height THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_ASSET_CONFLICT' USING ERRCODE='42501'; END IF;
 IF a.status='writing' THEN
  UPDATE profile_announcements_private.assets SET status='ready',ready_at=clock_timestamp() WHERE id=a.id RETURNING * INTO a;
 END IF;
 RETURN profile_announcements_private.asset_json(a);
END;
$fn$;
CREATE FUNCTION public.get_my_profile_announcement_media_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_announcement_id uuid,p_asset_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE a profile_announcements_private.assets%ROWTYPE;
BEGIN
 PERFORM profile_announcements_private.require_actor(p_expected_user_id,p_expected_identity_id);
 SELECT a0.* INTO a FROM profile_announcements_private.assets a0 JOIN profile_announcements_private.posts p ON p.id=a0.announcement_id
 WHERE a0.id=p_asset_id AND p.id=p_announcement_id AND p.user_id=p_expected_user_id AND p.identity_id=p_expected_identity_id AND p.state<>'removed'
  AND a0.user_id=p_expected_user_id AND a0.identity_id=p_expected_identity_id AND a0.status='ready';
 RETURN CASE WHEN a.id IS NULL THEN NULL ELSE profile_announcements_private.media_json(a) END;
END;
$fn$;
CREATE FUNCTION public.get_public_profile_announcement_media_v1(p_announcement_id uuid,p_asset_id uuid,p_viewer_user_id uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE a profile_announcements_private.assets%ROWTYPE;
BEGIN
 PERFORM profile_announcements_private.require_service();
 IF NOT profile_announcements_private.valid_id(p_announcement_id) OR NOT profile_announcements_private.valid_id(p_asset_id)
  OR (p_viewer_user_id IS NOT NULL AND NOT profile_announcements_private.valid_id(p_viewer_user_id)) THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT a0.* INTO a FROM profile_announcements_private.assets a0 JOIN profile_announcements_private.posts p ON p.id=a0.announcement_id
 WHERE p.id=p_announcement_id AND p.state='published' AND a0.id=p_asset_id AND a0.id=ANY(p.asset_ids) AND a0.status='ready'
  AND a0.identity_id=p.identity_id AND a0.user_id=p.user_id AND p.user_id=profile_announcements_private.public_owner(p.identity_id,p_viewer_user_id);
 RETURN CASE WHEN a.id IS NULL THEN NULL ELSE profile_announcements_private.media_json(a) END;
END;
$fn$;
REVOKE ALL ON FUNCTION public.begin_my_profile_announcement_photo_v1(uuid,uuid,uuid,uuid,uuid,text,integer),
 public.get_my_profile_announcement_photo_v1(uuid,uuid,uuid,uuid),
 public.prepare_profile_announcement_photo_v1(uuid,uuid,uuid,uuid,text,integer,text,integer,integer,integer,uuid),
 public.finish_profile_announcement_photo_v1(uuid,uuid,uuid,uuid,text,integer,integer,integer),
 public.get_my_profile_announcement_media_v1(uuid,uuid,uuid,uuid),public.get_public_profile_announcement_media_v1(uuid,uuid,uuid)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.begin_my_profile_announcement_photo_v1(uuid,uuid,uuid,uuid,uuid,text,integer),
 public.get_my_profile_announcement_photo_v1(uuid,uuid,uuid,uuid),public.get_my_profile_announcement_media_v1(uuid,uuid,uuid,uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.prepare_profile_announcement_photo_v1(uuid,uuid,uuid,uuid,text,integer,text,integer,integer,integer,uuid),
 public.finish_profile_announcement_photo_v1(uuid,uuid,uuid,uuid,text,integer,integer,integer),
 public.get_public_profile_announcement_media_v1(uuid,uuid,uuid) TO service_role;
