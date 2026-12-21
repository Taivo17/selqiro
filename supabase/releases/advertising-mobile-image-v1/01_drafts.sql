-- Existing JSON shapes and operation hashes are retained when the optional role is absent.
CREATE OR REPLACE FUNCTION advertising_drafts_private.record_json(p_draft advertising_drafts_private.drafts) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT CASE WHEN p_draft.user_id IS NULL THEN NULL ELSE jsonb_build_object('revision',p_draft.revision,
  'savedAt',floor(extract(epoch FROM p_draft.updated_at)*1000)::bigint,
  'draft',CASE WHEN p_draft.draft_id IS NULL THEN NULL ELSE jsonb_build_object('draftId',p_draft.draft_id,
   'contentRevision',p_draft.content_revision,'fields',p_draft.fields,'photo',
    (SELECT advertising_drafts_private.photo_json(a) FROM advertising_drafts_private.assets a
     WHERE a.id=p_draft.photo_id AND a.user_id=p_draft.user_id AND a.identity_id=p_draft.identity_id
      AND a.draft_id=p_draft.draft_id AND a.status='ready'))
   || CASE WHEN p_draft.mobile_photo_id IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('mobilePhoto',
    (SELECT advertising_drafts_private.photo_json(a) FROM advertising_drafts_private.assets a
     WHERE a.id=p_draft.mobile_photo_id AND a.user_id=p_draft.user_id AND a.identity_id=p_draft.identity_id
      AND a.draft_id=p_draft.draft_id AND a.status='ready' AND a.cleanup_claim_id IS NULL AND a.deleted_at IS NULL)) END
   END) END;
$fn$;

