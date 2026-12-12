CREATE FUNCTION public.get_my_profile_announcement_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_announcement_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE p profile_announcements_private.posts%ROWTYPE;
BEGIN
 PERFORM profile_announcements_private.require_actor(p_expected_user_id,p_expected_identity_id);
 IF NOT profile_announcements_private.valid_id(p_announcement_id) THEN RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO p FROM profile_announcements_private.posts WHERE id=p_announcement_id AND user_id=p_expected_user_id AND identity_id=p_expected_identity_id;
 RETURN jsonb_build_object('userId',p_expected_user_id,'identityId',p_expected_identity_id,
  'post',CASE WHEN p.id IS NULL THEN NULL ELSE profile_announcements_private.post_json(p,true) END);
END;
$fn$;
CREATE FUNCTION public.get_my_profile_announcements_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_cursor jsonb DEFAULT NULL,p_limit integer DEFAULT 10)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE items_value jsonb; next_value jsonb;
BEGIN
 PERFORM profile_announcements_private.require_actor(p_expected_user_id,p_expected_identity_id);
 PERFORM profile_announcements_private.check_cursor(p_cursor,p_limit);
 WITH candidates AS MATERIALIZED (
  SELECT p.* FROM profile_announcements_private.posts p WHERE p.user_id=p_expected_user_id AND p.identity_id=p_expected_identity_id
   AND p.state<>'removed' AND (p_cursor IS NULL OR (p.updated_at,p.id)<((p_cursor->>'at')::timestamptz,(p_cursor->>'id')::uuid))
  ORDER BY p.updated_at DESC,p.id DESC LIMIT p_limit+1
 ), page AS MATERIALIZED (SELECT * FROM candidates ORDER BY updated_at DESC,id DESC LIMIT p_limit)
 SELECT (SELECT coalesce(jsonb_agg(profile_announcements_private.post_json(p::profile_announcements_private.posts,true) ORDER BY p.updated_at DESC,p.id DESC),'[]'::jsonb) FROM page p),
  CASE WHEN (SELECT count(*) FROM candidates)>p_limit THEN
   (SELECT jsonb_build_object('at',updated_at,'id',id) FROM page ORDER BY updated_at,id LIMIT 1) ELSE NULL END
 INTO items_value,next_value;
 RETURN jsonb_build_object('userId',p_expected_user_id,'identityId',p_expected_identity_id,'items',items_value,'nextCursor',next_value);
END;
$fn$;
CREATE FUNCTION public.get_public_profile_announcements_v1(p_identity_id uuid,p_cursor jsonb DEFAULT NULL,p_limit integer DEFAULT 3)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE owner_value uuid; items_value jsonb; next_value jsonb;
BEGIN
 IF auth.role() NOT IN ('anon','authenticated') OR auth.role() IS NULL THEN RAISE EXCEPTION 'ANNOUNCEMENT_AUTH_CHANGED' USING ERRCODE='42501'; END IF;
 IF NOT profile_announcements_private.valid_id(p_identity_id) THEN RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 PERFORM profile_announcements_private.check_cursor(p_cursor,p_limit);
 owner_value:=profile_announcements_private.public_owner(p_identity_id,auth.uid());
 IF owner_value IS NULL THEN RETURN jsonb_build_object('items','[]'::jsonb,'nextCursor',NULL); END IF;
 WITH candidates AS MATERIALIZED (
  SELECT p.* FROM profile_announcements_private.posts p WHERE p.user_id=owner_value AND p.identity_id=p_identity_id AND p.state='published'
   AND (p_cursor IS NULL OR (p.first_published_at,p.id)<((p_cursor->>'at')::timestamptz,(p_cursor->>'id')::uuid))
   AND NOT EXISTS(SELECT 1 FROM unnest(p.asset_ids) chosen(id) WHERE NOT EXISTS(
    SELECT 1 FROM profile_announcements_private.assets a WHERE a.id=chosen.id AND a.announcement_id=p.id
     AND a.user_id=p.user_id AND a.identity_id=p.identity_id AND a.status='ready'))
  ORDER BY p.first_published_at DESC,p.id DESC LIMIT p_limit+1
 ), page AS MATERIALIZED (SELECT * FROM candidates ORDER BY first_published_at DESC,id DESC LIMIT p_limit)
 SELECT (SELECT coalesce(jsonb_agg(profile_announcements_private.post_json(p::profile_announcements_private.posts,false) ORDER BY p.first_published_at DESC,p.id DESC),'[]'::jsonb) FROM page p),
  CASE WHEN (SELECT count(*) FROM candidates)>p_limit THEN
   (SELECT jsonb_build_object('at',first_published_at,'id',id) FROM page ORDER BY first_published_at,id LIMIT 1) ELSE NULL END
 INTO items_value,next_value;
 RETURN jsonb_build_object('items',items_value,'nextCursor',next_value);
