-- Generated from reviewed modules. No legacy content is adopted.
-- Announcements have independent authority and lifecycle. Nothing is imported
-- from legacy product_showcases or listing publication attempts.
CREATE SCHEMA profile_announcements_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA profile_announcements_private FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION profile_announcements_private.valid_text(p_text text) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 -- JavaScript strings count supplementary characters as two UTF-16 units.
 -- Use the same length and leading/trailing whitespace contract as .trim().
 SELECT p_text IS NOT NULL AND char_length(p_text)>0
  AND char_length(p_text)+char_length(regexp_replace(p_text,U&'[^\+010000-\+10FFFF]','','g'))<=2000
  AND p_text!~U&'^[\0009-\000D\0020\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]|[\0009-\000D\0020\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]$';
$fn$;
REVOKE ALL ON FUNCTION profile_announcements_private.valid_text(text) FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE profile_announcements_private.posts (
 id uuid PRIMARY KEY,
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 revision uuid NOT NULL,
 text text NOT NULL CHECK(profile_announcements_private.valid_text(text)),
 state text NOT NULL CHECK(state IN ('draft','published','removed')),
 asset_ids uuid[] NOT NULL DEFAULT ARRAY[]::uuid[] CHECK(cardinality(asset_ids)<=10 AND array_position(asset_ids,NULL) IS NULL),
 first_published_at timestamptz,
 created_at timestamptz NOT NULL,
 updated_at timestamptz NOT NULL,
 CHECK(state<>'published' OR first_published_at IS NOT NULL),
 CHECK(state<>'removed' OR cardinality(asset_ids)=0),
 CHECK(isfinite(created_at) AND isfinite(updated_at) AND (first_published_at IS NULL OR isfinite(first_published_at))),
 CHECK(id::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'),
 CHECK(revision::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')
);
CREATE INDEX profile_announcements_owner_page ON profile_announcements_private.posts(identity_id,user_id,updated_at DESC,id DESC) WHERE state<>'removed';
CREATE INDEX profile_announcements_public_page ON profile_announcements_private.posts(identity_id,first_published_at DESC,id DESC) WHERE state='published';
-- This ledger deliberately has no cascading owner, identity or post foreign
-- key: an account deletion must not erase the only immutable Storage key.
CREATE TABLE profile_announcements_private.assets (
 id uuid PRIMARY KEY,
 announcement_id uuid NOT NULL,
 user_id uuid NOT NULL,
 identity_id uuid NOT NULL,
 object_path text NOT NULL UNIQUE,
 source_sha256 text NOT NULL CHECK(source_sha256 ~ '^[0-9a-f]{64}$'),
 source_bytes integer NOT NULL CHECK(source_bytes BETWEEN 1 AND 2097152),
 status text NOT NULL CHECK(status IN ('reserved','writing','ready','retired')),
 sha256 text CHECK(sha256 ~ '^[0-9a-f]{64}$'),
 bytes integer CHECK(bytes BETWEEN 1 AND 4194304),
 width integer CHECK(width BETWEEN 1 AND 2048),
 height integer CHECK(height BETWEEN 1 AND 2048),
 write_token uuid UNIQUE,
 write_started_at timestamptz,
 write_deadline timestamptz,
 ready_at timestamptz,
 created_at timestamptz NOT NULL,
 attached_at timestamptz,
 detached_at timestamptz,
 cleanup_claim_id uuid,
 cleanup_claimed_at timestamptz,
 deleted_at timestamptz,
 CHECK(object_path='announcements-v1/'||identity_id::text||'/'||id::text||'.webp'),
 CHECK(status NOT IN ('writing','ready') OR (sha256 IS NOT NULL AND bytes IS NOT NULL AND width IS NOT NULL AND height IS NOT NULL AND write_token IS NOT NULL AND write_started_at IS NOT NULL AND write_deadline IS NOT NULL)),
 CHECK(status<>'ready' OR ready_at IS NOT NULL),
 CHECK((write_token IS NULL)=(write_started_at IS NULL) AND (write_token IS NULL)=(write_deadline IS NULL)),
 CHECK(attached_at IS NULL OR detached_at IS NULL),
 CHECK((cleanup_claim_id IS NULL)=(cleanup_claimed_at IS NULL)),
 CHECK(deleted_at IS NULL OR (status='retired' AND cleanup_claim_id IS NOT NULL)),
 CHECK(isfinite(created_at) AND (write_started_at IS NULL OR isfinite(write_started_at)) AND (write_deadline IS NULL OR isfinite(write_deadline)) AND (ready_at IS NULL OR isfinite(ready_at)) AND (attached_at IS NULL OR isfinite(attached_at)) AND (detached_at IS NULL OR isfinite(detached_at)) AND (cleanup_claimed_at IS NULL OR isfinite(cleanup_claimed_at)) AND (deleted_at IS NULL OR isfinite(deleted_at))),
 CHECK(id::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')
);
CREATE INDEX profile_announcements_assets_post ON profile_announcements_private.assets(announcement_id,id);
CREATE INDEX profile_announcements_assets_owner ON profile_announcements_private.assets(identity_id,user_id,created_at) WHERE status<>'retired';
CREATE INDEX profile_announcements_assets_user ON profile_announcements_private.assets(user_id,created_at) WHERE attached_at IS NULL AND status<>'retired';
CREATE INDEX profile_announcements_cleanup ON profile_announcements_private.assets(coalesce(detached_at,created_at),id) WHERE deleted_at IS NULL AND attached_at IS NULL;
ALTER TABLE profile_announcements_private.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE profile_announcements_private.assets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE profile_announcements_private.posts,profile_announcements_private.assets FROM PUBLIC,anon,authenticated,service_role;
-- Existing general/permissive Storage policies cannot grant the browser direct
-- access to this new private namespace, including its uploaded draft photos.
CREATE POLICY profile_announcements_server_only_v1 ON storage.objects AS RESTRICTIVE
 FOR ALL TO anon,authenticated
 USING(bucket_id<>'listing-publication-private' OR name NOT LIKE 'announcements-v1/%')
 WITH CHECK(bucket_id<>'listing-publication-private' OR name NOT LIKE 'announcements-v1/%');

CREATE TABLE profile_announcements_private.cleanup_batches (
 claim_id uuid PRIMARY KEY, created_at timestamptz NOT NULL CHECK(isfinite(created_at))
);
ALTER TABLE profile_announcements_private.cleanup_batches ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE profile_announcements_private.cleanup_batches FROM PUBLIC,anon,authenticated,service_role;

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

CREATE FUNCTION profile_announcements_private.detach_deleted_post() RETURNS trigger
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 UPDATE profile_announcements_private.assets SET attached_at=NULL,detached_at=clock_timestamp()
 WHERE announcement_id=OLD.id AND status<>'retired';
 RETURN OLD;
END;
$fn$;
REVOKE ALL ON FUNCTION profile_announcements_private.detach_deleted_post() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER profile_announcement_delete_detaches_photos BEFORE DELETE ON profile_announcements_private.posts
 FOR EACH ROW EXECUTE FUNCTION profile_announcements_private.detach_deleted_post();
CREATE FUNCTION public.claim_profile_announcement_cleanup_v1(p_claim_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE candidate record; a profile_announcements_private.assets%ROWTYPE; now_value timestamptz:=clock_timestamp();
 claimed integer:=0; locked_post uuid; result_value jsonb;
BEGIN
 PERFORM profile_announcements_private.require_service();
 IF NOT profile_announcements_private.valid_id(p_claim_id) THEN RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 -- Empty maintenance must not accumulate permanent empty-batch rows. A
 -- reused id that has never issued objects may later claim its first batch.
 IF NOT EXISTS(SELECT 1 FROM profile_announcements_private.cleanup_batches WHERE claim_id=p_claim_id)
  AND NOT EXISTS(SELECT 1 FROM profile_announcements_private.assets WHERE deleted_at IS NULL AND attached_at IS NULL
   AND coalesce(detached_at,created_at)<=now_value-interval '24 hours'
   AND (write_deadline IS NULL OR write_deadline<=now_value-interval '10 minutes')
   AND (cleanup_claimed_at IS NULL OR cleanup_claimed_at<=now_value-interval '10 minutes') LIMIT 1) THEN RETURN '[]'::jsonb; END IF;
 INSERT INTO profile_announcements_private.cleanup_batches(claim_id,created_at) VALUES(p_claim_id,now_value) ON CONFLICT DO NOTHING;
 IF FOUND THEN
  -- A single call examines at most 20 already aged candidates and claims at
  -- most two. Temporary account visibility/block changes are never deletion
  -- reasons. Attached draft/published photos remain durable.
  FOR candidate IN SELECT id,announcement_id FROM profile_announcements_private.assets
   WHERE deleted_at IS NULL AND attached_at IS NULL AND coalesce(detached_at,created_at)<=now_value-interval '24 hours'
    AND (write_deadline IS NULL OR write_deadline<=now_value-interval '10 minutes')
    AND (cleanup_claimed_at IS NULL OR cleanup_claimed_at<=now_value-interval '10 minutes')
   ORDER BY coalesce(detached_at,created_at),id LIMIT 20
  LOOP
   locked_post:=NULL;
   SELECT id INTO locked_post FROM profile_announcements_private.posts WHERE id=candidate.announcement_id FOR UPDATE SKIP LOCKED;
   IF locked_post IS NULL AND EXISTS(SELECT 1 FROM profile_announcements_private.posts WHERE id=candidate.announcement_id) THEN CONTINUE; END IF;
   SELECT * INTO a FROM profile_announcements_private.assets WHERE id=candidate.id FOR UPDATE SKIP LOCKED;
   IF NOT FOUND OR a.deleted_at IS NOT NULL OR a.attached_at IS NOT NULL
    OR coalesce(a.detached_at,a.created_at)>now_value-interval '24 hours'
    OR (a.write_deadline IS NOT NULL AND a.write_deadline>now_value-interval '10 minutes')
    OR (a.cleanup_claimed_at IS NOT NULL AND a.cleanup_claimed_at>now_value-interval '10 minutes')
    OR EXISTS(SELECT 1 FROM profile_announcements_private.posts p WHERE p.id=a.announcement_id AND p.state<>'removed' AND a.id=ANY(p.asset_ids)) THEN CONTINUE; END IF;
   UPDATE profile_announcements_private.assets SET status='retired',cleanup_claim_id=p_claim_id,cleanup_claimed_at=now_value WHERE id=a.id;
   claimed:=claimed+1; EXIT WHEN claimed=2;
  END LOOP;
  IF claimed=0 THEN DELETE FROM profile_announcements_private.cleanup_batches WHERE claim_id=p_claim_id; END IF;
 END IF;
 -- A repeated claim id only reads that original batch; it can never dispatch
 -- an extra set of objects or revive an asset after a delayed acknowledgement.
 SELECT coalesce(jsonb_agg(jsonb_build_object('assetId',id,'identityId',identity_id,'objectPath',object_path,'claimId',cleanup_claim_id) ORDER BY id),'[]'::jsonb)
 INTO result_value FROM profile_announcements_private.assets WHERE cleanup_claim_id=p_claim_id AND deleted_at IS NULL;
 RETURN result_value;
END;
$fn$;
CREATE FUNCTION public.finish_profile_announcement_cleanup_v1(p_asset_id uuid,p_claim_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE a profile_announcements_private.assets%ROWTYPE;
BEGIN
 PERFORM profile_announcements_private.require_service();
 IF NOT profile_announcements_private.valid_id(p_asset_id) OR NOT profile_announcements_private.valid_id(p_claim_id) THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO a FROM profile_announcements_private.assets WHERE id=p_asset_id FOR UPDATE;
 IF NOT FOUND OR a.status<>'retired' OR a.cleanup_claim_id IS DISTINCT FROM p_claim_id OR a.attached_at IS NOT NULL THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_CLEANUP_CONFLICT' USING ERRCODE='42501'; END IF;
 -- Service calls this only after an independent exact-key Storage absence
 -- check. The immutable ledger/key remains permanently as a tombstone.
 IF a.deleted_at IS NULL THEN UPDATE profile_announcements_private.assets SET deleted_at=clock_timestamp() WHERE id=a.id; END IF;
 RETURN jsonb_build_object('assetId',p_asset_id,'claimId',p_claim_id,'status','deleted');
END;
$fn$;
REVOKE ALL ON FUNCTION public.claim_profile_announcement_cleanup_v1(uuid),public.finish_profile_announcement_cleanup_v1(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.claim_profile_announcement_cleanup_v1(uuid),public.finish_profile_announcement_cleanup_v1(uuid,uuid) TO service_role;
