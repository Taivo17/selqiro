-- Additive private server drafts and a restrictive Storage prefix policy.
-- No campaign activation, payment, Energy change, provider purchase or user-data backfill.
-- A private draft is not an advertisement campaign. This namespace contains no
-- public readers, paid status, moderation decision or Energy mutation.
CREATE SCHEMA advertising_drafts_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA advertising_drafts_private FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE advertising_drafts_private.drafts (
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 revision uuid NOT NULL,
 draft_id uuid,
 content_revision uuid,
 fields text,
 photo_id uuid,
 location jsonb,
 updated_at timestamptz NOT NULL CHECK(isfinite(updated_at)),
 PRIMARY KEY(user_id,identity_id),
 CHECK((draft_id IS NULL AND content_revision IS NULL AND fields IS NULL AND photo_id IS NULL AND location IS NULL)
  OR (draft_id IS NOT NULL AND content_revision IS NOT NULL AND fields IS NOT NULL)),
 CHECK(fields IS NULL OR octet_length(fields)<=64000),
 CHECK(location IS NULL OR jsonb_typeof(location)='object'),
 CHECK(revision::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')
);
CREATE INDEX advertising_draft_photo_ref ON advertising_drafts_private.drafts(photo_id) WHERE photo_id IS NOT NULL;
-- No owner foreign keys here: account/identity deletion must not erase the only
-- immutable Storage key. Cleanup verifies that no current draft references it.
CREATE TABLE advertising_drafts_private.assets (
 id uuid PRIMARY KEY,
 draft_id uuid NOT NULL,
 user_id uuid NOT NULL,
 identity_id uuid NOT NULL,
 base_revision uuid,
 object_path text NOT NULL UNIQUE,
 name text NOT NULL CHECK(char_length(name)<=255 AND name!~'[[:cntrl:]]'),
 last_modified bigint NOT NULL CHECK(last_modified BETWEEN 0 AND 8640000000000000),
 source_sha256 text NOT NULL CHECK(source_sha256 ~ '^[0-9a-f]{64}$'),
 source_bytes integer NOT NULL CHECK(source_bytes BETWEEN 1 AND 2097152),
 source_mime text NOT NULL CHECK(source_mime IN ('image/jpeg','image/png','image/webp')),
 status text NOT NULL CHECK(status IN ('reserved','writing','ready','retired')),
 sha256 text CHECK(sha256 ~ '^[0-9a-f]{64}$'),
 bytes integer CHECK(bytes BETWEEN 1 AND 4194304),
 width integer CHECK(width BETWEEN 1 AND 2048),
 height integer CHECK(height BETWEEN 1 AND 2048),
 write_token uuid UNIQUE,
 write_started_at timestamptz,
 write_deadline timestamptz,
 ready_at timestamptz,
 created_at timestamptz NOT NULL CHECK(isfinite(created_at)),
 detached_at timestamptz,
 cleanup_claim_id uuid,
 cleanup_claimed_at timestamptz,
 deleted_at timestamptz,
 CHECK(object_path='advertising-drafts-v1/'||identity_id::text||'/'||id::text||'.webp'),
 CHECK(status NOT IN ('writing','ready') OR (sha256 IS NOT NULL AND bytes IS NOT NULL AND width IS NOT NULL
  AND height IS NOT NULL AND write_token IS NOT NULL AND write_started_at IS NOT NULL AND write_deadline IS NOT NULL)),
 CHECK(status<>'ready' OR ready_at IS NOT NULL),
 CHECK((write_token IS NULL)=(write_started_at IS NULL) AND (write_token IS NULL)=(write_deadline IS NULL)),
 CHECK((cleanup_claim_id IS NULL)=(cleanup_claimed_at IS NULL)),
 CHECK(deleted_at IS NULL OR (status='retired' AND cleanup_claim_id IS NOT NULL)),
 CHECK((write_started_at IS NULL OR isfinite(write_started_at)) AND (write_deadline IS NULL OR isfinite(write_deadline))
  AND (ready_at IS NULL OR isfinite(ready_at)) AND (detached_at IS NULL OR isfinite(detached_at))
  AND (cleanup_claimed_at IS NULL OR isfinite(cleanup_claimed_at)) AND (deleted_at IS NULL OR isfinite(deleted_at))),
 CHECK(id::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')
);
CREATE INDEX advertising_draft_assets_owner ON advertising_drafts_private.assets(user_id,identity_id,created_at);
CREATE INDEX advertising_draft_assets_cleanup ON advertising_drafts_private.assets(coalesce(detached_at,created_at),id) WHERE deleted_at IS NULL;
-- Opaque command hashes prevent a previously used revision from being reused
-- after a delete/new-draft cycle. No old creative text or destination is kept.
CREATE TABLE advertising_drafts_private.operations (
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 revision uuid NOT NULL,
 command_sha256 text NOT NULL CHECK(command_sha256 ~ '^[0-9a-f]{64}$'),
 created_at timestamptz NOT NULL CHECK(isfinite(created_at)),
 PRIMARY KEY(user_id,identity_id,revision)
);
CREATE INDEX advertising_draft_operations_budget ON advertising_drafts_private.operations(user_id,created_at);
CREATE TABLE advertising_drafts_private.cleanup_batches (
 claim_id uuid PRIMARY KEY,
 created_at timestamptz NOT NULL CHECK(isfinite(created_at))
);
ALTER TABLE advertising_drafts_private.drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE advertising_drafts_private.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE advertising_drafts_private.operations ENABLE ROW LEVEL SECURITY;
ALTER TABLE advertising_drafts_private.cleanup_batches ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE advertising_drafts_private.drafts,advertising_drafts_private.assets,advertising_drafts_private.operations,
 advertising_drafts_private.cleanup_batches FROM PUBLIC,anon,authenticated,service_role;
-- Existing permissive upload policies cannot expose this new private namespace.
CREATE POLICY advertising_drafts_server_only_v1 ON storage.objects AS RESTRICTIVE
 FOR ALL TO anon,authenticated
 USING(bucket_id<>'listing-publication-private' OR name NOT LIKE 'advertising-drafts-v1/%')
 WITH CHECK(bucket_id<>'listing-publication-private' OR name NOT LIKE 'advertising-drafts-v1/%');

CREATE FUNCTION advertising_drafts_private.valid_id(p_id uuid) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 SELECT p_id IS NOT NULL AND p_id::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$';
$fn$;
CREATE FUNCTION advertising_drafts_private.require_service() RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' OR current_setting('role',true) IS DISTINCT FROM 'service_role' THEN
  RAISE EXCEPTION 'AD_DRAFT_SERVICE_REQUIRED' USING ERRCODE='42501'; END IF;
END;
$fn$;
CREATE FUNCTION advertising_drafts_private.require_actor(p_user uuid,p_identity uuid) RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
BEGIN
 PERFORM advertising_drafts_private.require_service();
 IF NOT advertising_drafts_private.valid_id(p_user) OR NOT advertising_drafts_private.valid_id(p_identity) THEN
  RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 -- App verifies Auth.getUser before service RPC. This trusted SQL function
 -- still rejects inactive accounts, another owner and a changed active profile.
 PERFORM profile_location_private.lock_owner(p_user,p_identity);
END;
$fn$;
CREATE FUNCTION advertising_drafts_private.utf16_length(p_text text) RETURNS integer
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 SELECT char_length(p_text)+char_length(regexp_replace(p_text,U&'[^\+010000-\+10FFFF]','','g'));
$fn$;
CREATE FUNCTION advertising_drafts_private.valid_fields(p_text text) RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v jsonb; f jsonb; k text; n integer;
BEGIN
 IF p_text IS NULL OR advertising_drafts_private.utf16_length(p_text)>16000 THEN RETURN false; END IF;
 BEGIN v:=p_text::jsonb; EXCEPTION WHEN OTHERS THEN RETURN false; END;
 IF jsonb_typeof(v) IS DISTINCT FROM 'object' OR (SELECT count(*) FROM jsonb_object_keys(v))<>2
  OR v->'version' IS DISTINCT FROM '2'::jsonb OR NOT (v ? 'fields') THEN RETURN false; END IF;
 f:=v->'fields';
 IF jsonb_typeof(f) IS DISTINCT FROM 'object' OR (SELECT count(*) FROM jsonb_object_keys(f))<>9
  OR EXISTS(SELECT 1 FROM jsonb_object_keys(f) key WHERE key NOT IN
   ('advertiserName','headline','description','destinationUrl','countryCode','surface','scope','centerId','radiusKm')) THEN RETURN false; END IF;
 FOR k IN SELECT jsonb_object_keys(f) LOOP
  IF jsonb_typeof(f->k) IS DISTINCT FROM 'string' THEN RETURN false; END IF;
  n:=CASE k WHEN 'advertiserName' THEN 80 WHEN 'headline' THEN 80 WHEN 'description' THEN 180 WHEN 'destinationUrl' THEN 2048 ELSE NULL END;
  IF n IS NOT NULL AND advertising_drafts_private.utf16_length(f->>k)>n THEN RETURN false; END IF;
 END LOOP;
 IF f->>'countryCode'<>'' AND NOT EXISTS(SELECT 1 FROM discovery_private.countries WHERE code=f->>'countryCode') THEN RETURN false; END IF;
 IF f->>'surface' NOT IN ('','products','services','jobs') OR f->>'scope' NOT IN ('country','local')
  OR f->>'radiusKm' NOT IN ('10','25','50') OR (f->>'scope'='country' AND f->>'centerId'<>'')
  OR (f->>'centerId'<>'' AND (f->>'countryCode'='' OR f->>'centerId'!~'^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')) THEN RETURN false; END IF;
 RETURN true;
END;
$fn$;
CREATE FUNCTION advertising_drafts_private.photo_json(p_asset advertising_drafts_private.assets) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT jsonb_build_object('id',p_asset.id,'name',p_asset.name,'type','image/webp','lastModified',p_asset.last_modified,
  'byteLength',p_asset.bytes,'width',p_asset.width,'height',p_asset.height,'sha256',p_asset.sha256);
$fn$;
CREATE FUNCTION advertising_drafts_private.record_json(p_draft advertising_drafts_private.drafts) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT CASE WHEN p_draft.user_id IS NULL THEN NULL ELSE jsonb_build_object('revision',p_draft.revision,
  'savedAt',floor(extract(epoch FROM p_draft.updated_at)*1000)::bigint,
  'draft',CASE WHEN p_draft.draft_id IS NULL THEN NULL ELSE jsonb_build_object('draftId',p_draft.draft_id,
   'contentRevision',p_draft.content_revision,'fields',p_draft.fields,'photo',
    (SELECT advertising_drafts_private.photo_json(a) FROM advertising_drafts_private.assets a
     WHERE a.id=p_draft.photo_id AND a.user_id=p_draft.user_id AND a.identity_id=p_draft.identity_id
      AND a.draft_id=p_draft.draft_id AND a.status='ready')) END) END;
$fn$;
CREATE FUNCTION advertising_drafts_private.asset_json(p_asset advertising_drafts_private.assets) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT jsonb_build_object('draftId',p_asset.draft_id,'userId',p_asset.user_id,'identityId',p_asset.identity_id,
  'photoId',p_asset.id,'objectPath',p_asset.object_path,'name',p_asset.name,'lastModified',p_asset.last_modified,
  'sourceSha256',p_asset.source_sha256,'sourceBytes',p_asset.source_bytes,'sourceMime',p_asset.source_mime,
  'status',p_asset.status,'sha256',p_asset.sha256,'bytes',p_asset.bytes,'width',p_asset.width,'height',p_asset.height);
$fn$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA advertising_drafts_private FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION public.get_my_advertising_draft_v1(p_actor_user_id uuid,p_identity_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE d advertising_drafts_private.drafts%ROWTYPE;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 SELECT * INTO d FROM advertising_drafts_private.drafts WHERE user_id=p_actor_user_id AND identity_id=p_identity_id;
 IF d.photo_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM advertising_drafts_private.assets a
  WHERE a.id=d.photo_id AND a.user_id=d.user_id AND a.identity_id=d.identity_id AND a.draft_id=d.draft_id AND a.status='ready') THEN
  RAISE EXCEPTION 'AD_DRAFT_IMAGE_NOT_READY' USING ERRCODE='42501'; END IF;
 RETURN jsonb_build_object('record',advertising_drafts_private.record_json(d));
END;
$fn$;
CREATE FUNCTION public.save_my_advertising_draft_v1(p_actor_user_id uuid,p_identity_id uuid,
 p_expected_revision uuid,p_next_revision uuid,p_draft jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE d advertising_drafts_private.drafts%ROWTYPE; old_photo uuid; chosen_draft uuid; chosen_revision uuid;
 chosen_photo uuid; chosen_fields text; chosen_location jsonb; f jsonb; chosen_center uuid;
 operation_hash text; prior_hash text; now_value timestamptz;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 IF NOT advertising_drafts_private.valid_id(p_next_revision)
  OR (p_expected_revision IS NOT NULL AND NOT advertising_drafts_private.valid_id(p_expected_revision))
  OR p_next_revision IS NOT DISTINCT FROM p_expected_revision THEN
  RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 IF p_draft IS NOT NULL AND jsonb_typeof(p_draft)<>'null' THEN
  IF jsonb_typeof(p_draft) IS DISTINCT FROM 'object' OR (SELECT count(*) FROM jsonb_object_keys(p_draft))<>4
   OR NOT (p_draft ?& ARRAY['draftId','contentRevision','fields','photoId'])
   OR jsonb_typeof(p_draft->'draftId') IS DISTINCT FROM 'string'
   OR jsonb_typeof(p_draft->'contentRevision') IS DISTINCT FROM 'string'
   OR jsonb_typeof(p_draft->'fields') IS DISTINCT FROM 'string'
   OR jsonb_typeof(p_draft->'photoId') NOT IN ('string','null') THEN
   RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
  BEGIN
   chosen_draft:=(p_draft->>'draftId')::uuid; chosen_revision:=(p_draft->>'contentRevision')::uuid;
   chosen_photo:=(p_draft->>'photoId')::uuid;
  EXCEPTION WHEN OTHERS THEN RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END;
  chosen_fields:=p_draft->>'fields';
  IF NOT advertising_drafts_private.valid_id(chosen_draft) OR NOT advertising_drafts_private.valid_id(chosen_revision)
   OR (chosen_photo IS NOT NULL AND NOT advertising_drafts_private.valid_id(chosen_photo))
   OR NOT advertising_drafts_private.valid_fields(chosen_fields) THEN
   RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 END IF;
 operation_hash:=encode(sha256(convert_to(jsonb_build_object('expectedRevision',p_expected_revision,
  'nextRevision',p_next_revision,'draft',p_draft)::text,'UTF8')),'hex');
 SELECT * INTO d FROM advertising_drafts_private.drafts WHERE user_id=p_actor_user_id AND identity_id=p_identity_id FOR UPDATE;
 SELECT command_sha256 INTO prior_hash FROM advertising_drafts_private.operations
  WHERE user_id=p_actor_user_id AND identity_id=p_identity_id AND revision=p_next_revision;
 IF FOUND THEN
  IF prior_hash IS DISTINCT FROM operation_hash THEN RAISE EXCEPTION 'AD_DRAFT_CONFLICT' USING ERRCODE='40001'; END IF;
  RETURN jsonb_build_object('outcome',CASE WHEN d.revision=p_next_revision THEN 'replayed' ELSE 'conflict' END,
   'record',advertising_drafts_private.record_json(d));
 END IF;
 IF d.revision IS DISTINCT FROM p_expected_revision THEN
  RETURN jsonb_build_object('outcome','conflict','record',advertising_drafts_private.record_json(d)); END IF;
 IF (SELECT count(*) FROM advertising_drafts_private.operations
  WHERE user_id=p_actor_user_id AND created_at>clock_timestamp()-interval '24 hours')>=1000 THEN
  RAISE EXCEPTION 'AD_DRAFT_LIMIT' USING ERRCODE='54000'; END IF;
 IF chosen_fields IS NOT NULL THEN
  f:=chosen_fields::jsonb->'fields';
  IF f->>'scope'='local' AND f->>'centerId'<>'' THEN
   chosen_center:=(f->>'centerId')::uuid;
   -- The provider selection endpoint created this immutable coarse center.
   -- Browser coordinates/free text never enter the stored geographic snapshot.
   SELECT c.location INTO chosen_location FROM discovery_private.centers c
    WHERE c.id=chosen_center AND c.country_code=f->>'countryCode'
     AND c.location->>'country_code'=f->>'countryCode'
     AND c.location->>'source_kind'='city' AND c.location->>'precision'='locality';
   IF NOT FOUND THEN RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
  END IF;
 END IF;
 old_photo:=d.photo_id;
 -- Deterministic asset locks serialize attachment against cleanup. A cleanup
 -- claim first retires the asset, so a later save cannot bring it back.
 PERFORM 1 FROM advertising_drafts_private.assets a WHERE a.id IN (old_photo,chosen_photo) ORDER BY a.id FOR UPDATE;
 IF chosen_photo IS NOT NULL AND NOT EXISTS(SELECT 1 FROM advertising_drafts_private.assets a
  WHERE a.id=chosen_photo AND a.user_id=p_actor_user_id AND a.identity_id=p_identity_id
   AND a.draft_id=chosen_draft AND a.status='ready' AND a.cleanup_claim_id IS NULL AND a.deleted_at IS NULL) THEN
  RAISE EXCEPTION 'AD_DRAFT_IMAGE_NOT_READY' USING ERRCODE='42501'; END IF;
 now_value:=clock_timestamp();
 INSERT INTO advertising_drafts_private.drafts(user_id,identity_id,revision,draft_id,content_revision,fields,photo_id,location,updated_at)
  VALUES(p_actor_user_id,p_identity_id,p_next_revision,chosen_draft,chosen_revision,chosen_fields,chosen_photo,chosen_location,now_value)
  ON CONFLICT(user_id,identity_id) DO UPDATE SET revision=excluded.revision,draft_id=excluded.draft_id,
   content_revision=excluded.content_revision,fields=excluded.fields,photo_id=excluded.photo_id,
   location=excluded.location,updated_at=excluded.updated_at RETURNING * INTO d;
 IF old_photo IS NOT NULL AND old_photo IS DISTINCT FROM chosen_photo THEN
  UPDATE advertising_drafts_private.assets SET detached_at=now_value WHERE id=old_photo; END IF;
 IF chosen_photo IS NOT NULL THEN UPDATE advertising_drafts_private.assets SET detached_at=NULL WHERE id=chosen_photo; END IF;
 INSERT INTO advertising_drafts_private.operations(user_id,identity_id,revision,command_sha256,created_at)
  VALUES(p_actor_user_id,p_identity_id,p_next_revision,operation_hash,now_value);
 RETURN jsonb_build_object('outcome','applied','record',advertising_drafts_private.record_json(d));
END;
$fn$;
REVOKE ALL ON FUNCTION public.get_my_advertising_draft_v1(uuid,uuid),public.save_my_advertising_draft_v1(uuid,uuid,uuid,uuid,jsonb)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_my_advertising_draft_v1(uuid,uuid),public.save_my_advertising_draft_v1(uuid,uuid,uuid,uuid,jsonb) TO service_role;

CREATE FUNCTION public.begin_my_advertising_draft_photo_v1(p_actor_user_id uuid,p_identity_id uuid,
 p_draft_id uuid,p_photo_id uuid,p_expected_revision uuid,p_name text,p_last_modified bigint,
 p_source_sha256 text,p_source_bytes integer,p_source_mime text)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE a advertising_drafts_private.assets%ROWTYPE; current_revision uuid; now_value timestamptz;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 IF NOT advertising_drafts_private.valid_id(p_draft_id) OR NOT advertising_drafts_private.valid_id(p_photo_id)
  OR (p_expected_revision IS NOT NULL AND NOT advertising_drafts_private.valid_id(p_expected_revision))
  OR p_name IS NULL OR advertising_drafts_private.utf16_length(p_name)>255 OR p_name~'[[:cntrl:]]'
  OR p_last_modified IS NULL OR p_last_modified NOT BETWEEN 0 AND 8640000000000000
  OR p_source_sha256 IS NULL OR p_source_sha256!~'^[0-9a-f]{64}$' OR p_source_bytes IS NULL
  OR p_source_bytes NOT BETWEEN 1 AND 2097152 OR p_source_mime IS NULL OR p_source_mime NOT IN ('image/jpeg','image/png','image/webp') THEN
  RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO a FROM advertising_drafts_private.assets WHERE id=p_photo_id FOR UPDATE;
 IF FOUND THEN
  IF a.user_id IS DISTINCT FROM p_actor_user_id OR a.identity_id IS DISTINCT FROM p_identity_id
   OR a.draft_id IS DISTINCT FROM p_draft_id OR a.base_revision IS DISTINCT FROM p_expected_revision
   OR a.name IS DISTINCT FROM p_name OR a.last_modified IS DISTINCT FROM p_last_modified
   OR a.source_sha256 IS DISTINCT FROM p_source_sha256 OR a.source_bytes IS DISTINCT FROM p_source_bytes
   OR a.source_mime IS DISTINCT FROM p_source_mime OR a.status='retired' THEN
   RAISE EXCEPTION 'AD_DRAFT_FORBIDDEN' USING ERRCODE='42501'; END IF;
  RETURN advertising_drafts_private.asset_json(a);
 END IF;
 SELECT revision INTO current_revision FROM advertising_drafts_private.drafts
  WHERE user_id=p_actor_user_id AND identity_id=p_identity_id;
 IF current_revision IS DISTINCT FROM p_expected_revision THEN RAISE EXCEPTION 'AD_DRAFT_CONFLICT' USING ERRCODE='40001'; END IF;
 now_value:=clock_timestamp();
 IF (SELECT count(*) FROM advertising_drafts_private.assets WHERE user_id=p_actor_user_id AND created_at>now_value-interval '1 hour')>=30
  OR (SELECT count(*) FROM advertising_drafts_private.assets other WHERE other.user_id=p_actor_user_id AND other.status<>'retired'
   AND NOT EXISTS(SELECT 1 FROM advertising_drafts_private.drafts d WHERE d.user_id=other.user_id AND d.identity_id=other.identity_id AND d.photo_id=other.id))>=8 THEN
  RAISE EXCEPTION 'AD_DRAFT_LIMIT' USING ERRCODE='54000'; END IF;
 INSERT INTO advertising_drafts_private.assets(id,draft_id,user_id,identity_id,base_revision,object_path,name,last_modified,
  source_sha256,source_bytes,source_mime,status,created_at)
 VALUES(p_photo_id,p_draft_id,p_actor_user_id,p_identity_id,p_expected_revision,
  'advertising-drafts-v1/'||p_identity_id::text||'/'||p_photo_id::text||'.webp',p_name,p_last_modified,
  p_source_sha256,p_source_bytes,p_source_mime,'reserved',now_value) RETURNING * INTO a;
 RETURN advertising_drafts_private.asset_json(a);
END;
$fn$;
CREATE FUNCTION public.get_my_advertising_draft_photo_v1(p_actor_user_id uuid,p_identity_id uuid,p_draft_id uuid,p_photo_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE a advertising_drafts_private.assets%ROWTYPE;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 SELECT * INTO a FROM advertising_drafts_private.assets WHERE id=p_photo_id AND draft_id=p_draft_id
  AND user_id=p_actor_user_id AND identity_id=p_identity_id;
 IF NOT FOUND OR a.status='retired' THEN RAISE EXCEPTION 'AD_DRAFT_FORBIDDEN' USING ERRCODE='42501'; END IF;
 RETURN advertising_drafts_private.asset_json(a);
END;
$fn$;
CREATE FUNCTION public.prepare_advertising_draft_photo_v1(p_actor_user_id uuid,p_identity_id uuid,p_draft_id uuid,p_photo_id uuid,
 p_source_sha256 text,p_source_bytes integer,p_sha256 text,p_bytes integer,p_width integer,p_height integer,p_write_token uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE a advertising_drafts_private.assets%ROWTYPE; current_revision uuid; allowed boolean:=false; now_value timestamptz;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 IF p_sha256 IS NULL OR p_sha256!~'^[0-9a-f]{64}$' OR p_bytes IS NULL OR p_bytes NOT BETWEEN 1 AND 4194304
  OR p_width IS NULL OR p_width NOT BETWEEN 1 AND 2048 OR p_height IS NULL OR p_height NOT BETWEEN 1 AND 2048
  OR NOT advertising_drafts_private.valid_id(p_write_token) THEN RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO a FROM advertising_drafts_private.assets WHERE id=p_photo_id FOR UPDATE;
 IF NOT FOUND OR a.user_id IS DISTINCT FROM p_actor_user_id OR a.identity_id IS DISTINCT FROM p_identity_id
  OR a.draft_id IS DISTINCT FROM p_draft_id OR a.source_sha256 IS DISTINCT FROM p_source_sha256
  OR a.source_bytes IS DISTINCT FROM p_source_bytes OR a.status='retired' OR a.cleanup_claim_id IS NOT NULL THEN
  RAISE EXCEPTION 'AD_DRAFT_FORBIDDEN' USING ERRCODE='42501'; END IF;
 IF a.status='reserved' THEN
  SELECT revision INTO current_revision FROM advertising_drafts_private.drafts WHERE user_id=p_actor_user_id AND identity_id=p_identity_id;
  IF current_revision IS DISTINCT FROM a.base_revision THEN RAISE EXCEPTION 'AD_DRAFT_CONFLICT' USING ERRCODE='40001'; END IF;
  now_value:=clock_timestamp();
  UPDATE advertising_drafts_private.assets SET status='writing',sha256=p_sha256,bytes=p_bytes,width=p_width,height=p_height,
   write_token=p_write_token,write_started_at=now_value,write_deadline=now_value+interval '2 minutes'
   WHERE id=p_photo_id RETURNING * INTO a;
  allowed:=true;
 ELSIF a.sha256 IS DISTINCT FROM p_sha256 OR a.bytes IS DISTINCT FROM p_bytes OR a.width IS DISTINCT FROM p_width OR a.height IS DISTINCT FROM p_height THEN
  RAISE EXCEPTION 'AD_DRAFT_CONFLICT' USING ERRCODE='40001';
 END IF;
 RETURN advertising_drafts_private.asset_json(a)||jsonb_build_object('writeAllowed',allowed);
END;
$fn$;
CREATE FUNCTION public.finish_advertising_draft_photo_v1(p_actor_user_id uuid,p_identity_id uuid,p_draft_id uuid,p_photo_id uuid,
 p_sha256 text,p_bytes integer,p_width integer,p_height integer)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE a advertising_drafts_private.assets%ROWTYPE;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 SELECT * INTO a FROM advertising_drafts_private.assets WHERE id=p_photo_id FOR UPDATE;
 IF NOT FOUND OR a.user_id IS DISTINCT FROM p_actor_user_id OR a.identity_id IS DISTINCT FROM p_identity_id
  OR a.draft_id IS DISTINCT FROM p_draft_id OR a.status NOT IN ('writing','ready') OR a.cleanup_claim_id IS NOT NULL
  OR a.sha256 IS DISTINCT FROM p_sha256 OR a.bytes IS DISTINCT FROM p_bytes OR a.width IS DISTINCT FROM p_width OR a.height IS DISTINCT FROM p_height THEN
  RAISE EXCEPTION 'AD_DRAFT_FORBIDDEN' USING ERRCODE='42501'; END IF;
 IF a.status='writing' THEN UPDATE advertising_drafts_private.assets SET status='ready',ready_at=clock_timestamp()
  WHERE id=p_photo_id RETURNING * INTO a; END IF;
 RETURN advertising_drafts_private.asset_json(a);
END;
$fn$;
CREATE FUNCTION public.get_my_advertising_draft_media_v1(p_actor_user_id uuid,p_identity_id uuid,p_revision uuid,p_photo_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE chosen advertising_drafts_private.assets%ROWTYPE;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 SELECT a.* INTO chosen FROM advertising_drafts_private.drafts d JOIN advertising_drafts_private.assets a
  ON a.id=d.photo_id AND a.draft_id=d.draft_id AND a.user_id=d.user_id AND a.identity_id=d.identity_id
 WHERE d.user_id=p_actor_user_id AND d.identity_id=p_identity_id AND d.revision=p_revision AND d.photo_id=p_photo_id
  AND a.status='ready' AND a.cleanup_claim_id IS NULL AND a.deleted_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'AD_DRAFT_FORBIDDEN' USING ERRCODE='42501'; END IF;
 RETURN advertising_drafts_private.asset_json(chosen);
END;
$fn$;
REVOKE ALL ON FUNCTION public.begin_my_advertising_draft_photo_v1(uuid,uuid,uuid,uuid,uuid,text,bigint,text,integer,text),
 public.get_my_advertising_draft_photo_v1(uuid,uuid,uuid,uuid),
 public.prepare_advertising_draft_photo_v1(uuid,uuid,uuid,uuid,text,integer,text,integer,integer,integer,uuid),
 public.finish_advertising_draft_photo_v1(uuid,uuid,uuid,uuid,text,integer,integer,integer),
 public.get_my_advertising_draft_media_v1(uuid,uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.begin_my_advertising_draft_photo_v1(uuid,uuid,uuid,uuid,uuid,text,bigint,text,integer,text),
 public.get_my_advertising_draft_photo_v1(uuid,uuid,uuid,uuid),
 public.prepare_advertising_draft_photo_v1(uuid,uuid,uuid,uuid,text,integer,text,integer,integer,integer,uuid),
 public.finish_advertising_draft_photo_v1(uuid,uuid,uuid,uuid,text,integer,integer,integer),
 public.get_my_advertising_draft_media_v1(uuid,uuid,uuid,uuid) TO service_role;

CREATE FUNCTION public.claim_advertising_draft_cleanup_v1(p_claim_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE now_value timestamptz; result_value jsonb;
BEGIN
 PERFORM advertising_drafts_private.require_service();
 IF NOT advertising_drafts_private.valid_id(p_claim_id) THEN RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 -- One bounded global pass, even when many owner operations finish together.
 IF NOT pg_try_advisory_xact_lock(818120203662001::bigint) THEN RETURN '[]'::jsonb; END IF;
 now_value:=clock_timestamp();
 IF EXISTS(SELECT 1 FROM advertising_drafts_private.cleanup_batches WHERE claim_id=p_claim_id) THEN
  SELECT coalesce(jsonb_agg(jsonb_build_object('photoId',a.id,'identityId',a.identity_id,'objectPath',a.object_path,'claimId',p_claim_id) ORDER BY a.id),'[]'::jsonb)
   INTO result_value FROM advertising_drafts_private.assets a WHERE cleanup_claim_id=p_claim_id AND deleted_at IS NULL;
  RETURN result_value;
 END IF;
 IF EXISTS(SELECT 1 FROM advertising_drafts_private.cleanup_batches WHERE created_at>now_value-interval '5 seconds') THEN RETURN '[]'::jsonb; END IF;
 DELETE FROM advertising_drafts_private.cleanup_batches WHERE created_at<now_value-interval '1 day';
 INSERT INTO advertising_drafts_private.cleanup_batches(claim_id,created_at) VALUES(p_claim_id,now_value);
 WITH candidates AS (
  SELECT a.id FROM advertising_drafts_private.assets a
  WHERE a.deleted_at IS NULL
   AND coalesce(a.detached_at,a.created_at)<=now_value-interval '24 hours'
   AND (a.write_deadline IS NULL OR a.write_deadline<=now_value-interval '5 minutes')
   AND (a.cleanup_claimed_at IS NULL OR a.cleanup_claimed_at<=now_value-interval '5 minutes')
   AND NOT EXISTS(SELECT 1 FROM advertising_drafts_private.drafts d WHERE d.photo_id=a.id)
  ORDER BY coalesce(a.detached_at,a.created_at),a.id LIMIT 2 FOR UPDATE OF a SKIP LOCKED
 ), claimed AS (
  UPDATE advertising_drafts_private.assets a SET status='retired',cleanup_claim_id=p_claim_id,cleanup_claimed_at=now_value
   FROM candidates c WHERE a.id=c.id AND NOT EXISTS(SELECT 1 FROM advertising_drafts_private.drafts d WHERE d.photo_id=a.id)
   RETURNING a.id,a.identity_id,a.object_path
 ) SELECT coalesce(jsonb_agg(jsonb_build_object('photoId',id,'identityId',identity_id,'objectPath',object_path,'claimId',p_claim_id) ORDER BY id),'[]'::jsonb)
  INTO result_value FROM claimed;
 RETURN result_value;
END;
$fn$;
CREATE FUNCTION public.finish_advertising_draft_cleanup_v1(p_photo_id uuid,p_claim_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE a advertising_drafts_private.assets%ROWTYPE;
BEGIN
 PERFORM advertising_drafts_private.require_service();
 IF NOT advertising_drafts_private.valid_id(p_photo_id) OR NOT advertising_drafts_private.valid_id(p_claim_id) THEN
  RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO a FROM advertising_drafts_private.assets WHERE id=p_photo_id FOR UPDATE;
 IF NOT FOUND OR a.status<>'retired' OR a.cleanup_claim_id IS DISTINCT FROM p_claim_id
  OR EXISTS(SELECT 1 FROM advertising_drafts_private.drafts d WHERE d.photo_id=a.id) THEN
  RAISE EXCEPTION 'AD_DRAFT_FORBIDDEN' USING ERRCODE='42501'; END IF;
 IF a.deleted_at IS NULL THEN UPDATE advertising_drafts_private.assets SET deleted_at=clock_timestamp() WHERE id=p_photo_id; END IF;
 RETURN jsonb_build_object('photoId',p_photo_id,'claimId',p_claim_id,'status','deleted');
END;
$fn$;
REVOKE ALL ON FUNCTION public.claim_advertising_draft_cleanup_v1(uuid),public.finish_advertising_draft_cleanup_v1(uuid,uuid)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.claim_advertising_draft_cleanup_v1(uuid),public.finish_advertising_draft_cleanup_v1(uuid,uuid) TO service_role;