END;
$fn$;
CREATE FUNCTION public.save_my_profile_announcement_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_announcement_id uuid,
 p_expected_revision uuid,p_next_revision uuid,p_text text,p_state text,p_asset_ids uuid[])
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE p profile_announcements_private.posts%ROWTYPE; old_ids uuid[]; now_value timestamptz; outcome_value text;
BEGIN
 PERFORM profile_announcements_private.require_actor(p_expected_user_id,p_expected_identity_id);
 IF NOT profile_announcements_private.valid_id(p_announcement_id) OR NOT profile_announcements_private.valid_id(p_next_revision)
  OR (p_expected_revision IS NOT NULL AND NOT profile_announcements_private.valid_id(p_expected_revision))
  OR p_next_revision IS NOT DISTINCT FROM p_expected_revision
  OR NOT profile_announcements_private.valid_text(p_text)
  OR p_state IS NULL OR p_state NOT IN ('draft','published','removed') OR p_asset_ids IS NULL
  OR cardinality(p_asset_ids)>10 OR array_position(p_asset_ids,NULL) IS NOT NULL
  OR (cardinality(p_asset_ids)>0 AND (array_ndims(p_asset_ids)<>1 OR array_lower(p_asset_ids,1)<>1))
  OR (SELECT count(DISTINCT id) FROM unnest(p_asset_ids) ids(id))<>cardinality(p_asset_ids)
  OR EXISTS(SELECT 1 FROM unnest(p_asset_ids) ids(id) WHERE NOT profile_announcements_private.valid_id(id))
  OR (p_state='removed' AND cardinality(p_asset_ids)<>0) THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO p FROM profile_announcements_private.posts WHERE id=p_announcement_id FOR UPDATE;
 IF FOUND AND (p.user_id IS DISTINCT FROM p_expected_user_id OR p.identity_id IS DISTINCT FROM p_expected_identity_id) THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_UNAVAILABLE' USING ERRCODE='42501'; END IF;
 IF p.id IS NOT NULL AND p.revision=p_next_revision AND p.text=p_text AND p.state=p_state AND p.asset_ids=p_asset_ids THEN
  outcome_value:='replayed';
 ELSIF (p.id IS NULL AND p_expected_revision IS NOT NULL) OR
  (p.id IS NOT NULL AND (p.revision IS DISTINCT FROM p_expected_revision OR p.state='removed')) THEN
  outcome_value:='conflict';
 ELSE
  -- Lock assets in deterministic order after the parent post. The owner row
  -- lock serializes creation and a concurrent active-profile switch.
  PERFORM 1 FROM profile_announcements_private.assets a WHERE a.id=ANY(p_asset_ids) ORDER BY a.id FOR UPDATE;
  IF EXISTS(SELECT 1 FROM unnest(p_asset_ids) chosen(id) WHERE NOT EXISTS(
   SELECT 1 FROM profile_announcements_private.assets a WHERE a.id=chosen.id AND a.announcement_id=p_announcement_id
    AND a.identity_id=p_expected_identity_id AND a.user_id=p_expected_user_id AND a.status='ready')) THEN
   RAISE EXCEPTION 'ANNOUNCEMENT_PHOTO_NOT_READY' USING ERRCODE='42501'; END IF;
  now_value:=clock_timestamp(); old_ids:=coalesce(p.asset_ids,ARRAY[]::uuid[]);
  IF p.id IS NULL THEN
   INSERT INTO profile_announcements_private.posts(id,user_id,identity_id,revision,text,state,asset_ids,first_published_at,created_at,updated_at)
   VALUES(p_announcement_id,p_expected_user_id,p_expected_identity_id,p_next_revision,p_text,p_state,p_asset_ids,
    CASE WHEN p_state='published' THEN now_value ELSE NULL END,now_value,now_value) RETURNING * INTO p;
  ELSE
   UPDATE profile_announcements_private.posts SET revision=p_next_revision,text=p_text,state=p_state,asset_ids=p_asset_ids,
    first_published_at=coalesce(first_published_at,CASE WHEN p_state='published' THEN now_value ELSE NULL END),updated_at=now_value
   WHERE id=p.id RETURNING * INTO p;
  END IF;
  UPDATE profile_announcements_private.assets SET attached_at=NULL,detached_at=now_value WHERE id=ANY(old_ids) AND NOT(id=ANY(p_asset_ids));
  UPDATE profile_announcements_private.assets SET attached_at=coalesce(attached_at,now_value),detached_at=NULL WHERE id=ANY(p_asset_ids);
  outcome_value:='applied';
 END IF;
 RETURN jsonb_build_object('userId',p_expected_user_id,'identityId',p_expected_identity_id,'outcome',outcome_value,
  'post',CASE WHEN p.id IS NULL THEN NULL ELSE profile_announcements_private.post_json(p,true) END);
END;
$fn$;
REVOKE ALL ON FUNCTION public.get_my_profile_announcement_v1(uuid,uuid,uuid),public.get_my_profile_announcements_v1(uuid,uuid,jsonb,integer),
 public.get_public_profile_announcements_v1(uuid,jsonb,integer),public.save_my_profile_announcement_v1(uuid,uuid,uuid,uuid,uuid,text,text,uuid[])
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_my_profile_announcement_v1(uuid,uuid,uuid),public.get_my_profile_announcements_v1(uuid,uuid,jsonb,integer),
 public.save_my_profile_announcement_v1(uuid,uuid,uuid,uuid,uuid,text,text,uuid[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_profile_announcements_v1(uuid,jsonb,integer) TO anon,authenticated;