CREATE OR REPLACE FUNCTION public.get_my_advertising_draft_v1(p_actor_user_id uuid,p_identity_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE d advertising_drafts_private.drafts%ROWTYPE;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 SELECT * INTO d FROM advertising_drafts_private.drafts WHERE user_id=p_actor_user_id AND identity_id=p_identity_id;
 IF EXISTS(SELECT 1 FROM unnest(ARRAY[d.photo_id,d.mobile_photo_id]) chosen(id) WHERE chosen.id IS NOT NULL
  AND NOT EXISTS(SELECT 1 FROM advertising_drafts_private.assets a WHERE a.id=chosen.id
   AND a.user_id=d.user_id AND a.identity_id=d.identity_id AND a.draft_id=d.draft_id
   AND a.status='ready' AND a.cleanup_claim_id IS NULL AND a.deleted_at IS NULL)) THEN
  RAISE EXCEPTION 'AD_DRAFT_IMAGE_NOT_READY' USING ERRCODE='42501'; END IF;
 RETURN jsonb_build_object('record',advertising_drafts_private.record_json(d));
END;
$fn$;

CREATE OR REPLACE FUNCTION public.save_my_advertising_draft_v1(p_actor_user_id uuid,p_identity_id uuid,
 p_expected_revision uuid,p_next_revision uuid,p_draft jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE d advertising_drafts_private.drafts%ROWTYPE; old_photo uuid; old_mobile_photo uuid; chosen_draft uuid; chosen_revision uuid;
 chosen_photo uuid; chosen_mobile_photo uuid; chosen_fields text; chosen_location jsonb; f jsonb; chosen_center uuid;
 operation_hash text; prior_hash text; now_value timestamptz;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 IF NOT advertising_drafts_private.valid_id(p_next_revision)
  OR (p_expected_revision IS NOT NULL AND NOT advertising_drafts_private.valid_id(p_expected_revision))
  OR p_next_revision IS NOT DISTINCT FROM p_expected_revision THEN
  RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 IF p_draft IS NOT NULL AND jsonb_typeof(p_draft)<>'null' THEN
  IF jsonb_typeof(p_draft) IS DISTINCT FROM 'object' OR (SELECT count(*) FROM jsonb_object_keys(p_draft))<>(CASE WHEN p_draft ? 'mobilePhotoId' THEN 5 ELSE 4 END)
   OR NOT (p_draft ?& ARRAY['draftId','contentRevision','fields','photoId'])
   OR jsonb_typeof(p_draft->'draftId') IS DISTINCT FROM 'string'
   OR jsonb_typeof(p_draft->'contentRevision') IS DISTINCT FROM 'string'
   OR jsonb_typeof(p_draft->'fields') IS DISTINCT FROM 'string'
   OR jsonb_typeof(p_draft->'photoId') NOT IN ('string','null')
   OR (p_draft ? 'mobilePhotoId' AND jsonb_typeof(p_draft->'mobilePhotoId') NOT IN ('string','null')) THEN
   RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
  BEGIN
   chosen_draft:=(p_draft->>'draftId')::uuid; chosen_revision:=(p_draft->>'contentRevision')::uuid;
   chosen_photo:=(p_draft->>'photoId')::uuid; chosen_mobile_photo:=(p_draft->>'mobilePhotoId')::uuid;
  EXCEPTION WHEN OTHERS THEN RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END;
  chosen_fields:=p_draft->>'fields';
  IF NOT advertising_drafts_private.valid_id(chosen_draft) OR NOT advertising_drafts_private.valid_id(chosen_revision)
   OR (chosen_photo IS NOT NULL AND NOT advertising_drafts_private.valid_id(chosen_photo))
   OR (chosen_mobile_photo IS NOT NULL AND (NOT advertising_drafts_private.valid_id(chosen_mobile_photo)
    OR chosen_photo IS NULL OR chosen_mobile_photo=chosen_photo))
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
 old_photo:=d.photo_id; old_mobile_photo:=d.mobile_photo_id;
 -- A cached legacy caller does not know the phone role. Omission retains it;
 -- current clients send an explicit UUID or null. A tombstone removes both.
 IF chosen_draft IS NOT NULL AND NOT (p_draft ? 'mobilePhotoId') THEN chosen_mobile_photo:=d.mobile_photo_id; END IF;
 IF chosen_mobile_photo IS NOT NULL AND (chosen_photo IS NULL OR chosen_mobile_photo=chosen_photo) THEN
  RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 -- Deterministic asset locks serialize attachment against cleanup. A cleanup
 -- claim first retires the asset, so a later save cannot bring it back.
 PERFORM 1 FROM advertising_drafts_private.assets a WHERE a.id IN (old_photo,old_mobile_photo,chosen_photo,chosen_mobile_photo) ORDER BY a.id FOR UPDATE;
 IF EXISTS(SELECT 1 FROM unnest(ARRAY[chosen_photo,chosen_mobile_photo]) chosen(id) WHERE chosen.id IS NOT NULL
  AND NOT EXISTS(SELECT 1 FROM advertising_drafts_private.assets a WHERE a.id=chosen.id
   AND a.user_id=p_actor_user_id AND a.identity_id=p_identity_id AND a.draft_id=chosen_draft
   AND a.status='ready' AND a.cleanup_claim_id IS NULL AND a.deleted_at IS NULL)) THEN
  RAISE EXCEPTION 'AD_DRAFT_IMAGE_NOT_READY' USING ERRCODE='42501'; END IF;
 now_value:=clock_timestamp();
 INSERT INTO advertising_drafts_private.drafts(user_id,identity_id,revision,draft_id,content_revision,fields,photo_id,mobile_photo_id,location,updated_at)
  VALUES(p_actor_user_id,p_identity_id,p_next_revision,chosen_draft,chosen_revision,chosen_fields,chosen_photo,chosen_mobile_photo,chosen_location,now_value)
  ON CONFLICT(user_id,identity_id) DO UPDATE SET revision=excluded.revision,draft_id=excluded.draft_id,
   content_revision=excluded.content_revision,fields=excluded.fields,photo_id=excluded.photo_id,mobile_photo_id=excluded.mobile_photo_id,
   location=excluded.location,updated_at=excluded.updated_at RETURNING * INTO d;
 UPDATE advertising_drafts_private.assets SET detached_at=now_value WHERE id IN (old_photo,old_mobile_photo)
  AND id IS DISTINCT FROM chosen_photo AND id IS DISTINCT FROM chosen_mobile_photo;
 UPDATE advertising_drafts_private.assets SET detached_at=NULL WHERE id IN (chosen_photo,chosen_mobile_photo);
 INSERT INTO advertising_drafts_private.operations(user_id,identity_id,revision,command_sha256,created_at)
  VALUES(p_actor_user_id,p_identity_id,p_next_revision,operation_hash,now_value);
 RETURN jsonb_build_object('outcome','applied','record',advertising_drafts_private.record_json(d));
END;
$fn$;
